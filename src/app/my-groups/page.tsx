import Link from 'next/link';
import { redirect } from 'next/navigation';
import { prisma } from '@/lib/db';
import { currentUser } from '@/lib/auth';
import { Header } from '@/components/Header';
import { StatusBadge } from '@/components/StatusBadge';
import { ProgressBar } from '@/components/ProgressBar';
import { Countdown } from '@/components/Countdown';
import { PickupCodeCard } from './PickupCodeCard';
import { readSnapshot } from '@/lib/snapshot';
import { formatILS, isUrgent } from '@/lib/formatters';
import { Users, TrendUp, Package, Check } from '@/components/Icons';

export const dynamic = 'force-dynamic';

export default async function MyGroupsPage() {
  const user = await currentUser();
  if (!user) redirect('/login');
  if (user.role === 'SELLER' || user.role === 'ADMIN') redirect('/seller');

  const payments = await prisma.payment.findMany({
    where: { userId: user.id },
    include: { group: { include: { seller: { select: { name: true } } } } },
    orderBy: { createdAt: 'desc' },
  });
  const pickupCodes = await prisma.pickupCode.findMany({ where: { userId: user.id } });
  const codeByGroup = new Map(pickupCodes.map(p => [p.groupId, p]));

  const active    = payments.filter(p => ['ACTIVE', 'PROCESSING_PAYMENT', 'PENDING_SELLER_DECISION'].includes(p.group.status));
  const succeeded = payments.filter(p => p.group.status === 'SUCCESS');
  const failed    = payments.filter(p => p.group.status === 'FAILED');

  const totalSpent    = payments.filter(p => p.status === 'CAPTURED').reduce((s, p) => s + p.amount, 0);
  const totalGroups   = new Set(payments.map(p => p.groupId)).size;
  const successCount  = succeeded.length;

  return (
    <>
      <Header activeView="my-groups" />
      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-6 space-y-8">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">הקבוצות שלי</h1>
          <p className="text-sm text-slate-500 mt-1">מעקב אחר הצטרפויות, תשלומים וקודי איסוף</p>
        </div>

        {payments.length > 0 && (
          <section className="grid grid-cols-3 gap-3">
            <StatCard
              label="קבוצות הצטרפת"
              value={totalGroups}
              icon={<Users className="w-5 h-5 text-brand-600" />}
            />
            <StatCard
              label="קבוצות שהצליחו"
              value={successCount}
              icon={<Check className="w-5 h-5 text-emerald-600" />}
            />
            <StatCard
              label="סה״כ שולם"
              value={formatILS(totalSpent)}
              icon={<TrendUp className="w-5 h-5 text-violet-600" />}
            />
          </section>
        )}

        {succeeded.length > 0 && (
          <section>
            <h2 className="text-lg font-bold text-slate-900 mb-3">מוכן לאיסוף 🎉</h2>
            <div className="grid gap-4">
              {succeeded.map(p => {
                const code = codeByGroup.get(p.groupId);
                if (!code) return null;
                return (
                  <PickupCodeCard
                    key={p.id}
                    code={code.code}
                    redeemed={code.redeemedAt !== null}
                    group={p.group}
                    quantity={code.quantity}
                    amount={p.amount}
                  />
                );
              })}
            </div>
          </section>
        )}

        {active.length > 0 && (
          <section>
            <h2 className="text-lg font-bold text-slate-900 mb-3">ממתינות להשלמה</h2>
            <div className="grid gap-3">
              {active.map(p => <ActiveRow key={p.id} payment={p} />)}
            </div>
          </section>
        )}

        {failed.length > 0 && (
          <section>
            <h2 className="text-lg font-bold text-slate-900 mb-3 text-slate-500">לא התממשו</h2>
            <div className="grid gap-3">
              {failed.map(p => <FailedRow key={p.id} payment={p} />)}
            </div>
          </section>
        )}

        {payments.length === 0 && (
          <div className="py-20 text-center bg-white rounded-2xl shadow-card">
            <div className="text-5xl mb-3">👥</div>
            <h3 className="text-lg font-semibold text-slate-800">עדיין לא הצטרפת לקבוצות</h3>
            <p className="text-sm text-slate-500 mt-1 mb-4">גלה קבוצות פעילות ומצא מוצרים במחיר סיטונאי</p>
            <Link
              href="/"
              className="inline-block px-5 py-2.5 rounded-xl bg-brand-600 text-white font-semibold hover:bg-brand-700"
            >
              גלה קבוצות
            </Link>
          </div>
        )}
      </main>
    </>
  );
}

function StatCard({ label, value, icon }: { label: string; value: string | number; icon: React.ReactNode }) {
  return (
    <div className="bg-white rounded-2xl shadow-card p-4">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-slate-500">{label}</span>
        {icon}
      </div>
      <div className="mt-2 text-xl font-extrabold text-slate-900">{value}</div>
    </div>
  );
}

function ActiveRow({ payment }: { payment: Awaited<ReturnType<typeof getPayments>>[number] }) {
  const { group } = payment;
  const snap = readSnapshot(group.productSnapshot);
  const urgent = isUrgent(group);
  return (
    <Link
      href={`/groups/${group.id}`}
      className="bg-white rounded-2xl shadow-card hover:shadow-pop transition p-4 flex gap-4"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={snap.image} alt={snap.name} className="w-20 h-20 rounded-xl object-cover bg-slate-100" />
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1">
          <StatusBadge status={group.status} />
          <span className="text-xs text-slate-500 line-clamp-1">{group.seller?.name}</span>
        </div>
        <h3 className="font-semibold text-slate-900 line-clamp-1">{snap.name}</h3>
        <div className="text-xs text-slate-500 mt-0.5">
          {payment.quantity} יחידות · {formatILS(payment.amount)}
        </div>
        <div className="mt-2">
          <ProgressBar current={group.currentUnits} target={group.targetUnits} urgent={urgent} />
          <div className="mt-1 flex items-center justify-between text-xs text-slate-500">
            <span>{group.currentUnits}/{group.targetUnits} יחידות</span>
            {group.status === 'ACTIVE' && (
              <Countdown expiresAt={group.expiresAt} urgent={urgent} iconClass="w-3 h-3" />
            )}
            {group.status === 'PENDING_SELLER_DECISION' && group.decisionDeadline && (
              <span className="text-amber-700">
                המוכר מחליט · <Countdown expiresAt={group.decisionDeadline} urgent iconClass="w-3 h-3" />
              </span>
            )}
          </div>
        </div>
      </div>
    </Link>
  );
}

function FailedRow({ payment }: { payment: Awaited<ReturnType<typeof getPayments>>[number] }) {
  const { group } = payment;
  const snap = readSnapshot(group.productSnapshot);
  return (
    <div className="bg-white rounded-2xl shadow-card p-4 flex gap-4 opacity-60">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={snap.image} alt={snap.name} className="w-16 h-16 rounded-xl object-cover bg-slate-100 grayscale" />
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <StatusBadge status={group.status} />
        </div>
        <h3 className="font-medium text-slate-700 line-clamp-1 mt-1">{snap.name}</h3>
        <div className="text-xs text-slate-500 mt-0.5">
          {payment.quantity} יחידות · {snap.brand && <span>{snap.brand} · </span>}לא חויבת
        </div>
      </div>
      <Link
        href="/"
        className="text-xs font-medium text-brand-600 hover:text-brand-800 self-center shrink-0"
      >
        מצא דומה
      </Link>
    </div>
  );
}

async function getPayments() {
  return prisma.payment.findMany({
    include: { group: { include: { seller: { select: { name: true } } } } },
    take: 0,
  });
}
