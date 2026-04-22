/**
 * Cron-style sweeper endpoint.
 *
 * Hit `POST /api/cron/tick` (or `GET`) to expire groups whose deadlines have
 * passed — ACTIVE past expiresAt, or PENDING_SELLER_DECISION past decisionDeadline.
 * Safe to run repeatedly; idempotent; the underlying tick() skips terminal states
 * and PROCESSING_PAYMENT (PRD §2.1).
 *
 * In production this would be wired to a proper scheduler. For local dev you can:
 *   - hit the URL manually
 *   - run `npm run tick` (calls curl)
 */

import { NextResponse } from 'next/server';
import { tick } from '@/services/expiration';

export const dynamic = 'force-dynamic';

async function run() {
  const result = await tick();
  return NextResponse.json(result);
}

export async function GET()  { return run(); }
export async function POST() { return run(); }
