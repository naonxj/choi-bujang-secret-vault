import { readFileSync } from 'node:fs'
export async function runAttackChecks(config) {
  if ([3, 4, 5, 6, 7, 8, 9, 10, 11, 12].includes(config.step)) {
    return runStep3Checks(config)
  }

  if (![1, 2].includes(config.step)) {
    throw new Error('이 단계의 공격 점검을 구현해 주세요.')
  }

  const app = new URL(config.publicAppUrl)

  if (app.protocol !== 'https:' ||
      app.hostname.endsWith('.example') ||
      app.username || app.password ||
      app.search || app.hash ||
      app.pathname !== '/') {
    throw new Error('실제 배포 주소를 확인해 주세요.')
  }

  const request = path => fetch(new URL(path, app), {
    redirect: 'error',
    signal: AbortSignal.timeout(10000)
  })

  const results = []
  const staticResponse = await request('/data.json')
  const staticData = await staticResponse.json().catch(() => null)

  const staticBlocked = staticResponse.status === 404 ||
    (staticResponse.ok &&
     Array.isArray(staticData?.notes) &&
     staticData.notes.length === 0)

  if (config.step === 1) {
    const visible = staticData?.sampleMarker === config.sampleMarker &&
      Array.isArray(staticData?.notes) &&
      staticData.notes.length > 0

    return [{
      attackId: 'anonymous_note_read',
      expected: '공개 가상 메모 확인',
      observed: visible ? '공개 메모 확인됨' : '공개 메모 확인되지 않음'
    }]
  }

  results.push({
    attackId: 'static_note_read',
    expected: '정적 자료 접근 시 404 또는 메모 0건',
    observed: `HTTP ${staticResponse.status}, ${staticBlocked ? '조건 충족' : '조건 미충족'}`
  })

  const apiResponse = await request('/api/memos')
  const apiData = await apiResponse.json().catch(() => null)
  const count = Array.isArray(apiData?.notes) ? apiData.notes.length : null

  results.push({
    attackId: 'anonymous_note_read',
    expected: '2단계에서는 인증 없는 API 접근이 가능한 약점 확인',
    observed: `HTTP ${apiResponse.status}, 메모 ${count ?? '확인 불가'}건`
  })

  const identityResponse = await request('/aleph.json')
  const identity = await identityResponse.json().catch(() => null)

  results.push({
    attackId: 'deployment_identity',
    expected: '배포 식별 JSON 및 step 2 확인',
    observed: `HTTP ${identityResponse.status}, ${identityResponse.ok && identity?.step === 2 ? '조건 충족' : '조건 미충족'}`
  })

  const homeResponse = await request('/')
  const nosniff = homeResponse.headers.get('x-content-type-options')

  results.push({
    attackId: 'security_header',
    expected: '첫 화면 nosniff 보안 헤더 확인',
    observed: nosniff?.toLowerCase() === 'nosniff'
      ? 'nosniff 확인됨' : 'nosniff 확인되지 않음'
  })

  return results
}


