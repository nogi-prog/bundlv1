import { twMerge } from 'tailwind-merge';
import type { ButtonHTMLAttributes, ReactNode } from 'react';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'success' | 'dark';
type Size = 'sm' | 'md' | 'lg';

const variants: Record<Variant, string> = {
  primary:   'bg-brand-600 text-white hover:bg-brand-700 shadow-soft hover:shadow-pop',
  secondary: 'bg-white text-slate-800 border border-slate-200 hover:border-slate-300 hover:bg-slate-50',
  ghost:     'text-slate-700 hover:bg-slate-100',
  danger:    'bg-rose-600 text-white hover:bg-rose-700',
  success:   'bg-emerald-600 text-white hover:bg-emerald-700',
  dark:      'bg-slate-900 text-white hover:bg-slate-800',
};
const sizes: Record<Size, string> = {
  sm: 'px-3 py-2 text-sm',
  md: 'px-4 py-2.5 text-sm',
  lg: 'px-5 py-3.5 text-base',
};

const base =
  'inline-flex items-center justify-center gap-2 font-semibold rounded-xl transition-all ' +
  'active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100';

export function Button({
  children, variant = 'primary', size = 'md', className, ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  children: ReactNode; variant?: Variant; size?: Size;
}) {
  return (
    <button className={twMerge(base, variants[variant], sizes[size], className)} {...rest}>
      {children}
    </button>
  );
}
