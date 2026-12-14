import {
  readFileSync,
  writeFileSync,
  existsSync,
  appendFileSync,
  lstatSync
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

const auditPath = join(
  root, 'private', 'policy-restore-audit.jsonl'
);

const hash = data =>
  createHash('sha256').update(data).digest('hex');

const expectedFiles = [
  'decider.mjs',
  'resources.mjs',
  'allowed-routes.json',
  'db-policy.json'
];

const trustedHash = process.env.POLICY_MANIFEST_SHA256;

if (!/^[a-f0-9]{64}$/i.test(trustedHash ?? '')) {
  throw new Error('trusted_manifest_hash_required');
}

const manifestPath = join(backupDir, 'manifest.json');

if (!existsSync(manifestPath)) {
  throw new Error('backup_manifest_missing');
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

if (!existsSync(labDir)) {
  throw new Error('policy_lab_missing');
}

for (const dir of [
  join(root, 'private'),
  join(root, 'private', 'backups'),
  backupDir,
  labDir
]) {
  const info = lstatSync(dir);

  if (!info.isDirectory() || info.isSymbolicLink()) {
    throw new Error('unsafe_directory');
  }
}

const verified = new Map();
const changed = [];

// 모든 백업을 검증한 뒤 복원 대상을 결정합니다.
for (const name of expectedFiles) {
  const entries = manifest.files.filter(
    item => item.name === name
  );

  if (entries.length !== 1) {
    throw new Error('invalid_manifest_entry');
  }

  const source = join(backupDir, name);
  const target = join(labDir, name);

  if (!existsSync(source)) {
    throw new Error(`backup_missing: ${name}`);
  }

  if (!existsSync(target)) {
    throw new Error(`lab_file_missing: ${name}`);
  }

  for (const path of [source, target]) {
    const info = lstatSync(path);

    if (!info.isFile() || info.isSymbolicLink() ||
        info.nlink !== 1) {
      throw new Error('unsafe_policy_file');
    }
  }

  const data = readFileSync(source);

  if (hash(data) !== entries[0].sha256) {
    throw new Error(`backup_hash_mismatch: ${name}`);
  }

  verified.set(name, data);

  const currentHash = hash(readFileSync(target));

  if (currentHash !== entries[0].sha256) {
    changed.push({
      name,
      beforeHash: currentHash,
      afterHash: entries[0].sha256
    });
  }

  console.log(name, 'Backup SHA-256: PASS');
}

console.log('\nRestore version:', manifest.version);
console.log('Source commit:', manifest.sourceCommit);
console.log('Restore target: private/policy-lab/');
console.log('Changed files:', changed.length);

for (const item of changed) {
  console.log('\nFile:', item.name);
  console.log('Before:', item.beforeHash);
  console.log('After: ', item.afterHash);
}

// 이번 실습의 복원 대상은 decider.mjs 한 건뿐입니다.
if (changed.some(item => item.name !== 'decider.mjs')) {
  throw new Error('unexpected_restore_scope');
}

if (!process.argv.includes('--apply')) {
  console.log('\nPreview only. No files changed.');
  process.exit(0);
}

if (changed.length === 0) {
  console.log('No restoration needed.');
  process.exit(0);
}

if (existsSync(auditPath)) {
  const info = lstatSync(auditPath);

  if (!info.isFile() || info.isSymbolicLink() ||
      info.nlink !== 1) {
    throw new Error('unsafe_audit_file');
  }
}

appendFileSync(
  auditPath,
  JSON.stringify({
    at: new Date().toISOString(),
    event: 'policy_restore_started',
    version: manifest.version,
    changedFiles: changed
  }) + '\n',
  'utf8'
);

// 변경된 시험용 파일만 복원합니다.
for (const item of changed) {
  writeFileSync(
    join(labDir, item.name),
    verified.get(item.name)
  );
}

// 복원 후 전체 시험 정책의 해시를 재검증합니다.
for (const name of expectedFiles) {
  const actual = hash(
    readFileSync(join(labDir, name))
  );

  const expected = hash(verified.get(name));

  if (actual !== expected) {
    throw new Error(`restore_verification_failed: ${name}`);
  }

  console.log(name, 'Restored SHA-256: PASS');
}

// 기존 감사 기록을 덮어쓰지 않고 추가합니다.
appendFileSync(
  auditPath,
  JSON.stringify({
    at: new Date().toISOString(),
    event: 'policy_restore_completed',
    version: manifest.version,
    sourceCommit: manifest.sourceCommit,
    changedFiles: changed,
    result: 'verified'
  }) + '\n',
  'utf8'
);

console.log('\nPolicy restore: PASS');
console.log('Audit history: appended');
console.log('Production policy: unchanged');
