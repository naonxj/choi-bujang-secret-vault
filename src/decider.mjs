import { identifyResource, RESOURCES } from './resources.mjs';

// ALEPH SDP 엔진이 확인한 요청만 받는 학생 판정기입니다.
// 6단계: 등록된 기기만 허용합니다.
// 브라우저가 전달한 사용자 정보나 기기 상태를 별도로 신뢰하지 않습니다.

export const RULE_IDS = Object.freeze([
  'device_registered',
  'step_up_required',
  'resource_access',
]);


// 7단계: 엔진의 가상 접속 신호만 판정 근거로 사용합니다.
function readVerifiedSignals(request) {
  const signals = request.signals;

  if (!signals ||
      typeof signals !== 'object' ||
      Array.isArray(signals) ||
      signals.source !== 'judge_fixture') {
    return null;
  }

  return {
    region:
      typeof signals.region === 'string' &&
      signals.region.trim().length > 0
        ? signals.region
        : null,

    network:
      typeof signals.network === 'string' &&
      signals.network.trim().length > 0
        ? signals.network
        : null,

    hour:
      Number.isInteger(signals.hour) &&
      signals.hour >= 0 &&
      signals.hour <= 23
        ? signals.hour
        : null,

    recentEvents:
      Array.isArray(request.recentEvents) &&
      request.recentEvents.length <= 12
        ? request.recentEvents.filter(event =>
            event &&
            typeof event === 'object' &&
            !Array.isArray(event) &&
            typeof event.kind === 'string' &&
            event.kind.trim().length > 0 &&
            Number.isInteger(event.ageSeconds) &&
            event.ageSeconds >= 0 &&
            Number.isInteger(event.count) &&
            event.count >= 0
          )
        : null,
  };
}


// 8단계: 서비스, 메서드, 실제 경로와 경로 모양을 함께 검사합니다.
function isResourceAllowed(request) {
  // 쿼리 문자열을 통한 기능 선택을 허용하지 않습니다.
  if (request.queryLength !== 0) {
    return false;
  }

  const resource = identifyResource(
    request.service,
    request.path
  );

  if (!resource) {
    return false;
  }

  if (resource.type === RESOURCES.MEMO) {
    const expectedRoute =
      request.path.slice(
        0,
        request.path.lastIndexOf('/') + 1
      ) + ':id';

    return request.route ===
      `${request.method} ${expectedRoute}` &&
      ['GET', 'PUT', 'DELETE'].includes(request.method);
  }

  if (resource.type === RESOURCES.CLASS_NOTICE) {
    return request.method === 'GET' &&
      request.route === `GET ${request.path}`;
  }

  // 메모 전체 목록, 강사 자료 및 기타 구역은 거부합니다.
  return false;
}

export async function decide(request) {
  const respond = (decision, reasonCode, ruleIds) => ({
    schema: 'aleph.decision.v1',
    requestId: request.requestId,
    decision,
    reasonCode,
    ruleIds,
  });

  // 6단계: 미등록 기기는 항상 거부합니다.
  if (request.deviceRegistered !== true) {
    return respond(
      'deny',
      'device_not_registered',
      ['device_registered']
    );
  }


  // 8단계: 허용된 자원과 경로만 접근할 수 있습니다.
  if (!isResourceAllowed(request)) {
    return respond(
      'deny',
      'route_not_allowed',
      ['device_registered', 'resource_access']
    );
  }

  // 7단계: 출처를 확인한 가상 접속 신호를 검사합니다.
  const signals = readVerifiedSignals(request);

  const unusualHour =
    signals !== null &&
    signals.hour !== null &&
    signals.hour >= 0 &&
    signals.hour < 6;

  const unusualNetwork =
    signals?.network === 'unusual';

  const unusualActivity =
    Array.isArray(signals?.recentEvents) &&
    signals.recentEvents.some(event =>
      event.kind === 'risk_signal' &&
      event.ageSeconds <= 300 &&
      event.count >= 20
    );

  const suspicious =
    unusualHour &&
    unusualNetwork &&
    unusualActivity;

  if (suspicious) {
    const verified =
      request.stepUp?.verified === true &&
      Number.isInteger(request.stepUp?.authAgeSeconds) &&
      request.stepUp.authAgeSeconds >= 0 &&
      request.stepUp.authAgeSeconds <= 900;

    if (!verified) {
      return respond(
        'step_up',
        'step_up_required',
        ['device_registered', 'resource_access', 'step_up_required']
      );
    }

    return respond(
      'allow',
      'approved',
      ['device_registered', 'resource_access', 'step_up_required']
    );
  }

  return respond(
    'allow',
    'approved',
    ['device_registered', 'resource_access']
  );
}
