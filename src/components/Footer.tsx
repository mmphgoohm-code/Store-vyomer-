import React from 'react';
import { Phone, MapPin } from 'lucide-react';
import { PWAInstallButton } from './PWAInstallButton';
import type { PlatformSettings, RouteState } from '../types/market';

interface FooterProps {
  settings: PlatformSettings;
  navigate: (next: RouteState) => void;
}

export const Footer: React.FC<FooterProps> = ({ settings, navigate }) => {
  return (
    <footer className="bg-[#242424] text-[#FFF8E8] mt-16 pb-20 md:pb-10">
      <div className="max-w-7xl mx-auto px-4 md:px-6 py-12 grid grid-cols-1 md:grid-cols-3 gap-10">
        <div>
          <h2 className="text-xl font-extrabold text-[#F2B52B] mb-2">{settings.siteNameAr}</h2>
          <p className="text-xs text-[#FFF8E8]/60 mb-3">{settings.siteNameEn}</p>
          <p className="text-sm text-[#FFF8E8]/80 leading-relaxed max-w-sm">
            {settings.description}
          </p>
          <div className="mt-5">
            <PWAInstallButton variant="dark" />
          </div>
        </div>

        <div>
          <h3 className="text-base font-bold text-white mb-4">روابط سريعة</h3>
          <ul className="space-y-2.5 text-sm text-[#FFF8E8]/80">
            <li>
              <button
                type="button"
                onClick={() => navigate({ page: 'explore', kind: 'products' })}
                className="hover:text-[#F2B52B] transition-colors cursor-pointer"
              >
                تصفح المنتجات الجديدة والمستعملة
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => navigate({ page: 'explore', kind: 'services' })}
                className="hover:text-[#F2B52B] transition-colors cursor-pointer"
              >
                دليل الخدمات المحلية والمهن
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => navigate({ page: 'stores' })}
                className="hover:text-[#F2B52B] transition-colors cursor-pointer"
              >
                متاجر البائعين المحليين
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => navigate({ page: 'seller' })}
                className="hover:text-[#F2B52B] transition-colors cursor-pointer"
              >
                افتح متجرك الإلكتروني مجاناً
              </button>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="text-base font-bold text-white mb-4">التواصل والموقع</h3>
          <div className="space-y-3 text-sm text-[#FFF8E8]/80">
            <p className="flex items-center gap-2.5">
              <MapPin className="w-4 h-4 text-[#F2B52B] shrink-0" />
              <span>سيدي الزوين، عمالة مراكش، المغرب</span>
            </p>
            {settings.supportPhone && (
              <p className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-[#F2B52B] shrink-0" />
                <span dir="ltr" className="tabular-nums">
                  {settings.supportPhone}
                </span>
              </p>
            )}
          </div>
          <p className="mt-6 text-xs text-[#FFF8E8]/55 leading-relaxed">
            طرق الشراء المعتمدة: الدفع عند الاستلام أو الاستلام المباشر من البائع. الدفع الإلكتروني سيكون متاحاً في تحديث قادم.
          </p>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="max-w-7xl mx-auto px-4 md:px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#FFF8E8]/60">
          <span>© {new Date().getFullYear()} {settings.siteNameAr}. جميع الحقوق محفوظة.</span>
          <span>منصة التجارة المحلية لسكان وتجار سيدي الزوين</span>
        </div>
      </div>
    </footer>
  );
};
