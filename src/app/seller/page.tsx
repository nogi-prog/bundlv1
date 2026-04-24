import Link from 'next/link';
import { redirect } from 'next/navigation';
import { prisma } from '@/lib/db';
import { currentUser } from '@/lib/auth';
import { Header } from '@/components/Header';
import { StatusBadge } from '@/components/StatusBadge';
import { ProgressBar } from '@/components/ProgressBar';
import { Countdown } from '@/components/Countdown';
import { DecisionCard } from './DecisionCard';
import { readSnapshot } from '@/lib/snapshot';
import { formatILS, isUrgent } from '@/lib/formatters';
import { TrendUp, Package, Users, Alert } from '@/components/Icons';

export const dynamic = 'force-dynamic';

export default async function SellerDashboard() {
  const user = await currentUser();
  if (!user) redirect('/login');
  if (user.role !== 'SELLER' && user.role !== 'ADMIN') redirect('/');

  const seller = await prisma.seller.findFirst({ where: { userId: user.id } });
  if (!seller) {
    if (user.role !== 'ADMIN') {
      return (
        <>
          <Header activeView="seller" />
          <main className="max-w-4xl mx-auto px-4 sm:px-6 py-10 text-center">
            <h1 className="text-xl font-bold">אין חשבון מוכר</h1>
            <p className="text-sm text-slate-500 mt-2">צור קשר עם הצוות.</p>
          </main>
        </>
      );
    }

    // Admin overview — all groups across all sellers
    const [allGroups, allPayments, pendingProductRequests] = await Promise.all([
      prisma.group.findMany({
        include: { seller: { select: { name: true } } },
        orderBy: [{ status: 'asc' }, { createdAt: 'desc' }],
      }),
      prisma.payment.aggregate({ where: { status: 'CAPTURED' }, _sum: { amount: true } }),
      prisma.productRequest.count({ where: { status: 'PENDING' } }),
    ]);
    const needsDecision = allGroups.filter(g => g.status === 'PENDING_SELLER_DECISION');
    const active = allGroups.filter(g => g.status === 'ACTIVE' || g.status === 'PROCESSING_PAYMENT');
    const successful = allGroups.filter(g => g.status === 'SUCCESS');

    return (
      <>
        <Header activeView="seller" />
        <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6 space-y-8">
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900">פאנל ניהול</h1>
            <p className="text-sm text-slate-500 mt-1">סקירה כללית של כל הקבוצות במערכת</p>
          </div>
          <Link
            href="/admin/products"
            className="shrink-0 inline-flex items-center gap-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-sm font-semibold px-4 py-2.5 rounded-xl transition"
          >
            בקשות מוצרים
            {pendingProductRequests > 0 && (
              <span className="bg-amber-500 text-white text-xs font-bold px-1.5 py-0.5 rounded-full">
                {pendingProductRequests}
              </span>
            )}
          </Link>

          <section className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <StatCard label="קבוצות פעילות" value={active.length} icon={<Package className="w-5 h-5 text-brand-600" />} />
            <StatCard label="ממתינות להחלטה" value={needsDecision.length} icon={<Alert className="w-5 h-5 text-amber-600" />} danger={needsDecision.length > 0} />
            <StatCard label="קבוצות שהושלמו" value={successful.length} icon={<TrendUp className="w-5 h-5 text-emerald-600" />} />
            <StatCard label="סה״כ הכנסות" value={formatILS(allPayments._sum.amount ?? 0)} icon={<Users className="w-5 h-5 text-violet-600" />} />
          </section>

          {active.length > 0 && (
            <section>
              <h2 className="text-lg font-bold text-slate-900 mb-3">קבוצות פעילות</h2>
              <div className="grid md:grid-cols-2 gap-4">
                {active.map(g => <GroupRow key={g.id} group={g} sellerName={g.seller.name} />)}
              </div>
            </section>
          )}

          {needsDecision.length > 0 && (
            <section>
              <h2 className="text-lg font-bold text-slate-900 mb-3 inline-flex items-center gap-2">
                <Alert className="w-5 h-5 text-amber-600" /> דורש החלטה ({needsDecision.length})
              </h2>
              <div className="grid md:grid-cols-2 gap-4">
                {needsDecision.map(g => <GroupRow key={g.id} group={g} sellerName={g.seller.name} />)}
              </div>
            </section>
          )}

          {allGroups.length === 0 && (
            <div className="py-20 text-center bg-white rounded-2xl shadow-card">
              <div className="text-5xl mb-3">📦</div>
              <h3 className="text-lg font-semibold text-slate-800">אין קבוצות במערכת</h3>
            </div>
          )}
        </main>
      </>
    );
  }

  const groups = await prisma.group.findMany({
    where: { sellerId: seller.id },
    orderBy: [{ status: 'asc' }, { createdAt: 'desc' }],
  });

  const needsDecision = groups.filter((g) => g.status === 'PENDING_SELLER_DECISION');
  const active = groups.filter((g) => g.status === 'ACTIVE' || g.status === 'PROCESSING_PAYMENT');
  const closed = groups.filter((g) => g.status === 'SUCCESS' || g.status === 'FAILED');

  // Stats
  const successful = groups.filter((g) => g.status === 'SUCCESS');
  const totalRevenue = await prisma.payment.aggregate({
    where: { status: 'CAPTURED', group: { sellerId: seller.id } },
    _sum: { amount: true },
  });
  const totalUnits = successful.reduce((s, g) => s + g.currentUnits, 0);

  return (
    <>
      <Header activeView="seller" />
      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6 space-y-8">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900">לוח בקרה · {seller.name}</h1>
            <p className="text-sm text-slate-500 mt-1">
              סקירה של הקבוצות הפעילות, הסגורות וההחלטות שממתינות
            </p>
          </div>
          <Link
            href="/seller/new-group"
            className="shrink-0 inline-flex items-center gap-2 bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold px-4 py-2.5 rounded-xl shadow-soft transition"
          >
            + פתח קבוצה חדשה
          </Link>
        </div>

        <section className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <StatCard label="קבוצות פעילות" value={active.length} icon={<Package className="w-5 h-5 text-brand-600" />} />
          <StatCard label="ממתינות להחלטה" value={needsDecision.length} icon={<Alert className="w-5 h-5 text-amber-600" />} danger={needsDecision.length > 0} />
          <StatCard label="קבוצות שהושלמו" value={successful.length} icon={<TrendUp className="w-5 h-5 text-emerald-600" />} />
          <StatCard label="סה״כ הכנסות" value={formatILS(totalRevenue._sum.amount ?? 0)} icon={<Users className="w-5 h-5 text-violet-600" />} />
        </section>

        {needsDecision.length > 0 && (
          <section>
            <h2 className="text-lg font-bold text-slate-900 mb-3 inline-flex items-center gap-2">
              <Alert className="w-5 h-5 text-amber-600" />
              דורש החלטה ({needsDecision.length})
            </h2>
            <div className="grid gap-4">
              {needsDecision.map((g) => <DecisionCard key={g.id} groupId={g.id} />)}
            </div>
          </section>
        )}

        {active.length > 0 && (
          <section>
            <h2 className="text-lg font-bold text-slate-900 mb-3">קבוצות פעילות</h2>
            <div className="grid md:grid-cols-2 gap-4">
              {active.map((g) => <GroupRow key={g.id} group={g} />)}
            </div>
          </section>
        )}

        {closed.length > 0 && (
          <section>
            <h2 className="text-lg font-bold text-slate-900 mb-3">היסטוריה</h2>
            <div className="grid md:grid-cols-2 gap-4">
              {closed.map((g) => <GroupRow key={g.id} group={g} showReopen />)}
            </div>
          </section>
        )}

        {groups.length === 0 && (
          <div className="py-20 text-center bg-white rounded-2xl shadow-card">
            <div className="text-5xl mb-3">📦</div>
            <h3 className="text-lg font-semibold text-slate-800">עדיין אין לך קבוצות</h3>
            <p className="text-sm text-slate-500 mt-1">פתח את הקבוצה הראשונה שלך עכשיו</p>
            <Link
              href="/seller/new-group"
              className="mt-5 inline-flex items-center gap-2 bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold px-5 py-2.5 rounded-xl shadow-soft transition"
            >
              + פתח קבוצה חדשה
            </Link>
          </div>
        )}
      </main>
    </>
  );
}

