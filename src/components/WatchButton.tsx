'use client';

import { useActionState } from 'react';
import { toggleCategoryWatch } from '@/app/actions/categoryWatch';
import { Bell } from './Icons';

export function WatchButton({ category, initialWatching }: { category: string; initialWatching: boolean }) {
  const [state, action, pending] = useActionState(toggleCategoryWatch, { watching: initialWatching });
  const watching = state?.watching ?? initialWatching;

  return (
    <form action={action}>
      <input type="hidden" name="category" value={category} />
      <button
        type="submit"
        disabled={pending}
        title={watching ? 'הסר התראה' : 'התראה כשנפתחת קבוצה'}
        className={`inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1.5 rounded-full border transition ${
          watching
            ? 'bg-brand-50 border-brand-200 text-brand-700 hover:bg-brand-100'
            : 'bg-white border-slate-200 text-slate-500 hover:border-slate-300 hover:text-slate-700'
        }`}
      >
        <Bell className={`w-3.5 h-3.5 ${watching ? 'text-brand-600' : ''}`} />
        {watching ? 'עוקב' : 'עקוב'}
      </button>
    </form>
  );
}
