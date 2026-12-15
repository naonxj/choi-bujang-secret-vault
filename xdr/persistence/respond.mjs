import { appendFileSync } from 'node:fs';
import { isIP } from 'node:net';
import { decide } from './decide.mjs';

const MODULE_KEY = 'persistence';
const LOG_PATH = new URL('../alerts.log', import.meta.url);
const BLOCK_TTL_MS = 15 * 60 * 1000;

const denyRules = new Map();

export async function respond(alert, now = Date.now()) {
  const result = await decide(alert);

  const srcip = alert?.data?.srcip;
  const alertId = alert?.id;

  if (result.action === 'record') {
    return {
      ...result,
      blocked: false
    };
  }

  const validSource =
    typeof srcip === 'string' &&
    isIP(srcip) !== 0;

  const validId =
    typeof alertId === 'string' &&
    /^[A-Za-z0-9_-]{1,80}$/.test(alertId);

  const shouldBlock =
    result.action === 'block' &&
    result.confidence >= 0.85 &&
    validSource &&
    validId;

  if (shouldBlock) {
    denyRules.set(srcip, {
      moduleKey: MODULE_KEY,
      action: 'deny',
      sourceIp: srcip,
      expiresAt: new Date(
        now + BLOCK_TTL_MS
      ).toISOString(),
      evidenceAlertId: alertId,
      reason: result.reason
    });
  }

  const entry = {
    timestamp: new Date(now).toISOString(),
    moduleKey: MODULE_KEY,
    alertId: validId ? alertId : null,
    srcip: validSource ? srcip : null,
    action: shouldBlock ? 'block' : 'alert',
    confidence: result.confidence,
    reason: result.reason
  };

  appendFileSync(
    LOG_PATH,
    JSON.stringify(entry) + '\n',
    'utf8'
  );

  return {
    ...result,
    blocked: shouldBlock
  };
}

export function getActiveDenyRules(now = Date.now()) {
  for (const [ip, rule] of denyRules) {
    if (Date.parse(rule.expiresAt) <= now) {
      denyRules.delete(ip);
    }
  }

  return Array.from(
    denyRules.values(),
    rule => ({ ...rule })
  );
}

export function isBlocked(sourceIp, now = Date.now()) {
  return getActiveDenyRules(now).some(
    rule => rule.sourceIp === sourceIp
  );
}

export function checkXdr(sourceIp, now = Date.now()) {
  const rule = getActiveDenyRules(now).find(
    item => item.sourceIp === sourceIp
  );

  return rule
    ? { denied: true, rule }
    : { denied: false };
}

export function checkAdditionalAccess(
  existingDecision,
  verifiedSourceIp,
  now = Date.now()
) {
  if (existingDecision?.decision !== 'allow') {
    return {
      permitted: false,
      reason: 'existing_policy_not_allowed'
    };
  }

  if (
    typeof verifiedSourceIp !== 'string' ||
    isIP(verifiedSourceIp) === 0
  ) {
    return {
      permitted: false,
      reason: 'source_not_verified'
    };
  }

  const xdr = checkXdr(verifiedSourceIp, now);

  if (xdr.denied) {
    return {
      permitted: false,
      reason: 'xdr_temporary_deny',
      evidenceAlertId: xdr.rule.evidenceAlertId
    };
  }

  return {
    permitted: true,
    reason: 'existing_policy_allowed'
  };
}