function StatCard({ label, value, icon, danger }: {
  label: string; value: string | number; icon: React.ReactNode; danger?: boolean;
}) {
  return (
    <div className={
      'bg-white rounded-2xl shadow-card p-4 ' +
      (danger ? 'border-2 border-amber-200 bg-amber-50/50' : '')
    }>
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-slate-500">{label}</span>
        {icon}
      </div>
      <div className="mt-2 text-2xl font-extrabold text-slate-900">{value}</div>
    </div>
  );
}

function GroupRow({ group, sellerName, showReopen }: {
  group: Awaited<ReturnType<typeof prisma.group.findMany>>[number];
  sellerName?: string;
  showReopen?: boolean;
}) {
  const snap = readSnapshot(group.productSnapshot);
  const urgent = isUrgent(group);
  return (
    <div className="bg-white rounded-2xl shadow-card p-4 flex gap-4">
      <Link href={`/groups/${group.id}`} className="flex gap-4 flex-1 min-w-0 hover:opacity-90 transition">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={snap.image} alt={snap.name} className="w-20 h-20 rounded-xl object-cover bg-slate-100 shrink-0" />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <StatusBadge status={group.status} />
            {sellerName && <span className="text-xs text-slate-400">{sellerName}</span>}
          </div>
          <h3 className="font-semibold text-slate-900 line-clamp-1">{snap.name}</h3>
          <div className="text-xs text-slate-500 mt-0.5">
            {formatILS(group.pricePerUnit)} ליחידה · {group.peopleCount} משתתפים
          </div>
          <div className="mt-2">
            <ProgressBar current={group.currentUnits} target={group.targetUnits} urgent={urgent} />
            <div className="mt-1 flex items-center justify-between text-xs text-slate-500">
              <span>{group.currentUnits}/{group.targetUnits} יחידות</span>
              {group.status === 'ACTIVE' && (
                <Countdown expiresAt={group.expiresAt} urgent={urgent} iconClass="w-3 h-3" />
              )}
            </div>
          </div>
        </div>
      </Link>
      {showReopen && (
        <div className="shrink-0 flex items-start pt-1">
          <Link
            href={`/seller/new-group?from=${group.id}`}
            className="text-xs font-semibold text-brand-600 hover:text-brand-800 border border-brand-200 hover:border-brand-400 px-2.5 py-1.5 rounded-lg transition whitespace-nowrap"
          >
            פתח שוב
          </Link>
        </div>
      )}
    </div>
  );
}
