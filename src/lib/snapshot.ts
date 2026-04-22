/**
 * Product snapshot shape stored on Group.productSnapshot (PRD §2.10).
 * This is what drives all group UI — catalog changes never affect it.
 */
export interface ProductSnapshot {
  name: string;
  brand: string;
  category: string;
  image: string;
  description: string;
  specs?: string[];
}

export const readSnapshot = (raw: unknown): ProductSnapshot => {
  if (!raw || typeof raw !== 'object') {
    return { name: '—', brand: '', category: '', image: '', description: '', specs: [] };
  }
  const s = raw as Partial<ProductSnapshot>;
  return {
    name: s.name ?? '—',
    brand: s.brand ?? '',
    category: s.category ?? '',
    image: s.image ?? '',
    description: s.description ?? '',
    specs: Array.isArray(s.specs) ? s.specs : [],
  };
};
