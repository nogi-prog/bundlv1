'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { requireUser, requireSeller } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { HOUR } from '@/lib/formatters';
import {
  joinGroup as svcJoinGroup,
  leaveGroup as svcLeaveGroup,
  acceptPartial as svcAcceptPartial,
  reopenGroup as svcReopenGroup,
} from '@/services/groups';

export async function joinGroupAction(formData: FormData) {
  const user = await requireUser();
  const groupId = String(formData.get('groupId') ?? '');
  const quantity = Number(formData.get('quantity') ?? 1);

  if (!groupId) return { ok: false as const, error: 'חסר מזהה קבוצה' };
  if (!Number.isFinite(quantity) || quantity < 1) {
    return { ok: false as const, error: 'כמות לא חוקית' };
  }

  try {
    const result = await svcJoinGroup({ userId: user.id, groupId, quantity });
    revalidatePath('/');
    revalidatePath('/my-groups');
    revalidatePath(`/groups/${groupId}`);
    return { ok: true as const, ...result };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'שגיאה לא ידועה';
    return { ok: false as const, error: message };
  }
}

export async function leaveGroupAction(formData: FormData) {
  const user = await requireUser();
  const groupId = String(formData.get('groupId') ?? '');
  if (!groupId) return;

  try {
    await svcLeaveGroup({ userId: user.id, groupId });
  } catch {
    // swallow — page will revalidate and show current state
  }
  revalidatePath('/');
  revalidatePath('/my-groups');
  revalidatePath(`/groups/${groupId}`);
}

export async function acceptPartialAction(formData: FormData) {
  const { user } = await requireSeller();
  const groupId = String(formData.get('groupId') ?? '');
  if (!groupId) return;
  await svcAcceptPartial({ sellerUserId: user.id, groupId });
  revalidatePath('/seller');
  revalidatePath(`/groups/${groupId}`);
}

export async function reopenGroupAction(formData: FormData) {
  const { user } = await requireSeller();
  const groupId = String(formData.get('groupId') ?? '');
  if (!groupId) return;
  await svcReopenGroup({ sellerUserId: user.id, groupId });
  revalidatePath('/seller');
  revalidatePath(`/groups/${groupId}`);
}

export async function goToGroup(formData: FormData) {
  const groupId = String(formData.get('groupId') ?? '');
  if (groupId) redirect(`/groups/${groupId}`);
}

export async function createGroupAction(
  _prev: { error: string } | null,
  formData: FormData,
): Promise<{ error: string } | null> {
  const { seller } = await requireSeller();

  const existingProductId = String(formData.get('productId') ?? '').trim();
  const pricePerUnit      = Number(formData.get('pricePerUnit'));
  const targetUnits       = Number(formData.get('targetUnits'));
  const durationHours     = Number(formData.get('durationHours') ?? 48);

  if (!Number.isFinite(pricePerUnit) || pricePerUnit <= 0) {
    return { error: 'מחיר קבוצה לא חוקי' };
  }
  if (!Number.isFinite(targetUnits) || targetUnits < 1) {
    return { error: 'יעד יחידות לא חוקי' };
  }

  const expiresAt = new Date(Date.now() + durationHours * HOUR);

  // Product must come from the approved catalog.
  if (!existingProductId) return { error: 'יש לבחור מוצר מהקטלוג. להוספת מוצר חדש פנה לאדמין.' };
  const catalogProduct = await prisma.product.findUnique({ where: { id: existingProductId, approved: true } });
  if (!catalogProduct) return { error: 'המוצר שנבחר לא נמצא בקטלוג' };

  const productId = catalogProduct.id;
  // Use catalog values as the source of truth for snapshot + retailPrice
  const name        = catalogProduct.name;
  const brand       = catalogProduct.brand;
  const category    = catalogProduct.category;
  const image       = catalogProduct.image;
  const description = catalogProduct.description;
  const retailPrice = catalogProduct.retailPrice;

  const group = await prisma.group.create({
    data: {
      sellerId: seller.id,
      productId,
      productSnapshot: { name, brand, category, image, description },
      pricePerUnit,
      retailPrice,
      targetUnits,
      expiresAt,
    },
  });

  // Notify users watching this category.
  const watchers = await prisma.categoryWatch.findMany({
    where: { category },
    select: { userId: true },
  });
  if (watchers.length > 0) {
    await prisma.notification.createMany({
      data: watchers.map(w => ({
        userId: w.userId,
        groupId: group.id,
        kind: 'new_group',
        title: `קבוצה חדשה בקטגוריה ${category}`,
        body: `${name} · ${new Intl.NumberFormat('he-IL', { style: 'currency', currency: 'ILS', maximumFractionDigits: 0 }).format(pricePerUnit)}`,
      })),
    });
  }

  revalidatePath('/seller');
  revalidatePath('/');
  redirect('/seller');
}
