import { prisma } from '@/lib/db';
import { readSnapshot } from '@/lib/snapshot';
import { formatILS } from '@/lib/formatters';
import { Countdown } from '@/components/Countdown';
import { DecisionButtons } from './DecisionButtons';
import { Alert } from '@/components/Icons';

export async function DecisionCard({ groupId }: { groupId: string }) {
  const group = await prisma.group.findUnique({
    where: { id: groupId },
    include: {
      payments: { include: { user: { select: { name: true } } } },
    },
  });
  if (!group) return null;
  const snap = readSnapshot(group.productSnapshot);

  const captured = group.payments.filter((p) => p.status === 'CAPTURED');
  const failed = group.payments.filter((p) => p.status === 'FAILED');
  const capturedUnits = captured.reduce((s, p) => s + p.quantity, 0);
  const capturedRevenue = captured.reduce((s, p) => s + p.amount, 0);

  return (
    <div className="bg-white rounded-2xl shadow-card border-2 border-amber-200 overflow-hidden">
      <div className="bg-amber-50 px-5 py-3 border-b border-amber-100 flex items-center justify-between gap-2 flex-wrap">
        <div className="inline-flex items-center gap-2 text-sm font-semibold text-amber-900">
          <Alert className="w-4 h-4" />
          דורש החלטה — {failed.length} תשלומים נכשלו
        </div>
        {group.decisionDeadline && (
          <div className="text-xs text-amber-800">
            נותרו <Countdown expiresAt={group.decisionDeadline} urgent iconClass="w-3 h-3" />
          </div>
        )}
      </div>

      <div className="p-5 grid md:grid-cols-[auto_1fr_auto] gap-5 items-start">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={snap.image} alt={snap.name} className="w-24 h-24 rounded-xl object-cover bg-slate-100" />

        <div className="min-w-0">
          <h3 className="font-bold text-slate-900 line-clamp-1">{snap.name}</h3>
          <div className="text-xs text-slate-500 mt-0.5">
            יעד מקורי: {group.targetUnits} יחידות · {formatILS(group.pricePerUnit)} ליחידה
          </div>

          <div className="mt-4 grid grid-cols-3 gap-3 text-center">
            <div className="bg-emerald-50 rounded-xl p-3">
              <div className="text-[11px] text-emerald-700 font-medium">שולם בהצלחה</div>
              <div className="mt-0.5 text-lg font-extrabold text-emerald-900">{captured.length}</div>
              <div className="text-[11px] text-emerald-700">{capturedUnits} יחידות</div>
            </div>
            <div className="bg-rose-50 rounded-xl p-3">
              <div className="text-[11px] text-rose-700 font-medium">תשלומים שנכשלו</div>
              <div className="mt-0.5 text-lg font-extrabold text-rose-900">{failed.length}</div>
              <div className="text-[11px] text-rose-700">
                {failed.reduce((s, p) => s + p.quantity, 0)} יחידות
              </div>
            </div>
            <div className="bg-slate-50 rounded-xl p-3">
              <div className="text-[11px] text-slate-600 font-medium">הכנסה אפשרית</div>
              <div className="mt-0.5 text-lg font-extrabold text-slate-900">
                {formatILS(capturedRevenue)}
              </div>
              <div className="text-[11px] text-slate-500">אם תקבל חלקי</div>
            </div>
          </div>

          {failed.length > 0 && (
            <div className="mt-4 text-xs text-slate-500">
              נכשלו: {failed.map((p) => p.user.name).join(', ')}
            </div>
          )}
        </div>

        <div className="md:self-center">
          <DecisionButtons groupId={group.id} />
        </div>
      </div>
    </div>
  );
}
