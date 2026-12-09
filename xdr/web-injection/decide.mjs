const PATTERNS = Object.freeze([
  {
    "name": "SQL Injection",
    "mitre": "T1190",
    "conditions": [
      "SQL syntax embedded in HTTP request parameters",
      "Suspicious combinations of SQL keywords and operators",
      "Repeated suspicious requests from the same source IP"
    ],
    "evidence": "SQL injection attempts to alter database operations through crafted application input.",
    "reference": "https://attack.mitre.org/techniques/T1190/",
    "additionalReference": "https://community.owasp.org/attacks/SQL_Injection"
  },
  {
    "name": "Cross-Site Scripting",
    "mitre": "T1190",
    "conditions": [
      "Script tags embedded in HTTP request parameters",
      "Suspicious executable script expressions",
      "Repeated suspicious requests from the same source IP"
    ],
    "evidence": "Cross-site scripting injects script content into vulnerable web applications.",
    "reference": "https://attack.mitre.org/techniques/T1190/",
    "additionalReference": "https://community.owasp.org/attacks/xss/"
  },
  {
    "name": "Path Traversal",
    "mitre": "T1190",
    "conditions": [
      "Repeated parent directory traversal sequences",
      "Suspicious attempts to access files outside permitted paths",
      "Repeated suspicious requests from the same source IP"
    ],
    "evidence": "Path traversal attempts to escape permitted directories through manipulated path input.",
    "reference": "https://attack.mitre.org/techniques/T1190/",
    "additionalReference": "https://top10proactive.owasp.org/the-top-10/c3-validate-input-and-handle-exceptions/"
  },
  {
    "name": "Command Injection",
    "mitre": "T1190",
    "conditions": [
      "Suspicious command separators in web request input",
      "Repeated requests containing command injection indicators",
      "Repeated suspicious requests from the same source IP"
    ],
    "evidence": "Command injection attempts to execute unintended system commands through vulnerable application input.",
    "reference": "https://attack.mitre.org/techniques/T1190/",
    "additionalReference": "https://owasp.org/www-community/attacks/Command_Injection"
  }
]);

function result(confidence, reason) {
  const action =
    confidence >= 0.85 ? 'block' :
    confidence >= 0.50 ? 'alert' :
    'record';

  return { action, confidence, reason };
}

function normalizeUrl(value) {
  let text = typeof value === 'string'
    ? value.slice(0, 8192)
    : '';

  for (let i = 0; i < 2; i++) {
    try {
      const decoded = decodeURIComponent(
        text.replace(/\+/g, ' ')
      );

      if (decoded === text) break;
      text = decoded;
    } catch {
      break;
    }
  }

  return text.toLowerCase();
}

export function decide(alert) {
  const data = alert?.data ?? {};
  const rule = alert?.rule ?? {};

  const description = String(
    rule.description ?? ''
  ).toLowerCase();

  const url = normalizeUrl(data.url);
  const level = Number(rule.level ?? 0);
  const count = Number(data.count ?? 0);

  const mitre = Array.isArray(rule.mitre)
    ? rule.mitre
    : [];

  const related = mitre.includes('T1190');

  const hasSource =
    typeof data.srcip === 'string' &&
    data.srcip.trim().length > 0;

  const sql =
    /sql\s*(구문|표기|표식|주입)|데이터베이스 조회를 이어 붙|sql injection/.test(description);

  const xss =
    /스크립트\s*(삽입|표식|주입)|cross.site scripting|\bxss\b/.test(description);

  const traversal =
    /거슬러 올라|경로 이탈|path traversal/.test(description);

  const command =
    /명령 구분자|명령 주입|command injection/.test(description);

  const negativeEvidence =
    /공격 표기는 없|삽입 표식은 아닙|반복은 없|반복되지 않|정상 조회/.test(description);

  const sqlUrl =
    /\bunion\s+(?:all\s+)?select\b|\bselect\b[^&]{0,100}\bfrom\b/.test(url);

  const xssUrl =
    /<\s*script\b|javascript\s*:/.test(url);

  const traversalUrl =
    (url.match(/\.\.\//g) ?? []).length >= 2;

  let reason = 'Web injection suspicion';

  if (sql || sqlUrl) {
    reason = PATTERNS[0].name;
  } else if (xss || xssUrl) {
    reason = PATTERNS[1].name;
  } else if (traversal || traversalUrl) {
    reason = PATTERNS[2].name;
  } else if (command) {
    reason = PATTERNS[3].name;
  }

  const clearPattern =
    sql || xss || traversal || command ||
    sqlUrl || xssUrl || traversalUrl;

  if (!related && level <= 3 && !clearPattern) {
    return result(0.10, 'Normal web event');
  }

  if (negativeEvidence) {
    return result(related ? 0.60 : 0.20, reason);
  }

  if (
    related &&
    hasSource &&
    Number.isFinite(count) &&
    count >= 8 &&
    level >= 10 &&
    clearPattern
  ) {
    return result(0.95, reason);
  }

  if (related || clearPattern) {
    return result(0.65, reason);
  }

  return result(0.10, 'No matching attack pattern');
}