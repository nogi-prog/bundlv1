const map: Record<string, { label: string; cls: string }> = {
  ACTIVE:                  { label: 'פעיל',           cls: 'bg-brand-50 text-brand-700 border-brand-100' },
  PROCESSING_PAYMENT:      { label: 'בעיבוד תשלום',   cls: 'bg-amber-50 text-amber-700 border-amber-100' },
  PENDING_SELLER_DECISION: { label: 'ממתין להחלטה',   cls: 'bg-violet-50 text-violet-700 border-violet-100' },
  SUCCESS:                 { label: 'הצליחה',         cls: 'bg-emerald-50 text-emerald-700 border-emerald-100' },
  FAILED:                  { label: 'נכשלה',          cls: 'bg-rose-50 text-rose-700 border-rose-100' },
  FAILED_PAYMENT:          { label: 'תשלום נכשל',     cls: 'bg-rose-50 text-rose-700 border-rose-100' },
  PAID:                    { label: 'שולם',           cls: 'bg-emerald-50 text-emerald-700 border-emerald-100' },
  LEFT:                    { label: 'עזבת',           cls: 'bg-slate-100 text-slate-600 border-slate-200' },
};

export function StatusBadge({ status, size = 'md' }: { status: string; size?: 'sm' | 'md' }) {
  const s = map[status] ?? { label: status, cls: 'bg-slate-100 text-slate-700 border-slate-200' };
  const sizeCls = size === 'sm' ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs';
  return (
    <span className={`inline-flex items-center font-medium rounded-full border ${sizeCls} ${s.cls}`}>
      {s.label}
    </span>
  );
}
