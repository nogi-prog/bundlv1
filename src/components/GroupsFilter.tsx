'use client';

import { useState, useMemo } from 'react';
import { useSearchParams } from 'next/navigation';
import { GroupCard } from './GroupCard';
import { readSnapshot } from '@/lib/snapshot';
import { isUrgent, HOUR } from '@/lib/formatters';
import { Flame, Sparkle, Store } from './Icons';
import { WatchButton } from './WatchButton';
import type { Group } from '@prisma/client';

type Sort = 'expiry' | 'price_asc' | 'price_desc' | 'fill';

export function GroupsFilter({ groups, watchedCategories = [] }: { groups: Group[]; watchedCategories?: string[] }) {
  const searchParams = useSearchParams();
  const query = searchParams.get('q')?.toLowerCase().trim() ?? '';
  const [category, setCategory] = useState('all');
  const [sort, setSort] = useState<Sort>('expiry');

  const categories = useMemo(() =>
    Array.from(new Set(
      groups.map(g => readSnapshot(g.productSnapshot).category).filter(Boolean)
    )),
    [groups],
  );

  const filtered = useMemo(() => {
    let result = category === 'all'
      ? groups
      : groups.filter(g => readSnapshot(g.productSnapshot).category === category);

    if (query) {
      result = result.filter(g => {
        const snap = readSnapshot(g.productSnapshot);
        return (
          snap.name.toLowerCase().includes(query) ||
          snap.brand.toLowerCase().includes(query) ||
          snap.category.toLowerCase().includes(query)
        );
      });
    }

    return [...result].sort((a, b) => {
      switch (sort) {
        case 'price_asc':  return a.pricePerUnit - b.pricePerUnit;
        case 'price_desc': return b.pricePerUnit - a.pricePerUnit;
        case 'fill':       return (b.currentUnits / b.targetUnits) - (a.currentUnits / a.targetUnits);
        default:           return new Date(a.expiresAt).getTime() - new Date(b.expiresAt).getTime();
      }
    });
  }, [groups, category, sort]);

  const now = Date.now();
  const lastChance  = filtered.filter(g => isUrgent(g));
  const endingToday = filtered.filter(g => !isUrgent(g) && new Date(g.expiresAt).getTime() - now < 24 * HOUR);
  const recommended = filtered.filter(g => !isUrgent(g) && new Date(g.expiresAt).getTime() - now >= 24 * HOUR);

  return (
    <div className="space-y-10">
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex flex-wrap gap-2 flex-1">
          <Chip label="הכל" active={category === 'all'} onClick={() => setCategory('all')} />
          {categories.map(cat => (
            <div key={cat} className="inline-flex items-center gap-1">
              <Chip label={cat} active={category === cat} onClick={() => setCategory(cat)} />
              <WatchButton category={cat} initialWatching={watchedCategories.includes(cat)} />
            </div>
          ))}
        </div>
        <select
          value={sort}
          onChange={e => setSort(e.target.value as Sort)}
          className="text-sm border border-slate-200 rounded-lg px-3 py-1.5 bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-brand-500"
        >
          <option value="expiry">מיון: קרוב לסיום</option>
          <option value="price_asc">מיון: מחיר עולה</option>
          <option value="price_desc">מיון: מחיר יורד</option>
          <option value="fill">מיון: הכי מלא</option>
        </select>
      </div>

      {lastChance.length > 0 && (
        <Section
          title="הזדמנות אחרונה"
          subtitle="הקבוצות האלה כמעט נסגרות — תפוס מקום לפני שיהיה מאוחר"
          icon={<Flame className="w-5 h-5 text-rose-500" />}
          groups={lastChance}
        />
      )}
      {endingToday.length > 0 && (
        <Section
          title="נסגרות היום"
          subtitle="עוד פחות מ-24 שעות"
          icon={<Sparkle className="w-5 h-5 text-amber-500" />}
          groups={endingToday}
        />
      )}
      {recommended.length > 0 && (
        <Section
          title="מומלצות עבורך"
          subtitle="קבוצות פעילות שמתאימות לך"
          icon={<Store className="w-5 h-5 text-brand-600" />}
          groups={recommended}
        />
      )}

      {filtered.length === 0 && (
        <div className="py-20 text-center">
          <div className="text-5xl mb-3">🔍</div>
          <h3 className="text-lg font-semibold text-slate-800">לא נמצאו קבוצות</h3>
          <p className="text-sm text-slate-500 mt-1">נסה/י קטגוריה אחרת</p>
        </div>
      )}
    </div>
  );
}

function Chip({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className={`px-3 py-1.5 rounded-full text-sm font-medium transition ${
        active
          ? 'bg-brand-600 text-white'
          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
      }`}
    >
      {label}
    </button>
  );
}

function Section({ title, subtitle, icon, groups }: {
  title: string;
  subtitle?: string;
  icon: React.ReactNode;
  groups: Group[];
}) {
  return (
    <section>
      <div className="flex items-end justify-between mb-4">
        <div>
          <h2 className="inline-flex items-center gap-2 text-xl font-bold text-slate-900">
            {icon} {title}
          </h2>
          {subtitle && <p className="text-sm text-slate-500 mt-0.5">{subtitle}</p>}
        </div>
      </div>
      <div className="-mx-4 px-4 overflow-x-auto pb-2 scroll-smooth">
        <div className="flex gap-4">
          {groups.map(g => (
            <GroupCard key={g.id} group={g} />
          ))}
        </div>
      </div>
    </section>
  );
}
