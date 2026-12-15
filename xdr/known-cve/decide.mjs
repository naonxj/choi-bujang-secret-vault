const PATTERNS = Object.freeze([
  {
    "name": "Log4Shell Header Lookup",
    "cve": "CVE-2021-44228",
    "mitre": "T1190",
    "conditions": [
      "Suspicious JNDI remote lookup syntax in HTTP User-Agent",
      "Corroborating evidence of a known vulnerability exploitation attempt"
    ],
    "evidence": "Untrusted JNDI lookup expressions in logged request headers may indicate Log4Shell exploitation attempts.",
    "reference": "https://nvd.nist.gov/vuln/detail/CVE-2021-44228",
    "additionalReference": "https://attack.mitre.org/techniques/T1190/"
  },
  {
    "name": "Log4Shell Parameter Lookup",
    "cve": "CVE-2021-44228",
    "mitre": "T1190",
    "conditions": [
      "Suspicious JNDI remote lookup syntax in request URL or parameters",
      "Corroborating evidence of a known vulnerability exploitation attempt"
    ],
    "evidence": "Attacker-controlled lookup expressions in logged application input may indicate exploitation of vulnerable Log4j versions.",
    "reference": "https://nvd.nist.gov/vuln/detail/CVE-2021-44228",
    "additionalReference": "https://attack.mitre.org/techniques/T1190/"
  },
  {
    "name": "Known CVE Scanner",
    "cve": "CVE-2021-44228",
    "mitre": "T1190",
    "conditions": [
      "Recognizable vulnerability scanner or probing indicators",
      "Known CVE references in security alert descriptions",
      "Additional exploitation evidence required before blocking"
    ],
    "evidence": "Vulnerability probing can precede exploitation but scanner indicators alone do not establish malicious intent.",
    "reference": "https://attack.mitre.org/techniques/T1190/",
    "additionalReference": "https://nvd.nist.gov/vuln/detail/CVE-2021-44228"
  }
]);

function result(confidence, reason) {
  const action =
    confidence >= 0.85 ? 'block' :
    confidence >= 0.50 ? 'alert' :
    'record';

  return { action, confidence, reason };
}

function normalize(value) {
  if (typeof value !== 'string') {
    return '';
  }

  let text = value.slice(0, 8192);

  try {
    text = decodeURIComponent(text);
  } catch {
    // Preserve original text on decoding failure.
  }

  return text.toLowerCase();
}

function hasLookup(value) {
  return /\$\{\s*jndi\s*:[^{}\s]+\}/i.test(value);
}

export function decide(alert) {
  const data = alert?.data ?? {};
  const rule = alert?.rule ?? {};

  const description = normalize(rule.description);
  const url = normalize(data.url);
  const userAgent = normalize(data.useragent);

  const level = Number(rule.level ?? 0);
  const count = Number(data.count ?? 0);

  const mitre = Array.isArray(rule.mitre)
    ? rule.mitre
    : [];

  const related = mitre.includes('T1190');

  const hasSource =
    typeof data.srcip === 'string' &&
    data.srcip.trim().length > 0;

  const headerLookup = hasLookup(userAgent);
  const parameterLookup = hasLookup(url);

  const negativeEvidence =
    /조회 구문은 없|악용 구문은 없|완전한 구문은 아닙|글자만 있/.test(description);

  const cveEvidence =
    /cve-2021-44228\s*(형태|표기)/.test(description);

  const lookupEvidence =
    /원격 조회 구문|문서용 조회 구문/.test(description);

  const scannerEvidence =
    /점검 흔적|점검 도구|취약점 목록|취약점 이름|scanner/.test(description);

  const weakSignal =
    /jndi|log4j|log4shell|cve-2021-44228/.test(
      description + ' ' + url + ' ' + userAgent
    );

  let reason = 'Known CVE suspicion';

  if (
    headerLookup ||
    /머리글/.test(description)
  ) {
    reason = PATTERNS[0].name;
  } else if (
    parameterLookup ||
    /주소 인자|요청 인자/.test(description)
  ) {
    reason = PATTERNS[1].name;
  } else if (scannerEvidence) {
    reason = PATTERNS[2].name;
  } else if (cveEvidence || lookupEvidence) {
    reason = userAgent
      ? PATTERNS[0].name
      : PATTERNS[1].name;
  }

  const strongEvidence =
    headerLookup ||
    parameterLookup ||
    (
      (cveEvidence || lookupEvidence) &&
      (url.length > 0 || userAgent.length > 0)
    );

  if (negativeEvidence) {
    return result(
      related || weakSignal ? 0.60 : 0.20,
      reason
    );
  }

  if (
    related &&
    hasSource &&
    level >= 10 &&
    strongEvidence
  ) {
    const confidence =
      headerLookup && parameterLookup
        ? 0.98
        : count >= 4
          ? 0.96
          : 0.92;

    return result(confidence, reason);
  }

  if (
    related ||
    weakSignal ||
    scannerEvidence ||
    headerLookup ||
    parameterLookup
  ) {
    return result(0.65, reason);
  }

  return result(0.10, 'Normal web event');
}
