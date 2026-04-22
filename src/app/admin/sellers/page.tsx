import { redirect } from 'next/navigation';
import { currentUser } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { Header } from '@/components/Header';
import { approveSellerAction, rejectSellerAction } from '@/app/actions/admin';

export const dynamic = 'force-dynamic';

export default async function AdminSellersPage() {
  const user = await currentUser();
  if (!user) redirect('/login');
  if (user.role !== 'ADMIN') redirect('/');

  const pending = await prisma.seller.findMany({
    where: { approved: false },
    include: { user: { select: { name: true, email: true, createdAt: true } } },
    orderBy: { createdAt: 'asc' },
  });

  const approved = await prisma.seller.findMany({
    where: { approved: true },
    include: { user: { select: { name: true, email: true } } },
    orderBy: { createdAt: 'desc' },
    take: 20,
  });

  return (
    <>
      <Header activeView="seller" />
      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-10">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">ניהול מוכרים</h1>
          <p className="text-sm text-slate-500 mt-1">אישור ודחיית בקשות מוכרים</p>
        </div>

        <section>
          <h2 className="text-lg font-bold text-slate-900 mb-4">
            ממתינות לאישור
            {pending.length > 0 && (
              <span className="mr-2 text-sm font-semibold bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full">
                {pending.length}
              </span>
            )}
          </h2>

          {pending.length === 0 ? (
            <div className="bg-white rounded-2xl shadow-card py-12 text-center text-slate-500 text-sm">
              אין בקשות ממתינות
            </div>
          ) : (
            <div className="grid gap-4">
              {pending.map(s => (
                <div key={s.id} className="bg-white rounded-2xl shadow-card p-5 flex flex-col sm:flex-row gap-4 sm:items-center">
                  <div className="flex-1 min-w-0">
                    <div className="font-semibold text-slate-900">{s.name}</div>
                    <div className="text-sm text-slate-500 mt-0.5">{s.user.email}</div>
                    <div className="text-xs text-slate-400 mt-1">
                      {s.pickupLocation} · {s.pickupHours}
                    </div>
                  </div>
                  <div className="flex gap-2 shrink-0">
                    <form action={approveSellerAction}>
                      <input type="hidden" name="sellerId" value={s.id} />
                      <button
                        type="submit"
                        className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold transition"
                      >
                        אשר
                      </button>
                    </form>
                    <form action={rejectSellerAction}>
                      <input type="hidden" name="sellerId" value={s.id} />
                      <button
                        type="submit"
                        className="px-4 py-2 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 text-sm font-semibold transition"
                      >
                        דחה
                      </button>
                    </form>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section>
          <h2 className="text-lg font-bold text-slate-900 mb-4">מוכרים פעילים</h2>
          <div className="grid gap-3">
            {approved.map(s => (
              <div key={s.id} className="bg-white rounded-2xl shadow-card px-5 py-4 flex items-center gap-4">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-brand-600 to-violet-600 flex items-center justify-center text-white font-bold text-sm shrink-0">
                  {s.name.charAt(0)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-medium text-slate-900">{s.name}</div>
                  <div className="text-xs text-slate-500">{s.user.email} · {s.pickupLocation}</div>
                </div>
                <span className="text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-100 px-2.5 py-1 rounded-full">
                  פעיל
                </span>
              </div>
            ))}
            {approved.length === 0 && (
              <div className="text-sm text-slate-400 text-center py-8">אין מוכרים פעילים עדיין</div>
            )}
          </div>
        </section>
      </main>
    </>
  );
}
