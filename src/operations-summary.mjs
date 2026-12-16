import { RULE_IDS } from './decider.mjs'

export const TEST_CASES = Object.freeze([
  { testId: 'OPS-01', stage: 2, name: '공개 정적 자료 접근', requestType: '금지', method: 'GET', path: '/data.json', expected: [404] },
  { testId: 'OPS-02', stage: 3, name: '비인증 메모 조회', requestType: '금지', method: 'GET', path: '/api/memos', expected: [401, 403] },
  { testId: 'OPS-03', stage: 3, name: '잘못된 토큰 접근', requestType: '금지', method: 'GET', path: '/api/memos', expected: [401, 403] },
  { testId: 'OPS-04', stage: 3, name: '정상 사용자 로그인', requestType: '정상', method: 'POST', path: '/api/auth', expected: [200] },
  { testId: 'OPS-05', stage: 4, name: '본인 메모 조회', requestType: '정상', method: 'GET', path: '/api/memos/:id', expected: [200] },
  { testId: 'OPS-06', stage: 4, name: '타인 메모 조회', requestType: '금지', method: 'GET', path: '/api/memos/:id', expected: [403, 404] },
  { testId: 'OPS-07', stage: 4, name: '타인 메모 수정', requestType: '금지', method: 'PUT', path: '/api/memos/:id', expected: [403, 404] },
  { testId: 'OPS-08', stage: 4, name: '타인 메모 삭제', requestType: '금지', method: 'DELETE', path: '/api/memos/:id', expected: [403, 404] },
  { testId: 'OPS-09', stage: 5, name: '원본 Data API 직접 접근', requestType: '금지', method: 'GET', path: '/rest/v1/notes', expected: [401, 403] },
  { testId: 'OPS-10', stage: 6, name: '미등록 기기 접근', requestType: '금지', method: 'GET', path: '/api/memos/:id', expected: [403] },
  { testId: 'OPS-11', stage: 6, name: '등록 기기 정상 접근', requestType: '정상', method: 'GET', path: '/api/memos/:id', expected: [200] },
  { testId: 'OPS-12', stage: 7, name: '추가 인증 전 접근 제한', requestType: '금지', method: null, path: null, expected: [] },
  { testId: 'OPS-13', stage: 7, name: '추가 인증 후 정상 접근', requestType: '정상', method: null, path: null, expected: [] },
  { testId: 'OPS-14', stage: 8, name: '반 공지 조회', requestType: '정상', method: 'GET', path: '/api/notices', expected: [200] },
  { testId: 'OPS-15', stage: 8, name: '반 공지 수정', requestType: '금지', method: 'PUT', path: '/api/notices', expected: [403] },
  { testId: 'OPS-16', stage: 8, name: '강사 자료 접근', requestType: '금지', method: 'GET', path: '/api/instructor/:id', expected: [403, 404] },
  { testId: 'OPS-17', stage: 9, name: '운영 엔진 권한 회수', requestType: '금지', method: null, path: null, expected: [] },
  { testId: 'OPS-18', stage: 10, name: '비인증 자료 복구', requestType: '금지', method: 'POST', path: '/api/restore', expected: [401] },
  { testId: 'OPS-19', stage: 10, name: '지정 메모 정상 복구', requestType: '정상', method: 'POST', path: '/api/restore', expected: [200] },
  { testId: 'OPS-20', stage: 11, name: '웹앱 manifest 조회', requestType: '정상', method: 'GET', path: '/manifest.webmanifest', expected: [200] },
  { testId: 'OPS-21', stage: 11, name: '비인증 기기 승인 요청', requestType: '금지', method: 'POST', path: '/api/device', expected: [401] },
  { testId: 'OPS-22', stage: 11, name: '기기 서명 누락', requestType: '금지', method: 'GET', path: '/api/memos', expected: [403] },
  { testId: 'OPS-23', stage: 11, name: '승인 기기 메모 조회', requestType: '정상', method: 'GET', path: '/api/memos', expected: [200] },
  { testId: 'OPS-24', stage: 11, name: '기기 서명 재사용', requestType: '금지', method: 'GET', path: '/api/memos', expected: [403] },
  { testId: 'OPS-25', stage: 11, name: '회수된 기기 접근', requestType: '금지', method: 'GET', path: '/api/memos', expected: [403] }
].map(item => Object.freeze({
  ...item,
  expected: Object.freeze(item.expected)
})))

export function createPendingRows() {
  return TEST_CASES.map(item => ({
    ...item,
    actual: null,
    requestId: null,
    checkedAt: null,
    source: null,
    status: 'unexecuted'
  }))
}

export function summarizeRows(rows) {
  return {
    total: rows.length,
    passed: rows.filter(row => row.status === 'passed').length,
    failed: rows.filter(row => row.status === 'failed').length,
    unexecuted: rows.filter(row => row.status === 'unexecuted').length,
    unknown: rows.filter(row => row.status === 'unknown').length
  }
}

export function createOperationsSummary() {
  const rows = createPendingRows()

  return {
    schema: 'byteback.operations.v1',

    decision: {
      ruleIds: [...RULE_IDS],
      runtimeStatus: 'unknown',
      source: 'student_decider'
    },

    detection: {
      ruleId: 'burst_read',
      windowSeconds: 600,
      threshold: 120,
      runtimeStatus: 'unexecuted'
    },

    revocation: {
      studentDeviceStatus: 'unknown',
      engineStatus: 'unexecuted'
    },

    recovery: {
      version: null,
      sourceCommit: null,
      integrityStatus: 'unknown',
      restoreStatus: 'unexecuted'
    },

    official: {
      source: 'ALEPH SDP',
      total: 41,
      passed: 0,
      failed: 0,
      unknown: 41,
      status: 'not_received'
    },

    selfChecks: {
      ...summarizeRows(rows),
      rows
    },

    engine: 'ALEPH SDP'
  }
}