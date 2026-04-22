'use client';

import { useActionState } from 'react';
import { requestSellerAction } from '@/app/actions/auth';
import { Button } from '@/components/Button';

export function BecomeSellerForm() {
  const [state, action, pending] = useActionState(requestSellerAction, null);

  return (
    <form action={action} className="space-y-5">
      {state?.error && (
        <div className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-xl px-4 py-3">
          {state.error}
        </div>
      )}

      <Field label="שם העסק / שמך" name="name" placeholder="למשל: מאפיית לחם הארץ" />
      <Field label="מיקום האיסוף" name="pickupLocation" placeholder="רחוב, עיר" />
      <Field label="שעות איסוף" name="pickupHours" placeholder="א׳–ה׳ 9:00–18:00" />

      <Button type="submit" disabled={pending} className="w-full" size="lg">
        {pending ? 'שולח...' : 'הרשמה כמוכר'}
      </Button>
    </form>
  );
}

function Field({ label, name, placeholder }: { label: string; name: string; placeholder: string }) {
  return (
    <div>
      <label className="block text-sm font-medium text-slate-700 mb-1.5">{label}</label>
      <input
        name={name}
        type="text"
        required
        placeholder={placeholder}
        className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-brand-400"
      />
    </div>
  );
}
