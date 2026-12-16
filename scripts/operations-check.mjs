import {
  readFileSync,
  writeFileSync,
  mkdirSync
} from 'node:fs'

import { createOperationsSummary } from '../src/operations-summary.mjs'

const config = JSON.parse(
  readFileSync('aleph.config.json', 'utf8')
)

const base = new URL(config.publicAppUrl)

if (
  base.protocol !== 'https:' ||
  base.username ||
  base.password ||
  base.search ||
  base.hash ||
  base.pathname !== '/'
) {
  throw new Error('INVALID_APP_URL')
}

const summary = createOperationsSummary()

summary.selfChecks.rows.push({
  testId: 'OPS-26',
  stage: 8,
  name: '비인증 강사 자료 접근',
  requestType: '금지',
  method: 'GET',
  path: '/api/instructor/:id',
  expected: [401, 403],
  actual: null,
  requestId: null,
  checkedAt: null,
  source: null,
  status: 'unexecuted'
})

const rows = summary.selfChecks.rows

const cases = [
  ['OPS-01', '/data.json', 'GET', null, {}, 'static'],
  ['OPS-02', '/api/memos', 'GET', null, {}, 'denial'],
  ['OPS-03', '/api/memos', 'GET', null,
    { Authorization: 'Bearer invalid-token' }, 'denial'],
  ['OPS-26', '/api/instructor/demo', 'GET', null, {}, 'denial'],
  ['OPS-18', '/api/restore', 'POST', {}, {}, 'denial'],
  ['OPS-20', '/manifest.webmanifest', 'GET', null, {}, 'manifest'],
  ['OPS-21', '/api/device', 'POST',
    { action: 'request' }, {}, 'denial']
]

function safeRequestId(response) {
  const id =
    response.headers.get('x-vercel-id') ||
    response.headers.get('x-request-id') ||
    response.headers.get('sb-request-id')

  return typeof id === 'string' &&
    /^[A-Za-z0-9:._-]{1,200}$/.test(id)
      ? id
      : null
}

async function check(testId, path, method, body, headers, mode) {
  const row = rows.find(item => item.testId === testId)

  if (!row) {
    throw new Error('UNKNOWN_TEST_ID')
  }

  try {
    const options = {
      method,
      headers: { ...headers },
      redirect: 'error',
      cache: 'no-store',
      signal: AbortSignal.timeout(10000)
    }

    if (body !== null) {
      options.headers['Content-Type'] = 'application/json'
      options.body = JSON.stringify(body)
    }

    const response = await fetch(
      new URL(path, base),
      options
    )

    row.actual = 'HTTP ' + response.status
    row.requestId = safeRequestId(response)
    row.checkedAt = new Date().toISOString()
    row.source = 'live_api'

    let verified = row.expected.includes(response.status)

    if (mode === 'denial') {
      const data = await response.json().catch(() => null)

      verified = verified &&
        data !== null &&
        typeof data.error === 'string' &&
        Object.keys(data).length === 1

      row.actual += verified
        ? ' / 자료 없는 거부 응답 확인'
        : ' / 거부 조건 불충족'
    }

    if (mode === 'manifest') {
      const data = await response.json().catch(() => null)

      verified = verified &&
        data?.display === 'standalone' &&
        data?.start_url === '/' &&
        Array.isArray(data?.icons) &&
        data.icons.some(icon => icon.sizes === '192x192') &&
        data.icons.some(icon => icon.sizes === '512x512')

      row.actual += verified
        ? ' / manifest 형식 확인'
        : ' / manifest 조건 불충족'
    }

    row.status = verified ? 'passed' : 'failed'

  } catch {
    row.actual = '응답 확인 불가'
    row.requestId = null
    row.checkedAt = new Date().toISOString()
    row.source = 'live_api'
    row.status = 'unknown'
  }
}

// 실제 배포 버전을 시험 전후에 확인합니다.
async function deployment() {
  const response = await fetch(
    new URL('/aleph.json', base),
    {
      cache: 'no-store',
      redirect: 'error',
      signal: AbortSignal.timeout(10000)
    }
  )

  if (!response.ok) {
    throw new Error('DEPLOYMENT_UNAVAILABLE')
  }

  const data = await response.json()

  if (
    !Number.isInteger(data.step) ||
    !/^[a-f0-9]{40,64}$/.test(data.commit ?? '')
  ) {
    throw new Error('INVALID_DEPLOYMENT_IDENTITY')
  }

  return {
    step: data.step,
    commit: data.commit
  }
}

const before = await deployment()

for (const testCase of cases) {
  await check(...testCase)
}

// 시험 도중 배포가 변경되었으면 결과 저장을 중단합니다.
const after = await deployment()

if (
  before.commit !== after.commit ||
  before.step !== after.step
) {
  throw new Error('DEPLOYMENT_CHANGED_DURING_TEST')
}

const result = {
  schema: 'byteback.operations-check.v1',
  source: 'student_self_check',
  deployment: after,
  generatedAt: new Date().toISOString(),
  total: rows.length,
  passed: rows.filter(r => r.status === 'passed').length,
  failed: rows.filter(r => r.status === 'failed').length,
  unexecuted: rows.filter(r => r.status === 'unexecuted').length,
  unknown: rows.filter(r => r.status === 'unknown').length,
  rows
}

mkdirSync('artifacts', { recursive: true })

writeFileSync(
  'artifacts/operations-check.json',
  JSON.stringify(result, null, 2) + '\n',
  'utf8'
)

console.table(rows.map(row => ({
  ID: row.testId,
  Stage: row.stage,
  Expected: row.expected.join('/'),
  Actual: row.actual ?? '-',
  Status: row.status
})))

console.log(JSON.stringify({
  deployment: result.deployment,
  total: result.total,
  passed: result.passed,
  failed: result.failed,
  unexecuted: result.unexecuted,
  unknown: result.unknown
}, null, 2))