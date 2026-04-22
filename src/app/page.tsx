import { Suspense } from 'react';
import { prisma } from '@/lib/db';
import { currentUser } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { Header } from '@/components/Header';
import { GroupsFilter } from '@/components/GroupsFilter';

export const dynamic = 'force-dynamic';

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ seller_pending?: string }>;
}) {
  const user = await currentUser();
  if (!user) redirect('/login');
  if (user.role === 'SELLER' || user.role === 'ADMIN') redirect('/seller');

  const sp = await searchParams;
  const sellerPending = sp.seller_pending === '1';

  const [activeGroups, watches] = await Promise.all([
    prisma.group.findMany({ where: { status: 'ACTIVE' }, orderBy: { expiresAt: 'asc' } }),
    prisma.categoryWatch.findMany({ where: { userId: user.id }, select: { category: true } }),
  ]);
  const watchedCategories = watches.map(w => w.category);

  return (
    <>
      <Header activeView="home" />
      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        {sellerPending && (
          <div className="bg-amber-50 border border-amber-200 rounded-2xl px-5 py-4 text-sm text-amber-800">
            <span className="font-semibold">הבקשה שלך התקבלה!</span> נודיע לך ברגע שהיא תאושר.
          </div>
        )}

        {activeGroups.length === 0 ? (
          <div className="py-20 text-center">
            <div className="text-5xl mb-3">🛒</div>
            <h3 className="text-lg font-semibold text-slate-800">אין קבוצות פעילות כרגע</h3>
            <p className="text-sm text-slate-500 mt-1">חזור/י מאוחר יותר</p>
          </div>
        ) : (
          <Suspense fallback={<div className="py-10 text-center text-slate-400 text-sm">טוען...</div>}>
            <GroupsFilter groups={activeGroups} watchedCategories={watchedCategories} />
          </Suspense>
        )}
      </main>
    </>
  );
}
