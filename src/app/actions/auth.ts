'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { setSession, clearSession, requireUser } from '@/lib/auth';
import { prisma } from '@/lib/db';

export async function loginAs(userId: string) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw new Error('User not found');
  await setSession(userId);
  revalidatePath('/', 'layout');
  redirect(user.role === 'SELLER' || user.role === 'ADMIN' ? '/seller' : '/');
}

export async function logout() {
  await clearSession();
  redirect('/login');
}

export async function requestSellerAction(
  _prev: { error: string } | null,
  formData: FormData,
): Promise<{ error: string } | null> {
  const user = await requireUser();
  if (user.role === 'SELLER' || user.role === 'ADMIN') redirect('/seller');

  const name = String(formData.get('name') ?? '').trim();
  const pickupLocation = String(formData.get('pickupLocation') ?? '').trim();
  const pickupHours = String(formData.get('pickupHours') ?? '').trim();

  if (!name || !pickupLocation || !pickupHours) {
    return { error: 'יש למלא את כל השדות' };
  }

  const existing = await prisma.seller.findUnique({ where: { userId: user.id } });
  if (existing) {
    if (existing.approved) redirect('/seller');
    return { error: 'הבקשה שלך כבר נמצאת בבדיקה. נחזור אליך בקרוב.' };
  }

  await prisma.seller.create({
    data: { userId: user.id, name, pickupLocation, pickupHours, approved: false },
  });

  revalidatePath('/');
  redirect('/?seller_pending=1');
}
