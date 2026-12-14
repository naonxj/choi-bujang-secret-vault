import { readFileSync } from 'node:fs'
export async function runAttackChecks(config) {
  if ([3, 4, 5, 6, 7].includes(config.step)) {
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


  if ([4, 5, 6, 7].includes(config.step)) {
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


  if ([6, 7].includes(config.step)) {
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


  if (config.step === 7) {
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

  return results
}
