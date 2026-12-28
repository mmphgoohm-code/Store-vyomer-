import React, { useState } from 'react';
import { Store, Package, Wrench } from 'lucide-react';
import { sanitizeImageSrc } from '../lib/validation';

interface SmartImageProps {
  src?: string | null;
  alt: string;
  className?: string;
  kind?: 'product' | 'service' | 'store' | 'hero';
}

export const SmartImage: React.FC<SmartImageProps> = ({
  src,
  alt,
  className = '',
  kind = 'product',
}) => {
  const [failed, setFailed] = useState(false);
  const safeSrc = sanitizeImageSrc(src);

  if (!safeSrc || failed) {
    const Icon = kind === 'service' ? Wrench : kind === 'store' ? Store : Package;
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#FCF3DC] via-[#FFF8E8] to-[#F2B52B]/20 text-[#63451F]/70 ${className}`}
        role="img"
        aria-label={alt}
      >
        <Icon className="w-8 h-8 mb-1.5 opacity-60" strokeWidth={1.6} />
        <span className="text-[11px] font-medium px-3 text-center line-clamp-1 opacity-75">
          {alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={safeSrc}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
      loading={kind === 'hero' ? 'eager' : 'lazy'}
    />
  );
};
