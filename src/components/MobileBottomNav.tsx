import React from 'react';
import { Home, Search, Plus, Store, User } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import type { RouteState } from '../types/market';

interface MobileBottomNavProps {
  route: RouteState;
  navigate: (next: RouteState) => void;
}

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({ route, navigate }) => {
  const { user, openAuthModal, unreadCount } = useAuth();

  const itemClass = (active: boolean) =>
    `flex flex-col items-center justify-center min-h-[48px] transition-colors cursor-pointer ${
      active ? 'text-[#242424]' : 'text-[#63451F]/75'
    }`;

  return (
    <nav
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#63451F]/12 pb-safe"
      aria-label="التنقل السفلي"
    >
      <div className="grid grid-cols-5 items-center h-14 px-1">
        <button
          type="button"
          onClick={() => navigate({ page: 'home' })}
          className={itemClass(route.page === 'home')}
        >
          <Home className="w-5 h-5" strokeWidth={route.page === 'home' ? 2.4 : 1.8} />
          <span className="text-[10px] font-semibold mt-0.5 whitespace-nowrap">الرئيسية</span>
        </button>

        <button
          type="button"
          onClick={() => navigate({ page: 'explore' })}
          className={itemClass(route.page === 'explore')}
        >
          <Search className="w-5 h-5" strokeWidth={route.page === 'explore' ? 2.4 : 1.8} />
          <span className="text-[10px] font-semibold mt-0.5 whitespace-nowrap">تصفح</span>
        </button>

        <button
          type="button"
          onClick={() => (user ? navigate({ page: 'publish' }) : openAuthModal())}
          className="flex flex-col items-center justify-center -mt-3 cursor-pointer"
          aria-label="أضف إعلانك"
        >
          <span className="w-12 h-12 rounded-2xl bg-[#F2B52B] text-[#242424] shadow-md flex items-center justify-center active:scale-95 transition-transform">
            <Plus className="w-6 h-6" strokeWidth={2.5} />
          </span>
        </button>

        <button
          type="button"
          onClick={() => navigate({ page: 'stores' })}
          className={itemClass(route.page === 'stores' || route.page === 'store')}
        >
          <Store
            className="w-5 h-5"
            strokeWidth={route.page === 'stores' || route.page === 'store' ? 2.4 : 1.8}
          />
          <span className="text-[10px] font-semibold mt-0.5 whitespace-nowrap">المتاجر</span>
        </button>

        <button
          type="button"
          onClick={() => (user ? navigate({ page: 'account' }) : openAuthModal())}
          className={`${itemClass(route.page === 'account' || route.page === 'seller' || route.page === 'admin')} relative`}
        >
          <User
            className="w-5 h-5"
            strokeWidth={route.page === 'account' ? 2.4 : 1.8}
          />
          {unreadCount > 0 && (
            <span className="absolute top-1.5 right-3.5 text-[9px] font-bold text-white bg-[#9B2C2C] rounded-full px-1 leading-tight tabular-nums">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
          <span className="text-[10px] font-semibold mt-0.5 whitespace-nowrap">حسابي</span>
        </button>
      </div>
    </nav>
  );
};
