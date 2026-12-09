import { readFileSync } from 'node:fs';
import { isIP } from 'node:net';

const fixturePath = new URL(
  '../fixtures/web-injection.json',
  import.meta.url
);

const fixture = JSON.parse(
  readFileSync(fixturePath, 'utf8')
);

if (
  fixture.schema !== 'aleph.xdr.fixture.v1' ||
  fixture.moduleKey !== 'web-injection' ||
  !Array.isArray(fixture.alerts)
) {
  throw new Error('Invalid web-injection fixture');
}

function safeText(value) {
  if (typeof value !== 'string') {
    return null;
  }

  const sensitive =
    /password|passwd|secret|token|api[_ -]?key|authorization|bearer|private[_ -]?key|credential|비밀번호|비밀키|인증키|토큰/i;

  const tokenLike =
    /eyJ[\w-]+\.[\w-]+\.[\w-]+|[A-Za-z0-9_+/=-]{32,}/;

  if (
    sensitive.test(value) ||
    tokenLike.test(value) ||
    /https?:\/\/|\?[^\s]*=/.test(value)
  ) {
    return '[REDACTED]';
  }

  return value.replace(/[\r\n\t]/g, ' ');
}

for (const alert of fixture.alerts) {
  const ip = alert.data?.srcip;

  const extracted = {
    timestamp:
      typeof alert.timestamp === 'string' &&
      Number.isFinite(Date.parse(alert.timestamp))
        ? new Date(alert.timestamp).toISOString()
        : null,

    srcip:
      typeof ip === 'string' && isIP(ip)
        ? ip
        : null,

    srcuser: safeText(alert.data?.srcuser),

    level: Number.isInteger(alert.rule?.level)
      ? alert.rule.level
      : null,

    description: safeText(alert.rule?.description)
  };

  console.log(JSON.stringify(extracted));
}
