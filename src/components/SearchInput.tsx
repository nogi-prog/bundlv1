'use client';

import { useRouter, useSearchParams, usePathname } from 'next/navigation';
import { useCallback } from 'react';
import { SearchIcon } from './Icons';

export function SearchInput() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();

  const onChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const q = e.target.value;
      const next = new URLSearchParams(params.toString());
      if (q) next.set('q', q); else next.delete('q');
      router.replace(`${pathname}?${next.toString()}`, { scroll: false });
    },
    [router, pathname, params],
  );

  return (
    <div className="hidden sm:flex flex-1 max-w-md mx-4 relative">
      <SearchIcon className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
      <input
        type="search"
        defaultValue={params.get('q') ?? ''}
        onChange={onChange}
        placeholder="חיפוש מוצרים, מותגים, קטגוריות..."
        className="w-full pr-10 pl-3 py-2.5 bg-slate-100 rounded-xl text-sm border border-transparent focus:bg-white focus:border-brand-300 focus:ring-2 focus:ring-brand-100 outline-none transition"
      />
    </div>
  );
}
