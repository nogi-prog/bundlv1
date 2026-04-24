'use client';

import { useActionState, useState } from 'react';
import { createGroupAction } from '@/app/actions/groups';
import { Button } from '@/components/Button';
import type { Product } from '@prisma/client';

type Prefill = { productId?: string; pricePerUnit?: number; targetUnits?: number };

export function NewGroupForm({ prefill, products }: { prefill?: Prefill; products: Product[] }) {
  const [state, action, pending] = useActionState(createGroupAction, null);
  const [selectedId, setSelectedId] = useState(prefill?.productId ?? '');

  const selected = products.find(p => p.id === selectedId);

  return (
    <form action={action} className="space-y-8">
      {state?.error && (
        <div className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-xl px-4 py-3">
          {state.error}
        </div>
      )}

      {/* Product picker */}
      <section className="bg-white rounded-2xl shadow-card p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-bold text-slate-800">בחר מוצר מהקטלוג</h2>
          <a href="/seller/request-product" className="text-xs text-brand-600 hover:underline">
            מוצר לא קיים? בקש הוספה →
          </a>
        </div>

        <input type="hidden" name="productId" value={selectedId} />

        {products.length === 0 ? (
          <p className="text-sm text-slate-500">
            אין מוצרים מאושרים בקטלוג עדיין.{' '}
            <a href="/seller/request-product" className="text-brand-600 hover:underline">בקש הוספת מוצר</a>
          </p>
        ) : (
          <select
            value={selectedId}
            onChange={e => setSelectedId(e.target.value)}
            required
            className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 bg-white"
          >
            <option value="">— בחר מוצר —</option>
            {products.map(p => (
              <option key={p.id} value={p.id}>
                {p.name} — {p.brand} · ₪{p.retailPrice.toLocaleString()}
              </option>
            ))}
          </select>
        )}

        {selected && (
          <div className="flex gap-4 p-3 bg-slate-50 rounded-xl border border-slate-200">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={selected.image} alt={selected.name} className="w-16 h-16 rounded-lg object-cover bg-white shrink-0" />
            <div className="min-w-0">
              <div className="text-xs font-medium text-slate-500">{selected.brand} · {selected.category}</div>
              <div className="font-semibold text-slate-900 line-clamp-1">{selected.name}</div>
              <div className="text-xs text-slate-500 mt-0.5 line-clamp-2">{selected.description}</div>
              <div className="text-xs text-slate-600 mt-1">מחיר קמעונאי: ₪{selected.retailPrice.toLocaleString()}</div>
            </div>
          </div>
        )}
      </section>

      {/* Group settings */}
      <section className="bg-white rounded-2xl shadow-card p-6 space-y-5">
        <h2 className="font-bold text-slate-800">הגדרות הקבוצה</h2>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">מחיר קבוצה (₪) *</label>
            <input name="pricePerUnit" type="number" placeholder="299" min="1" required
              defaultValue={prefill?.pricePerUnit}
              className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-brand-400" />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">יעד יחידות *</label>
            <input name="targetUnits" type="number" placeholder="50" min="1" required
              defaultValue={prefill?.targetUnits}
              className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-brand-400" />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1.5">משך הקבוצה *</label>
          <select name="durationHours" defaultValue="48"
            className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 bg-white">
            <option value="24">24 שעות</option>
            <option value="48">48 שעות</option>
            <option value="72">72 שעות</option>
            <option value="168">שבוע</option>
          </select>
        </div>
      </section>

      <div className="flex gap-3">
        <a href="/seller"
          className="flex-1 text-center py-3 rounded-xl border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition">
          ביטול
        </a>
        <Button type="submit" disabled={pending || !selectedId} className="flex-1" size="lg">
          {pending ? 'יוצר...' : 'פתח קבוצה'}
        </Button>
      </div>
    </form>
  );
}
