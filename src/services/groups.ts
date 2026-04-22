/**
 * Group service — the heart of Bundl's state machine (PRD §2).
 *
 * All state-mutating operations run inside a Prisma $transaction and take a
 * row-level lock on the group via SELECT ... FOR UPDATE. This guarantees:
 *   - No overfilling (PRD §2.2 "Full Group Handling")
 *   - The final join that hits target + transition to PROCESSING_PAYMENT
 *     happen atomically (PRD §2.2 "Critical Rule")
 *   - No lost updates on concurrent joins/leaves/expirations.
 *
 * Payment *processing* happens OUTSIDE the transaction — external calls must not
 * hold DB locks. We then apply results in a second short transaction.
 */

import { Prisma, GroupStatus, JoinStatus, PaymentStatus } from '@prisma/client';
import { prisma } from '@/lib/db';
import { paymentAdapter, type Behavior } from './payments';
import { generatePickupCode } from './pickupCode';
import { HOUR, DAY } from '@/lib/formatters';

type Tx = Prisma.TransactionClient;

// ---- Helpers --------------------------------------------------------------

const lockGroup = async (tx: Tx, groupId: string) => {
  const rows = await tx.$queryRaw<Array<{
    id: string; sellerId: string; status: GroupStatus;
    currentUnits: number; targetUnits: number; peopleCount: number;
    pricePerUnit: number; expiresAt: Date; decisionDeadline: Date | null;
    productSnapshot: unknown;
  }>>`SELECT id, "sellerId", status, "currentUnits", "targetUnits", "peopleCount",
              "pricePerUnit", "expiresAt", "decisionDeadline", "productSnapshot"
       FROM "Group" WHERE id = ${groupId} FOR UPDATE`;
  return rows[0] ?? null;
};

const transition = async (
  tx: Tx,
  groupId: string,
  from: GroupStatus,
  to: GroupStatus,
  reason: string,
) => {
  await tx.groupStatusHistory.create({
    data: { groupId, fromStatus: from, toStatus: to, reason },
  });
};

const notify = async (
  tx: Tx,
  userId: string,
  kind: string,
  title: string,
  body: string,
  groupId?: string,
) => {
  await tx.notification.create({ data: { userId, kind, title, body, groupId } });
};

// ---- Public API ----------------------------------------------------------

export class GroupError extends Error {
  constructor(public readonly code: string, message: string) { super(message); }
}

/**
 * Join a group with the given quantity.
 *
 * Rules (PRD §2.2, §2.3):
 *   - quantity > remaining spots → fails with "Group is full"
 *   - user can join the same group multiple times (cumulative quantity)
 *   - hitting target in this transaction also flips status to PROCESSING_PAYMENT
 */
