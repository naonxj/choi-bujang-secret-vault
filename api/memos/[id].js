import { createClient } from '@supabase/supabase-js'
import { createLoginVerifier } from '../../src/verify-login.mjs'
import { readFileSync } from 'node:fs'

const config = JSON.parse(
  readFileSync(
    new URL('../../aleph.config.json', import.meta.url),
    'utf8'
  )
)

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

let verifyLogin

export default async function handler(request, response) {
  response.setHeader('Cache-Control', 'no-store')

  if (!request.headers.authorization) {
    return response.status(401).json({
      error: 'AUTHENTICATION_REQUIRED'
    })
  }

  const url = process.env.SUPABASE_URL
  const secretKey = process.env.SUPABASE_SECRET_KEY

  if (!url || !secretKey) {
    return response.status(500).json({
      error: 'SERVER_CONFIGURATION_ERROR'
    })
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
      return response.status(401).json({
        error: 'INVALID_ACCESS_TOKEN'
      })
    }

    const id = request.query.id

    if (typeof id !== 'string' || !UUID.test(id)) {
      return response.status(400).json({
        error: 'INVALID_MEMO_ID'
      })
    }

    const supabase = createClient(url, secretKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false
      }
    })

    // 4단계: 검증된 사용자 ID와 메모 소유자를 비교한다.
    // 본인 소유의 메모만 조회, 수정, 삭제할 수 있다.

    if (request.method === 'GET') {
      const { data, error } = await supabase
        .from('notes')
        .select('id, title, content')
        .eq('id', id)
        .eq('owner_id', identity.userId)
        .maybeSingle()

      if (error) {
        return response.status(500).json({
          error: 'DATABASE_READ_ERROR'
        })
      }

      if (!data) {
        return response.status(404).json({
          error: 'MEMO_NOT_FOUND'
        })
      }

      return response.status(200).json({
        id: data.id,
        title: data.title,
        body: data.content
      })
    }

    if (request.method === 'PUT') {
      if (Object.hasOwn(request.body ?? {}, 'owner_id') ||
          Object.hasOwn(request.body ?? {}, 'userId') ||
          Object.hasOwn(request.body ?? {}, 'role')) {
        return response.status(403).json({
          error: 'OWNER_OVERRIDE_FORBIDDEN'
        })
      }

      const { title, body } = request.body ?? {}

      if (typeof title !== 'string' ||
          typeof body !== 'string' ||
          !title.trim() ||
          !body.trim()) {
        return response.status(400).json({
          error: 'INVALID_MEMO'
        })
      }

      const { data, error } = await supabase
        .from('notes')
        .update({
          title,
          content: body
        })
        .eq('id', id)
        .eq('owner_id', identity.userId)
        .select('id, title, content')
        .maybeSingle()

      if (error) {
        return response.status(500).json({
          error: 'MEMO_UPDATE_FAILED'
        })
      }

      if (!data) {
        return response.status(404).json({
          error: 'MEMO_NOT_FOUND'
        })
      }

      return response.status(200).json({
        id: data.id,
        title: data.title,
        body: data.content
      })
    }

    if (request.method === 'DELETE') {
      const { data, error } = await supabase
        .from('notes')
        .delete()
        .eq('id', id)
        .eq('owner_id', identity.userId)
        .select('id')
        .maybeSingle()

      if (error) {
        return response.status(500).json({
          error: 'MEMO_DELETE_FAILED'
        })
      }

      if (!data) {
        return response.status(404).json({
          error: 'MEMO_NOT_FOUND'
        })
      }

      return response.status(200).json({
        id,
        deleted: true
      })
    }

    response.setHeader('Allow', 'GET, PUT, DELETE')

    return response.status(405).json({
      error: 'METHOD_NOT_ALLOWED'
    })

  } catch {
    return response.status(500).json({
      error: 'INTERNAL_SERVER_ERROR'
    })
  }
}
