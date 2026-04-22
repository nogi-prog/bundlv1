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

  const { from } = await searchParams;
  let prefill = undefined;

  if (from) {
    const source = await prisma.group.findUnique({
      where: { id: from, sellerId: seller.id },
      select: { productSnapshot: true, pricePerUnit: true, retailPrice: true, targetUnits: true },
    });
    if (source) {
      const snap = readSnapshot(source.productSnapshot);
      prefill = {
        name: snap.name,
        brand: snap.brand,
        category: snap.category,
        image: snap.image,
        description: snap.description,
        pricePerUnit: source.pricePerUnit,
        retailPrice: source.retailPrice,
        targetUnits: source.targetUnits,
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
          <p className="text-sm text-slate-500 mt-1">מלא את פרטי המוצר והגדרות הקבוצה</p>
        </div>
        <NewGroupForm prefill={prefill} />
      </main>
    </>
  );
}
