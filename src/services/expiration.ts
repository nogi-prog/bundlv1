/**
 * Expiration sweeper — called from /api/cron/tick.
 *
 * Two sources of time-based failure:
 *   1. ACTIVE groups whose expiresAt has passed (target not reached).
 *   2. PENDING_SELLER_DECISION groups whose decisionDeadline has passed
 *      (seller didn't act within 24h — PRD §2.6 "Default: No Action").
 */

import { prisma } from '@/lib/db';
import { paymentAdapter } from './payments';
import { GroupStatus, Prisma } from '@prisma/client';

type Tx = Prisma.TransactionClient;

async function failGroup(groupId: string, reason: string) {
  await prisma.$transaction(async (tx: Tx) => {
    const rows = await tx.$queryRaw<Array<{ id: string; status: GroupStatus }>>`
      SELECT id, status FROM "Group" WHERE id = ${groupId} FOR UPDATE
    `;
    const group = rows[0];
    if (!group) return;
    if (group.status === 'SUCCESS' || group.status === 'FAILED') return;
    if (group.status === 'PROCESSING_PAYMENT') return; // PRD §2.1 override — expiration is paused

    // Gather all authorizations to void.
    const auths = await tx.payment.findMany({
      where: { groupId, status: { in: ['AUTHORIZED', 'PENDING'] } },
      select: { idempotencyKey: true },
    });

    await tx.payment.updateMany({
      where: { groupId, status: { in: ['AUTHORIZED', 'PENDING'] } },
      data: { status: 'VOIDED' },
    });

    await tx.group.update({
      where: { id: groupId },
      data: { status: 'FAILED', decisionDeadline: null },
    });
    await tx.groupStatusHistory.create({
      data: { groupId, fromStatus: group.status, toStatus: 'FAILED', reason },
    });

    // Notify everyone still in the group.
    const joins = await tx.join.findMany({
      where: { groupId, status: { in: ['ACTIVE', 'FAILED_PAYMENT'] } },
      select: { userId: true },
    });
    const users = Array.from(new Set(joins.map(j => j.userId)));
    for (const userId of users) {
      await tx.notification.create({
        data: {
          userId, groupId, kind: 'failed',
          title: 'הקבוצה נסגרה ללא הצלחה',
          body: 'הקבוצה לא הגיעה ליעד — לא חויבת בכלל.',
        },
      });
    }

    // Mark the joins themselves as LEFT-by-expiration (keeps records for audit).
    await tx.join.updateMany({
      where: { groupId, status: 'ACTIVE' },
      data: { status: 'LEFT' },
    });

    // Release holds via the payment provider. Outside the DB work, per-row.
    // (Mock is fast, so we do it inline; real adapter should be moved post-tx.)
    await Promise.all(
      auths.map(a => paymentAdapter.void({ idempotencyKey: a.idempotencyKey }))
    );
  }, { isolationLevel: 'ReadCommitted', maxWait: 5000, timeout: 15000 });
}

export async function tick() {
  const now = new Date();

  const expiring = await prisma.group.findMany({
    where: { status: 'ACTIVE', expiresAt: { lt: now } },
    select: { id: true },
  });
  for (const g of expiring) await failGroup(g.id, 'expiration_reached_before_target');

  const pending = await prisma.group.findMany({
    where: { status: 'PENDING_SELLER_DECISION', decisionDeadline: { lt: now } },
    select: { id: true },
  });
  for (const g of pending) await failGroup(g.id, 'seller_decision_timeout');

  return {
    at: now.toISOString(),
    activeExpired: expiring.length,
    pendingExpired: pending.length,
  };
}
