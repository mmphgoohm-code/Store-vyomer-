import React from 'react';
import { Heart } from 'lucide-react';
import { SmartImage } from './SmartImage';
import { formatMad } from '../lib/validation';
import type { Product, Service } from '../types/market';

interface ProductCardProps {
  product: Product;
  categoryName?: string;
  isFav: boolean;
  onOpen: () => void;
  onToggleFav: (e: React.MouseEvent) => void;
}

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  categoryName,
  isFav,
  onOpen,
  onToggleFav,
}) => {
  const hasDiscount = product.compareAtPriceMad > product.priceMad && product.priceMad > 0;

  return (
    <article
      onClick={onOpen}
      className="group bg-white rounded-2xl overflow-hidden border border-[#63451F]/8 hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 cursor-pointer flex flex-col h-full"
    >
      <div className="relative aspect-[4/3] bg-[#FCF3DC] overflow-hidden">
        <SmartImage
          src={product.images[0]}
          alt={product.title}
          kind="product"
          className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
        />
        <button
          type="button"
          onClick={onToggleFav}
          aria-label={isFav ? 'إزالة من المفضلة' : 'إضافة إلى المفضلة'}
          className="absolute top-2.5 left-2.5 w-9 h-9 rounded-full bg-white/90 hover:bg-white text-[#242424] flex items-center justify-center shadow-xs transition-colors cursor-pointer"
        >
          <Heart
            className={`w-4 h-4 ${isFav ? 'fill-[#E53E3E] text-[#E53E3E]' : 'text-[#63451F]'}`}
          />
        </button>
      </div>

      <div className="p-4 flex flex-col flex-1">
        <div className="flex items-center gap-1.5 text-xs text-[#63451F] mb-1.5 truncate">
          <span>{product.condition === 'used' ? 'مستعمل' : 'جديد'}</span>
          {categoryName && (
            <>
              <span aria-hidden="true">·</span>
              <span className="truncate">{categoryName}</span>
            </>
          )}
        </div>

        <h3 className="text-[15px] font-bold text-[#242424] leading-snug line-clamp-2 mb-2">
          {product.title}
        </h3>

        <div className="mt-auto pt-2 flex items-end justify-between gap-2">
          <div>
            <div className="text-base font-extrabold text-[#242424] tabular-nums">
              {formatMad(product.priceMad)}
            </div>
            {hasDiscount && (
              <div className="text-xs text-[#63451F]/65 line-through tabular-nums">
                {formatMad(product.compareAtPriceMad)}
              </div>
            )}
          </div>
          <span className="text-xs text-[#63451F]/80 truncate max-w-[110px]">
            {product.area}
          </span>
        </div>
      </div>
    </article>
  );
};

interface ServiceCardProps {
  service: Service;
  categoryName?: string;
  isFav: boolean;
  onOpen: () => void;
  onToggleFav: (e: React.MouseEvent) => void;
}

export const ServiceCard: React.FC<ServiceCardProps> = ({
  service,
  categoryName,
  isFav,
  onOpen,
  onToggleFav,
}) => {
  return (
    <article
      onClick={onOpen}
      className="group bg-white rounded-2xl overflow-hidden border border-[#63451F]/8 hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 cursor-pointer flex flex-col h-full"
    >
      <div className="relative aspect-[4/3] bg-[#FCF3DC] overflow-hidden">
        <SmartImage
          src={service.images[0]}
          alt={service.title}
          kind="service"
          className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
        />
        <button
          type="button"
          onClick={onToggleFav}
          aria-label={isFav ? 'إزالة من المفضلة' : 'إضافة إلى المفضلة'}
          className="absolute top-2.5 left-2.5 w-9 h-9 rounded-full bg-white/90 hover:bg-white text-[#242424] flex items-center justify-center shadow-xs transition-colors cursor-pointer"
        >
          <Heart
            className={`w-4 h-4 ${isFav ? 'fill-[#E53E3E] text-[#E53E3E]' : 'text-[#63451F]'}`}
          />
        </button>
      </div>

      <div className="p-4 flex flex-col flex-1">
        <div className="flex items-center gap-1.5 text-xs text-[#63451F] mb-1.5 truncate">
          <span>خدمة محلية</span>
          {categoryName && (
            <>
              <span aria-hidden="true">·</span>
              <span className="truncate">{categoryName}</span>
            </>
          )}
        </div>

        <h3 className="text-[15px] font-bold text-[#242424] leading-snug line-clamp-2 mb-2">
          {service.title}
        </h3>

        <div className="mt-auto pt-2 flex items-end justify-between gap-2">
          <div className="text-sm font-extrabold text-[#63451F] tabular-nums">
            {service.priceType === 'fixed' && service.priceMad > 0
              ? formatMad(service.priceMad)
              : 'السعر عند الاتفاق'}
          </div>
          <span className="text-xs text-[#63451F]/80 truncate max-w-[110px]">
            {service.providerName}
          </span>
        </div>
      </div>
    </article>
  );
};
