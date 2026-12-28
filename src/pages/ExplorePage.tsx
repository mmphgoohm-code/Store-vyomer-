import React, { useState, useMemo } from 'react';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { ProductCard, ServiceCard } from '../components/ListingCard';
import {
  DEFAULT_CATEGORIES_SEED,
  SIDI_ZOUINE_AREAS,
  type Category,
  type Product,
  type RouteState,
  type Service,
  type Store,
} from '../types/market';

interface ExplorePageProps {
  initialQuery?: string;
  initialCategoryId?: string;
  initialKind?: 'all' | 'products' | 'services';
  initialCondition?: 'all' | 'new' | 'used';
  categories: Category[];
  products: Product[];
  services: Service[];
  stores: Store[];
  isFavorite: (type: string, id: string) => boolean;
  onToggleFav: (type: 'product' | 'service' | 'store', item: { id: string; title: string; imageUrl: string; priceMad: number }) => void;
  navigate: (next: RouteState) => void;
}

export const ExplorePage: React.FC<ExplorePageProps> = ({
  initialQuery = '',
  initialCategoryId = '',
  initialKind = 'all',
  initialCondition = 'all',
  categories,
  products,
  services,
  stores,
  isFavorite,
  onToggleFav,
  navigate,
}) => {
  const [query, setQuery] = useState(initialQuery);
  const [kind, setKind] = useState<'all' | 'products' | 'services'>(initialKind);
  const [categoryId, setCategoryId] = useState(initialCategoryId);
  const [condition, setCondition] = useState<'all' | 'new' | 'used'>(initialCondition);
  const [area, setArea] = useState('');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [sortBy, setSortBy] = useState<'latest' | 'price_asc' | 'price_desc' | 'views'>('latest');
  const [filtersOpen, setFiltersOpen] = useState(false);

  const displayCategories = categories.length > 0 ? categories : DEFAULT_CATEGORIES_SEED;
  const catNames = useMemo(() => {
    const m: Record<string, string> = {};
    for (const c of displayCategories) m[c.id] = c.nameAr;
    return m;
  }, [displayCategories]);

  const storeById = useMemo(() => {
    const m: Record<string, Store> = {};
    for (const s of stores) m[s.id] = s;
    return m;
  }, [stores]);

  const q = query.trim().toLowerCase();
  const min = minPrice ? Number(minPrice) : null;
  const max = maxPrice ? Number(maxPrice) : null;

  const filteredProducts = useMemo(() => {
    if (kind === 'services') return [];
    let list = products.filter((p) => {
      if (categoryId && p.categoryId !== categoryId) return false;
      if (condition !== 'all' && p.condition !== condition) return false;
      if (area && p.area !== area) return false;
      if (min !== null && p.priceMad < min) return false;
      if (max !== null && p.priceMad > max) return false;
      if (q) {
        const st = storeById[p.storeId];
        const haystack = [p.title, p.description, p.storeName, st?.ownerName || '', p.area]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
    if (sortBy === 'price_asc') list = [...list].sort((a, b) => a.priceMad - b.priceMad);
    else if (sortBy === 'price_desc') list = [...list].sort((a, b) => b.priceMad - a.priceMad);
    else if (sortBy === 'views') list = [...list].sort((a, b) => b.viewsCount - a.viewsCount);
    return list;
  }, [products, kind, categoryId, condition, area, min, max, q, sortBy, storeById]);

  const filteredServices = useMemo(() => {
    if (kind === 'products' || condition !== 'all') return [];
    let list = services.filter((s) => {
      if (categoryId && s.categoryId !== categoryId) return false;
      if (area && s.area !== area) return false;
      if (min !== null && s.priceMad < min) return false;
      if (max !== null && s.priceMad > max) return false;
      if (q) {
        const haystack = [s.title, s.description, s.providerName, s.area].join(' ').toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
    if (sortBy === 'price_asc') list = [...list].sort((a, b) => a.priceMad - b.priceMad);
    else if (sortBy === 'price_desc') list = [...list].sort((a, b) => b.priceMad - a.priceMad);
    else if (sortBy === 'views') list = [...list].sort((a, b) => b.viewsCount - a.viewsCount);
    return list;
  }, [services, kind, condition, categoryId, area, min, max, q, sortBy]);

  const resetFilters = () => {
    setQuery('');
    setKind('all');
    setCategoryId('');
    setCondition('all');
    setArea('');
    setMinPrice('');
    setMaxPrice('');
    setSortBy('latest');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 md:px-6 py-8 animate-souk-enter">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold text-[#242424]">تصفح السوق</h1>
          <p className="text-sm text-[#63451F] mt-1 tabular-nums">
            {filteredProducts.length + filteredServices.length} نتيجة متاحة
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#FCF3DC] rounded-xl self-start">
          {(
            [
              { id: 'all', label: 'الكل' },
              { id: 'products', label: 'المنتجات' },
              { id: 'services', label: 'الخدمات' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setKind(tab.id)}
              className={`px-4 py-2 rounded-lg text-sm font-semibold cursor-pointer transition-colors ${
                kind === tab.id ? 'bg-white text-[#242424] shadow-xs' : 'text-[#63451F]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Search & Sort Bar */}
      <div className="bg-white rounded-2xl p-3 border border-[#63451F]/10 mb-6 flex flex-col md:flex-row gap-3">
        <div className="flex-1 flex items-center gap-2 px-3 bg-[#FFF8E8]/60 rounded-xl">
          <Search className="w-5 h-5 text-[#63451F] shrink-0" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="ابحث بالاسم، المتجر، البائع أو المنطقة..."
            className="w-full py-2.5 text-sm bg-transparent focus:outline-none"
          />
          {query && (
            <button type="button" onClick={() => setQuery('')} className="p-1 text-[#63451F] cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="flex gap-2">
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            className="rounded-xl border border-[#63451F]/15 bg-white px-3 py-2.5 text-sm text-[#242424] focus:outline-none focus:ring-2 focus:ring-[#F2B52B]"
          >
            <option value="latest">الأحدث</option>
            <option value="price_asc">السعر: من الأقل إلى الأعلى</option>
            <option value="price_desc">السعر: من الأعلى إلى الأقل</option>
            <option value="views">الأكثر مشاهدة</option>
          </select>

          <button
            type="button"
            onClick={() => setFiltersOpen((o) => !o)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#FCF3DC] hover:bg-[#F2B52B]/30 text-[#242424] text-sm font-semibold cursor-pointer whitespace-nowrap"
          >
            <SlidersHorizontal className="w-4 h-4" />
            فلاتر
          </button>
        </div>
      </div>

      {/* Collapsible Filter Controls */}
      {filtersOpen && (
        <div className="bg-white rounded-2xl p-5 border border-[#63451F]/10 mb-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#63451F] mb-1.5">التصنيف</label>
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="w-full rounded-xl border border-[#63451F]/20 bg-[#FFF8E8]/40 px-3 py-2 text-sm"
            >
              <option value="">كل التصنيفات</option>
              {displayCategories.map((c) => (
                <option key={c.id} value={c.id}>{c.nameAr}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#63451F] mb-1.5">الحالة</label>
            <select
              value={condition}
              onChange={(e) => setCondition(e.target.value as typeof condition)}
              className="w-full rounded-xl border border-[#63451F]/20 bg-[#FFF8E8]/40 px-3 py-2 text-sm"
            >
              <option value="all">الكل (جديد ومستعمل)</option>
              <option value="new">جديد</option>
              <option value="used">مستعمل</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#63451F] mb-1.5">المنطقة</label>
            <select
              value={area}
              onChange={(e) => setArea(e.target.value)}
              className="w-full rounded-xl border border-[#63451F]/20 bg-[#FFF8E8]/40 px-3 py-2 text-sm"
            >
              <option value="">كل مناطق سيدي الزوين</option>
              {SIDI_ZOUINE_AREAS.map((a) => (
                <option key={a} value={a}>{a}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#63451F] mb-1.5">أقل سعر (د.م.)</label>
            <input
              type="number"
              min={0}
              value={minPrice}
              onChange={(e) => setMinPrice(e.target.value)}
              placeholder="0"
              className="w-full rounded-xl border border-[#63451F]/20 bg-[#FFF8E8]/40 px-3 py-2 text-sm tabular-nums"
            />
          </div>

          <div className="flex flex-col">
            <label className="block text-xs font-semibold text-[#63451F] mb-1.5">أعلى سعر (د.م.)</label>
            <div className="flex gap-2">
              <input
                type="number"
                min={0}
                value={maxPrice}
                onChange={(e) => setMaxPrice(e.target.value)}
                placeholder="بلا حد"
                className="w-full rounded-xl border border-[#63451F]/20 bg-[#FFF8E8]/40 px-3 py-2 text-sm tabular-nums"
              />
              <button
                type="button"
                onClick={resetFilters}
                className="px-3 rounded-xl text-xs font-semibold text-[#9B2C2C] hover:bg-red-50 cursor-pointer shrink-0"
              >
                مسح
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Results */}
      {filteredProducts.length === 0 && filteredServices.length === 0 ? (
        <div className="bg-white rounded-3xl border border-[#63451F]/10 p-12 text-center">
          <p className="text-base font-bold text-[#242424] mb-2">لم يتم العثور على نتائج مطابقة</p>
          <p className="text-sm text-[#63451F] mb-5">جرب تغيير كلمات البحث أو مسح بعض الفلاتر.</p>
          <button
            type="button"
            onClick={resetFilters}
            className="px-5 py-2.5 rounded-xl bg-[#F2B52B] text-[#242424] text-sm font-bold cursor-pointer"
          >
            إعادة ضبط البحث
          </button>
        </div>
      ) : (
        <div className="space-y-10">
          {filteredProducts.length > 0 && (
            <div>
              {kind === 'all' && <h2 className="text-lg font-bold text-[#242424] mb-4">المنتجات</h2>}
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
                {filteredProducts.map((p) => (
                  <ProductCard
                    key={p.id}
                    product={p}
                    categoryName={catNames[p.categoryId]}
                    isFav={isFavorite('product', p.id)}
                    onOpen={() => navigate({ page: 'product', id: p.id })}
                    onToggleFav={(e) => {
                      e.stopPropagation();
                      onToggleFav('product', {
                        id: p.id,
                        title: p.title,
                        imageUrl: p.images[0] || '',
                        priceMad: p.priceMad,
                      });
                    }}
                  />
                ))}
              </div>
            </div>
          )}

          {filteredServices.length > 0 && (
            <div>
              {kind === 'all' && <h2 className="text-lg font-bold text-[#242424] mb-4">الخدمات</h2>}
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
                {filteredServices.map((s) => (
                  <ServiceCard
                    key={s.id}
                    service={s}
                    categoryName={catNames[s.categoryId]}
                    isFav={isFavorite('service', s.id)}
                    onOpen={() => navigate({ page: 'service', id: s.id })}
                    onToggleFav={(e) => {
                      e.stopPropagation();
                      onToggleFav('service', {
                        id: s.id,
                        title: s.title,
                        imageUrl: s.images[0] || '',
                        priceMad: s.priceMad,
                      });
                    }}
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
