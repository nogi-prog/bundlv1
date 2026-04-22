'use server';

import { revalidatePath } from 'next/cache';
import { requireUser } from '@/lib/auth';
import { prisma } from '@/lib/db';

export async function toggleCategoryWatch(
  _prev: { watching: boolean } | null,
  formData: FormData,
): Promise<{ watching: boolean }> {
  const user = await requireUser();
  const category = String(formData.get('category') ?? '').trim();
  if (!category) return { watching: false };

  const existing = await prisma.categoryWatch.findUnique({
    where: { userId_category: { userId: user.id, category } },
  });

  if (existing) {
    await prisma.categoryWatch.delete({
      where: { userId_category: { userId: user.id, category } },
    });
    revalidatePath('/');
    return { watching: false };
  }

  await prisma.categoryWatch.create({ data: { userId: user.id, category } });
  revalidatePath('/');
  return { watching: true };
}
