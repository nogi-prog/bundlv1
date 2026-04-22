/**
 * Dev-only simulator. Lets you fast-forward a group's clock so you can exercise
 * expiration paths without waiting real time.
 *
 * Examples:
 *   POST /api/dev/simulate    { "action": "expire",   "groupId": "..." }
 *   POST /api/dev/simulate    { "action": "deadline", "groupId": "..." }
 *   POST /api/dev/simulate    { "action": "tick" }
 *
 * Guarded behind NODE_ENV !== 'production'.
 */

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { tick } from '@/services/expiration';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  if (process.env.NODE_ENV === 'production') {
    return NextResponse.json({ error: 'disabled in production' }, { status: 403 });
  }

  const body = await req.json().catch(() => ({}));
  const action = body?.action as string;
  const groupId = body?.groupId as string | undefined;

  const past = new Date(Date.now() - 60_000);

  switch (action) {
    case 'expire': {
      if (!groupId) return NextResponse.json({ error: 'groupId required' }, { status: 400 });
      await prisma.group.update({ where: { id: groupId }, data: { expiresAt: past } });
      const result = await tick();
      return NextResponse.json({ moved: groupId, ...result });
    }
    case 'deadline': {
      if (!groupId) return NextResponse.json({ error: 'groupId required' }, { status: 400 });
      await prisma.group.update({
        where: { id: groupId }, data: { decisionDeadline: past },
      });
      const result = await tick();
      return NextResponse.json({ moved: groupId, ...result });
    }
    case 'tick': {
      const result = await tick();
      return NextResponse.json(result);
    }
    default:
      return NextResponse.json({
        error: 'unknown action',
        supported: ['expire', 'deadline', 'tick'],
      }, { status: 400 });
  }
}
