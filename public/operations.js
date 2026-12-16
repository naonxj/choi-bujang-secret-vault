const $ = selector => document.querySelector(selector)

const refresh = $('#refresh-results')
const status = $('#connection-status')

const labels = {
  passed: '통과',
  failed: '실패',
  unexecuted: '미실행',
  unknown: '확인 불가',
  not_received: '결과 미수신',
  verified: '검증 완료',
  approved: '승인',
  revoked: '회수',
  pending: '승인 대기',
  expired: '만료'
}

const label = value =>
  labels[value] ?? '미확인'

function setText(id, value) {
  const element = document.getElementById(id)

  if (element) {
    element.textContent = String(value ?? '-')
  }
}

function formatTime(value) {
  if (!value) return '-'

  const date = new Date(value)

  if (!Number.isFinite(date.getTime())) {
    return '-'
  }

  return date.toLocaleString('ko-KR', {
    timeZone: 'Asia/Seoul'
  })
}

function renderRows(rows) {
  const tbody = $('#verification-rows')

  tbody.replaceChildren()

  for (const row of rows) {
    const tr = document.createElement('tr')

    const values = [
      row.stage + '단계',
      row.testId + ' · ' + row.name,
      row.requestType,
      row.expected?.length
        ? row.expected.join(' / ')
        : '운영 계약 확인 필요',
      row.actual ?? '미실행',
      row.requestId ?? '-',
      formatTime(row.checkedAt),
      label(row.status)
    ]

    for (const value of values) {
      const td = document.createElement('td')

      td.textContent = String(value)

      tr.append(td)
    }

    tbody.append(tr)
  }
}

function renderSummary(data) {
  if (
    data.schema !== 'byteback.operations.v1' ||
    !Array.isArray(data.decision?.ruleIds) ||
    !Array.isArray(data.selfChecks?.rows) ||
    !data.official ||
    !data.detection ||
    !data.revocation ||
    !data.recovery
  ) {
    throw new Error('INVALID_OPERATIONS_RESPONSE')
  }

  setText(
    'decision-summary',
    data.decision.ruleIds.length + '개 규칙'
  )

  $('#decision-summary').nextElementSibling.textContent =
    data.decision.ruleIds.join(' · ') +
    ' | 운영 판정: ' +
    label(data.decision.runtimeStatus)

  setText(
    'detection-summary',
    label(data.detection.runtimeStatus)
  )

  $('#detection-summary').nextElementSibling.textContent =
    data.detection.ruleId +
    ' | ' +
    data.detection.windowSeconds / 60 +
    '분간 ' +
    data.detection.threshold +
    '건 초과 시 회수 제안'

  setText(
    'revocation-summary',
    label(data.revocation.engineStatus)
  )

  $('#revocation-summary').nextElementSibling.textContent =
    '학생 기기: ' +
    label(data.revocation.studentDeviceStatus) +
    ' | 운영 엔진: ' +
    label(data.revocation.engineStatus)

  setText(
    'restore-summary',
    label(data.recovery.restoreStatus)
  )

  setText(
    'backup-version',
    '복구 버전: ' +
    (data.recovery.version ?? '미확인') +
    ' | 무결성: ' +
    label(data.recovery.integrityStatus)
  )

  setText('official-passed', data.official.passed)
  setText('official-failed', data.official.failed)
  setText('official-unknown', data.official.unknown)

  setText(
    'official-status',
    '공식 심판 상태: ' +
    label(data.official.status) +
    ' | 전체 ' +
    data.official.total +
    '종'
  )

  setText(
    'evidence-summary',
    data.checkedDeployment
      ? '실측 기록 기준: ' +
        data.checkedDeployment.step +
        '단계 | ' +
        data.checkedDeployment.commit.slice(0, 12) +
        ' | 요약 생성: ' +
        formatTime(data.evidenceGeneratedAt)
      : '실측 기록 미확인'
  )

  const decisionFixture = data.decision.fixture
  const detectionFixture = data.detection.fixture

  setText(
    'fixture-summary',
    '로컬 가상 시험 (운영 판정 아님) | 판정기: ' +
    (decisionFixture
      ? decisionFixture.passed + '/' + decisionFixture.total
      : '미확인') +
    ' | 탐지기: ' +
    (detectionFixture
      ? detectionFixture.passed + '/' + detectionFixture.total
      : '미확인')
  )

  renderRows(data.selfChecks.rows)

  status.textContent =
    '서버 응답 수신 · 자체 시험 ' +
    data.selfChecks.total +
    '개 | 통과 ' +
    data.selfChecks.passed +
    ' | 실패 ' +
    data.selfChecks.failed +
    ' | 미실행 ' +
    data.selfChecks.unexecuted +
    ' | 확인 불가 ' +
    data.selfChecks.unknown
}

function clearResults() {
  setText('evidence-summary', '실측 기록 미확인')
  setText('fixture-summary', '로컬 가상 시험 미확인')
  for (const id of [
    'decision-summary',
    'detection-summary',
    'revocation-summary',
    'restore-summary',
    'backup-version',
    'official-status'
  ]) {
    setText(id, '미확인')
  }

  for (const id of [
    'decision-summary',
    'detection-summary',
    'revocation-summary',
    'restore-summary'
  ]) {
    document.getElementById(id)
      .nextElementSibling.textContent = '서버 응답 확인 전'
  }

  for (const id of [
    'official-passed',
    'official-failed',
    'official-unknown'
  ]) {
    setText(id, '-')
  }

  const tbody = $('#verification-rows')
  const tr = document.createElement('tr')
  const td = document.createElement('td')

  td.colSpan = 8
  td.textContent = '현재 확인 가능한 결과가 없습니다.'

  tr.append(td)
  tbody.replaceChildren(tr)
}

async function refreshResults() {
  refresh.disabled = true

  clearResults()

  status.textContent = '서버 결과 확인 중'

  setText('deployment-summary', '배포 정보 확인 중')

  try {
    const response = await fetch('/api/operations', {
      cache: 'no-store',
      signal: AbortSignal.timeout(10000)
    })

    if (!response.ok) {
      throw new Error('OPERATIONS_UNAVAILABLE')
    }

    const data = await response.json()

    renderSummary(data)

  } catch {
    clearResults()

    status.textContent =
      '서버 결과 조회 실패 · 보안 통과 여부 미확인'
  }

  try {
    const response = await fetch('/aleph.json', {
      cache: 'no-store',
      signal: AbortSignal.timeout(5000)
    })

    if (!response.ok) {
      throw new Error('DEPLOYMENT_UNAVAILABLE')
    }

    const data = await response.json()

    if (
      !Number.isInteger(data.step) ||
      typeof data.commit !== 'string' ||
      !/^[a-f0-9]{40,64}$/.test(data.commit)
    ) {
      throw new Error('INVALID_DEPLOYMENT_INFO')
    }

    setText(
      'deployment-summary',
      '배포 단계: ' +
      data.step +
      ' | 커밋: ' +
      data.commit.slice(0, 12)
    )

  } catch {
    setText(
      'deployment-summary',
      '배포 정보 미확인'
    )
  } finally {
    refresh.disabled = false
  }
}

refresh.addEventListener('click', refreshResults)

void refreshResults()