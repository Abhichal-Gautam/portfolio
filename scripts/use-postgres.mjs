#!/usr/bin/env node
/**
 * Switches prisma/schema.prisma between SQLite (dev) and PostgreSQL (production).
 *   node scripts/use-postgres.mjs          → postgresql
 *   node scripts/use-postgres.mjs sqlite   → back to sqlite
 */
import { readFileSync, writeFileSync } from 'node:fs';

const target = (process.argv[2] ?? 'postgresql').toLowerCase();
if (!['sqlite', 'postgresql'].includes(target)) {
  console.error('Usage: node scripts/use-postgres.mjs [sqlite|postgresql]');
  process.exit(1);
}

const file = 'prisma/schema.prisma';
const schema = readFileSync(file, 'utf8');
const updated = schema.replace(/provider = "(sqlite|postgresql)"/, `provider = "${target}"`);

if (updated === schema) {
  console.log(`Schema already uses ${target}.`);
  process.exit(0);
}

writeFileSync(file, updated);
console.log(`✔ prisma/schema.prisma now uses ${target}.`);
console.log('Next steps:');
console.log(`  1. Set DATABASE_URL in .env${target === 'postgresql' ? ' (e.g. postgresql://user:pass@host:5432/db?sslmode=require)' : ''}`);
console.log(`  2. npx prisma generate`);
console.log(`  3. ${target === 'postgresql' ? 'npx prisma migrate deploy' : 'npx prisma db push'}`);
console.log(`  4. npm run db:seed   # only creates the admin if none exists`);
