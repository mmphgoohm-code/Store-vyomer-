import React, { useState } from 'react';
import { Search, Store as StoreIcon, MapPin } from 'lucide-react';
import { SmartImage } from '../components/SmartImage';
import type { RouteState, Store } from '../types/market';

interface StoresListPageProps {
  stores: Store[];
  navigate: (next: RouteState) => void;
}

export const StoresListPage: React.FC<StoresListPageProps> = ({ stores, navigate }) => {
  const [search, setSearch] = useState('');
  const filtered = stores.filter((s) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return [s.name, s.ownerName, s.area, s.description].join(' ').toLowerCase().includes(q);
  });

  return (
    <div className="max-w-7xl mx-auto px-4 md:px-6 py-8 animate-souk-enter">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold text-[#242424]">متاجر البائعين</h1>
          <p className="text-sm text-[#63451F] mt-1">
            اكتشف المتاجر المحلية وأصحاب المشاريع في سيدي الزوين
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate({ page: 'seller', tab: 'store' })}
          className="px-5 py-2.5 rounded-xl bg-[#F2B52B] hover:bg-[#E9A91D] text-[#242424] text-sm font-bold self-start cursor-pointer whitespace-nowrap"
        >
          أنشئ متجرك مجاناً
        </button>
      </div>

      <div className="bg-white rounded-2xl p-2 border border-[#63451F]/10 mb-8 max-w-lg flex items-center gap-2 px-4">
        <Search className="w-5 h-5 text-[#63451F]" />
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="ابحث باسم المتجر أو صاحبه أو المنطقة..."
          className="w-full py-2 text-sm focus:outline-none"
        />
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white rounded-3xl border border-[#63451F]/10 p-12 text-center">
          <StoreIcon className="w-10 h-10 mx-auto text-[#63451F]/40 mb-3" />
          <p className="font-bold text-[#242424] mb-1">لا توجد متاجر مطابقة حالياً</p>
          <p className="text-sm text-[#63451F]">يمكنك إنشاء متجرك الخاص والبدء بعرض منتجاتك وخدماتك.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((st) => (
            <button
              key={st.id}
              type="button"
              onClick={() => navigate({ page: 'store', id: st.id })}
              className="bg-white rounded-3xl overflow-hidden border border-[#63451F]/10 hover:shadow-md hover:-translate-y-0.5 transition-all text-right flex flex-col cursor-pointer group"
            >
              <div className="h-36 bg-[#FCF3DC] overflow-hidden">
                <SmartImage
                  src={st.coverUrl}
                  alt={st.name}
                  kind="store"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
              </div>
              <div className="p-5 flex-1 flex flex-col">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-14 h-14 rounded-2xl overflow-hidden bg-white border-2 border-white shadow-sm -mt-10 shrink-0">
                    <SmartImage src={st.logoUrl} alt={st.name} kind="store" className="w-full h-full object-cover" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="font-bold text-base text-[#242424] truncate">{st.name}</h2>
                    <p className="text-xs text-[#63451F] truncate">
                      {st.ownerName} {st.isVerified ? '· متجر موثّق' : ''}
                    </p>
                  </div>
                </div>
                <p className="text-sm text-[#63451F] line-clamp-2 leading-relaxed mb-4">
                  {st.description || 'متجر محلي في سوق سيدي الزوين.'}
                </p>
                <div className="mt-auto flex items-center gap-1.5 text-xs text-[#63451F]/80">
                  <MapPin className="w-3.5 h-3.5" />
                  <span>{st.area}</span>
                </div>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
