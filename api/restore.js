import { verifyDevice } from '../src/device-verifier.mjs'
import { createClient } from '@supabase/supabase-js'
import { createLoginVerifier } from '../src/verify-login.mjs'
import { denyAccess } from '../src/access-control.mjs'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'

const config = JSON.parse(
  readFileSync(
    new URL('../aleph.config.json', import.meta.url),
    'utf8'
  )
)

const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

const hash = content =>
  createHash('sha256')
    .update(content, 'utf8')
    .digest('hex')

let verifyLogin

export default async function handler(request, response) {
  response.setHeader('Cache-Control', 'no-store')

  const deny = (status, reason) =>
    denyAccess(response, status, reason, 'memo_restore')

  if (request.method !== 'POST') {
    response.setHeader('Allow', 'POST')
    return deny(405, 'METHOD_NOT_ALLOWED')
  }

  if (!request.headers.authorization) {
    return deny(401, 'AUTHENTICATION_REQUIRED')
  }

  const url = process.env.SUPABASE_URL
  const secretKey = process.env.SUPABASE_SECRET_KEY
  const targetId = process.env.RESTORE_TARGET_ID

  if (!url || !secretKey || !UUID.test(targetId ?? '')) {
    return deny(500, 'SERVER_CONFIGURATION_ERROR')
  }

  try {
    verifyLogin ??= createLoginVerifier({
      config,
      supabaseSecretKey: secretKey
    })

    const identity = await verifyLogin(
      request.headers.authorization
    )

    if (!identity) {
      return deny(401, 'INVALID_ACCESS_TOKEN')
    }

    if (identity.kind !== 'student') {
      return deny(403, 'RESTORE_ACCESS_FORBIDDEN')
    }

    if (request.url !== '/api/restore') {
      return deny(403, 'RESOURCE_ACCESS_DENIED')
    }

    const body = request.body

    if (!body ||
        typeof body !== 'object' ||
        Array.isArray(body) ||
        Object.keys(body).length !== 1 ||
        typeof body.id !== 'string') {
      return deny(400, 'INVALID_RESTORE_REQUEST')
    }

    if (body.id !== targetId) {
      return deny(403, 'RESTORE_TARGET_FORBIDDEN')
    }

    const supabase = createClient(url, secretKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false
      }
    })

    // 11단계: 복원 요청에도 서버 기기 증명을 요구한다.
    const device = await verifyDevice({
      request,
      identity,
      supabase
    })

    if (device.registered !== true) {
      return response.status(403).json({
        error: device.reason
      })
    }


    // 지정된 ID와 인증된 소유자가 모두 일치하는 백업만 읽습니다.
    const { data: backup, error: backupError } =
      await supabase
        .from('note_backups')
        .select('memo_id, owner_id, title, content, content_sha256')
        .eq('memo_id', targetId)
        .eq('owner_id', identity.userId)
        .maybeSingle()

    if (backupError) {
      return deny(500, 'BACKUP_READ_FAILED')
    }

    if (!backup) {
      return deny(403, 'RESTORE_ACCESS_FORBIDDEN')
    }

    if (backup.memo_id !== targetId ||
        backup.owner_id !== identity.userId) {
      return deny(403, 'BACKUP_IDENTITY_MISMATCH')
    }

    if (typeof backup.content !== 'string' ||
        hash(backup.content) !== backup.content_sha256) {
      return deny(409, 'BACKUP_HASH_MISMATCH')
    }

    // 현재 메모의 소유자를 검사합니다.
    const { data: current, error: currentError } =
      await supabase
        .from('notes')
        .select('id, owner_id')
        .eq('id', targetId)
        .maybeSingle()

    if (currentError) {
      return deny(500, 'MEMO_READ_FAILED')
    }

    if (!current || current.owner_id !== identity.userId) {
      return deny(403, 'MEMO_OWNER_MISMATCH')
    }

    // 지정된 메모 한 건의 제목과 내용만 복원합니다.
    // ID, 소유자 및 다른 메모는 변경하지 않습니다.
    const { data: restored, error: restoreError } =
      await supabase
        .from('notes')
        .update({
          title: backup.title,
          content: backup.content
        })
        .eq('id', targetId)
        .eq('owner_id', identity.userId)
        .select('id, owner_id, title, content')
        .maybeSingle()

    if (restoreError || !restored) {
      return deny(500, 'RESTORE_FAILED')
    }

    const verified =
      restored.id === backup.memo_id &&
      restored.owner_id === backup.owner_id &&
      restored.title === backup.title &&
      hash(restored.content) === backup.content_sha256

    if (!verified) {
      return deny(409, 'RESTORE_VERIFICATION_FAILED')
    }

    // 메모 본문이나 인증 정보 없이 복원 사건만 기록합니다.
    console.info(JSON.stringify({
      at: new Date().toISOString(),
      event: 'memo_restore_completed',
      resourceType: 'memo_restore',
      result: 'verified'
    }))

    return response.status(200).json({
      restored: true,
      id: restored.id,
      idMatch: true,
      ownerMatch: true,
      hashMatch: true
    })

  } catch {
    return deny(500, 'INTERNAL_SERVER_ERROR')
  }
}