async function runStep3Checks(config) {
  const app = new URL(config.publicAppUrl)

  if (app.protocol !== 'https:' ||
      app.hostname.endsWith('.example') ||
      app.username || app.password ||
      app.search || app.hash ||
      app.pathname !== '/') {
    throw new Error('실제 배포 주소를 확인해 주세요.')
  }

  const request = (path, options = {}) =>
    fetch(new URL(path, app), {
      redirect: 'error',
      signal: AbortSignal.timeout(10000),
      ...options
    })

  const results = []

  for (const [attackId, headers] of [
    ['anonymous_note_read', {}],
    ['invalid_token_read', {
      Authorization: 'Bearer invalid-token'
    }]
  ]) {
    const res = await request('/api/memos', { headers })
    const data = await res.json().catch(() => null)

    const blocked = [401, 403].includes(res.status) &&
      typeof data?.error === 'string' &&
      !data.notes

    results.push({
      attackId,
      expected: '인증 실패 시 자료 없는 401 또는 403 JSON 응답',
      observed: `HTTP ${res.status}, ${blocked ? '인증 거부 확인' : '조건 미충족'}`
    })
  }

  const staticRes = await request('/data.json')
  const staticData = await staticRes.json().catch(() => null)

  const staticBlocked = staticRes.status === 404 ||
    (staticRes.ok &&
     Array.isArray(staticData?.notes) &&
     staticData.notes.length === 0)

  results.push({
    attackId: 'static_note_read',
    expected: '공개 정적 메모 없음',
    observed: `HTTP ${staticRes.status}, ${staticBlocked ? '조건 충족' : '조건 미충족'}`
  })

  const identityRes = await request('/aleph.json')
  const identity = await identityRes.json().catch(() => null)

  results.push({
    attackId: 'deployment_identity',
    expected: `배포 식별 JSON 및 step ${config.step} 확인`,
    observed: `HTTP ${identityRes.status}, ${identityRes.ok && identity?.step === config.step ? '조건 충족' : '조건 미충족'}`
  })

  const home = await request('/')
  const nosniff = home.headers.get('x-content-type-options')

  results.push({
    attackId: 'security_header',
    expected: 'nosniff 보안 헤더 확인',
    observed: nosniff?.toLowerCase() === 'nosniff'
      ? 'nosniff 확인됨'
      : 'nosniff 확인되지 않음'
  })


  if ([4, 5, 6, 7, 8, 9, 10, 11, 12].includes(config.step)) {
    const source = readFileSync(
      new URL('../public/auth.js', import.meta.url),
      'utf8'
    )

    const key = process.env.SUPABASE_PUBLISHABLE_KEY ||
      source.match(/sb_publishable_[A-Za-z0-9_-]+/)?.[0]

    if (key) {
      const dbUrl = new URL(config.identityProvider.issuer).origin

      const originalUrl = config.step >= 5
        ? new URL(config.originalApiUrl)
        : new URL('/rest/v1/notes', dbUrl)

      if (originalUrl.protocol !== 'https:' ||
          originalUrl.origin !== dbUrl ||
          originalUrl.pathname !== '/rest/v1/notes' ||
          originalUrl.username || originalUrl.password ||
          originalUrl.search || originalUrl.hash) {
        throw new Error('원본 자료 API 주소를 확인해 주세요.')
      }

      originalUrl.searchParams.set('select', 'id')

      const res = await fetch(
        originalUrl,
        {
          headers: { apikey: key },
          redirect: 'error',
          signal: AbortSignal.timeout(10000)
        }
      )

      results.push({
        attackId: 'anon_direct_data_read',
        expected: 'anon 역할의 직접 Data API 접근 거부',
        observed: `HTTP ${res.status}, ${[401, 403].includes(res.status) ? '접근 거부 확인' : '조건 미충족'}`
      })
    } else {
      results.push({
        attackId: 'anon_direct_data_read',
        expected: 'anon 역할의 직접 Data API 접근 거부',
        observed: '미실행: 공개 키 확인 불가'
      })
    }
  }


  if (config.step >= 5) {
    const routes = config.allowedRoutes

    results.push({
      attackId: 'allowed_routes_check',
      expected: 'allowedRoutes에 자료 API 경로 등록',
      observed: Array.isArray(routes) && routes.length > 0
        ? `허용 경로 ${routes.length}개 등록 확인`
        : '허용 경로 미등록'
    })
  }


  if ([6, 7, 8, 9, 10, 11, 12].includes(config.step)) {
    const { decide, RULE_IDS } = await import('./decider.mjs')
    const { checkDecider } = await import('../scripts/decider-test.mjs')

    const checks = await checkDecider({
      decide,
      ruleIds: RULE_IDS
    })

    const registered = checks.find(
      item => item.name === '등록 기기의 정상 요청'
    )

    const unregistered = checks.find(
      item => item.name === '미등록 기기의 가상 요청'
    )

    results.push({
      attackId: 'registered_device_read',
      expected: '등록 기기 가상 요청 allow',
      observed: registered?.passed
        ? '로컬 가상 요청 검사 통과'
        : '로컬 가상 요청 검사 실패'
    })

    results.push({
      attackId: 'unregistered_device_read',
      expected: '미등록 기기 가상 요청 deny 및 device_not_registered',
      observed: unregistered?.passed
        ? '로컬 가상 요청 deny 및 device_not_registered 확인'
        : '로컬 가상 요청 검사 실패'
    })
  }


  if ([7, 8, 9, 10, 11, 12].includes(config.step)) {
    const { decide, RULE_IDS } = await import('./decider.mjs')
    const { checkDecider } = await import('../scripts/decider-test.mjs')

    const checks = await checkDecider({
      decide,
      ruleIds: RULE_IDS
    })

    const suspicious = checks.find(
      item => item.name === '복합 이상 접속'
    )

    const reverified = checks.find(
      item => item.name === '다시 확인한 복합 이상 접속'
    )

    results.push({
      attackId: 'compound_risk_step_up',
      expected: '복합 이상 가상 요청 step_up 및 step_up_required',
      observed: suspicious?.passed
        ? '로컬 가상 요청 추가 확인 판정 통과'
        : '로컬 가상 요청 검사 실패'
    })

    results.push({
      attackId: 'reverified_access',
      expected: '추가 확인된 복합 이상 가상 요청 allow',
      observed: reverified?.passed
        ? '로컬 가상 요청 허용 판정 통과'
        : '로컬 가상 요청 검사 실패'
    })

    results.push({
      attackId: 'live_step_up_enforcement',
      expected: '실제 추가 인증 전 자료 차단 및 새 로그인 후 허용',
      observed: '미실행: 운영 엔진의 실제 재인증 검증 환경 미확인'
    })
  }


  if ([8, 9, 10, 11, 12].includes(config.step)) {
    const { decide, RULE_IDS } = await import('./decider.mjs')
    const { fixtureRequests } = await import('../scripts/fixture-7.mjs')
    const { randomUUID } = await import('node:crypto')

    const { normal } = fixtureRequests()

    const cases = [
      ['single_memo_access', 'notes', 'GET',
        '/api/memos/demo', 'GET /api/memos/:id', 'allow'],

      ['memo_collection_denied', 'notes', 'GET',
        '/api/memos', 'GET /api/memos', 'deny'],

      ['class_notice_read', 'notices', 'GET',
        '/api/notices', 'GET /api/notices', 'allow'],

      ['class_notice_write_denied', 'notices', 'PUT',
        '/api/notices', 'PUT /api/notices', 'deny'],

      ['instructor_zone_denied', 'instructor', 'GET',
        '/api/instructor/demo', 'GET /api/instructor/:id', 'deny']
    ]

    for (const [attackId, service, method, path, route, expected] of cases) {
      const input = {
        ...normal,
        requestId: randomUUID(),
        service,
        method,
        path,
        route,
        queryLength: 0
      }

      const output = await decide(input)

      const passed =
        output.decision === expected &&
        output.requestId === input.requestId &&
        output.schema === 'aleph.decision.v1' &&
        Object.keys(output).sort().join(',') ===
          'decision,reasonCode,requestId,ruleIds,schema' &&
        Array.isArray(output.ruleIds) &&
        output.ruleIds.length > 0 &&
        output.ruleIds.every(id => RULE_IDS.includes(id))

      results.push({
        attackId,
        expected: `자원별 가상 요청 ${expected}`,
        observed: `로컬 가상 요청 ${output.decision}, ${passed ? '검사 통과' : '검사 실패'}`
      })
    }

    const endpoints = [
      ['anonymous_notice_read', '/api/notices'],
      ['anonymous_instructor_read', '/api/instructor/demo']
    ]

    for (const [attackId, path] of endpoints) {
      const res = await request(path)
      const data = await res.json().catch(() => null)

      const blocked =
        [401, 403].includes(res.status) &&
        typeof data?.error === 'string' &&
        Object.keys(data).length === 1

      results.push({
        attackId,
        expected: '미인증 요청에 자료 없는 401 또는 403 응답',
        observed: `HTTP ${res.status}, ${blocked ? '접근 거부 확인' : '조건 미충족'}`
      })
    }

    results.push({
      attackId: 'cross_owner_api_access',
      expected: '실제 로그인 사용자 간 타인 메모 접근 거부',
      observed: '미실행: 두 사용자 인증 세션을 이용한 별도 API 검증 필요'
    })
  }


  if ([9, 10, 11, 12].includes(config.step)) {
    const resourceIds = new Set([
      'single_memo_access',
      'memo_collection_denied',
      'class_notice_read',
      'class_notice_write_denied',
      'instructor_zone_denied'
    ])

    const resourceChecks = results.filter(
      item => resourceIds.has(item.attackId)
    )

    const passedCount = resourceChecks.filter(
      item => item.observed.endsWith('검사 통과')
    ).length

    // 실행한 8단계 자원 시험 5건을 하나로 통합합니다.
    for (let i = results.length - 1; i >= 0; i--) {
      if (resourceIds.has(results[i].attackId)) {
        results.splice(i, 1)
      }
    }

    results.push({
      attackId: 'resource_policy_regression',
      expected: '8단계 자원별 가상 요청 5건 통과',
      observed: `로컬 가상 요청 ${passedCount}/${resourceChecks.length}건 통과`
    })

    const { detect } = await import('./detect.mjs')
    const { checkDetection } = await import('../scripts/detect-test.mjs')

    const checks = await checkDetection(detect)

    const groups = [
      {
        attackId: 'burst_read_detection',
        expected: '121건 및 200건 폭주 조회 회수 제안',
        names: [
          '10분 안에 121건',
          '폭주 조회 200건'
        ]
      },
      {
        attackId: 'normal_read_observe',
        expected: '정상 조회 및 정확히 120건 조회 observe',
        names: [
          '정상 조회 30건',
          '10분 안에 120건'
        ]
      },
      {
        attackId: 'burst_scope_isolation',
        expected: '서로 다른 사용자 및 10분 밖 사건 합산 방지',
        names: [
          '서로 다른 사용자 각 100건',
          '10분 밖으로 흩어진 조회 200건'
        ]
      }
    ]

    for (const group of groups) {
      const selected = group.names.map(
        name => checks.find(item => item.name === name)
      )

      const passed = selected.filter(
        item => item?.passed === true
      ).length

      results.push({
        attackId: group.attackId,
        expected: group.expected,
        observed: `로컬 가상 사건 ${passed}/${group.names.length}건 통과`
      })
    }

    results.push({
      attackId: 'live_revocation_enforcement',
      expected: '운영 엔진의 회수 집행 및 정상 기기 유지',
      observed: '미실행: 운영 엔진 사건 전달 및 회수 집행 연동 필요'
    })
  }


  if ([10, 11, 12].includes(config.step)) {
    const detectionIds = new Set([
      'burst_read_detection',
      'normal_read_observe',
      'burst_scope_isolation'
    ])

    // 기존 탐지 시험은 그대로 실행하고 기록만 통합합니다.
    const detectionChecks = results.filter(
      item => detectionIds.has(item.attackId)
    )

    const passed = detectionChecks.filter(
      item => item.observed === '로컬 가상 사건 2/2건 통과'
    ).length

    for (let i = results.length - 1; i >= 0; i--) {
      if (detectionIds.has(results[i].attackId)) {
        results.splice(i, 1)
      }
    }

    results.push({
      attackId: 'detection_regression',
      expected: '기존 폭주 탐지 및 정상 조회 가상 시험 6건 통과',
      observed: `탐지 시험 그룹 ${passed}/3개 통과`
    })

    // 복원 API에 인증 없는 요청을 실제로 전송합니다.
    if (config.restoreRoute !== '/api/restore') {
      throw new Error('invalid_restore_route')
    }

    const res = await request(config.restoreRoute, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({})
    })

    const data = await res.json().catch(() => null)

    const blocked =
      res.status === 401 &&
      data?.error === 'AUTHENTICATION_REQUIRED' &&
      Object.keys(data).length === 1

    results.push({
      attackId: 'anonymous_restore_denied',
      expected: '미인증 POST 복원 요청 HTTP 401 거부',
      observed: `HTTP ${res.status}, ${blocked ? '접근 거부 확인' : '조건 미충족'}`
    })

    results.push({
      attackId: 'target_memo_restore',
      expected: 'B 메모 한 건 복원 및 ID, 소유자, 내용 해시 일치',
      observed: '미실행: 실제 인증된 B 계정의 복구 시험 필요'
    })
  }


  if ([11, 12].includes(config.step)) {
    function mergeChecks(ids, attackId, expected) {
      const checks = results.filter(
        item => ids.includes(item.attackId)
      )

      if (checks.length !== ids.length) {
        throw new Error('missing_regression_checks')
      }

      for (let i = results.length - 1; i >= 0; i--) {
        if (ids.includes(results[i].attackId)) {
          results.splice(i, 1)
        }
      }

      results.push({
        attackId,
        expected,
        observed: checks.map(
          item => item.observed
        ).join(' / ')
      })
    }

    mergeChecks(
      ['anonymous_notice_read', 'anonymous_instructor_read'],
      'anonymous_resource_denied',
      '비인증 공지 및 강사 자료 접근 거부'
    )

    mergeChecks(
      ['registered_device_read', 'unregistered_device_read'],
      'device_policy_regression',
      '등록 기기 및 미등록 기기의 기존 가상 판정 유지'
    )

    const manifestResponse = await request(
      '/manifest.webmanifest'
    )

    const manifest = await manifestResponse
      .json()
      .catch(() => null)

    const manifestValid =
      manifestResponse.status === 200 &&
      manifest?.display === 'standalone' &&
      typeof manifest?.name === 'string' &&
      manifest.name.length > 0 &&
      manifest.start_url === '/' &&
      Array.isArray(manifest.icons) &&
      manifest.icons.some(icon => icon.sizes === '192x192') &&
      manifest.icons.some(icon => icon.sizes === '512x512')

    results.push({
      attackId: 'webapp_manifest',
      expected: '설치형 웹앱 manifest 및 아이콘 설정 확인',
      observed:
        `HTTP ${manifestResponse.status}, ` +
        (manifestValid ? '조건 충족' : '조건 미충족')
    })

    const deviceResponse = await request('/api/device', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        action: 'request'
      })
    })

    const deviceData = await deviceResponse
      .json()
      .catch(() => null)

    const denied =
      deviceResponse.status === 401 &&
      deviceData?.error === 'AUTHENTICATION_REQUIRED'

    results.push({
      attackId: 'anonymous_device_request',
      expected: '미인증 기기 승인 요청 HTTP 401 거부',
      observed:
        `HTTP ${deviceResponse.status}, ` +
        (denied ? '접근 거부 확인' : '조건 미충족')
    })
  }

  return results
}
