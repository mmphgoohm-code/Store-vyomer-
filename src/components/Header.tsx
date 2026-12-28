import React, { useState, useRef, useEffect } from 'react';
import { Bell, Plus, Store, User, ShieldCheck, LogOut, Heart, ChevronDown } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import type { RouteState } from '../types/market';

interface HeaderProps {
  route: RouteState;
  navigate: (next: RouteState) => void;
  siteNameAr: string;
}

export const Header: React.FC<HeaderProps> = ({ route, navigate, siteNameAr }) => {
  const { user, profile, unreadCount, isAdmin, openAuthModal, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const navLinkClass = (active: boolean) =>
    `whitespace-nowrap shrink-0 text-sm font-medium transition-colors pb-0.5 ${
      active
        ? 'text-[#242424] border-b-2 border-[#F2B52B]'
        : 'text-[#63451F] hover:text-[#242424]'
    }`;

  return (
    <header className="sticky top-0 z-30 bg-[#FFF8E8]/95 backdrop-blur-md border-b border-[#63451F]/10">
      <div className="max-w-7xl mx-auto px-4 md:px-6 h-14 md:h-16 flex items-center justify-between gap-4 md:gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => navigate({ page: 'home' })}
          className="text-lg md:text-xl font-extrabold text-[#242424] whitespace-nowrap shrink-0 cursor-pointer tracking-tight focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F2B52B] rounded-lg"
        >
          {siteNameAr}
        </button>

        {/* Zone 2: Clean single-line navigation links */}
        <nav className="hidden md:flex items-center gap-7" aria-label="التنقل الرئيسي">
          <button
            type="button"
            onClick={() => navigate({ page: 'home' })}
            className={`${navLinkClass(route.page === 'home')} cursor-pointer`}
          >
            الرئيسية
          </button>
          <button
            type="button"
            onClick={() => navigate({ page: 'explore', kind: 'products' })}
            className={`${navLinkClass(route.page === 'explore' && route.kind !== 'services')} cursor-pointer`}
          >
            المنتجات
          </button>
          <button
            type="button"
            onClick={() => navigate({ page: 'explore', kind: 'services' })}
            className={`${navLinkClass(route.page === 'explore' && route.kind === 'services')} cursor-pointer`}
          >
            الخدمات
          </button>
          <button
            type="button"
            onClick={() => navigate({ page: 'stores' })}
            className={`${navLinkClass(route.page === 'stores' || route.page === 'store')} cursor-pointer`}
          >
            المتاجر
          </button>
          {user && (
            <button
              type="button"
              onClick={() => navigate({ page: 'seller' })}
              className={`${navLinkClass(route.page === 'seller')} cursor-pointer`}
            >
              لوحة البائع
            </button>
          )}
        </nav>

        {/* Zone 3: Single Primary Action + Account Trigger */}
        <div className="flex items-center gap-2.5 shrink-0">
          {user ? (
            <div className="relative" ref={menuRef}>
              <button
                type="button"
                onClick={() => setMenuOpen((o) => !o)}
                className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl hover:bg-[#FCF3DC] text-[#242424] transition-colors cursor-pointer whitespace-nowrap shrink-0 min-h-[40px]"
                aria-expanded={menuOpen}
              >
                <span className="w-7 h-7 rounded-full bg-[#F2B52B] text-[#242424] text-xs font-bold flex items-center justify-center shrink-0">
                  {(profile?.fullName || user.displayName || user.email || 'م').slice(0, 1)}
                </span>
                <span className="hidden sm:inline text-sm font-medium max-w-[110px] truncate">
                  {profile?.fullName || user.displayName || 'حسابي'}
                </span>
                {unreadCount > 0 && (
                  <span className="text-xs font-bold text-[#9B2C2C] tabular-nums">({unreadCount})</span>
                )}
                <ChevronDown className="w-4 h-4 text-[#63451F]" />
              </button>

              {menuOpen && (
                <div className="absolute left-0 mt-2 w-56 rounded-2xl bg-white border border-[#63451F]/12 shadow-lg py-2 z-50">
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      navigate({ page: 'account', tab: 'profile' });
                    }}
                    className="w-full px-4 py-2.5 text-sm text-[#242424] hover:bg-[#FFF8E8] flex items-center gap-2.5 cursor-pointer"
                  >
                    <User className="w-4 h-4 text-[#63451F]" />
                    حسابي وطلباتي
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      navigate({ page: 'account', tab: 'favorites' });
                    }}
                    className="w-full px-4 py-2.5 text-sm text-[#242424] hover:bg-[#FFF8E8] flex items-center gap-2.5 cursor-pointer"
                  >
                    <Heart className="w-4 h-4 text-[#63451F]" />
                    المفضلة
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      navigate({ page: 'account', tab: 'notifications' });
                    }}
                    className="w-full px-4 py-2.5 text-sm text-[#242424] hover:bg-[#FFF8E8] flex items-center justify-between cursor-pointer"
                  >
                    <span className="flex items-center gap-2.5">
                      <Bell className="w-4 h-4 text-[#63451F]" />
                      الإشعارات
                    </span>
                    {unreadCount > 0 && (
                      <span className="text-xs font-bold text-[#9B2C2C] tabular-nums">{unreadCount}</span>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      navigate({ page: 'seller' });
                    }}
                    className="w-full px-4 py-2.5 text-sm text-[#242424] hover:bg-[#FFF8E8] flex items-center gap-2.5 cursor-pointer"
                  >
                    <Store className="w-4 h-4 text-[#63451F]" />
                    لوحة البائع ومتجري
                  </button>
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        navigate({ page: 'admin' });
                      }}
                      className="w-full px-4 py-2.5 text-sm text-[#63451F] font-semibold hover:bg-[#FFF8E8] flex items-center gap-2.5 cursor-pointer"
                    >
                      <ShieldCheck className="w-4 h-4 text-[#E9A91D]" />
                      لوحة الإدارة
                    </button>
                  )}
                  <div className="my-1.5 border-t border-[#63451F]/10" />
                  <button
                    type="button"
                    onClick={async () => {
                      setMenuOpen(false);
                      await logout();
                      navigate({ page: 'home' });
                    }}
                    className="w-full px-4 py-2.5 text-sm text-[#9B2C2C] hover:bg-red-50 flex items-center gap-2.5 cursor-pointer"
                  >
                    <LogOut className="w-4 h-4" />
                    تسجيل الخروج
                  </button>
                </div>
              )}
            </div>
          ) : (
            <button
              type="button"
              onClick={openAuthModal}
              className="px-3 py-2 text-sm font-medium text-[#63451F] hover:text-[#242424] transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px]"
            >
              دخول
            </button>
          )}

          <button
            type="button"
            onClick={() => (user ? navigate({ page: 'publish' }) : openAuthModal())}
            className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#F2B52B] hover:bg-[#E9A91D] text-[#242424] text-sm font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px] shadow-xs"
          >
            <Plus className="w-4 h-4" strokeWidth={2.5} />
            أضف إعلانك
          </button>
        </div>
      </div>
    </header>
  );
};
