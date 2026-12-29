#!/usr/bin/env node
/**
 * Database + uploads backup.
 *   node scripts/backup.mjs            → ./backups/portfolio-<timestamp>.tar.gz
 *   node scripts/backup.mjs --db-only  → database file only
 *
 * For PostgreSQL use `pg_dump` instead (see docs/DATABASE.md).
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, copyFileSync, existsSync, rmSync } from 'node:fs';
import { join } from 'node:path';

const stamp = new Date().toISOString().replace(/[:.]/g, '-');
const dir = 'backups';
mkdirSync(dir, { recursive: true });

const dbFile = 'prisma/data/portfolio.db';
const altDbFile = 'data/portfolio.db';
const source = existsSync(dbFile) ? dbFile : altDbFile;

if (!existsSync(source)) {
  console.error('No SQLite database found. If you are on PostgreSQL, use pg_dump (docs/DATABASE.md).');
  process.exit(1);
}

const staging = join(dir, `.staging-${stamp}`);
mkdirSync(staging, { recursive: true });
copyFileSync(source, join(staging, 'portfolio.db'));

const dbOnly = process.argv.includes('--db-only');
if (!dbOnly && existsSync('storage')) {
  execFileSync('cp', ['-R', 'storage', join(staging, 'storage')]);
}

const archive = join(dir, `portfolio-${stamp}.tar.gz`);
execFileSync('tar', ['-czf', archive, '-C', staging, '.']);
rmSync(staging, { recursive: true, force: true });

console.log(`✔ Backup written to ${archive}`);
console.log('  Restore with: tar -xzf ' + archive + ' -C .   (stop the app first)');
