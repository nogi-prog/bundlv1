'use client';

import { useEffect, useState } from 'react';
import { ProgressBar } from '@/components/ProgressBar';
import { Countdown } from '@/components/Countdown';
import { Users } from '@/components/Icons';
import { isUrgent } from '@/lib/formatters';
import type { GroupStatus } from '@prisma/client';

type Snapshot = {
  currentUnits: number;
  targetUnits: number;
  peopleCount: number;
  status: GroupStatus;
};

export function GroupLiveStatus({
  groupId,
  initial,
  expiresAt,
}: {
  groupId: string;
  initial: Snapshot;
  expiresAt: Date;
}) {
  const [data, setData] = useState(initial);

  useEffect(() => {
    if (data.status !== 'ACTIVE') return;
    const id = setInterval(async () => {
      try {
        const res = await fetch(`/api/groups/${groupId}/status`);
        if (res.ok) setData(await res.json());
      } catch {}
    }, 15_000);
    return () => clearInterval(id);
  }, [groupId, data.status]);

  const urgent = isUrgent({ expiresAt, currentUnits: data.currentUnits, targetUnits: data.targetUnits });
  const spotsLeft = data.targetUnits - data.currentUnits;
  const full = spotsLeft <= 0;

  return (
    <div className="mt-5">
      <ProgressBar current={data.currentUnits} target={data.targetUnits} urgent={urgent} />
      <div className="mt-2 flex items-center justify-between text-sm">
        <span className="font-medium text-slate-700">
          {data.currentUnits}/{data.targetUnits} יחידות
        </span>
        <span className={urgent ? 'text-rose-600 font-bold' : 'text-slate-500'}>
          {full ? 'הקבוצה מלאה' : `נותרו ${spotsLeft} יחידות`}
        </span>
      </div>
      <div className="mt-4 flex items-center justify-between text-sm text-slate-600 border-t border-slate-100 pt-4">
        <Countdown expiresAt={expiresAt} urgent={urgent} />
        <span className="inline-flex items-center gap-1">
          <Users className="w-4 h-4" /> {data.peopleCount} משתתפים
        </span>
      </div>
    </div>
  );
}