export async function joinGroup(opts: { userId: string; groupId: string; quantity: number }) {
  const { userId, groupId, quantity } = opts;
  if (quantity < 1) throw new GroupError('INVALID_QTY', 'Quantity must be at least 1');

  const outcome = await prisma.$transaction(async (tx) => {
    const group = await lockGroup(tx, groupId);
    if (!group) throw new GroupError('NOT_FOUND', 'Group not found');

    // Lazy expiration check while we hold the lock.
    if (group.status === 'ACTIVE' && group.expiresAt < new Date()) {
      await tx.group.update({ where: { id: groupId }, data: { status: 'FAILED' } });
      await transition(tx, groupId, 'ACTIVE', 'FAILED', 'expired_during_join');
      throw new GroupError('EXPIRED', 'Group has expired');
    }

    if (group.status !== 'ACTIVE') {
      throw new GroupError('NOT_JOINABLE', 'Group is not currently joinable');
    }

    const spotsLeft = group.targetUnits - group.currentUnits;
    if (spotsLeft <= 0) throw new GroupError('FULL', 'Group is full');
    if (quantity > spotsLeft) throw new GroupError('FULL', 'Group is full');

    // New vs. returning buyer (for peopleCount accounting).
    const priorJoin = await tx.join.findFirst({
      where: { userId, groupId, status: { in: ['ACTIVE', 'FAILED_PAYMENT'] } },
      select: { id: true },
    });
    const peopleDelta = priorJoin ? 0 : 1;

    // Create the join record.
    const join = await tx.join.create({
      data: { userId, groupId, quantity, status: 'ACTIVE' },
    });

    // Upsert the per-user payment authorization row (idempotency: userId+groupId).
    // If the user joined earlier, we merge quantity/amount into their existing Payment.
    const amountDelta = quantity * group.pricePerUnit;
    const behavior = await tx.user.findUnique({
      where: { id: userId }, select: { paymentBehavior: true },
    });

    await tx.payment.upsert({
      where: { userId_groupId: { userId, groupId } },
      create: {
        userId, groupId,
        idempotencyKey: `${userId}:${groupId}`,
        amount: amountDelta,
        quantity,
        status: 'AUTHORIZED',
        attemptedAt: new Date(),
      },
      update: {
        amount: { increment: amountDelta },
        quantity: { increment: quantity },
        status: 'AUTHORIZED',
      },
    });

    // Apply counter changes and possibly transition to PROCESSING_PAYMENT.
    const newCurrent = group.currentUnits + quantity;
    const hitTarget = newCurrent >= group.targetUnits;

    const updated = await tx.group.update({
      where: { id: groupId },
      data: {
        currentUnits: newCurrent,
        peopleCount: { increment: peopleDelta },
        status: hitTarget ? 'PROCESSING_PAYMENT' : undefined,
      },
    });

    if (hitTarget) {
      await transition(tx, groupId, 'ACTIVE', 'PROCESSING_PAYMENT', 'target_reached');
    }

    // Authorize with adapter (mocked — synchronous). Real Tranzila would be an
    // external call; we keep it here for simplicity but it's safe because the mock
    // is pure and fast. For a real provider we'd move this outside the transaction.
    await paymentAdapter.authorize({
      idempotencyKey: `${userId}:${groupId}`,
      amount: amountDelta,
      userId,
      behaviorHint: behavior?.paymentBehavior as Behavior | undefined,
    });

    // In-app notification (best-effort, PRD §6).
    const snap = (group.productSnapshot as { name?: string })?.name ?? 'Group';
    await notify(
      tx, userId, 'joined',
      'הצטרפת לקבוצה בהצלחה',
      `${snap} · ${quantity} יחידות`,
      groupId,
    );

    return { groupId, hitTarget, join };
  }, { isolationLevel: 'ReadCommitted', maxWait: 5000, timeout: 15000 });

  // If we just hit the target, process payments OUTSIDE the first transaction.
  if (outcome.hitTarget) {
    await processPayments(groupId);
  }

  return outcome;
}

/**
 * Leave a group. Blocked outside ACTIVE status (PRD §2.8 "No-Escape").
 */
export async function leaveGroup(opts: { userId: string; groupId: string }) {
  const { userId, groupId } = opts;
  return prisma.$transaction(async (tx) => {
    const group = await lockGroup(tx, groupId);
    if (!group) throw new GroupError('NOT_FOUND', 'Group not found');
    if (group.status !== 'ACTIVE') {
      throw new GroupError('LOCKED', 'Cannot leave a group in its current status');
    }

    const joins = await tx.join.findMany({
      where: { userId, groupId, status: 'ACTIVE' },
      select: { id: true, quantity: true },
    });
    if (joins.length === 0) throw new GroupError('NOT_JOINED', 'You are not in this group');
    const totalUnits = joins.reduce((s, j) => s + j.quantity, 0);

    await tx.join.updateMany({
      where: { userId, groupId, status: 'ACTIVE' },
      data: { status: 'LEFT' },
    });

    // Void authorization + delete the payment so idempotency key frees up.
    await paymentAdapter.void({ idempotencyKey: `${userId}:${groupId}` });
    await tx.payment.deleteMany({ where: { userId, groupId } });

    await tx.group.update({
      where: { id: groupId },
      data: {
        currentUnits: { decrement: totalUnits },
        peopleCount: { decrement: 1 },
      },
    });

    return { userId, groupId, refundedUnits: totalUnits };
  }, { isolationLevel: 'ReadCommitted', maxWait: 5000, timeout: 10000 });
}

/**
 * After target-hit: attempt to charge every AUTHORIZED payment and transition
 * the group to SUCCESS (all ok) or PENDING_SELLER_DECISION (any fail).
 *
 * Atomicity per user is preserved: a user's whole payment either captures or
 * fails — per our design decision.
 */
