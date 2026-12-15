const PATTERNS = Object.freeze([
  {
    "name": "Unauthorized Admin Group Addition",
    "mitre": "T1078",
    "relatedMitre": "T1098.007",
    "conditions": [
      "Unexpected addition of an ordinary account to a privileged group",
      "Unauthorized administrator group membership change",
      "Repeated privileged group changes",
      "Additional evidence required before blocking"
    ],
    "evidence": "Valid account abuse and unauthorized privileged group additions may enable elevated access.",
    "reference": "https://attack.mitre.org/techniques/T1078/",
    "relatedReference": "https://attack.mitre.org/techniques/T1098/007/"
  },
  {
    "name": "Unexpected Privileged Command",
    "mitre": "T1068",
    "conditions": [
      "Unexpected execution of privileged commands",
      "Ordinary account suddenly obtains elevated privileges",
      "Abnormal privileged activity following a permission change",
      "Privileged command execution alone does not prove exploitation"
    ],
    "evidence": "Software exploitation may allow an adversary to bypass permission restrictions and obtain elevated privileges.",
    "reference": "https://attack.mitre.org/techniques/T1068/"
  },
  {
    "name": "Off-Hours Privilege Abuse",
    "mitre": "T1078",
    "conditions": [
      "Unexpected privileged activity outside normal working hours",
      "Unusual administrator access by an ordinary account",
      "Privileged activity combined with unexpected account changes",
      "Approved maintenance activity must not be blocked"
    ],
    "evidence": "Anomalous time-based account activity may indicate misuse of valid accounts.",
    "reference": "https://attack.mitre.org/techniques/T1078/"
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

  const group = String(
    data.group ?? ''
  ).trim().toLowerCase();

  const level = Number(rule.level ?? 0);
  const count = Number(data.count ?? 0);

  const mitre = Array.isArray(rule.mitre)
    ? rule.mitre
    : [];

  const related = mitre.some(id =>
    ['T1068', 'T1078', 'T1098.007'].includes(id)
  );

  const hasAccount =
    typeof data.srcuser === 'string' &&
    data.srcuser.trim().length > 0;

  const hasSource =
    typeof data.srcip === 'string' &&
    data.srcip.trim().length > 0;

  const privilegedGroup =
    /^(administrators?|domain admins|enterprise admins|sudo|sudoers|wheel|root|관리자)$/.test(group);

  const groupChange =
    /추가됐|추가와|들어가|들어왔|그룹 변경|group addition/.test(description);

  const privilegedCommand =
    /관리자 명령|권한 명령|privileged command/.test(description) ||
    (privilegedGroup && groupChange && /명령 실행/.test(description));

  const elevation =
    /방금 관리자가 된|관리자 권한으로 바뀌|권한 상승|평범한 계정/.test(description);

  const unusualSource =
    /처음 보는 주소|주소는 처음|낯선 주소|unusual source/.test(description);

  const remoteSource =
    /원격 주소/.test(description);

  const offHours =
    /수업 시간 밖|업무 시간 밖|업무처럼 보이지 않는 시각|off.hours/.test(description);

  const otherAccount =
    /다른 계정의 권한/.test(description);

  const repeated =
    Number.isFinite(count) &&
    count >= 2;

  const rapidReentry =
    /그룹에서 빠진|다시 관리자로 들어/.test(description);

  const ambiguous =
    /취소됐|관리자 그룹은 아닙|변경은 없|명령은 없|실패|설명만 바뀌|읽기만/.test(description);

  const strongGroup =
    privilegedGroup &&
    groupChange &&
    (
      remoteSource ||
      privilegedCommand ||
      repeated ||
      rapidReentry
    );

  const strongCommand =
    privilegedCommand &&
    (
      elevation ||
      otherAccount ||
      (offHours && unusualSource)
    );

  const strongSession =
    elevation &&
    unusualSource;

  const strongEvidence =
    strongGroup ||
    strongCommand ||
    strongSession;

  let reason = 'Privilege activity suspicion';

  if (
    offHours &&
    (privilegedCommand || groupChange)
  ) {
    reason = PATTERNS[2].name;
  } else if (privilegedGroup && groupChange) {
    reason = PATTERNS[0].name;
  } else if (privilegedCommand || elevation) {
    reason = PATTERNS[1].name;
  } else if (mitre.includes('T1068')) {
    reason = PATTERNS[1].name;
  } else if (mitre.includes('T1078')) {
    reason = PATTERNS[0].name;
  }

  if (
    level <= 3 &&
    !strongEvidence
  ) {
    return result(0.10, 'Normal account activity');
  }

  if (ambiguous) {
    return result(
      related ? 0.60 : 0.30,
      reason
    );
  }

  if (
    related &&
    hasAccount &&
    hasSource &&
    level >= 10 &&
    strongEvidence
  ) {
    const confidence =
      (strongGroup && privilegedCommand) ||
      (offHours && unusualSource)
        ? 0.98
        : 0.95;

    return result(confidence, reason);
  }

  if (
    related ||
    strongEvidence ||
    privilegedCommand ||
    elevation ||
    privilegedGroup
  ) {
    return result(0.65, reason);
  }

  return result(0.10, 'No privilege abuse evidence');
}
