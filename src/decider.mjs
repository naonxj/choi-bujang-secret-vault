// ALEPH SDP 엔진이 확인한 요청만 받는 학생 판정기입니다.
// 6단계: 등록된 기기만 허용합니다.
// 브라우저가 전달한 사용자 정보나 기기 상태를 별도로 신뢰하지 않습니다.

export const RULE_IDS = Object.freeze([
  'device_registered',
]);

export async function decide(request) {
  const registered = request.deviceRegistered === true;

  return {
    schema: 'aleph.decision.v1',
    requestId: request.requestId,
    decision: registered ? 'allow' : 'deny',
    reasonCode: registered ? 'approved' : 'device_not_registered',
    ruleIds: ['device_registered'],
  };
}
