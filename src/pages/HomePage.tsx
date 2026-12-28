import React, { useState, useMemo } from 'react';
import {
  Search,
  ArrowLeft,
  Smartphone,
  Shirt,
  Armchair,
  Car,
  ShoppingBasket,
  Lamp,
  Baby,
  Laptop,
  Wrench,
  Hammer,
  BookOpen,
  Truck,
  LayoutGrid,
  Store as StoreIcon,
} from 'lucide-react';
import { SmartImage } from '../components/SmartImage';
import { ProductCard, ServiceCard } from '../components/ListingCard';
import {
  GENERATED_IMAGES,
  DEFAULT_CATEGORIES_SEED,
  type Category,
  type FeaturedAd,
  type Product,
  type RouteState,
  type Service,
  type Store,
} from '../types/market';

interface HomePageProps {
  categories: Category[];
  products: Product[];
  services: Service[];
  stores: Store[];
  featuredAds: FeaturedAd[];
  loading: boolean;
  isFavorite: (type: string, id: string) => boolean;
  onToggleFav: (type: 'product' | 'service' | 'store', item: { id: string; title: string; imageUrl: string; priceMad: number }) => void;
  navigate: (next: RouteState) => void;
  onPublish: () => void;
}

const ICON_MAP: Record<string, React.FC<{ className?: string }>> = {
  Smartphone,
  Shirt,
  Armchair,
  Car,
  ShoppingBasket,
  Lamp,
  Baby,
  Laptop,
  Wrench,
  Hammer,
  BookOpen,
  Truck,
  LayoutGrid,
};

type ShowcaseTab = 'latest' | 'popular' | 'used' | 'deals' | 'featured';

