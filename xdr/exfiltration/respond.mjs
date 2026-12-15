import { appendFileSync } from 'node:fs';
import { isIP } from 'node:net';
import { decide } from './decide.mjs';

const MODULE_KEY = 'exfiltration';
const LOG_PATH = new URL('../alerts.log', import.meta.url);
const BLOCK_TTL_MS = 15 * 60 * 1000;

const denyRules = new Map();

function normalizeDestination(value) {
  if (typeof value !== 'string') {
    return null;
  }

  const ip = value.trim();

  return isIP(ip) === 4 ? ip : null;
}

export async function respond(alert, now = Date.now()) {
  const result = await decide(alert);

  const destination = normalizeDestination(
    alert?.data?.dstip
  );

  const alertId = alert?.id;

  const validId =
    typeof alertId === 'string' &&
    /^[A-Za-z0-9_-]{1,80}$/.test(alertId);

  if (result.action === 'record') {
    return {
      ...result,
      blocked: false
    };
  }

  const shouldBlock =
    result.action === 'block' &&
    result.confidence >= 0.85 &&
    destination !== null &&
    validId;

  if (shouldBlock) {
    denyRules.set(destination, {
      moduleKey: MODULE_KEY,
      action: 'deny',
      destination,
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
  for (const [destination, rule] of denyRules) {
    if (Date.parse(rule.expiresAt) <= now) {
      denyRules.delete(destination);
    }
  }

  return Array.from(
    denyRules.values(),
    rule => ({ ...rule })
  );
}

export function isBlocked(destination, now = Date.now()) {
  const ip = normalizeDestination(destination);

  getActiveDenyRules(now);

  return ip !== null && denyRules.has(ip);
}

export function checkXdr(destination, now = Date.now()) {
  const ip = normalizeDestination(destination);

  getActiveDenyRules(now);

  const rule = ip ? denyRules.get(ip) : null;

  return rule
    ? { denied: true, rule: { ...rule } }
    : { denied: false };
}

export function checkAdditionalAccess(
  existingDecision,
  verifiedDestination,
  now = Date.now()
) {
  if (existingDecision?.decision !== 'allow') {
    return {
      permitted: false,
      decision: existingDecision?.decision,
      reason: 'existing_policy_not_allowed'
    };
  }

  const destination = normalizeDestination(
    verifiedDestination
  );

  if (!destination) {
    return {
      permitted: false,
      reason: 'destination_not_verified'
    };
  }

  const xdr = checkXdr(destination, now);

  if (xdr.denied) {
    return {
      permitted: false,
      reason: 'xdr_temporary_destination_deny',
      evidenceAlertId: xdr.rule.evidenceAlertId
    };
  }

  return {
    permitted: true,
    reason: 'existing_policy_allowed'
  };
}