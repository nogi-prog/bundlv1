'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import QRCode from 'qrcode';
import { readSnapshot } from '@/lib/snapshot';
import { formatILS } from '@/lib/formatters';
import { Copy, Check } from '@/components/Icons';
import type { Group } from '@prisma/client';

type GroupWithSeller = Group & { seller?: { name: string } | null };

export function PickupCodeCard({
  code, redeemed, group, quantity, amount,
}: {
  code: string;
  redeemed: boolean;
  group: GroupWithSeller;
  quantity: number;
  amount: number;
}) {
  const snap = readSnapshot(group.productSnapshot);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let ignore = false;
    QRCode.toDataURL(code, { margin: 1, width: 240, color: { dark: '#0f172a' } })
      .then((url) => { if (!ignore) setQrDataUrl(url); })
      .catch(() => {});
    return () => { ignore = true; };
  }, [code]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {}
  };

  return (
    <div className="bg-white rounded-2xl shadow-card overflow-hidden">
      <div className="p-5 grid sm:grid-cols-[auto_1fr] gap-5 items-center">
        <div className="flex justify-center">
          <div className="relative w-[180px] h-[180px] rounded-2xl border border-slate-100 bg-white flex items-center justify-center p-2">
            {qrDataUrl ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img src={qrDataUrl} alt={`QR ${code}`} className="w-full h-full" />
            ) : (
              <div className="text-xs text-slate-400">טוען...</div>
            )}
            {redeemed && (
              <div className="absolute inset-0 bg-white/80 rounded-2xl flex items-center justify-center">
                <span className="bg-slate-900 text-white text-sm font-bold px-3 py-1.5 rounded-full">
                  נאסף
                </span>
              </div>
            )}
          </div>
        </div>

        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-100 rounded-full px-2 py-0.5">
              מוכן לאיסוף
            </span>
            {group.seller && (
              <span className="text-xs text-slate-500">{group.seller.name}</span>
            )}
          </div>
          <h3 className="mt-1.5 font-bold text-slate-900">{snap.name}</h3>
          <div className="text-xs text-slate-500 mt-0.5">
            {quantity} יחידות · {formatILS(amount)}
          </div>

          <div className="mt-4">
            <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">קוד איסוף</div>
            <div className="mt-1 flex items-center gap-2">
              <code className="flex-1 text-lg font-bold tracking-wider bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-center font-mono">
                {code}
              </code>
              <button
                type="button"
                onClick={copy}
                className="px-3 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 inline-flex items-center gap-1.5 text-sm"
                aria-label="העתק קוד"
              >
                {copied ? (
                  <><Check className="w-4 h-4 text-emerald-600" /> הועתק</>
                ) : (
                  <><Copy className="w-4 h-4" /> העתק</>
                )}
              </button>
            </div>
          </div>

          <Link
            href={`/groups/${group.id}`}
            className="mt-4 inline-block text-sm text-brand-700 hover:text-brand-900 font-medium"
          >
            פרטי הקבוצה →
          </Link>
        </div>
      </div>

      <div className="bg-slate-50 border-t border-slate-100 px-5 py-3 text-xs text-slate-600">
        הצג את הקוד בעת האיסוף בחנות. הקוד חד-פעמי.
      </div>
    </div>
  );
}
