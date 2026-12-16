import {
  readFileSync,
  writeFileSync
} from 'node:fs'

import {
  TEST_CASES,
  summarizeRows
} from '../src/operations-summary.mjs'

const checks = JSON.parse(
  readFileSync('artifacts/operations-check.json', 'utf8')
)

const evidence = JSON.parse(
  readFileSync('artifacts/operations-evidence.json', 'utf8')
)

if (
  checks.schema !== 'byteback.operations-check.v1' ||
  evidence.schema !== 'byteback.evidence.v1' ||
  !Array.isArray(checks.rows)
) {
  throw new Error('INVALID_EVIDENCE_SCHEMA')
}

const commit = checks.deployment?.commit

if (!/^[a-f0-9]{40,64}$/.test(commit ?? '')) {
  throw new Error('INVALID_EVIDENCE_COMMIT')
}

const catalog = [
  ...TEST_CASES,
  {
    testId: 'OPS-26',
    stage: 8,
    name: '비인증 강사 자료 접근',
    requestType: '금지',
    method: 'GET',
    path: '/api/instructor/:id',
    expected: [401, 403]
  }
]

function safeTime(value) {
  return Number.isFinite(Date.parse(value))
    ? new Date(value).toISOString()
    : null
}

function maskRequestId(value) {
  if (
    typeof value !== 'string' ||
    !/^[A-Za-z0-9:._-]{1,200}$/.test(value)
  ) {
    return null
  }

  if (value.length < 16) return '[masked]'

  return value.slice(0, 8) +
    '...' +
    value.slice(-8)
}

function safeActual(value) {
  if (value === '응답 확인 불가') {
    return value
  }

  if (typeof value !== 'string') {
    return null
  }

  const match = value.match(/^HTTP ([1-5][0-9]{2})/)

  if (!match) return null

  const allowedDetails = [
    '자료 없는 거부 응답 확인',
    '거부 조건 불충족',
    'manifest 형식 확인',
    'manifest 조건 불충족',
    'DEVICE_PROOF_REQUIRED',
    'DEVICE_REPLAY_DENIED',
    'NOTES_CONFIRMED'
  ]

  const detail = allowedDetails.find(
    item => value === `HTTP ${match[1]} / ${item}`
  )

  return `HTTP ${match[1]}` +
    (detail ? ` / ${detail}` : '')
}

const rows = catalog.map(test => {
  const original = checks.rows.find(
    row => row.testId === test.testId
  )

  const pending = {
    ...test,
    actual: null,
    requestId: null,
    checkedAt: null,
    source: null,
    status: 'unexecuted'
  }

  if (!original ||
      original.status === 'unexecuted') {
    return pending
  }

  const actual = safeActual(original.actual)
  const checkedAt = safeTime(original.checkedAt)

  const source = [
    'live_api',
    'manual_api_observation'
  ].includes(original.source)
    ? original.source
    : null

  const status = [
    'passed',
    'failed',
    'unknown'
  ].includes(original.status)
    ? original.status
    : 'unknown'

  const requestId = maskRequestId(
    original.requestId
  )

  return {
    ...pending,
    actual,
    checkedAt,
    source,
    requestId,

    status:
      actual && checkedAt && source && requestId
        ? status
        : 'unknown'
  }
})

function safeFixture(value) {
  if (!value ||
      !Number.isInteger(value.total) ||
      !Number.isInteger(value.passed) ||
      !Number.isInteger(value.failed) ||
      value.total < 0 ||
      value.passed < 0 ||
      value.failed < 0 ||
      value.passed + value.failed !== value.total) {
    return null
  }

  return {
    source: 'local_fixture',
    total: value.total,
    passed: value.passed,
    failed: value.failed,
    checkedAt: safeTime(value.checkedAt)
  }
}

const recoveryVerified =
  evidence.recovery?.restoreStatus === 'verified' &&
  evidence.recovery?.integrityStatus === 'verified' &&
  evidence.recovery?.version === 'step9-safe-policy' &&
  evidence.recovery?.sourceCommit ===
    '8c74215c6536049668727bdf46b35eb0788e7889' &&
  safeTime(evidence.recovery?.checkedAt) !== null

const output = {
  schema: 'byteback.public-evidence.v1',

  generatedAt: new Date().toISOString(),

  checkedDeployment: {
    step: checks.deployment.step,
    commit
  },

  decisionFixture: safeFixture(
    evidence.decision?.fixture
  ),

  detectionFixture: safeFixture(
    evidence.detection?.fixture
  ),

  recovery: {
    source: 'historical_local_restore_audit',

    version: recoveryVerified
      ? 'step9-safe-policy'
      : null,

    sourceCommit: recoveryVerified
      ? evidence.recovery.sourceCommit
      : null,

    checkedAt: recoveryVerified
      ? safeTime(evidence.recovery.checkedAt)
      : null,

    integrityStatus: recoveryVerified
      ? 'verified'
      : 'unknown',

    restoreStatus: recoveryVerified
      ? 'verified'
      : 'unknown'
  },

  selfChecks: {
    ...summarizeRows(rows),
    rows
  }
}

writeFileSync(
  'src/operations-evidence.json',
  JSON.stringify(output, null, 2) + '\n',
  'utf8'
)

console.log(JSON.stringify({
  checkedDeployment: output.checkedDeployment,
  total: output.selfChecks.total,
  passed: output.selfChecks.passed,
  failed: output.selfChecks.failed,
  unexecuted: output.selfChecks.unexecuted,
  unknown: output.selfChecks.unknown
}, null, 2))

console.log('Sanitized evidence exported.')