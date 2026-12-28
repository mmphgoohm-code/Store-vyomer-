import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AuthProvider, useAuth } from './hooks/useAuth';
import { Header } from './components/Header';
import { MobileBottomNav } from './components/MobileBottomNav';
import { Footer } from './components/Footer';
import { AuthModal } from './components/AuthModal';
import { OfflineIndicator } from './components/PWAInstallButton';
import { HomePage } from './pages/HomePage';
import { ExplorePage } from './pages/ExplorePage';
import { StoresListPage } from './pages/StoresListPage';
import { StoreDetailPage } from './pages/StoreDetailPage';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { ServiceDetailPage } from './pages/ServiceDetailPage';
import { PublishListingPage } from './pages/PublishListingPage';
import { SellerDashboardPage } from './pages/SellerDashboardPage';
import { BuyerAccountPage } from './pages/BuyerAccountPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { NotFoundPage } from './pages/NotFoundPage';
import {
  DEFAULT_SETTINGS,
  getPlatformSettings,
  listActiveCategories,
  listActiveFeaturedAds,
  listActiveStores,
  listPublishedProducts,
  listPublishedServices,
  toggleFavorite,
} from './lib/db';
import {
  DEFAULT_CATEGORIES_SEED,
  type Category,
  type FeaturedAd,
  type PlatformSettings,
  type Product,
  type RouteState,
  type Service,
  type Store,
  type TargetType,
} from './types/market';