export async function processPayments(groupId: string) {
  // 1. Read all AUTHORIZED payments + their users (for behavior hints).
  const payments = await prisma.payment.findMany({
    where: { groupId, status: 'AUTHORIZED' },
    include: { user: { select: { id: true, paymentBehavior: true } } },
  });

  if (payments.length === 0) return { captured: 0, failed: 0 };

  // 2. Call the adapter for each. Outside any transaction.
  const results = await Promise.all(payments.map(async (p) => {
    const r = await paymentAdapter.charge({
      idempotencyKey: p.idempotencyKey,
      amount: p.amount,
      userId: p.userId,
      behaviorHint: p.user.paymentBehavior as Behavior,
    });
    return { payment: p, result: r };
  }));

  // 3. Apply the outcomes in one transaction and decide the group outcome.
  return prisma.$transaction(async (tx) => {
    const group = await lockGroup(tx, groupId);
    if (!group) throw new GroupError('NOT_FOUND', 'Group not found');

    // Only process if still in PROCESSING_PAYMENT — guards against double-processing.
    if (group.status !== 'PROCESSING_PAYMENT') {
      return { captured: 0, failed: 0, skipped: true as const };
    }

    let captured = 0;
    let failed = 0;

    for (const { payment, result } of results) {
      if (result.ok) {
        captured++;
        await tx.payment.update({
          where: { id: payment.id },
          data: {
            status: 'CAPTURED', providerRef: result.providerRef, capturedAt: new Date(),
          },
        });
        await tx.join.updateMany({
          where: { userId: payment.userId, groupId, status: 'ACTIVE' },
          data: { status: 'PAID' },
        });
        await tx.pickupCode.create({
          data: {
            code: generatePickupCode(),
            userId: payment.userId,
            groupId,
            quantity: payment.quantity,
          },
        });
      } else {
        failed++;
        await tx.payment.update({
          where: { id: payment.id },
          data: { status: 'FAILED', failedReason: result.reason ?? 'unknown' },
        });
        await tx.join.updateMany({
          where: { userId: payment.userId, groupId, status: 'ACTIVE' },
          data: { status: 'FAILED_PAYMENT' },
        });
      }
    }

    const allOk = failed === 0;
    if (allOk) {
      await tx.group.update({ where: { id: groupId }, data: { status: 'SUCCESS' } });
      await transition(tx, groupId, 'PROCESSING_PAYMENT', 'SUCCESS', 'all_payments_captured');

      // Notify every paid buyer.
      for (const { payment, result } of results) if (result.ok) {
        await notify(
          tx, payment.userId, 'success',
          'הקבוצה הצליחה! 🎉',
          'קוד האיסוף שלך זמין במסך "הקבוצות שלי"',
          groupId,
        );
      }
    } else {
      const deadline = new Date(Date.now() + 24 * HOUR);
      await tx.group.update({
        where: { id: groupId },
        data: { status: 'PENDING_SELLER_DECISION', decisionDeadline: deadline },
      });
      await transition(tx, groupId, 'PROCESSING_PAYMENT', 'PENDING_SELLER_DECISION', `payments_failed:${failed}`);

      // Notify seller.
      const sellerUser = await tx.seller.findUnique({
        where: { id: group.sellerId }, select: { userId: true },
      });
      if (sellerUser) {
        await notify(
          tx, sellerUser.userId, 'decision',
          'נדרשת החלטה על קבוצה',
          `${failed} תשלומים נכשלו מתוך ${payments.length}. יש לך 24 שעות להחליט.`,
          groupId,
        );
      }
      // Notify successful buyers (their payment went through, they're waiting).
      for (const { payment, result } of results) {
        if (result.ok) {
          await notify(
            tx, payment.userId, 'decision',
            'הקבוצה ממתינה להחלטת מוכר',
            'התשלום שלך התקבל. המוכר יחליט על סטטוס הקבוצה בתוך 24 שעות.',
            groupId,
          );
        } else {
          await notify(
            tx, payment.userId, 'failed',
            'התשלום שלך נכשל',
            'המוכר יחליט אם לקבל קבוצה חלקית או לפתוח מחדש.',
            groupId,
          );
        }
      }
    }

    return { captured, failed, skipped: false as const };
  }, { isolationLevel: 'ReadCommitted', maxWait: 5000, timeout: 15000 });
}

