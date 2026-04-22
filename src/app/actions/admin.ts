'use server';

import { revalidatePath } from 'next/cache';
import { requireUser } from '@/lib/auth';
import { prisma } from '@/lib/db';

async function requireAdmin() {
  const user = await requireUser();
  if (user.role !== 'ADMIN') throw new Error('FORBIDDEN');
  return user;
}

export async function approveSellerAction(formData: FormData) {
  await requireAdmin();
  const sellerId = String(formData.get('sellerId') ?? '');
  const seller = await prisma.seller.findUnique({ where: { id: sellerId } });
  if (!seller) return;

  await prisma.$transaction([
    prisma.seller.update({ where: { id: sellerId }, data: { approved: true } }),
    prisma.user.update({ where: { id: seller.userId }, data: { role: 'SELLER' } }),
    prisma.notification.create({
      data: {
        userId: seller.userId,
        kind: 'seller_approved',
        title: 'הבקשה שלך אושרה!',
        body: 'ברוך הבא — כעת תוכל לפתוח קבוצות קנייה.',
      },
    }),
  ]);

  revalidatePath('/admin/sellers');
}

export async function rejectSellerAction(formData: FormData) {
  await requireAdmin();
  const sellerId = String(formData.get('sellerId') ?? '');
  const seller = await prisma.seller.findUnique({ where: { id: sellerId } });
  if (!seller) return;

  await prisma.$transaction([
    prisma.seller.delete({ where: { id: sellerId } }),
    prisma.notification.create({
      data: {
        userId: seller.userId,
        kind: 'seller_rejected',
        title: 'הבקשה שלך נדחתה',
        body: 'צור קשר עם הצוות לפרטים נוספים.',
      },
    }),
  ]);

  revalidatePath('/admin/sellers');
}
