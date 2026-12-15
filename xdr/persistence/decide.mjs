const PATTERNS = Object.freeze([
  {
    "name": "Unsigned Service",
    "mitre": "T1543",
    "conditions": [
      "Creation or modification of an unfamiliar system service",
      "Unsigned or untrusted service executable",
      "Unexpected service registration or file integrity change",
      "Additional evidence required before blocking"
    ],
    "evidence": "Adversaries may create or modify system services to maintain persistent execution.",
    "reference": "https://attack.mitre.org/techniques/T1543/"
  },
  {
    "name": "Unknown Scheduled Task",
    "mitre": "T1053",
    "conditions": [
      "Creation or modification of an unfamiliar scheduled task",
      "Unexpected executable or script associated with a task",
      "Task not recognized as an approved maintenance activity",
      "Additional evidence required before blocking"
    ],
    "evidence": "Scheduled tasks may be abused to execute unauthorized programs repeatedly.",
    "reference": "https://attack.mitre.org/techniques/T1053/"
  },
  {
    "name": "Startup Folder Modification",
    "mitre": "T1547.001",
    "conditions": [
      "Unexpected file creation or modification in a startup folder",
      "Unfamiliar executable or script configured for automatic execution",
      "File integrity alert associated with unauthorized startup changes",
      "Additional evidence required before blocking"
    ],
    "evidence": "Unauthorized startup folder changes may enable automatic execution when a user logs in.",
    "reference": "https://attack.mitre.org/techniques/T1547/001/"
  }
]);

function result(confidence, reason) {
  const action =
    confidence >= 0.85 ? 'block' :
    confidence >= 0.50 ? 'alert' :
    'record';

  return { action, confidence, reason };
}

export function decide(alert) {
  const data = alert?.data ?? {};
  const rule = alert?.rule ?? {};

  const description = String(
    rule.description ?? ''
  ).toLowerCase();

  const path = String(
    data.path ?? ''
  ).toLowerCase();

  const level = Number(rule.level ?? 0);
  const count = Number(data.count ?? 0);

  const mitre = Array.isArray(rule.mitre)
    ? rule.mitre
    : [];

  const related = mitre.some(id =>
    ['T1543', 'T1053', 'T1547.001'].includes(id)
  );

  const hasSource =
    typeof data.srcip === 'string' &&
    data.srcip.trim().length > 0;

  const service =
    /서비스|system service/.test(description);

  const scheduledTask =
    /예약 작업|scheduled task/.test(description);

  const startup =
    /시작 폴더|시작 프로그램|시작 항목|startup/.test(description) ||
    /(?:^|[\\/])startup(?:[\\/]|$)/.test(path);

  const unsigned =
    /서명 없는|서명이 없|unsigned/.test(description);

  const unfamiliar =
    /처음 보는|평소 목록에 없는|임의 문자열|unfamiliar|unknown/.test(description);

  const temporary =
    /임시 폴더|임시 파일|temporary/.test(description) ||
    /(?:^|[\\/])(?:temp|tmp)(?:[\\/]|$)/.test(path);

  const changed =
    /새 서비스|등록|추가됐|바뀌었|생성|변경/.test(description);

  const persistent =
    /다시 켜도 남|자동 실행|persistent/.test(description);

  const repeated =
    Number.isFinite(count) &&
    count >= 3;

  const ambiguous =
    /확인되지 않았|아직 모릅|설명만|그대로입니다|등록은 없|기록은 없|수업 과제와 비슷|같은 파일로 다시/.test(description);

  const normalEvidence =
    /평소 시각에 그대로|서명된 채로|읽기만 했|평소 저장소|기존 예약 작업/.test(description);

  let reason = 'Persistence suspicion';

  if (startup) {
    reason = PATTERNS[2].name;
  } else if (scheduledTask) {
    reason = PATTERNS[1].name;
  } else if (service) {
    reason = PATTERNS[0].name;
  } else if (mitre.includes('T1053')) {
    reason = PATTERNS[1].name;
  } else if (mitre.includes('T1543')) {
    reason = PATTERNS[0].name;
  }

  const strongService =
    service && (
      (unsigned && (temporary || changed || repeated)) ||
      (unfamiliar && persistent)
    );

  const strongTask =
    scheduledTask &&
    unfamiliar &&
    temporary;

  const strongStartup =
    startup && (
      (unfamiliar && changed) ||
      (scheduledTask && temporary)
    );

  const strongEvidence =
    strongService ||
    strongTask ||
    strongStartup;

  if (
    level <= 3 &&
    !strongEvidence
  ) {
    return result(0.10, 'Normal system event');
  }

  if (
    normalEvidence &&
    !strongEvidence
  ) {
    return result(0.15, 'Normal system activity');
  }

  if (ambiguous) {
    return result(
      related ? 0.60 : 0.30,
      reason
    );
  }

  if (
    related &&
    hasSource &&
    level >= 10 &&
    strongEvidence
  ) {
    return result(
      startup && scheduledTask ? 0.98 : 0.95,
      reason
    );
  }

  if (
    related ||
    strongEvidence ||
    unsigned ||
    unfamiliar ||
    startup
  ) {
    return result(0.65, reason);
  }

  return result(0.10, 'No persistence evidence');
}
