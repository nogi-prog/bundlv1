import { redirect } from 'next/navigation';
import { currentUser } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { Header } from '@/components/Header';
import { RequestForm } from './RequestForm';

export default async function RequestProductPage({
  searchParams,
}: {
  searchParams: Promise<{ sent?: string }>;
}) {
  const user = await currentUser();
  if (!user) redirect('/login');
  if (user.role !== 'SELLER' && user.role !== 'ADMIN') redirect('/');

  const { sent } = await searchParams;

  const seller = await prisma.seller.findFirst({ where: { userId: user.id } });
  if (!seller) redirect('/seller');

  const myRequests = await prisma.productRequest.findMany({
    where: { sellerId: seller.id },
    orderBy: { createdAt: 'desc' },
    take: 10,
  });

  return (
    <>
      <Header activeView="seller" />
      <main className="max-w-2xl mx-auto px-4 sm:px-6 py-8 space-y-8">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">בקש הוספת מוצר</h1>
          <p className="text-sm text-slate-500 mt-1">
            מוצר שיאושר על ידי האדמין יתווסף לקטלוג ותוכל לפתוח עליו קבוצה
          </p>
        </div>

        {sent === '1' && (
          <div className="bg-emerald-50 border border-emerald-200 rounded-2xl px-5 py-4 text-sm text-emerald-800">
            <span className="font-semibold">הבקשה נשלחה!</span> האדמין יבדוק אותה בקרוב.
          </div>
        )}

        <div className="bg-white rounded-2xl shadow-card p-6">
          <RequestForm />
        </div>

        {myRequests.length > 0 && (
          <section>
            <h2 className="text-lg font-bold text-slate-900 mb-3">הבקשות שלי</h2>
            <div className="space-y-3">
              {myRequests.map(r => (
                <div key={r.id} className="bg-white rounded-2xl shadow-card p-4 flex items-center gap-4">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={r.image} alt={r.name} className="w-12 h-12 rounded-lg object-cover bg-slate-100 shrink-0" />
                  <div className="flex-1 min-w-0">
                    <div className="font-medium text-slate-900 line-clamp-1">{r.name}</div>
                    <div className="text-xs text-slate-500">{r.brand} · {r.category}</div>
                  </div>
                  <StatusChip status={r.status} />
                </div>
              ))}
            </div>
          </section>
        )}
      </main>
    </>
  );
}

function StatusChip({ status }: { status: string }) {
  const map: Record<string, string> = {
    PENDING:  'bg-amber-50 text-amber-700 border-amber-200',
    APPROVED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    REJECTED: 'bg-red-50 text-red-700 border-red-200',
  };
  const labels: Record<string, string> = { PENDING: 'ממתין', APPROVED: 'אושר', REJECTED: 'נדחה' };
  return (
    <span className={`text-xs font-medium px-2.5 py-1 rounded-full border ${map[status] ?? map.PENDING}`}>
      {labels[status] ?? status}
    </span>
  );
}
