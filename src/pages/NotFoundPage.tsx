import React from 'react';
import { Home } from 'lucide-react';
import type { RouteState } from '../types/market';

export const NotFoundPage: React.FC<{ navigate: (next: RouteState) => void }> = ({ navigate }) => (
  <div className="max-w-lg mx-auto px-4 py-24 text-center animate-souk-enter">
    <p className="text-6xl font-extrabold text-[#F2B52B] mb-3 tabular-nums">404</p>
    <h1 className="text-2xl font-bold text-[#242424] mb-2">الصفحة غير موجودة</h1>
    <p className="text-sm text-[#63451F] mb-8">
      ربما تم حذف الإعلان أو نقل الصفحة. يمكنك العودة إلى الصفحة الرئيسية لسوق سيدي الزوين.
    </p>
    <button
      type="button"
      onClick={() => navigate({ page: 'home' })}
      className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#242424] hover:bg-[#3A3A3A] text-white text-sm font-bold cursor-pointer"
    >
      <Home className="w-4 h-4" />
      العودة للرئيسية
    </button>
  </div>
);
