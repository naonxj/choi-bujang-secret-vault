import { verifyDevice } from '../../src/device-verifier.mjs'
import { identifyResource, RESOURCES } from '../../src/resources.mjs'
import { denyAccess } from '../../src/access-control.mjs'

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

    const rawPath = (request.url ?? '').split('?')[0]

    const resource = identifyResource('notes', rawPath)

    if (!resource ||
        resource.type !== RESOURCES.MEMO ||
        resource.id !== id) {
      return denyAccess(
        response, 403, 'RESOURCE_ACCESS_DENIED', 'memo'
      )
    }

    // Vercel 동적 경로의 id 매개변수만 허용합니다.
    const requestUrl = new URL(
      request.url ?? '',
      'https://internal.invalid'
    )

    const params = requestUrl.searchParams
    const queryKeys = [...params.keys()]
    const routeIds = params.getAll('id')

    if (
      queryKeys.some(key => key !== 'id') ||
      routeIds.length > 1 ||
      (routeIds.length === 1 && routeIds[0] !== id) ||
      Object.keys(request.query ?? {}).some(key => key !== 'id')
    ) {
      return denyAccess(
        response, 403, 'QUERY_NOT_ALLOWED', 'memo'
      )
    }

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

    // 11단계: 서버에서 기기 승인 및 요청 서명을 검증한다.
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
        return denyAccess(response, 404, 'MEMO_NOT_FOUND', 'memo')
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
        return denyAccess(response, 403, 'OWNER_OVERRIDE_FORBIDDEN', 'memo')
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
        return denyAccess(response, 404, 'MEMO_NOT_FOUND', 'memo')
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
        return denyAccess(response, 404, 'MEMO_NOT_FOUND', 'memo')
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
