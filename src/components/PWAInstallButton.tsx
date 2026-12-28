import React, { useState } from 'react';
import { Download, WifiOff, X, Share } from 'lucide-react';
import { usePWAInstall, useOnlineStatus } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC<{ variant?: 'light' | 'dark' }> = ({ variant = 'light' }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  const baseClass =
    variant === 'dark'
      ? 'inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#F2B52B] hover:bg-[#E9A91D] text-[#242424] text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0'
      : 'inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#242424] hover:bg-[#3A3A3A] text-white text-sm font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0';

  if (isInstallable) {
    return (
      <button type="button" onClick={install} className={baseClass}>
        <Download className="w-4 h-4" />
        تثبيت التطبيق
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button type="button" onClick={() => setShowIOSGuide(true)} className={baseClass}>
          <Download className="w-4 h-4" />
          تثبيت على iPhone
        </button>
        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" dir="rtl">
            <div className="w-full max-w-sm rounded-3xl bg-white p-6 shadow-xl border border-[#63451F]/10">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-bold text-[#242424]">تثبيت سوق سيدي الزوين</h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  className="p-2 rounded-xl hover:bg-[#FFF8E8] text-[#63451F] cursor-pointer"
                  aria-label="إغلاق"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <ol className="space-y-3 text-sm text-[#242424] leading-relaxed mb-6">
                <li className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-[#F2B52B]/25 text-[#63451F] font-bold flex items-center justify-center text-xs shrink-0">
                    1
                  </span>
                  <span>
                    اضغط على زر المشاركة <Share className="w-4 h-4 inline mx-1" /> في متصفح Safari.
                  </span>
                </li>
                <li className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-[#F2B52B]/25 text-[#63451F] font-bold flex items-center justify-center text-xs shrink-0">
                    2
                  </span>
                  <span>اختر «إضافة إلى الشاشة الرئيسية» (Add to Home Screen).</span>
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="w-full py-2.5 rounded-xl bg-[#F2B52B] hover:bg-[#E9A91D] text-[#242424] font-semibold text-sm cursor-pointer"
              >
                حسناً
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      className="fixed bottom-20 md:bottom-5 right-4 left-4 md:left-auto z-50 flex items-center justify-center gap-2 rounded-xl bg-[#242424] text-[#FFF8E8] px-4 py-2.5 text-xs font-medium shadow-lg"
      role="status"
    >
      <WifiOff className="w-4 h-4 text-[#F2B52B]" />
      <span>أنت غير متصل بالإنترنت حالياً — يتم عرض البيانات المحفوظة مؤقتاً.</span>
    </div>
  );
};
