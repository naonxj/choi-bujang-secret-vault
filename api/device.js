import { createClient } from '@supabase/supabase-js'
import { createLoginVerifier } from '../src/verify-login.mjs'
import { readFileSync } from 'node:fs'
import { createPublicKey } from 'node:crypto'

const config = JSON.parse(
  readFileSync(
    new URL('../aleph.config.json', import.meta.url),
    'utf8'
  )
)

const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

let verifyLogin

function validatePublicKey(key) {
  if (!key ||
      typeof key !== 'object' ||
      Array.isArray(key)) {
    return null
  }

  const allowed = ['kty', 'crv', 'x', 'y']

  if (Object.keys(key).length !== 4 ||
      Object.keys(key).some(k => !allowed.includes(k))) {
    return null
  }

  if (key.kty !== 'EC' ||
      key.crv !== 'P-256' ||
      typeof key.x !== 'string' ||
      typeof key.y !== 'string' ||
      !/^[A-Za-z0-9_-]{43}$/.test(key.x) ||
      !/^[A-Za-z0-9_-]{43}$/.test(key.y)) {
    return null
  }

  try {
    const publicKey = {
      kty: 'EC',
      crv: 'P-256',
      x: key.x,
      y: key.y
    }

    createPublicKey({
      key: publicKey,
      format: 'jwk'
    })

    return publicKey
  } catch {
    return null
  }
}

export default async function handler(request, response) {
  response.setHeader('Cache-Control', 'no-store')

  if (request.method !== 'POST') {
    response.setHeader('Allow', 'POST')

    return response.status(405).json({
      error: 'METHOD_NOT_ALLOWED'
    })
  }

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

    if (identity.kind !== 'student') {
      return response.status(403).json({
        error: 'DEVICE_ENROLLMENT_FORBIDDEN'
      })
    }

    const body = request.body ?? {}

    if (typeof body !== 'object' ||
        Array.isArray(body)) {
      return response.status(400).json({
        error: 'INVALID_REQUEST'
      })
    }

    const supabase = createClient(url, secretKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false
      }
    })

    if (body.action === 'request') {
      if (Object.keys(body).some(
        key => !['action', 'publicKey'].includes(key)
      )) {
        return response.status(400).json({
          error: 'INVALID_REQUEST_FIELDS'
        })
      }

      const publicKey = validatePublicKey(body.publicKey)

      if (!publicKey) {
        return response.status(400).json({
          error: 'INVALID_PUBLIC_KEY'
        })
      }

      const { data, error } = await supabase
        .from('device_approvals')
        .insert({
          owner_id: identity.userId,
          public_key: publicKey
        })
        .select('id, status, expires_at')
        .single()

      if (error || !data) {
        return response.status(500).json({
          error: 'DEVICE_REQUEST_FAILED'
        })
      }

      return response.status(201).json({
        id: data.id,
        status: data.status,
        expiresAt: data.expires_at
      })
    }

    if (body.action === 'status') {
      if (Object.keys(body).some(
        key => !['action', 'id'].includes(key)
      ) ||
          typeof body.id !== 'string' ||
          !UUID.test(body.id)) {
        return response.status(400).json({
          error: 'INVALID_DEVICE_ID'
        })
      }

      const { data, error } = await supabase
        .from('device_approvals')
        .select('id, status, expires_at')
        .eq('id', body.id)
        .eq('owner_id', identity.userId)
        .maybeSingle()

      if (error) {
        return response.status(500).json({
          error: 'DEVICE_STATUS_FAILED'
        })
      }

      if (!data) {
        return response.status(404).json({
          error: 'DEVICE_NOT_FOUND'
        })
      }

      const expiry = Date.parse(data.expires_at)

      const expired =
        !Number.isFinite(expiry) ||
        expiry <= Date.now()

      return response.status(200).json({
        id: data.id,
        status: expired ? 'expired' : data.status,
        expiresAt: data.expires_at
      })
    }

    return response.status(400).json({
      error: 'INVALID_ACTION'
    })

  } catch {
    return response.status(500).json({
      error: 'INTERNAL_SERVER_ERROR'
    })
  }
}