function parseHashRoute(): RouteState {
  const raw = window.location.hash.replace(/^#/, '');
  if (!raw || raw === '/') return { page: 'home' };
  const [pathPart, queryPart] = raw.split('?');
  const parts = pathPart.split('/').filter(Boolean);
  const params = new URLSearchParams(queryPart || '');

  if (parts[0] === 'explore') {
    return {
      page: 'explore',
      query: params.get('q') || undefined,
      categoryId: params.get('cat') || undefined,
      kind: (params.get('kind') as 'all' | 'products' | 'services') || 'all',
      condition: (params.get('cond') as 'all' | 'new' | 'used') || 'all',
    };
  }
  if (parts[0] === 'stores') return { page: 'stores' };
  if (parts[0] === 'store' && parts[1]) return { page: 'store', id: parts[1] };
  if (parts[0] === 'product' && parts[1]) return { page: 'product', id: parts[1] };
  if (parts[0] === 'service' && parts[1]) return { page: 'service', id: parts[1] };
  if (parts[0] === 'publish') {
    return {
      page: 'publish',
      kind: (params.get('kind') as 'product' | 'service') || 'product',
      editId: params.get('edit') || undefined,
    };
  }
  if (parts[0] === 'seller') return { page: 'seller', tab: params.get('tab') || undefined };
  if (parts[0] === 'account') return { page: 'account', tab: params.get('tab') || undefined };
  if (parts[0] === 'admin') return { page: 'admin', tab: params.get('tab') || undefined };
  return { page: 'notfound' };
}

function serializeRoute(r: RouteState): string {
  switch (r.page) {
    case 'home':
      return '#/';
    case 'explore': {
      const p = new URLSearchParams();
      if (r.query) p.set('q', r.query);
      if (r.categoryId) p.set('cat', r.categoryId);
      if (r.kind && r.kind !== 'all') p.set('kind', r.kind);
      if (r.condition && r.condition !== 'all') p.set('cond', r.condition);
      const qs = p.toString();
      return qs ? `#/explore?${qs}` : '#/explore';
    }
    case 'stores':
      return '#/stores';
    case 'store':
      return `#/store/${r.id}`;
    case 'product':
      return `#/product/${r.id}`;
    case 'service':
      return `#/service/${r.id}`;
    case 'publish': {
      const p = new URLSearchParams();
      if (r.kind) p.set('kind', r.kind);
      if (r.editId) p.set('edit', r.editId);
      const qs = p.toString();
      return qs ? `#/publish?${qs}` : '#/publish';
    }
    case 'seller':
      return r.tab ? `#/seller?tab=${r.tab}` : '#/seller';
    case 'account':
      return r.tab ? `#/account?tab=${r.tab}` : '#/account';
    case 'admin':
      return r.tab ? `#/admin?tab=${r.tab}` : '#/admin';
    default:
      return '#/404';
  }
}

const MarketAppShell: React.FC = () => {
  const { user, isFavorite, refreshFavorites, openAuthModal } = useAuth();
  const [route, setRoute] = useState<RouteState>(() => parseHashRoute());
  const [settings, setSettings] = useState<PlatformSettings>(DEFAULT_SETTINGS);
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [stores, setStores] = useState<Store[]>([]);
  const [featuredAds, setFeaturedAds] = useState<FeaturedAd[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const loadMarketplace = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const [st, cats, prods, srvs, strs, ads] = await Promise.all([
        getPlatformSettings(),
        listActiveCategories().catch(() => []),
        listPublishedProducts(80).catch(() => []),
        listPublishedServices(60).catch(() => []),
        listActiveStores().catch(() => []),
        listActiveFeaturedAds().catch(() => []),
      ]);
      setSettings(st);
      setCategories(cats);
      setProducts(prods);
      setServices(srvs);
      setStores(strs);
      setFeaturedAds(ads);
    } catch {
      setLoadError('تعذر تحميل بعض بيانات السوق. يرجى إعادة المحاولة.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadMarketplace();
  }, [loadMarketplace]);

  useEffect(() => {
    const onHash = () => {
      setRoute(parseHashRoute());
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const navigate = useCallback((next: RouteState) => {
    setRoute(next);
    window.location.hash = serializeRoute(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleToggleFav = useCallback(
    async (
      targetType: TargetType,
      item: { id: string; title: string; imageUrl: string; priceMad: number },
    ) => {
      if (!user) {
        openAuthModal();
        return;
      }
      await toggleFavorite({
        targetType,
        targetId: item.id,
        title: item.title,
        imageUrl: item.imageUrl,
        priceMad: item.priceMad,
        isCurrentlyFavorited: isFavorite(targetType, item.id),
      });
      await refreshFavorites();
    },
    [user, isFavorite, openAuthModal, refreshFavorites],
  );

  const categoryNameById = useMemo(() => {
    const src = categories.length > 0 ? categories : DEFAULT_CATEGORIES_SEED;
    const m: Record<string, string> = {};
    for (const c of src) m[c.id] = c.nameAr;
    return m;
  }, [categories]);

  const currentProductCatName = useMemo(() => {
    if (route.page !== 'product') return undefined;
    const p = products.find((x) => x.id === route.id);
    return p ? categoryNameById[p.categoryId] : undefined;
  }, [route, products, categoryNameById]);

  const currentServiceCatName = useMemo(() => {
    if (route.page !== 'service') return undefined;
    const s = services.find((x) => x.id === route.id);
    return s ? categoryNameById[s.categoryId] : undefined;
  }, [route, services, categoryNameById]);

  return (
    <div className="min-h-screen flex flex-col bg-[#FFF8E8] text-[#242424]">
      <Header route={route} navigate={navigate} siteNameAr={settings.siteNameAr} />

      {loadError && (
        <div className="max-w-7xl mx-auto px-4 md:px-6 pt-4 w-full">
          <div className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 text-sm text-amber-900">
            {loadError}
          </div>
        </div>
      )}

      <main className="flex-1 pb-20 md:pb-6">
        {route.page === 'home' && (
          <HomePage
            categories={categories}
            products={products}
            services={services}
            stores={stores}
            featuredAds={featuredAds}
            loading={loading}
            isFavorite={isFavorite}
            onToggleFav={handleToggleFav}
            navigate={navigate}
            onPublish={() => (user ? navigate({ page: 'publish' }) : openAuthModal())}
          />
        )}

        {route.page === 'explore' && (
          <ExplorePage
            initialQuery={route.query}
            initialCategoryId={route.categoryId}
            initialKind={route.kind}
            initialCondition={route.condition}
            categories={categories}
            products={products}
            services={services}
            stores={stores}
            isFavorite={isFavorite}
            onToggleFav={handleToggleFav}
            navigate={navigate}
          />
        )}

        {route.page === 'stores' && (
          <StoresListPage stores={stores} navigate={navigate} />
        )}

        {route.page === 'store' && (
          <StoreDetailPage
            storeId={route.id}
            products={products}
            services={services}
            isFavorite={isFavorite}
            onToggleFav={handleToggleFav}
            navigate={navigate}
          />
        )}

        {route.page === 'product' && (
          <ProductDetailPage
            productId={route.id}
            categoryName={currentProductCatName}
            isFavorite={isFavorite}
            onToggleFav={handleToggleFav}
            navigate={navigate}
          />
        )}

        {route.page === 'service' && (
          <ServiceDetailPage
            serviceId={route.id}
            categoryName={currentServiceCatName}
            isFavorite={isFavorite}
            onToggleFav={handleToggleFav}
            navigate={navigate}
          />
        )}

        {route.page === 'publish' && (
          <PublishListingPage
            initialKind={route.kind}
            editId={route.editId}
            categories={categories}
            settings={settings}
            onPublished={loadMarketplace}
            navigate={navigate}
          />
        )}

        {route.page === 'seller' && (
          <SellerDashboardPage
            initialTab={route.tab}
            onDataChanged={loadMarketplace}
            navigate={navigate}
          />
        )}

        {route.page === 'account' && (
          <BuyerAccountPage initialTab={route.tab} navigate={navigate} />
        )}

        {route.page === 'admin' && (
          <AdminDashboardPage
            settings={settings}
            onDataChanged={loadMarketplace}
            navigate={navigate}
          />
        )}

        {route.page === 'notfound' && <NotFoundPage navigate={navigate} />}
      </main>

      <Footer settings={settings} navigate={navigate} />
      <MobileBottomNav route={route} navigate={navigate} />
      <AuthModal />
      <OfflineIndicator />
    </div>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <MarketAppShell />
      </AuthProvider>
    </ErrorBoundary>
  );
}
