const PATTERNS = Object.freeze([
  {
    name: 'Password Guessing',
    mitre: 'T1110.001',
    conditions: [
      'Repeated authentication failures',
      'Same source IP address',
      'Same target account',
      'Failures concentrated within a short period'
    ],
    evidence: 'MITRE ATT&CK T1110.001 describes repetitive password guessing against an account.',
    reference: 'https://attack.mitre.org/techniques/T1110/001/'
  },
  {
    name: 'Password Spraying',
    mitre: 'T1110.003',
    conditions: [
      'Authentication failures across multiple accounts',
      'Same source IP address',
      'Same password or small set of passwords when corroborated',
      'Multiple accounts targeted within a short period'
    ],
    evidence: 'MITRE ATT&CK T1110.003 describes using one or a small set of passwords against multiple accounts.',
    reference: 'https://attack.mitre.org/techniques/T1110/003/'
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

  const mitre = JSON.stringify(
    rule.mitre ?? []
  ).toUpperCase();

  const count = Number(data.count ?? 0);
  const level = Number(rule.level ?? 0);

  const hasSource =
    typeof data.srcip === 'string' &&
    data.srcip.trim().length > 0;

  const hasUser =
    typeof data.srcuser === 'string' &&
    data.srcuser.trim().length > 0;

  const bruteForce = mitre.includes('T1110');

  const failure =
    /실패|fail|invalid password|denied|unsuccessful/.test(description);

  const noSuccess =
    /성공은 없|성공이 없|no success/.test(description);

  const recovered =
    !noSuccess &&
    /뒤에 성공|뒤 성공|그 뒤 성공|followed by success/.test(description);

  const spraying =
    /같은 비밀번호|여러 계정|서로 다른 계정|계정 이름을 바꿔|계정\s*\d+\s*개|password spray/.test(description);

  const repeated =
    /연속|반복|이어졌|쌓였|쌓였습니다|한 글자씩|같은 간격|repeated|rapid|burst/.test(description);

  const reason = spraying
    ? PATTERNS[1].name
    : PATTERNS[0].name;

  // Normal events
  if (!bruteForce && !failure) {
    return result(0.10, 'Normal event');
  }

  if (!bruteForce && count <= 2 && recovered) {
    return result(0.20, 'Normal authentication');
  }

  // Missing source evidence: never block
  if (!hasSource) {
    return result(
      bruteForce ? 0.55 : 0.20,
      'Insufficient source evidence'
    );
  }

  // Successful recovery: alert only
  if (recovered) {
    return result(
      bruteForce ? 0.60 : 0.20,
      reason
    );
  }

  // Strong password spraying evidence
  if (
    bruteForce &&
    level >= 10 &&
    spraying &&
    (
      count >= 15 ||
      (
        /같은 비밀번호/.test(description) &&
        repeated
      )
    )
  ) {
    return result(0.95, PATTERNS[1].name);
  }

  // Large authentication failure burst
  if (
    bruteForce &&
    level >= 10 &&
    hasUser &&
    failure &&
    count >= 30
  ) {
    return result(0.95, reason);
  }

  // Suspicious but insufficient evidence
  if (bruteForce || (failure && count >= 5)) {
    return result(0.65, reason);
  }

  return result(0.10, 'No matching attack pattern');
}
