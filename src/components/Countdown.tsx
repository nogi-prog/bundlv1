'use client';
import { useEffect, useState } from 'react';
import { formatCountdown } from '@/lib/formatters';
import { Clock } from './Icons';

export function Countdown({
  expiresAt, urgent = false, iconClass = 'w-4 h-4',
}: {
  expiresAt: Date | string | number; urgent?: boolean; iconClass?: string;
}) {
  const target = new Date(expiresAt).getTime();
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(id);
  }, []);
  const ms = target - now;
  const expired = ms <= 0;
  const color = expired ? 'text-slate-400' : urgent ? 'text-rose-600' : 'text-slate-600';
  return (
    <span className={`inline-flex items-center gap-1 text-sm font-medium ${color}`}>
      <Clock className={iconClass} />
      {formatCountdown(ms)}
    </span>
  );
}
