'use client';

import { useState } from 'react';
import { Bell, Check, X, Clock, Sparkle } from './Icons';
import { relativeTime } from '@/lib/formatters';

type Item = { id: string; kind: string; title: string; body: string; time: string };

export function NotificationBell({ unread, items }: { unread: number; items: Item[] }) {
  const [open, setOpen] = useState(false);

  const iconFor = (k: string) => {
    switch (k) {
      case 'joined':   return { I: Check,   cls: 'bg-brand-50 text-brand-600' };
      case 'success':  return { I: Sparkle, cls: 'bg-emerald-50 text-emerald-600' };
      case 'failed':   return { I: X,       cls: 'bg-rose-50 text-rose-600' };
      case 'expiring':
      case 'decision': return { I: Clock,   cls: 'bg-amber-50 text-amber-600' };
      default:         return { I: Bell,    cls: 'bg-slate-100 text-slate-600' };
    }
  };

  return (
    <>
      <button
        onClick={() => setOpen((o) => !o)}
        className="relative p-2.5 rounded-xl hover:bg-slate-100 transition"
        aria-label="התראות"
      >
        <Bell className="w-5 h-5 text-slate-700" />
        {unread > 0 && (
          <span className="absolute top-1.5 left-1.5 min-w-[1rem] h-4 px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center">
            {unread}
          </span>
        )}
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="fixed top-16 right-4 z-50 w-[360px] max-w-[calc(100vw-2rem)] bg-white rounded-2xl shadow-pop border border-slate-100 overflow-hidden animate-[slideUp_220ms_ease-out]">
            <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
              <h3 className="font-bold">התראות</h3>
            </div>
            <div className="max-h-[70vh] overflow-y-auto">
              {items.length === 0 && (
                <div className="p-8 text-center text-sm text-slate-500">אין התראות חדשות</div>
              )}
              {items.map((n) => {
                const { I, cls } = iconFor(n.kind);
                return (
                  <div key={n.id} className="px-4 py-3 border-b border-slate-50 last:border-b-0 hover:bg-slate-50/50 flex gap-3">
                    <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${cls}`}>
                      <I className="w-4 h-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-semibold text-slate-900">{n.title}</div>
                      <div className="text-xs text-slate-600 mt-0.5 line-clamp-2">{n.body}</div>
                      <div className="text-xs text-slate-400 mt-1">{relativeTime(n.time)}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}
    </>
  );
}
