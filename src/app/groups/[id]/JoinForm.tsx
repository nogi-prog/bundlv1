'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { QuantitySelector } from '@/components/QuantitySelector';
import { formatILS } from '@/lib/formatters';
import { joinGroupAction } from '@/app/actions/groups';
import { Loader2 } from '@/components/Icons';

export function JoinForm({
  groupId, pricePerUnit, maxUnits, alreadyJoined,
}: {
  groupId: string;
  pricePerUnit: number;
  maxUnits: number;
  alreadyJoined: number;
}) {
  const [qty, setQty] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  const submit = () => {
    setError(null);
    const fd = new FormData();
    fd.set('groupId', groupId);
    fd.set('quantity', String(qty));
    startTransition(async () => {
      const res = await joinGroupAction(fd);
      if (!res?.ok) {
        setError(res?.error ?? 'שגיאה בהצטרפות');
      } else {
        router.refresh();
      }
    });
  };

  return (
    <div className="space-y-3">
      {alreadyJoined > 0 && (
        <div className="text-xs text-slate-600 bg-slate-50 rounded-lg px-3 py-2">
          כבר הצטרפת ל-{alreadyJoined} יחידות. ניתן להוסיף עוד.
        </div>
      )}
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-slate-700">כמות</span>
        <QuantitySelector value={qty} onChange={setQty} min={1} max={maxUnits} />
      </div>
      <div className="flex items-center justify-between border-t border-slate-100 pt-3">
        <span className="text-sm text-slate-600">סה״כ לתשלום</span>
        <span className="text-lg font-extrabold text-slate-900">
          {formatILS(qty * pricePerUnit)}
        </span>
      </div>
      <button
        type="button"
        disabled={pending}
        onClick={submit}
        className="w-full py-3 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-semibold transition inline-flex items-center justify-center gap-2 disabled:opacity-60"
      >
        {pending && <Loader2 className="w-4 h-4 animate-spin" />}
        {pending ? 'מצטרף/ת...' : 'הצטרף/י לקבוצה'}
      </button>
      <p className="text-[11px] text-slate-400 text-center">
        התשלום ייגבה רק אם הקבוצה תתמלא. אין התחייבות מראש.
      </p>
      {error && (
        <div className="text-sm text-rose-700 bg-rose-50 border border-rose-100 rounded-lg px-3 py-2">
          {error}
        </div>
      )}
    </div>
  );
}
