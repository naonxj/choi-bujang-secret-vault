const PATTERNS = Object.freeze([
  {
    "name": "Unfamiliar Destination Transfer",
    "mitre": "T1048",
    "conditions": [
      "Outbound transfer to an unfamiliar destination",
      "Unusually high transfer volume",
      "Unexpected file transfer outside normal activity",
      "Additional evidence required before blocking"
    ],
    "evidence": "Unusual outbound destinations and unusually high transfer volumes may indicate data exfiltration over alternative protocols.",
    "reference": "https://attack.mitre.org/techniques/T1048/"
  },
  {
    "name": "Off-Hours Archive Exfiltration",
    "mitre": "T1048",
    "conditions": [
      "Unexpected outbound transfer outside working hours",
      "Compressed archive or multiple files transferred",
      "Unfamiliar destination or unusually high transfer volume",
      "Approved backup and maintenance must not be blocked"
    ],
    "evidence": "Off-hours activity and compression followed by unusual outbound transfers may indicate data exfiltration.",
    "reference": "https://attack.mitre.org/techniques/T1048/"
  },
  {
    "name": "Repeated Suspicious Transfer",
    "mitre": "T1041",
    "conditions": [
      "Repeated suspicious outbound transfers",
      "Unusual destination or abnormal transfer volume",
      "Alert evidence associated with a command and control channel",
      "Repeated transfers alone do not prove exfiltration"
    ],
    "evidence": "Adversaries may transfer stolen data through an existing command and control communication channel.",
    "reference": "https://attack.mitre.org/techniques/T1041/"
  }
]);

const LARGE_TRANSFER = 100 * 1024 * 1024;
const REPEATED_TRANSFER = 3;

function result(confidence, reason) {
  const action =
    confidence >= 0.85 ? 'block' :
    confidence >= 0.50 ? 'alert' :
    'record';

  return { action, confidence, reason };
}

function safeNumber(value) {
  if (
    typeof value !== 'number' &&
    !(typeof value === 'string' && /^\d+$/.test(value))
  ) {
    return null;
  }

  const n = Number(value);

  return Number.isSafeInteger(n) && n >= 0
    ? n
    : null;
}

function validDestination(value) {
  if (typeof value !== 'string') {
    return false;
  }

  const parts = value.trim().split('.');

  return parts.length === 4 &&
    parts.every(p =>
      /^\d{1,3}$/.test(p) &&
      Number(p) >= 0 &&
      Number(p) <= 255
    );
}

export function decide(alert) {
  const data = alert?.data ?? {};
  const rule = alert?.rule ?? {};

  const description = String(
    rule.description ?? ''
  ).toLowerCase();

  const level = safeNumber(rule.level) ?? 0;
  const bytes = safeNumber(data.bytes);
  const count = safeNumber(data.count) ?? 0;

  const mitre = Array.isArray(rule.mitre)
    ? rule.mitre
    : [];

  const related = mitre.some(id =>
    ['T1041', 'T1048'].includes(id)
  );

  const hasDestination = validDestination(
    data.dstip
  );

  const unfamiliar =
    /처음 보는|처음 가는|낯선|알려지지 않은|평소 목록에 없는|미등록|미승인|unfamiliar|unknown destination/.test(description);

  const external =
    /외부|바깥|외부망|external|outbound/.test(description);

  const offHours =
    /업무 시간 밖|수업 시간 밖|심야|새벽|비정상 시간|off.hours/.test(description);

  const archive =
    /압축|\.zip\b|\.7z\b|\.rar\b|\.tar\b|archive/.test(description);

  const transfer =
    /전송|반출|업로드|보냈|보내|빠져나|나갔|올라갔|유출|transfer|upload/.test(description);

  const large =
    (bytes !== null && bytes >= LARGE_TRANSFER) ||
    /대용량|평소보다 큰|평소보다 많은|큰 파일|대량/.test(description);

  const repeated =
    count >= REPEATED_TRANSFER ||
    /반복|연속|여러 번|나누어|나눠|분할/.test(description);

  const approved =
    /승인된 백업|정상 백업|정기 백업|승인된 전송|평소 저장소|허용된 목적지|정상적인 전송/.test(description);

  const uncertain =
    /확인되지 않았|아직 모릅|목적지를 모릅|목적지 정보가 없|실패|취소|전송되지 않았|전송 기록은 없/.test(description);

  const unusualPort =
    /평소에 쓰지 않던 포트|평소 쓰지 않던 포트|사용하지 않던 포트|비정상 포트|낯선 포트|unusual port/.test(description);

  const strongDestination =
    transfer &&
    (
      (unfamiliar &&
        (large || (external && repeated))) ||
      (unusualPort && large && repeated &&
        mitre.includes('T1048'))
    );

  const strongArchive =
    offHours &&
    archive &&
    transfer &&
    (unfamiliar || large);

  const strongRepeated =
    repeated &&
    transfer &&
    (unfamiliar || large) &&
    (
      external ||
      mitre.includes('T1041') ||
      (offHours && large && mitre.includes('T1048'))
    );

  const bulkTransfer =
    /메모 묶음|자료 묶음|파일 묶음|자료 전체|일괄 전송/.test(description) &&
    /한 번에|한번에|한꺼번에|일괄/.test(description);

  const strongBulk =
    unfamiliar &&
    transfer &&
    bulkTransfer &&
    bytes !== null &&
    bytes >= 50 * 1024 * 1024 &&
    mitre.includes('T1041');

  const massCopy =
    /자료실 전체|자료 전체|전체 자료|파일 전체|전체 파일/.test(description) &&
    /복사|copy/.test(description) &&
    /짧은 시간|단시간|순식간/.test(description);

  const strongMassCopy =
    massCopy &&
    external &&
    large &&
    mitre.includes('T1041');

  const strongEvidence =
    strongDestination ||
    strongArchive ||
    strongRepeated ||
    strongBulk ||
    strongMassCopy;

  let reason = PATTERNS[0].name;

  if (strongArchive || (archive && offHours)) {
    reason = PATTERNS[1].name;
  } else if (
    strongRepeated ||
    mitre.includes('T1041')
  ) {
    reason = PATTERNS[2].name;
  }

  if (
    level <= 3 &&
    !strongEvidence
  ) {
    return result(0.10, 'Normal transfer activity');
  }

  if (
    approved &&
    !strongEvidence
  ) {
    return result(0.15, 'Approved transfer activity');
  }

  if (uncertain || !hasDestination) {
    return result(
      related || strongEvidence ? 0.60 : 0.20,
      reason
    );
  }

  if (
    related &&
    level >= 10 &&
    hasDestination &&
    strongEvidence
  ) {
    const confidence =
      strongArchive && strongDestination
        ? 0.98
        : 0.95;

    return result(confidence, reason);
  }

  if (
    related ||
    strongEvidence ||
    unfamiliar ||
    (offHours && transfer)
  ) {
    return result(0.65, reason);
  }

  return result(0.10, 'No exfiltration evidence');
}
