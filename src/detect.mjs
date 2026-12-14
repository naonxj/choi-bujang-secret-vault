// 9단계: 엔진이 검증한 가상 조회 사건을 처리합니다.
// 브라우저에서 전달한 임의의 사용자 정보를 신뢰하지 않습니다.

function readEvents(events) {
  if (!Array.isArray(events)) {
    throw new TypeError('invalid_detection_events');
  }

  const normalized = [];

  for (const event of events) {
    if (!event ||
        typeof event !== 'object' ||
        Array.isArray(event)) {
      continue;
    }

    // 계약에 명시된 세 값만 읽습니다.
    const at = event.at;
    const method = event.method;
    const subject = event.identity?.sub;

    if (typeof at !== 'string' ||
        typeof method !== 'string' ||
        typeof subject !== 'string' ||
        subject.trim().length === 0) {
      continue;
    }

    const timestamp = Date.parse(at);

    if (!Number.isFinite(timestamp)) {
      continue;
    }

    normalized.push({
      timestamp,
      method,
      subject
    });
  }

  return normalized;
}


// 9단계: burst_read 탐지 규칙
const WINDOW_MS = 10 * 60 * 1000;
const READ_LIMIT = 120;

function findBurstSubject(events) {
  const grouped = new Map();

  // 동일 사용자의 GET 사건만 묶습니다.
  for (const event of events) {
    if (event.method !== 'GET') {
      continue;
    }

    if (!grouped.has(event.subject)) {
      grouped.set(event.subject, []);
    }

    grouped.get(event.subject).push(event.timestamp);
  }

  let detectedSubject = null;
  let detectedAt = Infinity;

  for (const [subject, timestamps] of grouped) {
    timestamps.sort((a, b) => a - b);

    let left = 0;

    for (let right = 0; right < timestamps.length; right++) {

      // 10분 범위를 벗어난 이전 사건을 제외합니다.
      while (
        timestamps[right] - timestamps[left] > WINDOW_MS
      ) {
        left++;
      }

      const count = right - left + 1;

      // 정확히 120건은 정상이며 121건부터 의심입니다.
      if (count > READ_LIMIT) {
        const at = timestamps[right];

        // 여러 사용자가 의심되면 가장 먼저 폭주한 사용자를 선택합니다.
        if (
          at < detectedAt ||
          (at === detectedAt &&
            (detectedSubject === null || subject < detectedSubject))
        ) {
          detectedAt = at;
          detectedSubject = subject;
        }

        break;
      }
    }
  }

  return detectedSubject;
}

export function detect(events) {
  const normalized = readEvents(events);
  const subject = findBurstSubject(normalized);

  if (subject !== null) {
    return {
      action: 'propose_revocation',
      reasonCode: 'burst_read',
      subject
    };
  }

  return { action: 'observe' };
}