export const HomePage: React.FC<HomePageProps> = ({
  categories,
  products,
  services,
  stores,
  featuredAds,
  loading,
  isFavorite,
  onToggleFav,
  navigate,
  onPublish,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [activeTab, setActiveTab] = useState<ShowcaseTab>('latest');

  const displayCategories = categories.length > 0 ? categories : DEFAULT_CATEGORIES_SEED;

  const categoryNameById = useMemo(() => {
    const map: Record<string, string> = {};
    for (const c of displayCategories) {
      map[c.id] = c.nameAr;
    }
    return map;
  }, [displayCategories]);

  const filteredShowcase = useMemo(() => {
    if (activeTab === 'popular') {
      return [...products].sort((a, b) => b.viewsCount - a.viewsCount).slice(0, 8);
    }
    if (activeTab === 'used') {
      return products.filter((p) => p.condition === 'used').slice(0, 8);
    }
    if (activeTab === 'deals') {
      return products
        .filter((p) => p.compareAtPriceMad > p.priceMad && p.priceMad > 0)
        .slice(0, 8);
    }
    if (activeTab === 'featured') {
      return products.filter((p) => p.isFeatured).slice(0, 8);
    }
    return products.slice(0, 8);
  }, [products, activeTab]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    navigate({ page: 'explore', query: searchTerm.trim() });
  };

  return (
    <div className="animate-souk-enter">
      {/* Hero Section: Single Dominant Visual Anchor */}
      <section className="max-w-7xl mx-auto px-4 md:px-6 pt-5 md:pt-7">
        <div className="relative rounded-3xl overflow-hidden bg-[#242424] min-h-[340px] md:min-h-[420px] flex items-center">
          <SmartImage
            src={GENERATED_IMAGES.hero}
            alt="سوق سيدي الزوين المحلي"
            kind="hero"
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-l from-[#242424]/88 via-[#242424]/65 to-[#242424]/30" />

          <div className="relative z-10 w-full p-6 sm:p-10 md:p-14 max-w-2xl">
            <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-white leading-[1.2] mb-3">
              سوق سيدي الزوين بين يديك
            </h1>
            <p className="text-sm sm:text-base text-[#FFF8E8]/90 leading-relaxed mb-6 max-w-xl">
              منصة محلية تجمع سكان وتجار ومقدمي الخدمات في سيدي الزوين. بع منتجاتك الجديدة والمستعملة، اعرض خدماتك، أو افتح متجرك الإلكتروني مجاناً.
            </p>

            <form
              onSubmit={handleSearch}
              className="flex flex-col sm:flex-row gap-2 bg-white p-2 rounded-2xl shadow-lg max-w-xl"
            >
              <div className="flex-1 flex items-center gap-2 px-3">
                <Search className="w-5 h-5 text-[#63451F] shrink-0" />
                <input
                  type="search"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="ابحث عن منتج، خدمة، متجر أو بائع..."
                  className="w-full py-2 text-sm text-[#242424] placeholder:text-[#63451F]/60 focus:outline-none bg-transparent"
                />
              </div>
              <button
                type="submit"
                className="px-6 py-2.5 rounded-xl bg-[#F2B52B] hover:bg-[#E9A91D] text-[#242424] font-bold text-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                بحث في السوق
              </button>
            </form>

            <div className="mt-5 flex flex-wrap items-center gap-4 text-sm">
              <button
                type="button"
                onClick={onPublish}
                className="text-[#F2B52B] hover:text-white font-semibold underline underline-offset-4 transition-colors cursor-pointer"
              >
                أضف إعلانك أو خدمتك الآن
              </button>
              <span className="text-white/40" aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => navigate({ page: 'explore', kind: 'services' })}
                className="text-[#FFF8E8]/90 hover:text-white transition-colors cursor-pointer"
              >
                تصفح الخدمات المحلية
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Categories Strip */}
      <section className="max-w-7xl mx-auto px-4 md:px-6 mt-10">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg md:text-xl font-bold text-[#242424]">التصنيفات</h2>
          <button
            type="button"
            onClick={() => navigate({ page: 'explore' })}
            className="text-sm font-medium text-[#63451F] hover:text-[#242424] inline-flex items-center gap-1 cursor-pointer"
          >
            عرض الكل
            <ArrowLeft className="w-4 h-4" />
          </button>
        </div>

        <div className="flex gap-3 overflow-x-auto no-scrollbar pb-2">
          {displayCategories.map((cat) => {
            const Icon = ICON_MAP[cat.icon] || LayoutGrid;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => navigate({ page: 'explore', categoryId: cat.id })}
                className="flex items-center gap-2.5 px-4 py-3 rounded-2xl bg-white border border-[#63451F]/10 hover:border-[#F2B52B] hover:bg-[#FCF3DC]/60 transition-all shrink-0 cursor-pointer"
              >
                <span className="w-9 h-9 rounded-xl bg-[#FFF8E8] text-[#63451F] flex items-center justify-center shrink-0">
                  <Icon className="w-4 h-4" />
                </span>
                <span className="text-sm font-semibold text-[#242424] whitespace-nowrap">
                  {cat.nameAr}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Featured Ads Spotlight (Only when admin created active spotlight ads) */}
      {featuredAds.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 md:px-6 mt-10">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {featuredAds.slice(0, 2).map((ad) => (
              <button
                key={ad.id}
                type="button"
                onClick={() => {
                  if (ad.targetId) {
                    if (ad.targetType === 'store') navigate({ page: 'store', id: ad.targetId });
                    else if (ad.targetType === 'service') navigate({ page: 'service', id: ad.targetId });
                    else navigate({ page: 'product', id: ad.targetId });
                  } else {
                    navigate({ page: 'explore' });
                  }
                }}
                className="relative rounded-3xl overflow-hidden bg-[#242424] min-h-[180px] text-right p-6 flex items-end group cursor-pointer"
              >
                <SmartImage
                  src={ad.imageUrl || GENERATED_IMAGES.moroccanRug}
                  alt={ad.title}
                  className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#242424]/85 via-[#242424]/35 to-transparent" />
                <div className="relative z-10">
                  <p className="text-xs font-semibold text-[#F2B52B] mb-1">إعلان مميز</p>
                  <h3 className="text-lg font-extrabold text-white">{ad.title}</h3>
                  {ad.subtitle && (
                    <p className="text-sm text-[#FFF8E8]/85 mt-1">{ad.subtitle}</p>
                  )}
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Main Products Showcase with Interactive Filter Tabs */}
      <section className="max-w-7xl mx-auto px-4 md:px-6 mt-12">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
          <h2 className="text-xl md:text-2xl font-extrabold text-[#242424]">اكتشف السوق</h2>
          <div className="flex items-center gap-1 p-1 bg-[#FCF3DC] rounded-xl overflow-x-auto no-scrollbar">
            {(
              [
                { id: 'latest', label: 'الأحدث' },
                { id: 'popular', label: 'الأكثر مشاهدة' },
                { id: 'used', label: 'مستعملة' },
                { id: 'deals', label: 'عروض وتخفيضات' },
                { id: 'featured', label: 'مميزة' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  activeTab === tab.id
                    ? 'bg-white text-[#242424] shadow-xs'
                    : 'text-[#63451F] hover:text-[#242424]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="bg-white rounded-2xl overflow-hidden border border-[#63451F]/8 animate-pulse">
                <div className="aspect-[4/3] bg-[#FCF3DC]" />
                <div className="p-4 space-y-2.5">
                  <div className="h-3 w-1/3 bg-[#FCF3DC] rounded" />
                  <div className="h-4 w-4/5 bg-[#FCF3DC] rounded" />
                  <div className="h-4 w-1/2 bg-[#FCF3DC] rounded" />
                </div>
              </div>
            ))}
          </div>
        ) : filteredShowcase.length === 0 ? (
          <div className="bg-white rounded-3xl border border-[#63451F]/10 p-10 text-center">
            <p className="text-base font-bold text-[#242424] mb-2">
              {products.length === 0
                ? 'مرحباً بك في سوق سيدي الزوين! لا توجد منتجات منشورة بعد.'
                : 'لا توجد منتجات في هذا القسم حالياً.'}
            </p>
            <p className="text-sm text-[#63451F] mb-5">
              {products.length === 0
                ? 'كن أول من يضيف منتجه أو يعرض خدمته لسكان المدينة.'
                : 'جرب استعراض قسم آخر أو تصفح جميع إعلانات السوق.'}
            </p>
            <button
              type="button"
              onClick={onPublish}
              className="px-6 py-2.5 rounded-xl bg-[#F2B52B] hover:bg-[#E9A91D] text-[#242424] font-bold text-sm cursor-pointer"
            >
              أضف أول إعلان
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
            {filteredShowcase.map((p) => (
              <ProductCard
                key={p.id}
                product={p}
                categoryName={categoryNameById[p.categoryId]}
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
        )}
      </section>

      {/* Local Services Section */}
      <section className="max-w-7xl mx-auto px-4 md:px-6 mt-14">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-xl md:text-2xl font-extrabold text-[#242424]">الخدمات المحلية والمهن</h2>
            <p className="text-sm text-[#63451F] mt-1">حرفيون وتقنيون ومقدمو خدمات في سيدي الزوين</p>
          </div>
          <button
            type="button"
            onClick={() => navigate({ page: 'explore', kind: 'services' })}
            className="text-sm font-semibold text-[#63451F] hover:text-[#242424] inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
          >
            كل الخدمات
            <ArrowLeft className="w-4 h-4" />
          </button>
        </div>

        {services.length === 0 ? (
          <div className="bg-white rounded-2xl border border-[#63451F]/10 p-8 text-center">
            <p className="text-sm text-[#63451F]">
              هل تقدم خدمة مثل الصيانة، الخياطة، الدروس الخصوصية أو التوصيل؟{' '}
              <button
                type="button"
                onClick={() => navigate({ page: 'publish', kind: 'service' })}
                className="font-bold text-[#242424] underline underline-offset-4 cursor-pointer"
              >
                أضف خدمتك الآن
              </button>
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
            {services.slice(0, 4).map((s) => (
              <ServiceCard
                key={s.id}
                service={s}
                categoryName={categoryNameById[s.categoryId]}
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
        )}
      </section>

      {/* Vendor Stores Row */}
      <section className="max-w-7xl mx-auto px-4 md:px-6 mt-14">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-xl md:text-2xl font-extrabold text-[#242424]">متاجر البائعين</h2>
            <p className="text-sm text-[#63451F] mt-1">تسوّق مباشرة من متاجر أبناء المدينة</p>
          </div>
          <button
            type="button"
            onClick={() => navigate({ page: 'stores' })}
            className="text-sm font-semibold text-[#63451F] hover:text-[#242424] inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
          >
            جميع المتاجر
            <ArrowLeft className="w-4 h-4" />
          </button>
        </div>

        {stores.length === 0 ? (
          <div className="bg-[#FCF3DC] rounded-3xl p-8 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-[#F2B52B] text-[#242424] flex items-center justify-center shrink-0">
                <StoreIcon className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-bold text-[#242424]">أنشئ متجرك الإلكتروني داخل السوق</h3>
                <p className="text-sm text-[#63451F]">اعرض منتجاتك وخدماتك واستقبل طلبات الزبائن في صفحة متجر خاصة بك.</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => navigate({ page: 'seller' })}
              className="px-6 py-3 rounded-xl bg-[#242424] hover:bg-[#3A3A3A] text-white text-sm font-bold whitespace-nowrap shrink-0 cursor-pointer"
            >
              ابدأ متجرك الآن
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {stores.slice(0, 6).map((st) => (
              <button
                key={st.id}
                type="button"
                onClick={() => navigate({ page: 'store', id: st.id })}
                className="bg-white rounded-2xl overflow-hidden border border-[#63451F]/10 hover:shadow-md transition-all text-right flex flex-col cursor-pointer group"
              >
                <div className="h-28 bg-[#FCF3DC] overflow-hidden relative">
                  <SmartImage
                    src={st.coverUrl}
                    alt={st.name}
                    kind="store"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                </div>
                <div className="p-4 flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl overflow-hidden bg-[#FFF8E8] border border-[#63451F]/10 shrink-0 -mt-8 bg-white shadow-xs">
                    <SmartImage src={st.logoUrl} alt={st.name} kind="store" className="w-full h-full object-cover" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-bold text-[#242424] truncate">{st.name}</h3>
                    <p className="text-xs text-[#63451F] truncate">
                      {st.ownerName} · {st.area}
                    </p>
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
