let deviceKeys = null
let deviceId = null
let approvalStatus = 'unregistered'

const encoder = new TextEncoder()

export function clearDevice() {
  deviceKeys = null
  deviceId = null
  approvalStatus = 'unregistered'
}

export function getDeviceState() {
  return {
    id: deviceId,
    status: approvalStatus
  }
}

async function deviceRequest(session, data) {
  const response = await fetch('/api/device', {
    method: 'POST',
    cache: 'no-store',
    headers: {
      Authorization: 'Bearer ' + session.access_token,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(data)
  })

  const result = await response.json()

  if (!response.ok) {
    throw new Error(result.error || 'DEVICE_REQUEST_FAILED')
  }

  return result
}

export async function requestDeviceApproval(session) {
  if (!session?.access_token) {
    throw new Error('AUTHENTICATION_REQUIRED')
  }

  if (deviceId) {
    throw new Error('DEVICE_REQUEST_ALREADY_EXISTS')
  }

  if (!window.isSecureContext || !crypto.subtle) {
    throw new Error('SECURE_CONTEXT_REQUIRED')
  }

  const keys = await crypto.subtle.generateKey(
    {
      name: 'ECDSA',
      namedCurve: 'P-256'
    },
    false,
    ['sign', 'verify']
  )

  const jwk = await crypto.subtle.exportKey(
    'jwk',
    keys.publicKey
  )

  const publicKey = {
    kty: jwk.kty,
    crv: jwk.crv,
    x: jwk.x,
    y: jwk.y
  }

  const result = await deviceRequest(session, {
    action: 'request',
    publicKey
  })

  if (result.status !== 'pending' ||
      typeof result.id !== 'string') {
    throw new Error('INVALID_APPROVAL_RESPONSE')
  }

  deviceKeys = keys
  deviceId = result.id
  approvalStatus = 'pending'

  return getDeviceState()
}

export async function refreshDeviceApproval(session) {
  if (!deviceId || !deviceKeys) {
    return getDeviceState()
  }

  try {
    const result = await deviceRequest(session, {
      action: 'status',
      id: deviceId
    })

    if (result.id !== deviceId ||
        !['pending', 'approved', 'revoked', 'expired']
          .includes(result.status)) {
      throw new Error('INVALID_APPROVAL_RESPONSE')
    }

    approvalStatus = result.status

    return getDeviceState()

  } catch (error) {
    approvalStatus = 'unknown'
    throw error
  }
}

async function sha256(value) {
  const digest = await crypto.subtle.digest(
    'SHA-256',
    encoder.encode(value)
  )

  return Array.from(new Uint8Array(digest))
    .map(byte => byte.toString(16).padStart(2, '0'))
    .join('')
}

function toBase64Url(buffer) {
  return btoa(
    String.fromCharCode(...new Uint8Array(buffer))
  )
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '')
}

export async function createDeviceHeaders(
  session,
  method,
  path,
  body = null
) {
  if (!deviceKeys ||
      !deviceId ||
      approvalStatus !== 'approved') {
    throw new Error('DEVICE_NOT_APPROVED')
  }

  if (!session?.access_token) {
    throw new Error('AUTHENTICATION_REQUIRED')
  }

  const keys = deviceKeys
  const id = deviceId

  const url = new URL(path, window.location.origin)

  if (url.origin !== window.location.origin ||
      url.search ||
      url.hash) {
    throw new Error('INVALID_DEVICE_PATH')
  }

  const nonce = crypto.randomUUID()
  const timestamp = String(Date.now())
  const authorization = 'Bearer ' + session.access_token

  const bodyHash = await sha256(
    method === 'GET' ||
    method === 'DELETE' ||
    body == null
      ? ''
      : JSON.stringify(body)
  )

  const sessionHash = await sha256(authorization)

  const message = JSON.stringify([
    'aleph-device-v1',
    id,
    nonce,
    timestamp,
    method,
    url.pathname,
    bodyHash,
    sessionHash
  ])

  const signature = await crypto.subtle.sign(
    {
      name: 'ECDSA',
      hash: 'SHA-256'
    },
    keys.privateKey,
    encoder.encode(message)
  )

  if (deviceKeys !== keys ||
      deviceId !== id ||
      approvalStatus !== 'approved') {
    throw new Error('DEVICE_STATE_CHANGED')
  }

  return {
    Authorization: authorization,
    'Content-Type': 'application/json',
    'X-Device-Id': id,
    'X-Device-Nonce': nonce,
    'X-Device-Timestamp': timestamp,
    'X-Device-Signature': toBase64Url(signature)
  }
}