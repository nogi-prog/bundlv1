import { notFound, redirect } from 'next/navigation';
import Link from 'next/link';
import { prisma } from '@/lib/db';
import { currentUser } from '@/lib/auth';
import { Header } from '@/components/Header';
import { Countdown } from '@/components/Countdown';
import { StatusBadge } from '@/components/StatusBadge';
import { formatILS, isUrgent } from '@/lib/formatters';
import { readSnapshot } from '@/lib/snapshot';
import { Flame, Check, ChevronRight } from '@/components/Icons';
import { JoinForm } from './JoinForm';
import { LeaveButton } from './LeaveButton';
import { GroupLiveStatus } from './GroupLiveStatus';

export const dynamic = 'force-dynamic';

export default async function GroupPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await currentUser();
  if (!user) redirect('/login');

  const group = await prisma.group.findUnique({
    where: { id },
    include: {
      seller: { select: { name: true, rating: true } },
    },
  });
  if (!group) notFound();

  const snap = readSnapshot(group.productSnapshot);
  const spotsLeft = group.targetUnits - group.currentUnits;
  const full = spotsLeft <= 0;
  const isActive = group.status === 'ACTIVE';
  const urgent = isUrgent(group);

  // User's own state in this group.
  const myPayment = await prisma.payment.findUnique({
    where: { userId_groupId: { userId: user.id, groupId: group.id } },
  });
  const myJoinedUnits = myPayment?.quantity ?? 0;
  const myPickup = await prisma.pickupCode.findFirst({
    where: { userId: user.id, groupId: group.id },
  });

  const discount = Math.round(
    ((group.retailPrice - group.pricePerUnit) / group.retailPrice) * 100,
  );

  return (
    <>
      <Header activeView="other" />
      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6">
        <nav className="text-sm text-slate-500 flex items-center gap-1.5 mb-5">
          <Link href="/" className="hover:text-slate-800">גלה</Link>
          <ChevronRight className="w-3.5 h-3.5 rotate-180" />
          <span className="text-slate-700 line-clamp-1">{snap.name}</span>
        </nav>

        <div className="grid md:grid-cols-5 gap-8">
          <div className="md:col-span-3">
            <div className="relative aspect-square rounded-3xl overflow-hidden bg-slate-100 shadow-card">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={snap.image}
                alt={snap.name}
                className="w-full h-full object-cover"
              />
              {isActive && urgent && !full && (
                <div className="absolute top-4 right-4 inline-flex items-center gap-1 bg-rose-500 text-white text-sm font-bold px-3 py-1.5 rounded-full shadow-pop">
                  <Flame className="w-4 h-4" /> הזדמנות אחרונה
                </div>
              )}
              {discount > 0 && (
                <div className="absolute top-4 left-4 bg-emerald-500 text-white text-sm font-extrabold px-3 py-1.5 rounded-full shadow-pop">
                  -{discount}%
                </div>
              )}
            </div>

            <section className="mt-6 bg-white rounded-2xl shadow-card p-5">
              <h3 className="font-bold text-slate-900">תיאור</h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed whitespace-pre-line">
                {snap.description ?? 'אין תיאור זמין.'}
              </p>
              {snap.specs && snap.specs.length > 0 && (
                <ul className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm">
                  {snap.specs.map((s, i) => (
                    <li key={i} className="flex items-start gap-2 text-slate-600">
                      <Check className="w-4 h-4 text-brand-600 shrink-0 mt-0.5" />
                      <span>{s}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>

          <aside className="md:col-span-2">
            <div className="bg-white rounded-2xl shadow-card p-5 md:sticky md:top-24">
              {snap.brand && (
                <div className="text-xs font-medium text-slate-500 uppercase tracking-wide">{snap.brand}</div>
              )}
              <h1 className="mt-1 text-xl font-bold text-slate-900 leading-tight">{snap.name}</h1>

              <div className="mt-3 flex items-center gap-2">
                <StatusBadge status={group.status} />
                {group.seller && (
                  <span className="text-xs text-slate-500">
                    ע״י {group.seller.name}
                    {group.seller.rating ? ` · ⭐ ${Number(group.seller.rating).toFixed(1)}` : ''}
                  </span>
                )}
              </div>

              <div className="mt-4 flex items-baseline gap-3">
                <span className="text-3xl font-extrabold text-slate-900">
                  {formatILS(group.pricePerUnit)}
                </span>
                <span className="text-base text-slate-400 line-through">
                  {formatILS(group.retailPrice)}
                </span>
                {discount > 0 && (
                  <span className="text-sm font-bold text-emerald-600">חוסכים {discount}%</span>
                )}
              </div>

              <GroupLiveStatus
                groupId={group.id}
                initial={{
                  currentUnits: group.currentUnits,
                  targetUnits: group.targetUnits,
                  peopleCount: group.peopleCount,
                  status: group.status,
                }}
                expiresAt={group.expiresAt}
              />

              {/* Action area depends on state. */}
              <div className="mt-5 pt-5 border-t border-slate-100">
                {myPickup ? (
                  <div className="space-y-2">
                    <div className="text-sm font-semibold text-emerald-700">
                      ✓ אתה חלק מהקבוצה — התשלום עבר
                    </div>
                    <Link
                      href="/my-groups"
                      className="block w-full text-center py-3 rounded-xl bg-slate-900 text-white font-semibold hover:bg-slate-800 transition"
                    >
                      צפייה בקוד האיסוף
                    </Link>
                  </div>
                ) : isActive && !full ? (
                  <>
                    <JoinForm
                      groupId={group.id}
                      pricePerUnit={group.pricePerUnit}
                      maxUnits={Math.min(spotsLeft, 10)}
                      alreadyJoined={myJoinedUnits}
                    />
                    {myJoinedUnits > 0 && (
                      <div className="mt-3">
                        <LeaveButton groupId={group.id} />
                      </div>
                    )}
                  </>
                ) : full && isActive ? (
                  <div className="py-3 text-center text-sm text-slate-500">
                    הקבוצה מלאה. התשלומים בעיבוד.
                  </div>
                ) : group.status === 'PROCESSING_PAYMENT' ? (
                  <div className="py-3 text-center text-sm text-slate-500">
                    ⏳ מעבדים תשלומים — רענן/י בעוד רגע
                  </div>
                ) : group.status === 'PENDING_SELLER_DECISION' ? (
                  <div className="py-3 text-center text-sm text-amber-700 bg-amber-50 rounded-xl px-3">
                    ממתינים להחלטת המוכר
                    {group.decisionDeadline && (
                      <div className="mt-1 text-xs">
                        <Countdown expiresAt={group.decisionDeadline} urgent />
                      </div>
                    )}
                  </div>
                ) : group.status === 'SUCCESS' ? (
                  <div className="py-3 text-center text-sm text-emerald-700 font-medium">
                    🎉 הקבוצה נסגרה בהצלחה
                  </div>
                ) : (
                  <div className="py-3 text-center text-sm text-slate-500">
                    הקבוצה אינה פעילה
                  </div>
                )}
              </div>
            </div>
          </aside>
        </div>
      </main>
    </>
  );
}
