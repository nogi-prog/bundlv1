import { redirect } from 'next/navigation';
import { currentUser } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { Header } from '@/components/Header';
import { approveProductRequestAction, rejectProductRequestAction } from '@/app/actions/products';

export const dynamic = 'force-dynamic';

export default async function AdminProductsPage() {
  const user = await currentUser();
  if (!user) redirect('/login');
  if (user.role !== 'ADMIN') redirect('/');

  const pending  = await prisma.productRequest.findMany({
    where: { status: 'PENDING' },
    include: { seller: { select: { name: true } } },
    orderBy: { createdAt: 'asc' },
  });
  const resolved = await prisma.productRequest.findMany({
    where: { status: { in: ['APPROVED', 'REJECTED'] } },
    include: { seller: { select: { name: true } } },
    orderBy: { updatedAt: 'desc' },
    take: 20,
  });

  return (
    <>
      <Header activeView="seller" />
      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-10">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900">בקשות מוצרים</h1>
            <p className="text-sm text-slate-500 mt-1">אשר או דחה בקשות הוספה לקטלוג</p>
          </div>
          <a href="/seller" className="text-sm text-slate-500 hover:text-slate-800">← לוח בקרה</a>
        </div>

        {pending.length === 0 && (
          <div className="py-16 text-center bg-white rounded-2xl shadow-card">
            <div className="text-4xl mb-3">✅</div>
            <h3 className="font-semibold text-slate-800">אין בקשות ממתינות</h3>
          </div>
        )}

        {pending.length > 0 && (
          <section className="space-y-4">
            <h2 className="text-lg font-bold text-slate-900">
              ממתינות לאישור ({pending.length})
            </h2>
            {pending.map(r => (
              <div key={r.id} className="bg-white rounded-2xl shadow-card p-5 flex gap-5">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={r.image} alt={r.name} className="w-20 h-20 rounded-xl object-cover bg-slate-100 shrink-0" />
                <div className="flex-1 min-w-0">
                  <div className="text-xs text-slate-500 mb-0.5">{r.seller.name} · {r.brand} · {r.category}</div>
                  <h3 className="font-bold text-slate-900">{r.name}</h3>
                  <div className="text-sm text-slate-600 mt-0.5">₪{r.retailPrice.toLocaleString()}</div>
                  {r.description && (
                    <p className="text-xs text-slate-500 mt-1 line-clamp-2">{r.description}</p>
                  )}
                  {r.note && (
                    <p className="text-xs text-amber-700 bg-amber-50 rounded-lg px-2 py-1 mt-2 line-clamp-2">
                      💬 {r.note}
                    </p>
                  )}
                  <div className="flex gap-2 mt-4">
                    <form action={approveProductRequestAction}>
                      <input type="hidden" name="requestId" value={r.id} />
                      <button type="submit"
                        className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold transition">
                        אשר והוסף לקטלוג
                      </button>
                    </form>
                    <form action={rejectProductRequestAction}>
                      <input type="hidden" name="requestId" value={r.id} />
                      <button type="submit"
                        className="px-4 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-sm font-semibold text-slate-700 transition">
                        דחה
                      </button>
                    </form>
                  </div>
                </div>
              </div>
            ))}
          </section>
        )}

        {resolved.length > 0 && (
          <section className="space-y-3">
            <h2 className="text-lg font-bold text-slate-900">היסטוריה</h2>
            {resolved.map(r => (
              <div key={r.id} className="bg-white rounded-2xl shadow-card p-4 flex items-center gap-4 opacity-75">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={r.image} alt={r.name} className="w-12 h-12 rounded-lg object-cover bg-slate-100 shrink-0" />
                <div className="flex-1 min-w-0">
                  <div className="font-medium text-slate-900 line-clamp-1">{r.name}</div>
                  <div className="text-xs text-slate-500">{r.seller.name} · {r.brand}</div>
                </div>
                <span className={`text-xs font-medium px-2.5 py-1 rounded-full border ${
                  r.status === 'APPROVED'
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : 'bg-red-50 text-red-700 border-red-200'
                }`}>
                  {r.status === 'APPROVED' ? 'אושר' : 'נדחה'}
                </span>
              </div>
            ))}
          </section>
        )}
      </main>
    </>
  );
}
