import {
  createPublicKey,
  createHash,
  verify
} from 'node:crypto'

const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

const MAX_CLOCK_SKEW = 60000

function denied(reason) {
  return {
    registered: false,
    reason
  }
}

export async function verifyDevice({
  request,
  identity,
  supabase
}) {
  try {
    if (!identity ||
        identity.kind !== 'student' ||
        !UUID.test(identity.userId ?? '')) {
      return denied('INVALID_DEVICE_IDENTITY')
    }

    const headers = request.headers ?? {}

    const deviceId = headers['x-device-id']
    const nonce = headers['x-device-nonce']
    const timestamp = headers['x-device-timestamp']
    const signature = headers['x-device-signature']

    if (typeof deviceId !== 'string' ||
        !UUID.test(deviceId) ||
        typeof nonce !== 'string' ||
        !UUID.test(nonce) ||
        typeof timestamp !== 'string' ||
        !/^[0-9]{13}$/.test(timestamp) ||
        typeof signature !== 'string' ||
        !/^[A-Za-z0-9_-]{86}$/.test(signature)) {
      return denied('DEVICE_PROOF_REQUIRED')
    }

    const time = Number(timestamp)

    if (!Number.isSafeInteger(time) ||
        Math.abs(Date.now() - time) > MAX_CLOCK_SKEW) {
      return denied('DEVICE_PROOF_EXPIRED')
    }

    const { data, error } = await supabase
      .from('device_approvals')
      .select(
        'id, owner_id, public_key, status, expires_at'
      )
      .eq('id', deviceId)
      .eq('owner_id', identity.userId)
      .maybeSingle()

    if (error || !data) {
      return denied('DEVICE_NOT_REGISTERED')
    }

    if (data.status !== 'approved') {
      return denied('DEVICE_NOT_APPROVED')
    }

    const expiresAt = Date.parse(data.expires_at)

    if (!Number.isFinite(expiresAt) ||
        expiresAt <= Date.now()) {
      return denied('DEVICE_APPROVAL_EXPIRED')
    }

    const method = request.method

    if (!['GET', 'POST', 'PUT', 'DELETE'].includes(method)) {
      return denied('INVALID_DEVICE_METHOD')
    }

    const path = new URL(
      request.url ?? '',
      'https://internal.invalid'
    ).pathname

    const body =
      method === 'GET' ||
      method === 'DELETE' ||
      request.body == null
        ? ''
        : JSON.stringify(request.body)

    const bodyHash = createHash('sha256')
      .update(body, 'utf8')
      .digest('hex')

    const authorization = headers.authorization

    if (typeof authorization !== 'string') {
      return denied('AUTHENTICATION_REQUIRED')
    }

    const sessionHash = createHash('sha256')
      .update(authorization, 'utf8')
      .digest('hex')

    const message = JSON.stringify([
      'aleph-device-v1',
      deviceId,
      nonce,
      timestamp,
      method,
      path,
      bodyHash,
      sessionHash
    ])

    const publicKey = createPublicKey({
      key: data.public_key,
      format: 'jwk'
    })

    if (publicKey.asymmetricKeyType !== 'ec' ||
        data.public_key.crv !== 'P-256') {
      return denied('INVALID_DEVICE_PUBLIC_KEY')
    }

    const valid = verify(
      'sha256',
      Buffer.from(message, 'utf8'),
      {
        key: publicKey,
        dsaEncoding: 'ieee-p1363'
      },
      Buffer.from(signature, 'base64url')
    )

    if (!valid) {
      return denied('INVALID_DEVICE_SIGNATURE')
    }

    const { error: nonceError } = await supabase
      .from('device_request_nonces')
      .insert({
        device_id: deviceId,
        nonce
      })

    if (nonceError) {
      return denied(
        nonceError.code === '23505'
          ? 'DEVICE_REPLAY_DENIED'
          : 'DEVICE_VERIFICATION_FAILED'
      )
    }

    return {
      registered: true,
      reason: 'DEVICE_VERIFIED'
    }

  } catch {
    return denied('DEVICE_VERIFICATION_FAILED')
  }
}