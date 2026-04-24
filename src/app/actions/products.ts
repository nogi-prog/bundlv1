'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { requireSeller, requireUser } from '@/lib/auth';
import { prisma } from '@/lib/db';

export async function requestProductAction(
  _prev: { error: string } | null,
  formData: FormData,
): Promise<{ error: string } | null> {
  const { seller } = await requireSeller();

  const name        = String(formData.get('name') ?? '').trim();
  const brand       = String(formData.get('brand') ?? '').trim();
  const category    = String(formData.get('category') ?? '').trim();
  const image       = String(formData.get('image') ?? '').trim();
  const description = String(formData.get('description') ?? '').trim();
  const retailPrice = Number(formData.get('retailPrice'));
  const note        = String(formData.get('note') ?? '').trim();

  if (!name || !brand || !category || !image) {
    return { error: 'יש למלא שם, מותג, קטגוריה ותמונה' };
  }
  if (!Number.isFinite(retailPrice) || retailPrice <= 0) {
    return { error: 'מחיר קמעונאי לא חוקי' };
  }

  await prisma.productRequest.create({
    data: { sellerId: seller.id, name, brand, category, image, description, retailPrice, note: note || null },
  });

  revalidatePath('/seller/request-product');
  redirect('/seller/request-product?sent=1');
}

export async function approveProductRequestAction(formData: FormData) {
  const user = await requireUser();
  if (user.role !== 'ADMIN') throw new Error('FORBIDDEN');

  const requestId = String(formData.get('requestId') ?? '');
  const req = await prisma.productRequest.findUnique({ where: { id: requestId } });
  if (!req) return;

  await prisma.$transaction([
    prisma.product.create({
      data: { name: req.name, brand: req.brand, category: req.category,
        image: req.image, description: req.description, retailPrice: req.retailPrice, approved: true },
    }),
    prisma.productRequest.update({ where: { id: requestId }, data: { status: 'APPROVED' } }),
  ]);

  revalidatePath('/admin/products');
}

export async function rejectProductRequestAction(formData: FormData) {
  const user = await requireUser();
  if (user.role !== 'ADMIN') throw new Error('FORBIDDEN');

  const requestId = String(formData.get('requestId') ?? '');
  await prisma.productRequest.update({ where: { id: requestId }, data: { status: 'REJECTED' } });
  revalidatePath('/admin/products');
}
