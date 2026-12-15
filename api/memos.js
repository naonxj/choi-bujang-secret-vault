import { verifyDevice } from '../src/device-verifier.mjs'
import { createClient } from '@supabase/supabase-js'
import { createLoginVerifier } from '../src/verify-login.mjs'
import { readFileSync } from 'node:fs'
import { randomUUID } from 'node:crypto'

const config = JSON.parse(
  readFileSync(
    new URL('../aleph.config.json', import.meta.url),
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

    const supabase = createClient(url, secretKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false
      }
    })

    // 11단계: 서버에서 기기 승인 및 요청 서명을 검증한다.
    const device = await verifyDevice({
      request,
      identity,
      supabase
    })

    if (device.registered !== true) {
      console.warn('[Device verification]', device.reason)
      return response.status(403).json({
        error: device.reason
      })
    }

    if (request.method === 'GET') {
      const { data, error } = await supabase
        .from('notes')
        .select('id, title, content')
        .eq('owner_id', identity.userId)
        .order('id')

      if (error) {
        return response.status(500).json({
          error: 'DATABASE_READ_ERROR'
        })
      }

      return response.status(200).json(
        data.map(note => ({
          id: note.id,
          title: note.title,
          body: note.content
        }))
      )
    }

    if (request.method === 'POST') {
      if (Object.hasOwn(request.body ?? {}, 'owner_id') ||
          Object.hasOwn(request.body ?? {}, 'userId') ||
          Object.hasOwn(request.body ?? {}, 'role')) {
        return response.status(403).json({
          error: 'OWNER_OVERRIDE_FORBIDDEN'
        })
      }

      const { id = randomUUID(), title, body } =
        request.body ?? {}

      if (typeof id !== 'string' ||
          !UUID.test(id) ||
          typeof title !== 'string' ||
          typeof body !== 'string' ||
          !title.trim() ||
          !body.trim()) {
        return response.status(400).json({
          error: 'INVALID_MEMO'
        })
      }

      const { error } = await supabase
        .from('notes')
        .insert({
          id,
          owner_id: identity.userId,
          title,
          content: body
        })

      if (error) {
        return response.status(
          error.code === '23505' ? 409 : 500
        ).json({
          error: 'MEMO_CREATE_FAILED'
        })
      }

      return response.status(201).json({ id })
    }

    response.setHeader('Allow', 'GET, POST')

    return response.status(405).json({
      error: 'METHOD_NOT_ALLOWED'
    })

  } catch {
    return response.status(500).json({
      error: 'INTERNAL_SERVER_ERROR'
    })
  }
}
