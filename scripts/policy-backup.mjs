import {
  readFileSync,
  writeFileSync,
  existsSync,
  copyFileSync,
  constants
} from 'node:fs';

import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';

const root = process.cwd();

const backupDir = join(
  root, 'private', 'backups', 'policy-step9'
);

const hash = data =>
  createHash('sha256').update(data).digest('hex');

const git = (...args) =>
  execFileSync('git', args, {
    encoding: 'utf8'
  }).trim();

const manifestPath = join(backupDir, 'manifest.json');

if (existsSync(manifestPath)) {
  throw new Error('backup_already_exists');
}

const dbPath = join(backupDir, 'db-policy.json');

if (!existsSync(dbPath)) {
  throw new Error('db_policy_snapshot_missing');
}

const db = JSON.parse(readFileSync(dbPath, 'utf8'));

if (
  db.schema !== 'public' ||
  db.table !== 'notes' ||
  db.rls?.enabled !== true ||
  !Array.isArray(db.policies) ||
  db.policies.length !== 4 ||
  !Array.isArray(db.grants) ||
  db.grants.length === 0
) {
  throw new Error('invalid_db_policy_snapshot');
}

if (db.grants.some(item =>
  ['PUBLIC', 'anon', 'authenticated']
    .includes(item.grantee)
)) {
  throw new Error('unexpected_direct_table_grant');
}

const config = JSON.parse(
  readFileSync(join(root, 'aleph.config.json'), 'utf8')
);

if (
  config.step !== 9 ||
  !Array.isArray(config.allowedRoutes) ||
  config.allowedRoutes.length === 0
) {
  throw new Error('invalid_baseline_config');
}

// 기존 안전 정책에 수정이 없는지 확인합니다.
const policyChanges = git(
  'status', '--porcelain', '--',
  'src/decider.mjs',
  'src/resources.mjs',
  'aleph.config.json'
);

if (policyChanges) {
  throw new Error('baseline_policy_modified');
}

const commit = git('rev-parse', 'HEAD');

if (commit !==
    '8c74215c6536049668727bdf46b35eb0788e7889') {
  throw new Error('unexpected_baseline_commit');
}

for (const name of [
  'decider.mjs',
  'resources.mjs',
  'allowed-routes.json'
]) {
  if (existsSync(join(backupDir, name))) {
    throw new Error('backup_file_already_exists');
  }
}

copyFileSync(
  join(root, 'src', 'decider.mjs'),
  join(backupDir, 'decider.mjs'),
  constants.COPYFILE_EXCL
);

copyFileSync(
  join(root, 'src', 'resources.mjs'),
  join(backupDir, 'resources.mjs'),
  constants.COPYFILE_EXCL
);

writeFileSync(
  join(backupDir, 'allowed-routes.json'),
  JSON.stringify(config.allowedRoutes, null, 2) + '\n',
  { encoding: 'utf8', flag: 'wx' }
);

const files = [
  'decider.mjs',
  'resources.mjs',
  'allowed-routes.json',
  'db-policy.json'
];

const manifest = {
  schema: 'policy.backup.v1',
  version: 'step9-safe-policy',
  sourceCommit: commit,
  createdAt: new Date().toISOString(),
  algorithm: 'sha256',
  files: files.map(name => ({
    name,
    sha256: hash(readFileSync(join(backupDir, name)))
  }))
};

writeFileSync(
  manifestPath,
  JSON.stringify(manifest, null, 2) + '\n',
  { encoding: 'utf8', flag: 'wx' }
);

// 백업을 다시 읽어 실제 파일과 저장된 해시를 대조합니다.
const saved = JSON.parse(
  readFileSync(manifestPath, 'utf8')
);

for (const file of saved.files) {
  const actual = hash(
    readFileSync(join(backupDir, file.name))
  );

  if (actual !== file.sha256) {
    throw new Error('backup_hash_mismatch');
  }

  console.log(file.name, 'SHA-256: PASS');
}

console.log('Backup version:', saved.version);
console.log('Source commit:', saved.sourceCommit);
console.log('Manifest SHA-256:', hash(readFileSync(manifestPath)));
console.log('Verified files:', saved.files.length);
console.log('Policy backup: PASS');
