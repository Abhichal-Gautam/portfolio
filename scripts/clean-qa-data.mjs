#!/usr/bin/env node
/** Removes rows created by the automated tests (smoke + browser QA). */
import { PrismaClient } from '@prisma/client';
const db = new PrismaClient();
const messages = await db.contactMessage.deleteMany({
  where: { OR: [{ email: { in: ['qa@example.com', 'smoke@example.com'] } }, { name: { in: ['QA Tester', 'Smoke Tester'] } }] },
});
const sessions = await db.session.deleteMany({ where: { userAgent: 'smoke-test' } });
const events = await db.analyticsEvent.deleteMany({ where: { path: { in: ['/smoke-test'] } } });
console.log(`removed: ${messages.count} test messages, ${sessions.count} test sessions, ${events.count} test events`);
console.log(`messages remaining: ${await db.contactMessage.count()}`);
await db.$disconnect();
