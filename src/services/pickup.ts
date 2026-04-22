/** Seller redeems a pickup code. Enforces single-use (PRD §5.2). */
import { prisma } from '@/lib/db';

export async function redeemPickupCode(opts: { code: string; sellerUserId: string }) {
  const { code, sellerUserId } = opts;
  return prisma.$transaction(async (tx) => {
    const pickup = await tx.pickupCode.findUnique({
      where: { code },
      include: { group: { include: { seller: true } } },
    });
    if (!pickup) throw new Error('קוד לא נמצא');
    if (pickup.group.seller.userId !== sellerUserId) throw new Error('הקוד שייך למוכר אחר');
    if (pickup.redeemed) throw new Error('הקוד כבר נוצל');

    await tx.pickupCode.update({
      where: { id: pickup.id },
      data: { redeemed: true, redeemedAt: new Date() },
    });

    return { pickup };
  });
}
