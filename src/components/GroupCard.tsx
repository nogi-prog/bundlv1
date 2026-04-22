import Link from 'next/link';
import { formatILS, isUrgent } from '@/lib/formatters';
import { readSnapshot } from '@/lib/snapshot';
import { Countdown } from './Countdown';
import { ProgressBar } from './ProgressBar';
import { Flame, Users } from './Icons';
import type { Group } from '@prisma/client';

export function GroupCard({ group }: { group: Group }) {
  const snap = readSnapshot(group.productSnapshot);
  const spotsLeft = group.targetUnits - group.currentUnits;
  const full = spotsLeft <= 0;
  const urgent = isUrgent(group);
  const isActive = group.status === 'ACTIVE';

  return (
    <Link
      href={`/groups/${group.id}`}
      className="w-[280px] shrink-0 block bg-white rounded-2xl shadow-card hover:shadow-pop transition-all duration-200 hover:-translate-y-0.5 overflow-hidden group"
    >
      <div className="relative aspect-square overflow-hidden bg-slate-100">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={snap.image}
          alt={snap.name}
          loading="lazy"
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
        />
        {isActive && urgent && !full && (
          <div className="absolute top-3 right-3 inline-flex items-center gap-1 bg-rose-500 text-white text-xs font-bold px-2.5 py-1 rounded-full shadow-md">
            <Flame className="w-3.5 h-3.5" /> הזדמנות אחרונה
          </div>
        )}
        {full && isActive && (
          <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
            <span className="bg-white text-slate-900 font-bold text-sm px-4 py-2 rounded-full">הקבוצה מלאה</span>
          </div>
        )}
        {snap.brand && (
          <div className="absolute bottom-3 right-3 bg-white/95 backdrop-blur rounded-full px-2.5 py-1 text-xs font-medium text-slate-700 shadow-sm">
            {snap.brand}
          </div>
        )}
      </div>
      <div className="p-4">
        <h3 className="text-[15px] font-semibold text-slate-900 line-clamp-2 min-h-[40px]">{snap.name}</h3>
        <div className="mt-2 flex items-baseline gap-2">
          <span className="text-xl font-extrabold text-slate-900">{formatILS(group.pricePerUnit)}</span>
          <span className="text-sm text-slate-400 line-through">{formatILS(group.retailPrice)}</span>
        </div>
        <div className="mt-3">
          <ProgressBar current={group.currentUnits} target={group.targetUnits} urgent={urgent} />
          <div className="mt-1.5 flex items-center justify-between text-xs">
            <span className="font-medium text-slate-700">
              {group.currentUnits}/{group.targetUnits} יחידות
            </span>
            <span className={urgent ? 'text-rose-600 font-semibold' : 'text-slate-500'}>
              {full ? 'מלאה' : `נותרו ${spotsLeft}`}
            </span>
          </div>
        </div>
        <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between">
          <Countdown expiresAt={group.expiresAt} urgent={urgent} />
          <span className="inline-flex items-center gap-1 text-xs text-slate-500">
            <Users className="w-3.5 h-3.5" /> {group.peopleCount}
          </span>
        </div>
        <div
          className={
            'mt-3 w-full py-2.5 rounded-xl font-semibold text-sm text-center transition ' +
            (full || !isActive
              ? 'bg-slate-100 text-slate-400'
              : 'bg-brand-600 text-white group-hover:bg-brand-700')
          }
        >
          {full ? 'הקבוצה מלאה' : !isActive ? 'לא פעילה' : 'הצטרף/י לקבוצה'}
        </div>
      </div>
    </Link>
  );
}
