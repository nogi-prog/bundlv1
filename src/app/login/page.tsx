import { prisma } from '@/lib/db';
import { loginAs } from '@/app/actions/auth';

export const dynamic = 'force-dynamic';

export default async function LoginPage() {
  const users = await prisma.user.findMany({
    orderBy: [{ role: 'asc' }, { name: 'asc' }],
    include: { seller: { select: { name: true, approved: true } } },
  });

  const badgeLabel: Record<string, string> = {
    BUYER: 'קונה',
    SELLER: 'מוכר',
    ADMIN: 'מנהל',
  };
  const behaviorLabel: Record<string, string> = {
    ok: 'תשלום תקין',
    fail: 'תשלום תמיד נכשל',
    flaky: 'תשלום מתנדנד (50%)',
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-gradient-to-br from-slate-50 to-brand-50">
      <div className="max-w-lg w-full bg-white rounded-3xl shadow-card p-8">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-brand-600 to-violet-600 flex items-center justify-center shadow-pop">
            <span className="text-white font-black text-xl">B</span>
          </div>
          <div>
            <h1 className="text-2xl font-extrabold">ברוכים הבאים ל־Bundl</h1>
            <p className="text-sm text-slate-500">מצב פיתוח · בחר/י משתמש להיכנס</p>
          </div>
        </div>

        <div className="space-y-2">
          {users.map((u) => (
            <form key={u.id} action={async () => { 'use server'; await loginAs(u.id); }}>
              <button
                type="submit"
                className="w-full text-right p-4 rounded-xl border border-slate-200 hover:border-brand-400 hover:bg-brand-50/40 transition group flex items-center gap-3"
              >
                <div className="w-10 h-10 rounded-full bg-slate-100 group-hover:bg-brand-100 flex items-center justify-center text-slate-600 group-hover:text-brand-700 font-bold text-sm">
                  {u.name.charAt(0)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-semibold text-slate-900">{u.name}</span>
                    <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                      {badgeLabel[u.role]}
                    </span>
                    {u.role === 'BUYER' && (
                      <span
                        className={
                          'text-[11px] font-medium px-2 py-0.5 rounded-full ' +
                          (u.paymentBehavior === 'ok'
                            ? 'bg-emerald-50 text-emerald-700'
                            : u.paymentBehavior === 'fail'
                              ? 'bg-rose-50 text-rose-700'
                              : 'bg-amber-50 text-amber-700')
                        }
                      >
                        {behaviorLabel[u.paymentBehavior]}
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-slate-500 truncate">{u.email}</div>
                  {u.seller && (
                    <div className="text-xs text-brand-700 mt-0.5">חנות: {u.seller.name}</div>
                  )}
                </div>
              </button>
            </form>
          ))}
        </div>

        <p className="mt-6 text-xs text-center text-slate-400">
          סביבת פיתוח · ללא סיסמאות · בוחרים משתמש ומתחילים
        </p>
      </div>
    </div>
  );
}
