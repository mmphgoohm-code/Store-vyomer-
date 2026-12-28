import React, { useEffect, useState } from 'react';
import { ArrowRight, Phone, MessageCircle, Copy, Check, MapPin, Heart } from 'lucide-react';
import { getStoreById } from '../lib/db';
import { normalizeTelLink, normalizeWhatsappLink } from '../lib/validation';
import { SmartImage } from '../components/SmartImage';
import { ProductCard, ServiceCard } from '../components/ListingCard';
import { ReviewSection } from '../components/ReviewSection';
import type { Product, RouteState, Service, Store } from '../types/market';

interface StoreDetailPageProps {
  storeId: string;
  products: Product[];
  services: Service[];
  isFavorite: (type: string, id: string) => boolean;
  onToggleFav: (type: 'product' | 'service' | 'store', item: { id: string; title: string; imageUrl: string; priceMad: number }) => void;
  navigate: (next: RouteState) => void;
}

export const StoreDetailPage: React.FC<StoreDetailPageProps> = ({
  storeId,
  products,
  services,
  isFavorite,
  onToggleFav,
  navigate,
}) => {
  const [store, setStore] = useState<Store | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<'products' | 'services'>('products');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setLoading(true);
    getStoreById(storeId)
      .then((s) => setStore(s))
      .catch(() => setStore(null))
      .finally(() => setLoading(false));
  }, [storeId]);

  if (loading) {
    return <div className="max-w-7xl mx-auto px-4 py-16 text-center text-[#63451F]">جاري تحميل بيانات المتجر...</div>;
  }

  if (!store) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center">
        <h1 className="text-xl font-bold text-[#242424] mb-3">المتجر غير موجود</h1>
        <button
          type="button"
          onClick={() => navigate({ page: 'stores' })}
          className="px-5 py-2.5 rounded-xl bg-[#F2B52B] text-[#242424] font-bold text-sm cursor-pointer"
        >
          العودة إلى المتاجر
        </button>
      </div>
    );
  }

  const storeProducts = products.filter((p) => p.storeId === store.id || p.ownerId === store.ownerId);
  const storeServices = services.filter((s) => s.storeId === store.id || s.ownerId === store.ownerId);
  const waHref = normalizeWhatsappLink(store.whatsappNumber || store.contactPhone, `مرحباً، أتواصل معك بخصوص متجرك "${store.name}" على سوق سيدي الزوين`);
  const telHref = normalizeTelLink(store.contactPhone);
  const storeFav = isFavorite('store', store.id);

  const copyPhone = async () => {
    if (!store.contactPhone) return;
    await navigator.clipboard.writeText(store.contactPhone).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 md:px-6 py-6 animate-souk-enter">
      <button
        type="button"
        onClick={() => navigate({ page: 'stores' })}
        className="inline-flex items-center gap-1.5 text-sm text-[#63451F] hover:text-[#242424] mb-4 cursor-pointer"
      >
        <ArrowRight className="w-4 h-4" />
        العودة إلى المتاجر
      </button>

      <div className="bg-white rounded-3xl overflow-hidden border border-[#63451F]/10 mb-8">
        <div className="h-44 sm:h-60 bg-[#FCF3DC]">
          <SmartImage src={store.coverUrl} alt={store.name} kind="store" className="w-full h-full object-cover" />
        </div>

        <div className="p-6 md:p-8 flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="flex items-start gap-4">
            <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl overflow-hidden bg-white border-4 border-white shadow-md -mt-14 shrink-0">
              <SmartImage src={store.logoUrl} alt={store.name} kind="store" className="w-full h-full object-cover" />
            </div>
            <div>
              <h1 className="text-2xl font-extrabold text-[#242424]">{store.name}</h1>
              <p className="text-sm text-[#63451F] mt-1">
                {store.ownerName} · {store.area} {store.isVerified ? '· موثّق' : ''}
              </p>
              {store.description && (
                <p className="text-sm text-[#242424]/80 leading-relaxed mt-3 max-w-2xl">
                  {store.description}
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5 shrink-0">
            {waHref && (
              <a
                href={waHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#1D5E3A] hover:bg-[#174D2F] text-white text-sm font-semibold"
              >
                <MessageCircle className="w-4 h-4" />
                WhatsApp
              </a>
            )}
            {telHref && (
              <a
                href={telHref}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#F2B52B] hover:bg-[#E9A91D] text-[#242424] text-sm font-bold"
              >
                <Phone className="w-4 h-4" />
                اتصال
              </a>
            )}
            {store.contactPhone && (
              <button
                type="button"
                onClick={copyPhone}
                className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl border border-[#63451F]/20 text-[#242424] text-sm font-medium hover:bg-[#FFF8E8] cursor-pointer"
              >
                {copied ? <Check className="w-4 h-4 text-emerald-700" /> : <Copy className="w-4 h-4" />}
                {copied ? 'تم النسخ' : 'نسخ الرقم'}
              </button>
            )}
            <button
              type="button"
              onClick={() =>
                onToggleFav('store', {
                  id: store.id,
                  title: store.name,
                  imageUrl: store.logoUrl || store.coverUrl,
                  priceMad: 0,
                })
              }
              className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl border border-[#63451F]/20 text-[#242424] text-sm font-medium hover:bg-[#FFF8E8] cursor-pointer"
            >
              <Heart className={`w-4 h-4 ${storeFav ? 'fill-[#E53E3E] text-[#E53E3E]' : 'text-[#63451F]'}`} />
              {storeFav ? 'في المفضلة' : 'حفظ'}
            </button>
          </div>
        </div>

        <div className="px-6 md:px-8 pb-5 flex items-center gap-2 text-xs text-[#63451F]">
          <MapPin className="w-3.5 h-3.5" />
          <span>{store.area} · سيدي الزوين</span>
        </div>
      </div>

      {/* Store Items Tabs */}
      <div className="flex items-center gap-1 p-1 bg-[#FCF3DC] rounded-xl w-fit mb-6">
        <button
          type="button"
          onClick={() => setTab('products')}
          className={`px-5 py-2 rounded-lg text-sm font-semibold cursor-pointer tabular-nums ${
            tab === 'products' ? 'bg-white text-[#242424] shadow-xs' : 'text-[#63451F]'
          }`}
        >
          المنتجات ({storeProducts.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('services')}
          className={`px-5 py-2 rounded-lg text-sm font-semibold cursor-pointer tabular-nums ${
            tab === 'services' ? 'bg-white text-[#242424] shadow-xs' : 'text-[#63451F]'
          }`}
        >
          الخدمات ({storeServices.length})
        </button>
      </div>

      {tab === 'products' ? (
        storeProducts.length === 0 ? (
          <p className="text-sm text-[#63451F] py-8">لا توجد منتجات منشورة في هذا المتجر حالياً.</p>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
            {storeProducts.map((p) => (
              <ProductCard
                key={p.id}
                product={p}
                isFav={isFavorite('product', p.id)}
                onOpen={() => navigate({ page: 'product', id: p.id })}
                onToggleFav={(e) => {
                  e.stopPropagation();
                  onToggleFav('product', { id: p.id, title: p.title, imageUrl: p.images[0] || '', priceMad: p.priceMad });
                }}
              />
            ))}
          </div>
        )
      ) : storeServices.length === 0 ? (
        <p className="text-sm text-[#63451F] py-8">لا توجد خدمات منشورة في هذا المتجر حالياً.</p>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
          {storeServices.map((s) => (
            <ServiceCard
              key={s.id}
              service={s}
              isFav={isFavorite('service', s.id)}
              onOpen={() => navigate({ page: 'service', id: s.id })}
              onToggleFav={(e) => {
                e.stopPropagation();
                onToggleFav('service', { id: s.id, title: s.title, imageUrl: s.images[0] || '', priceMad: s.priceMad });
              }}
            />
          ))}
        </div>
      )}

      <ReviewSection
        targetType="store"
        targetId={store.id}
        targetTitle={store.name}
        targetOwnerId={store.ownerId}
      />
    </div>
  );
};
