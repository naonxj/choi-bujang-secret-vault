import {
  existsSync,
  readFileSync,
  writeFileSync,
  mkdirSync
} from 'node:fs'

import { execFileSync } from 'node:child_process'

import { decide, RULE_IDS } from '../src/decider.mjs'
import { detect } from '../src/detect.mjs'

import {
  checkDecider
} from './decider-test.mjs'

import {
  checkDetection
} from './detect-test.mjs'

const checkedAt = () => new Date().toISOString()

const commit = execFileSync(
  'git',
  ['rev-parse', 'HEAD'],
  { encoding: 'utf8' }
).trim()

const decisionChecks = await checkDecider({
  decide,
  ruleIds: RULE_IDS
})

const detectionChecks = await checkDetection(detect)

function summarize(checks) {
  return {
    source: 'local_fixture',
    total: checks.length,
    passed: checks.filter(
      item => item.passed === true
    ).length,
    failed: checks.filter(
      item => item.passed !== true
    ).length,
    checkedAt: checkedAt()
  }
}

function readRecovery() {
  const path = 'private/policy-restore-audit.jsonl'

  const unknown = {
    source: 'local_restore_audit',
    version: null,
    sourceCommit: null,
    checkedAt: null,
    integrityStatus: 'unknown',
    restoreStatus: 'unexecuted'
  }

  if (!existsSync(path)) {
    return unknown
  }

  try {
    const rows = readFileSync(path, 'utf8')
      .split(/\r?\n/)
      .filter(line => line.trim())
      .map(line => JSON.parse(line))

    const result = rows.at(-1)

    if (
      result?.event !== 'policy_restore_completed' ||
      result?.result !== 'verified' ||
      result?.version !== 'step9-safe-policy' ||
      result?.sourceCommit !==
        '8c74215c6536049668727bdf46b35eb0788e7889' ||
      !Number.isFinite(Date.parse(result.at))
    ) {
      return {
        ...unknown,
        restoreStatus: 'unknown'
      }
    }

    return {
      source: 'local_restore_audit',
      version: result.version,
      sourceCommit: result.sourceCommit,
      checkedAt: result.at,
      integrityStatus: 'verified',
      restoreStatus: 'verified'
    }

  } catch {
    return {
      ...unknown,
      restoreStatus: 'unknown'
    }
  }
}

const evidence = {
  schema: 'byteback.evidence.v1',
  generatedAt: checkedAt(),
  sourceCommit: commit,

  decision: {
    ruleIds: [...RULE_IDS],
    fixture: summarize(decisionChecks),
    engineStatus: 'unknown'
  },

  detection: {
    ruleId: 'burst_read',
    fixture: summarize(detectionChecks),
    engineStatus: 'unknown'
  },

  revocation: {
    source: 'student_device_registry',
    status: 'unknown',
    engineStatus: 'unexecuted'
  },

  recovery: readRecovery(),

  official: {
    total: 41,
    passed: 0,
    failed: 0,
    unknown: 41,
    status: 'not_received'
  }
}

mkdirSync('artifacts', {
  recursive: true
})

writeFileSync(
  'artifacts/operations-evidence.json',
  JSON.stringify(evidence, null, 2) + '\n',
  'utf8'
)

console.log(JSON.stringify(evidence, null, 2))

console.log('\nOperations evidence generated.')