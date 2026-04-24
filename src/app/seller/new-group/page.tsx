import { redirect } from 'next/navigation';
import { currentUser } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { Header } from '@/components/Header';
import { NewGroupForm } from './NewGroupForm';
import { readSnapshot } from '@/lib/snapshot';

export default async function NewGroupPage({
  searchParams,
}: {
  searchParams: Promise<{ from?: string }>;
}) {
  const user = await currentUser();
  if (!user) redirect('/login');
  if (user.role !== 'SELLER' && user.role !== 'ADMIN') redirect('/');

  const seller = await prisma.seller.findFirst({ where: { userId: user.id } });
  if (!seller) redirect('/seller');

  const [{ from }, products] = await Promise.all([
    searchParams,
    prisma.product.findMany({ where: { approved: true }, orderBy: { name: 'asc' } }),
  ]);

  let prefill: {
    productId?: string; name?: string; brand?: string; category?: string;
    image?: string; description?: string; pricePerUnit?: number;
    retailPrice?: number; targetUnits?: number;
  } | undefined;

  if (from) {
    const source = await prisma.group.findUnique({
      where: { id: from, sellerId: seller.id },
      select: { productId: true, productSnapshot: true, pricePerUnit: true, retailPrice: true, targetUnits: true },
    });
    if (source) {
      const snap = readSnapshot(source.productSnapshot);
      prefill = {
        productId:    source.productId ?? undefined,
        name:         snap.name,
        brand:        snap.brand,
        category:     snap.category,
        image:        snap.image,
        description:  snap.description,
        pricePerUnit: source.pricePerUnit,
        retailPrice:  source.retailPrice,
        targetUnits:  source.targetUnits,
      };
    }
  }

  return (
    <>
      <Header activeView="seller" />
      <main className="max-w-2xl mx-auto px-4 sm:px-6 py-8">
        <div className="mb-6">
          <h1 className="text-2xl font-extrabold text-slate-900">
            {prefill ? 'פתח קבוצה מחדש' : 'פתח קבוצה חדשה'}
          </h1>
          <p className="text-sm text-slate-500 mt-1">בחר מוצר מהקטלוג או הוסף חדש</p>
        </div>
        <NewGroupForm prefill={prefill} products={products} />
      </main>
    </>
  );
}