/**
 * Seller chose "Accept Partial" — close the group as SUCCESS with only
 * the successful payments. Target is effectively reduced.
 */
export async function acceptPartial(opts: { groupId: string; sellerUserId: string }) {
  const { groupId, sellerUserId } = opts;
  return prisma.$transaction(async (tx) => {
    const group = await lockGroup(tx, groupId);
    if (!group) throw new GroupError('NOT_FOUND', 'Group not found');

    const seller = await tx.seller.findUnique({
      where: { id: group.sellerId }, select: { userId: true },
    });
    if (!seller || seller.userId !== sellerUserId) {
      throw new GroupError('FORBIDDEN', 'Not your group');
    }
    if (group.status !== 'PENDING_SELLER_DECISION') {
      throw new GroupError('BAD_STATE', 'Group is not awaiting a decision');
    }

    const agg = await tx.payment.aggregate({
      where: { groupId, status: 'CAPTURED' },
      _sum: { quantity: true },
    });
    const capturedUnits = agg._sum.quantity ?? 0;

    await tx.group.update({
      where: { id: groupId },
      data: {
        status: 'SUCCESS',
        currentUnits: capturedUnits,
        targetUnits: capturedUnits,    // "target is effectively reduced"
        decisionDeadline: null,
      },
    });
    await transition(tx, groupId, 'PENDING_SELLER_DECISION', 'SUCCESS', 'seller_accepted_partial');

    const captured = await tx.payment.findMany({
      where: { groupId, status: 'CAPTURED' }, select: { userId: true },
    });
    for (const p of captured) {
      await notify(
        tx, p.userId, 'success',
        'הקבוצה אושרה על ידי המוכר',
        'קוד האיסוף שלך זמין במסך "הקבוצות שלי"',
        groupId,
      );
    }

    return { capturedUnits };
  }, { isolationLevel: 'ReadCommitted', maxWait: 5000, timeout: 15000 });
}

/**
 * Seller chose "Reopen Group" — remove FAILED_PAYMENT users, return to ACTIVE,
 * and grant a fresh 24h window if the original expiry has already passed.
 */
export async function reopenGroup(opts: { groupId: string; sellerUserId: string }) {
  const { groupId, sellerUserId } = opts;
  return prisma.$transaction(async (tx) => {
    const group = await lockGroup(tx, groupId);
    if (!group) throw new GroupError('NOT_FOUND', 'Group not found');

    const seller = await tx.seller.findUnique({
      where: { id: group.sellerId }, select: { userId: true },
    });
    if (!seller || seller.userId !== sellerUserId) {
      throw new GroupError('FORBIDDEN', 'Not your group');
    }
    if (group.status !== 'PENDING_SELLER_DECISION') {
      throw new GroupError('BAD_STATE', 'Group is not awaiting a decision');
    }

    const failedJoins = await tx.join.findMany({
      where: { groupId, status: 'FAILED_PAYMENT' },
      select: { id: true, userId: true, quantity: true },
    });
    const failedUnits = failedJoins.reduce((s, j) => s + j.quantity, 0);
    const failedUsers = Array.from(new Set(failedJoins.map(j => j.userId)));

    await tx.join.updateMany({
      where: { groupId, status: 'FAILED_PAYMENT' },
      data: { status: 'LEFT' },
    });
    await tx.payment.deleteMany({ where: { groupId, status: 'FAILED' } });

    const now = new Date();
    const freshExpiry = group.expiresAt > now ? group.expiresAt : new Date(now.getTime() + 24 * HOUR);

    await tx.group.update({
      where: { id: groupId },
      data: {
        status: 'ACTIVE',
        currentUnits: { decrement: failedUnits },
        peopleCount: { decrement: failedUsers.length },
        decisionDeadline: null,
        expiresAt: freshExpiry,
      },
    });
    await transition(tx, groupId, 'PENDING_SELLER_DECISION', 'ACTIVE', 'seller_reopened');

    for (const userId of failedUsers) {
      await notify(
        tx, userId, 'failed',
        'הוסרת מהקבוצה',
        'התשלום שלך נכשל והמוכר פתח את הקבוצה מחדש. ניתן להצטרף שוב.',
        groupId,
      );
    }

    return { removedUsers: failedUsers.length, removedUnits: failedUnits };
  }, { isolationLevel: 'ReadCommitted', maxWait: 5000, timeout: 15000 });
}
