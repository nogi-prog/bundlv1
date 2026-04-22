export function ProgressBar({
  current, target, urgent = false, tall = false,
}: {
  current: number; target: number; urgent?: boolean; tall?: boolean;
}) {
  const pct = Math.min(100, Math.round((current / Math.max(1, target)) * 100));
  const color = urgent
    ? 'bg-gradient-to-l from-rose-500 to-rose-400'
    : 'bg-gradient-to-l from-brand-600 to-brand-500';
  return (
    <div className={`w-full ${tall ? 'h-2.5' : 'h-2'} bg-slate-100 rounded-full overflow-hidden`}>
      <div className={`h-full rounded-full relative ${color}`} style={{ width: pct + '%' }}>
        {pct < 100 && <div className="absolute inset-0 progress-shine" />}
      </div>
    </div>
  );
}
