'use client';

import { useActionState } from 'react';
import { requestProductAction } from '@/app/actions/products';
import { Button } from '@/components/Button';

export function RequestForm() {
  const [state, action, pending] = useActionState(requestProductAction, null);

  return (
    <form action={action} className="space-y-5">
      {state?.error && (
        <div className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-xl px-4 py-3">
          {state.error}
        </div>
      )}

      <div className="grid sm:grid-cols-2 gap-4">
        <Field label="שם המוצר *" name="name" placeholder="Samsung Galaxy S24" />
        <Field label="מותג *" name="brand" placeholder="Samsung" />
      </div>
      <div className="grid sm:grid-cols-2 gap-4">
        <Field label="קטגוריה *" name="category" placeholder="סמארטפונים" />
        <Field label="מחיר קמעונאי (₪) *" name="retailPrice" type="number" placeholder="3499" />
      </div>
      <Field label="כתובת תמונה (URL) *" name="image" type="url" placeholder="https://..." />
      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1.5">תיאור</label>
        <textarea name="description" rows={3} placeholder="תיאור קצר של המוצר..."
          className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-brand-500" />
      </div>
      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1.5">הערה לאדמין</label>
        <textarea name="note" rows={2} placeholder="למה מוצר זה חשוב? מהיכן ניתן לרכוש אותו?"
          className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-brand-500" />
      </div>

      <div className="flex gap-3 pt-1">
        <a href="/seller/new-group"
          className="flex-1 text-center py-3 rounded-xl border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition">
          ביטול
        </a>
        <Button type="submit" disabled={pending} className="flex-1" size="lg">
          {pending ? 'שולח...' : 'שלח בקשה'}
        </Button>
      </div>
    </form>
  );
}

function Field({ label, name, placeholder, type = 'text' }: {
  label: string; name: string; placeholder: string; type?: string;
}) {
  return (
    <div>
      <label className="block text-sm font-medium text-slate-700 mb-1.5">{label}</label>
      <input name={name} type={type} placeholder={placeholder}
        className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-brand-400" />
    </div>
  );
}
