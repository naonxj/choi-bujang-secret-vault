import {
  readFileSync,
  writeFileSync
} from 'node:fs'

import { createInterface } from 'node:readline/promises'

const path = 'artifacts/operations-check.json'

const result = JSON.parse(
  readFileSync(path, 'utf8')
)

const allowed = {
  'OPS-22': {
    status: 403,
    reason: 'DEVICE_PROOF_REQUIRED'
  },
  'OPS-23': {
    status: 200,
    reason: 'NOTES_CONFIRMED'
  },
  'OPS-24': {
    status: 403,
    reason: 'DEVICE_REPLAY_DENIED'
  }
}

const rl = createInterface({
  input: process.stdin,
  output: process.stdout
})

try {
  const testId = (
    await rl.question('Test ID: ')
  ).trim()

  if (!Object.hasOwn(allowed, testId)) {
    throw new Error('UNSUPPORTED_TEST_ID')
  }

  const row = result.rows.find(
    item => item.testId === testId
  )

  if (!row) {
    throw new Error('TEST_NOT_FOUND')
  }

  const status = Number(
    await rl.question('Actual HTTP status: ')
  )

  if (!Number.isInteger(status) ||
      status < 100 ||
      status > 599) {
    throw new Error('INVALID_HTTP_STATUS')
  }

  const reason = (
    await rl.question('Observed reason code: ')
  ).trim()

  if (!/^[A-Z][A-Z0-9_]{1,63}$/.test(reason)) {
    throw new Error('INVALID_REASON_CODE')
  }

  const requestId = (
    await rl.question('Response x-vercel-id: ')
  ).trim()

  if (!/^[A-Za-z0-9:._-]{1,200}$/.test(requestId)) {
    throw new Error('INVALID_REQUEST_ID')
  }

  const date = (
    await rl.question('Response date: ')
  ).trim()

  if (!Number.isFinite(Date.parse(date))) {
    throw new Error('INVALID_RESPONSE_DATE')
  }

  const confirmed = (
    await rl.question(
      'Expected response content verified? (y/n): '
    )
  ).trim().toLowerCase()

  const expected = allowed[testId]

  row.actual = `HTTP ${status} / ${reason}`
  row.requestId = requestId
  row.checkedAt = new Date(date).toISOString()
  row.source = 'manual_api_observation'

  row.status =
    status === expected.status &&
    reason === expected.reason &&
    confirmed === 'y'
      ? 'passed'
      : 'failed'

  for (const key of [
    'passed',
    'failed',
    'unexecuted',
    'unknown'
  ]) {
    result[key] = result.rows.filter(
      item => item.status === key
    ).length
  }

  result.updatedAt = new Date().toISOString()

  writeFileSync(
    path,
    JSON.stringify(result, null, 2) + '\n',
    'utf8'
  )

  console.log(JSON.stringify({
    testId,
    actual: row.actual,
    status: row.status,
    total: result.total,
    passed: result.passed,
    failed: result.failed,
    unexecuted: result.unexecuted
  }, null, 2))

} finally {
  rl.close()
}