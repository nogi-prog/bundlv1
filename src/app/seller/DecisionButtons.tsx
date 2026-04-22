'use client';

import { useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { acceptPartialAction, reopenGroupAction } from '@/app/actions/groups';

export function DecisionButtons({ groupId }: { groupId: string }) {
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  const run = (action: 'accept' | 'reopen') => {
    const confirmMsg = action === 'accept'
      ? 'לאשר קבוצה חלקית? המשתתפים ששילמו יקבלו את המוצר.'
      : 'לפתוח את הקבוצה מחדש? כל מי שהתשלום שלו נכשל יוסר מהקבוצה.';
    if (!confirm(confirmMsg)) return;

    const fd = new FormData();
    fd.set('groupId', groupId);
    startTransition(async () => {
      if (action === 'accept') await acceptPartialAction(fd);
      else await reopenGroupAction(fd);
      router.refresh();
    });
  };

  return (
    <div className="flex md:flex-col gap-2 min-w-[160px]">
      <button
        type="button"
        disabled={pending}
        onClick={() => run('accept')}
        className="flex-1 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm transition disabled:opacity-60"
      >
        {pending ? '...' : 'קבל חלקי'}
      </button>
      <button
        type="button"
        disabled={pending}
        onClick={() => run('reopen')}
        className="flex-1 px-4 py-2.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold text-sm transition disabled:opacity-60"
      >
        {pending ? '...' : 'פתח מחדש'}
      </button>
    </div>
  );
}
