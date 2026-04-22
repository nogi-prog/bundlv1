'use client';

import { useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { leaveGroupAction } from '@/app/actions/groups';

export function LeaveButton({ groupId }: { groupId: string }) {
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  const handle = () => {
    if (!confirm('לעזוב את הקבוצה? ההזמנה שלך תבוטל.')) return;
    const fd = new FormData();
    fd.set('groupId', groupId);
    startTransition(async () => {
      await leaveGroupAction(fd);
      router.refresh();
    });
  };

  return (
    <button
      type="button"
      disabled={pending}
      onClick={handle}
      className="w-full py-2.5 rounded-xl bg-white border border-slate-200 text-slate-600 text-sm font-medium hover:bg-slate-50 disabled:opacity-60"
    >
      {pending ? 'מבטל...' : 'עזוב את הקבוצה'}
    </button>
  );
}
