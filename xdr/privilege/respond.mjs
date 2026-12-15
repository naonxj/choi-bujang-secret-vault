import { appendFileSync } from 'node:fs';
import { isIP } from 'node:net';
import { decide } from './decide.mjs';

const MODULE_KEY = 'privilege';
const LOG_PATH = new URL('../alerts.log', import.meta.url);
const BLOCK_TTL_MS = 15 * 60 * 1000;

const denyRules = new Map();

function normalizeAccount(value) {
  if (typeof value !== 'string') {
    return null;
  }

  const account = value.trim().toLowerCase();

  return /^(?:user\d{2,6}|admin\d{2,6}|svc-lab)$/.test(account)
    ? account
    : null;
}

function normalizeSource(value) {
  if (typeof value !== 'string') {
    return null;
  }

  const source = value.trim().toLowerCase();

  return isIP(source) !== 0
    ? source
    : null;
}

function accessKey(account, sourceIp) {
  const user = normalizeAccount(account);
  const ip = normalizeSource(sourceIp);

  if (!user || !ip) {
    return null;
  }

  return JSON.stringify([user, ip]);
}

export async function respond(alert, now = Date.now()) {
  const result = await decide(alert);

  const account = normalizeAccount(
    alert?.data?.srcuser
  );

  const sourceIp = normalizeSource(
    alert?.data?.srcip
  );

  const key = accessKey(account, sourceIp);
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
    key !== null &&
    validId;

  if (shouldBlock) {
    denyRules.set(key, {
      moduleKey: MODULE_KEY,
      action: 'deny',
      account,
      sourceIp,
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
  for (const [key, rule] of denyRules) {
    if (Date.parse(rule.expiresAt) <= now) {
      denyRules.delete(key);
    }
  }

  return Array.from(
    denyRules.values(),
    rule => ({ ...rule })
  );
}

export function isBlocked(
  account,
  sourceIp,
  now = Date.now()
) {
  const key = accessKey(account, sourceIp);

  getActiveDenyRules(now);

  return key !== null && denyRules.has(key);
}

export function checkXdr(
  account,
  sourceIp,
  now = Date.now()
) {
  const key = accessKey(account, sourceIp);

  getActiveDenyRules(now);

  const rule = key ? denyRules.get(key) : null;

  return rule
    ? { denied: true, rule: { ...rule } }
    : { denied: false };
}

export function checkAdditionalAccess(
  existingDecision,
  verifiedAccount,
  verifiedSourceIp,
  now = Date.now()
) {
  if (existingDecision?.decision !== 'allow') {
    return {
      permitted: false,
      reason: 'existing_policy_not_allowed'
    };
  }

  const key = accessKey(
    verifiedAccount,
    verifiedSourceIp
  );

  if (!key) {
    return {
      permitted: false,
      reason: 'access_identity_not_verified'
    };
  }

  const xdr = checkXdr(
    verifiedAccount,
    verifiedSourceIp,
    now
  );

  if (xdr.denied) {
    return {
      permitted: false,
      reason: 'xdr_temporary_session_deny',
      evidenceAlertId: xdr.rule.evidenceAlertId
    };
  }

  return {
    permitted: true,
    reason: 'existing_policy_allowed'
  };
}