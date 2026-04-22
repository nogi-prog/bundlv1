'use client';

import { useActionState } from 'react';
import { createGroupAction } from '@/app/actions/groups';
import { Button } from '@/components/Button';

type Prefill = {
  name?: string; brand?: string; category?: string; image?: string;
  description?: string; pricePerUnit?: number; retailPrice?: number; targetUnits?: number;
};

export function NewGroupForm({ prefill }: { prefill?: Prefill }) {
  const [state, action, pending] = useActionState(createGroupAction, null);

  return (
    <form action={action} className="space-y-8">
      {state?.error && (
        <div className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-xl px-4 py-3">
          {state.error}
        </div>
      )}

      <section className="bg-white rounded-2xl shadow-card p-6 space-y-5">
        <h2 className="font-bold text-slate-800">פרטי המוצר</h2>

        <div className="grid sm:grid-cols-2 gap-4">
          <Field label="שם המוצר *" name="name" placeholder="iPhone 15 Pro 256GB" defaultValue={prefill?.name} />
          <Field label="מותג *" name="brand" placeholder="Apple" defaultValue={prefill?.brand} />
        </div>
        <div className="grid sm:grid-cols-2 gap-4">
          <Field label="קטגוריה *" name="category" placeholder="אלקטרוניקה" defaultValue={prefill?.category} />
          <Field label="כתובת תמונה (URL) *" name="image" placeholder="https://..." type="url" defaultValue={prefill?.image} />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1.5">תיאור</label>
          <textarea
            name="description"
            rows={3}
            placeholder="תיאור קצר של המוצר..."
            defaultValue={prefill?.description}
            className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-brand-400"
          />
        </div>
      </section>

      <section className="bg-white rounded-2xl shadow-card p-6 space-y-5">
        <h2 className="font-bold text-slate-800">הגדרות הקבוצה</h2>

        <div className="grid sm:grid-cols-2 gap-4">
          <Field label="מחיר קבוצה (₪) *" name="pricePerUnit" type="number" placeholder="299" min="1" defaultValue={prefill?.pricePerUnit?.toString()} />
          <Field label="מחיר קמעונאי (₪) *" name="retailPrice" type="number" placeholder="499" min="1" defaultValue={prefill?.retailPrice?.toString()} />
        </div>
        <div className="grid sm:grid-cols-2 gap-4">
          <Field label="יעד יחידות *" name="targetUnits" type="number" placeholder="50" min="1" defaultValue={prefill?.targetUnits?.toString()} />
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">משך הקבוצה *</label>
            <select
              name="durationHours"
              defaultValue="48"
              className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 bg-white"
            >
              <option value="24">24 שעות</option>
              <option value="48">48 שעות</option>
              <option value="72">72 שעות</option>
              <option value="168">שבוע</option>
            </select>
          </div>
        </div>
      </section>

      <div className="flex gap-3">
        <a
          href="/seller"
          className="flex-1 text-center py-3 rounded-xl border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition"
        >
          ביטול
        </a>
        <Button type="submit" disabled={pending} className="flex-1" size="lg">
          {pending ? 'יוצר...' : 'פתח קבוצה'}
        </Button>
      </div>
    </form>
  );
}

function Field({
  label, name, placeholder, type = 'text', min, defaultValue,
}: {
  label: string; name: string; placeholder: string; type?: string; min?: string; defaultValue?: string;
}) {
  return (
    <div>
      <label className="block text-sm font-medium text-slate-700 mb-1.5">{label}</label>
      <input
        name={name}
        type={type}
        placeholder={placeholder}
        min={min}
        defaultValue={defaultValue}
        className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-brand-400"
      />
    </div>
  );
}
