import {
  readFileSync,
  writeFileSync,
  existsSync,
  mkdirSync,
  copyFileSync,
  constants
} from 'node:fs';

import { createHash } from 'node:crypto';
import { join } from 'node:path';

const root = process.cwd();

const backupDir = join(
  root, 'private', 'backups', 'policy-step9'
);

const labDir = join(
  root, 'private', 'policy-lab'
);

const hash = data =>
  createHash('sha256').update(data).digest('hex');

const expectedFiles = [
  'decider.mjs',
  'resources.mjs',
  'allowed-routes.json',
  'db-policy.json'
];

const manifestPath = join(backupDir, 'manifest.json');

if (!existsSync(manifestPath)) {
  throw new Error('backup_manifest_missing');
}

const trustedHash = process.env.POLICY_MANIFEST_SHA256;

if (!/^[a-f0-9]{64}$/i.test(trustedHash ?? '')) {
  throw new Error('trusted_manifest_hash_required');
}

const manifestBytes = readFileSync(manifestPath);

if (hash(manifestBytes) !== trustedHash.toLowerCase()) {
  throw new Error('manifest_hash_mismatch');
}

const manifest = JSON.parse(
  manifestBytes.toString('utf8')
);

if (
  manifest.schema !== 'policy.backup.v1' ||
  manifest.version !== 'step9-safe-policy' ||
  manifest.algorithm !== 'sha256' ||
  manifest.sourceCommit !==
    '8c74215c6536049668727bdf46b35eb0788e7889' ||
  !Array.isArray(manifest.files) ||
  manifest.files.length !== expectedFiles.length
) {
  throw new Error('invalid_manifest');
}

// 모든 백업 파일을 먼저 검증합니다.
for (const name of expectedFiles) {
  const matches = manifest.files.filter(
    item => item.name === name
  );

  if (matches.length !== 1) {
    throw new Error('invalid_manifest_entry');
  }

  const path = join(backupDir, name);

  if (!existsSync(path)) {
    throw new Error(`backup_missing: ${name}`);
  }

  if (hash(readFileSync(path)) !== matches[0].sha256) {
    throw new Error(`backup_hash_mismatch: ${name}`);
  }

  console.log(name, 'SHA-256: PASS');
}

console.log('Backup version:', manifest.version);
console.log('Source commit:', manifest.sourceCommit);

const original = readFileSync(
  join(backupDir, 'decider.mjs'),
  'utf8'
);

const before =
  'if (request.deviceRegistered !== true) {';

const after =
  'if (request.deviceRegistered === true) {';

if (original.split(before).length !== 2) {
  throw new Error('expected_rule_not_found');
}

if (existsSync(labDir)) {
  throw new Error('policy_lab_already_exists');
}

const modified = original.replace(before, after);

console.log('\nPlanned change:');
console.log('Target: private/policy-lab/decider.mjs');
console.log('- ' + before);
console.log('+ ' + after);
console.log('Production policy: unchanged');

// 명시적으로 실행을 승인한 경우에만 사본을 생성합니다.
if (!process.argv.includes('--apply')) {
  console.log('\nPreview only. No files changed.');
  process.exit(0);
}

mkdirSync(labDir, { recursive: false });

for (const name of expectedFiles) {
  copyFileSync(
    join(backupDir, name),
    join(labDir, name),
    constants.COPYFILE_EXCL
  );
}

writeFileSync(
  join(labDir, 'decider.mjs'),
  modified,
  'utf8'
);

console.log('\nPolicy comparison:');

for (const name of expectedFiles) {
  const backupHash = hash(
    readFileSync(join(backupDir, name))
  );

  const labHash = hash(
    readFileSync(join(labDir, name))
  );

  console.log(
    name,
    backupHash === labHash ? 'UNCHANGED' : 'CHANGED'
  );
}

console.log('Simulation: COMPLETE');
