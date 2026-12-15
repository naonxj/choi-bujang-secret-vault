import { createClient } from '@supabase/supabase-js'
import { verifyDevice } from '../src/device-verifier.mjs'
import { createLoginVerifier } from '../src/verify-login.mjs'
import { identifyResource, RESOURCES } from '../src/resources.mjs'
import { denyAccess } from '../src/access-control.mjs'
import { readFileSync } from 'node:fs'

const config = JSON.parse(
  readFileSync(
    new URL('../aleph.config.json', import.meta.url),
    'utf8'
  )
)

const notice = Object.freeze({
  resourceId: 'class_notice',
  title: '자료실 이용 안내',
  body: '본인에게 허용된 자료만 이용해 주세요.'
})

let verifyLogin

export default async function handler(request, response) {
  response.setHeader('Cache-Control', 'no-store')

  if (!request.headers.authorization) {
    return denyAccess(
      response, 401, 'AUTHENTICATION_REQUIRED', 'class_notice'
    )
  }

  const secretKey = process.env.SUPABASE_SECRET_KEY

  if (!secretKey) {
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
      return denyAccess(
        response, 401, 'INVALID_ACCESS_TOKEN', 'class_notice'
      )
    }

    const resource = identifyResource(
      'notices',
      (request.url ?? '').split('?')[0]
    )

    if (!resource ||
        resource.type !== RESOURCES.CLASS_NOTICE ||
        (request.url ?? '').includes('?')) {
      return denyAccess(
        response, 403, 'RESOURCE_ACCESS_DENIED', 'class_notice'
      )
    }

    if (request.method !== 'GET') {
      response.setHeader('Allow', 'GET')

      return denyAccess(
        response, 403, 'NOTICE_WRITE_FORBIDDEN', 'class_notice'
      )
    }

    const url = process.env.SUPABASE_URL

    if (!url) {
      return response.status(500).json({
        error: 'SERVER_CONFIGURATION_ERROR'
      })
    }

    const supabase = createClient(url, secretKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false
      }
    })

    const device = await verifyDevice({
      request,
      identity,
      supabase
    })

    if (device.registered !== true) {
      return denyAccess(
        response, 403, device.reason, 'class_notice'
      )
    }

    return response.status(200).json(notice)

  } catch {
    return response.status(500).json({
      error: 'INTERNAL_SERVER_ERROR'
    })
  }
}