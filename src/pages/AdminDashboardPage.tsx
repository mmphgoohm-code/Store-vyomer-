import React, { useEffect, useState, useCallback } from 'react';
import { ShieldCheck, Trash2, Star, CheckCircle2, XCircle, Loader2, Sparkles } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import {
  adminListProfiles,
  adminUpdateProfile,
  adminListAllProducts,
  adminModerateProduct,
  deleteProduct,
  adminListAllServices,
  adminModerateService,
  deleteService,
  adminListAllStores,
  adminUpdateStore,
  deleteStore,
  adminListAllOrders,
  adminListAllCategories,
  adminSaveCategory,
  adminDeleteCategory,
  adminSeedDefaultCategories,
  adminListReports,
  adminUpdateReportStatus,
  adminListAllFeaturedAds,
  adminSaveFeaturedAd,
  adminDeleteFeaturedAd,
  adminSeedSampleShowcase,
  savePlatformSettings,
} from '../lib/db';
import { categorySchema, formatMad, translateFirebaseError } from '../lib/validation';
import {
  GENERATED_IMAGES,
  LISTING_STATUS_LABELS,
  type Category,
  type FeaturedAd,
  type Order,
  type PlatformSettings,
  type Product,
  type Profile,
  type Report,
  type RouteState,
  type Service,
  type Store,
  type TargetType,
} from '../types/market';

interface AdminDashboardPageProps {
  settings: PlatformSettings;
  onDataChanged: () => Promise<void>;
  navigate: (next: RouteState) => void;
}

type AdminTab = 'overview' | 'users' | 'listings' | 'stores' | 'categories' | 'reports' | 'ads' | 'settings';

export const AdminDashboardPage: React.FC<AdminDashboardPageProps> = ({
  settings,
  onDataChanged,
  navigate,
}) => {
  const { user, isAdmin, openAuthModal } = useAuth();
  const [tab, setTab] = useState<AdminTab>('overview');
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [stores, setStores] = useState<Store[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [reports, setReports] = useState<Report[]>([]);
  const [ads, setAds] = useState<FeaturedAd[]>([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState('');

  // Category form
  const [catAr, setCatAr] = useState('');
  const [catEn, setCatEn] = useState('');
  const [catSlug, setCatSlug] = useState('');
  const [catIcon, setCatIcon] = useState('LayoutGrid');
  const [catOrder, setCatOrder] = useState('1');

  // Featured ad form
  const [adTitle, setAdTitle] = useState('');
  const [adSubtitle, setAdSubtitle] = useState('');
  const [adTargetType, setAdTargetType] = useState<TargetType>('product');
  const [adTargetId, setAdTargetId] = useState('');
  const [adImageUrl, setAdImageUrl] = useState<string>(GENERATED_IMAGES.moroccanRug);

  // Settings form
  const [siteNameAr, setSiteNameAr] = useState(settings.siteNameAr);
  const [siteNameEn, setSiteNameEn] = useState(settings.siteNameEn);
  const [siteDesc, setSiteDesc] = useState(settings.description);
  const [supportPhone, setSupportPhone] = useState(settings.supportPhone);
  const [supportWhatsapp, setSupportWhatsapp] = useState(settings.supportWhatsapp);
  const [requireApproval, setRequireApproval] = useState(settings.requireListingApproval);
  const [saving, setSaving] = useState(false);

  const loadAll = useCallback(async () => {
    if (!isAdmin) return;
    setLoading(true);
    try {
      const [pr, p, s, st, o, c, r, a] = await Promise.all([
        adminListProfiles(),
        adminListAllProducts(),
        adminListAllServices(),
        adminListAllStores(),
        adminListAllOrders(),
        adminListAllCategories(),
        adminListReports(),
        adminListAllFeaturedAds(),
      ]);
      setProfiles(pr);
      setProducts(p);
      setServices(s);
      setStores(st);
      setOrders(o);
      setCategories(c);
      setReports(r);
      setAds(a);
    } catch (err) {
      setMsg(translateFirebaseError(err));
    } finally {
      setLoading(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  useEffect(() => {
    setSiteNameAr(settings.siteNameAr);
    setSiteNameEn(settings.siteNameEn);
    setSiteDesc(settings.description);
    setSupportPhone(settings.supportPhone);
    setSupportWhatsapp(settings.supportWhatsapp);
    setRequireApproval(settings.requireListingApproval);
  }, [settings]);

  if (!user) {
    return (
      <div className="max-w-lg mx-auto px-4 py-20 text-center">
        <ShieldCheck className="w-10 h-10 mx-auto text-[#E9A91D] mb-3" />
        <h1 className="text-xl font-bold text-[#242424] mb-3">لوحة الإدارة محمية</h1>
        <button type="button" onClick={openAuthModal} className="px-6 py-3 rounded-xl bg-[#F2B52B] text-[#242424] font-bold text-sm cursor-pointer">
          تسجيل الدخول بحساب المدير
        </button>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="max-w-lg mx-auto px-4 py-20 text-center">
        <ShieldCheck className="w-10 h-10 mx-auto text-[#9B2C2C] mb-3" />
        <h1 className="text-xl font-bold text-[#242424] mb-2">غير مصرح بالوصول</h1>
        <p className="text-sm text-[#63451F] mb-5">هذه اللوحة مخصصة لمديري منصة سوق سيدي الزوين فقط.</p>
        <button type="button" onClick={() => navigate({ page: 'home' })} className="px-5 py-2.5 rounded-xl bg-[#242424] text-white text-sm font-bold cursor-pointer">
          العودة للرئيسية
        </button>
      </div>
    );
  }

  const publishedCount =
    products.filter((p) => p.status === 'published').length +
    services.filter((s) => s.status === 'published').length;

  return (
    <div className="max-w-7xl mx-auto px-4 md:px-6 py-8 animate-souk-enter">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold text-[#242424]">لوحة تحكم المدير</h1>
          <p className="text-sm text-[#63451F] mt-1">صلاحيات محمية من جهة الخادم لإدارة منصة سوق سيدي الزوين</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={async () => {
              setSaving(true);
              try {
                const count = await adminSeedDefaultCategories();
                setMsg(`تم تهيئة ${count} تصنيفاً افتراضياً في قاعدة البيانات.`);
                await loadAll();
                await onDataChanged();
              } catch (err) {
                setMsg(translateFirebaseError(err));
              } finally {
                setSaving(false);
              }
            }}
            className="px-4 py-2 rounded-xl border border-[#63451F]/20 text-xs sm:text-sm font-semibold text-[#242424] hover:bg-[#FCF3DC] cursor-pointer"
          >
            تهيئة التصنيفات الافتراضية
          </button>
          <button
            type="button"
            onClick={async () => {
              setSaving(true);
              try {
                await adminSeedDefaultCategories();
                await adminSeedSampleShowcase('إدارة سوق سيدي الزوين', supportPhone, {
                  oliveOil: GENERATED_IMAGES.oliveOil,
                  smartphone: GENERATED_IMAGES.smartphone,
                  leatherCraft: GENERATED_IMAGES.leatherCraft,
                  repairService: GENERATED_IMAGES.repairService,
                  moroccanRug: GENERATED_IMAGES.moroccanRug,
                });
                setMsg('تم نشر متجر نموذجي مع 4 منتجات وخدمة واحدة في قاعدة البيانات الحقيقية.');
                await loadAll();
                await onDataChanged();
              } catch (err) {
                setMsg(translateFirebaseError(err));
              } finally {
                setSaving(false);
              }
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#F2B52B] text-[#242424] text-xs sm:text-sm font-bold cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            نشر محتوى افتتاحي للسوق
          </button>
        </div>
      </div>

      {msg && (
        <div className="mb-5 rounded-xl bg-[#FCF3DC] border border-[#F2B52B]/40 px-4 py-3 text-sm text-[#63451F]">
          {msg}
        </div>
      )}

      <div className="flex gap-1.5 p-1.5 bg-[#FCF3DC] rounded-2xl overflow-x-auto no-scrollbar mb-6">
        {(
          [
            { id: 'overview', label: 'الإحصائيات' },
            { id: 'listings', label: `الإعلانات (${products.length + services.length})` },
            { id: 'users', label: `المستخدمون (${profiles.length})` },
            { id: 'stores', label: `المتاجر (${stores.length})` },
            { id: 'categories', label: `التصنيفات (${categories.length})` },
            { id: 'reports', label: `البلاغات (${reports.length})` },
            { id: 'ads', label: `الإعلانات المميزة (${ads.length})` },
            { id: 'settings', label: 'الإعدادات' },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
              tab === t.id ? 'bg-white text-[#242424] shadow-xs' : 'text-[#63451F]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="py-12 text-center text-[#63451F]">جاري تحميل بيانات الإدارة...</div>
      ) : (
        <>
          {tab === 'overview' && (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
              {[
                { label: 'إجمالي المستخدمين', value: profiles.length },
                { label: 'البائعون', value: profiles.filter((p) => p.role === 'seller').length },
                { label: 'المتاجر', value: stores.length },
                { label: 'المنتجات', value: products.length },
                { label: 'الخدمات', value: services.length },
                { label: 'الطلبات', value: orders.length },
                { label: 'الإعلانات المنشورة', value: publishedCount },
                { label: 'البلاغات المفتوحة', value: reports.filter((r) => r.status === 'open').length },
              ].map((k) => (
                <div key={k.label} className="bg-white rounded-2xl p-5 border border-[#63451F]/10">
                  <p className="text-xs text-[#63451F] mb-1">{k.label}</p>
                  <p className="text-3xl font-extrabold text-[#242424] tabular-nums">{k.value}</p>
                </div>
              ))}
            </div>
          )}

          {tab === 'users' && (
            <div className="bg-white rounded-2xl border border-[#63451F]/10 overflow-x-auto">
              <table className="w-full text-sm text-right">
                <thead className="border-b border-[#63451F]/10 text-xs text-[#63451F]">
                  <tr>
                    <th className="p-4">الاسم</th>
                    <th className="p-4">البريد</th>
                    <th className="p-4">الدور</th>
                    <th className="p-4">الحالة</th>
                    <th className="p-4">إجراء</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#63451F]/10">
                  {profiles.map((p) => (
                    <tr key={p.id}>
                      <td className="p-4 font-semibold text-[#242424] whitespace-nowrap">{p.fullName}</td>
                      <td className="p-4 text-xs text-[#63451F]" dir="ltr">{p.email}</td>
                      <td className="p-4 text-xs">{p.role === 'admin' ? 'مدير' : p.role === 'seller' ? 'بائع' : 'مشتري'}</td>
                      <td className="p-4 text-xs font-semibold">{p.isBanned ? 'محظور' : 'نشط'}</td>
                      <td className="p-4 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={async () => {
                            await adminUpdateProfile(p.uid, { isBanned: !p.isBanned });
                            await loadAll();
                          }}
                          className="text-xs font-semibold text-[#9B2C2C] hover:underline cursor-pointer"
                        >
                          {p.isBanned ? 'إلغاء الحظر' : 'حظر'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {tab === 'listings' && (
            <div className="space-y-6">
              <div>
                <h2 className="font-bold text-[#242424] mb-3">المنتجات</h2>
                <div className="space-y-2.5">
                  {products.map((p) => (
                    <div key={p.id} className="bg-white rounded-2xl p-4 border border-[#63451F]/10 flex flex-wrap items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-bold text-sm text-[#242424]">{p.title}</p>
                        <p className="text-xs text-[#63451F] tabular-nums">
                          {formatMad(p.priceMad)} ·{' '}
                          <span className={LISTING_STATUS_LABELS[p.status].colorClass}>
                            {LISTING_STATUS_LABELS[p.status].label}
                          </span>
                          {p.isFeatured ? ' · مميز' : ''}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={async () => {
                            await adminModerateProduct(p.id, { status: 'published' });
                            await loadAll();
                            await onDataChanged();
                          }}
                          className="p-2 rounded-xl hover:bg-emerald-50 text-emerald-700 cursor-pointer"
                          title="اعتماد ونشر"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await adminModerateProduct(p.id, { status: 'rejected' });
                            await loadAll();
                            await onDataChanged();
                          }}
                          className="p-2 rounded-xl hover:bg-red-50 text-[#9B2C2C] cursor-pointer"
                          title="رفض"
                        >
                          <XCircle className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await adminModerateProduct(p.id, { isFeatured: !p.isFeatured });
                            await loadAll();
                            await onDataChanged();
                          }}
                          className={`p-2 rounded-xl cursor-pointer ${p.isFeatured ? 'text-[#E9A91D] bg-[#FCF3DC]' : 'text-[#63451F]/50 hover:bg-[#FCF3DC]'}`}
                          title="تمييز الإعلان"
                        >
                          <Star className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await deleteProduct(p.id);
                            await loadAll();
                            await onDataChanged();
                          }}
                          className="p-2 rounded-xl hover:bg-red-50 text-[#9B2C2C] cursor-pointer"
                          title="حذف"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h2 className="font-bold text-[#242424] mb-3">الخدمات</h2>
                <div className="space-y-2.5">
                  {services.map((s) => (
                    <div key={s.id} className="bg-white rounded-2xl p-4 border border-[#63451F]/10 flex flex-wrap items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-bold text-sm text-[#242424]">{s.title}</p>
                        <p className="text-xs text-[#63451F]">
                          {s.providerName} · {LISTING_STATUS_LABELS[s.status].label}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={async () => {
                            await adminModerateService(s.id, { status: 'published' });
                            await loadAll();
                            await onDataChanged();
                          }}
                          className="p-2 rounded-xl hover:bg-emerald-50 text-emerald-700 cursor-pointer"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await adminModerateService(s.id, { status: 'rejected' });
                            await loadAll();
                            await onDataChanged();
                          }}
                          className="p-2 rounded-xl hover:bg-red-50 text-[#9B2C2C] cursor-pointer"
                        >
                          <XCircle className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await deleteService(s.id);
                            await loadAll();
                            await onDataChanged();
                          }}
                          className="p-2 rounded-xl hover:bg-red-50 text-[#9B2C2C] cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {tab === 'stores' && (
            <div className="space-y-3">
              {stores.map((st) => (
                <div key={st.id} className="bg-white rounded-2xl p-4 border border-[#63451F]/10 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="font-bold text-[#242424]">{st.name}</p>
                    <p className="text-xs text-[#63451F]">
                      {st.ownerName} · {st.area} · {st.isVerified ? 'موثّق' : 'غير موثّق'} · {st.isActive ? 'نشط' : 'موقوف'}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={async () => {
                        await adminUpdateStore(st.id, { isVerified: !st.isVerified });
                        await loadAll();
                        await onDataChanged();
                      }}
                      className="px-3 py-1.5 rounded-lg border border-[#63451F]/20 text-xs font-semibold cursor-pointer"
                    >
                      {st.isVerified ? 'إلغاء التوثيق' : 'توثيق'}
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await adminUpdateStore(st.id, { isActive: !st.isActive });
                        await loadAll();
                        await onDataChanged();
                      }}
                      className="px-3 py-1.5 rounded-lg border border-[#63451F]/20 text-xs font-semibold cursor-pointer"
                    >
                      {st.isActive ? 'إيقاف' : 'تفعيل'}
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await deleteStore(st.id);
                        await loadAll();
                        await onDataChanged();
                      }}
                      className="p-2 text-[#9B2C2C] hover:bg-red-50 rounded-lg cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {tab === 'categories' && (
            <div className="space-y-6">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const parsed = categorySchema.safeParse({
                    nameAr: catAr,
                    nameEn: catEn,
                    slug: catSlug,
                    icon: catIcon,
                    sortOrder: Number(catOrder || 1),
                  });
                  if (!parsed.success) {
                    setMsg(parsed.error.issues[0]?.message || 'بيانات التصنيف غير صالحة');
                    return;
                  }
                  await adminSaveCategory({ ...parsed.data, isActive: true });
                  setCatAr('');
                  setCatEn('');
                  setCatSlug('');
                  setMsg('تمت إضافة التصنيف بنجاح.');
                  await loadAll();
                  await onDataChanged();
                }}
                className="bg-white rounded-2xl p-5 border border-[#63451F]/10 grid grid-cols-1 sm:grid-cols-5 gap-3"
              >
                <input required placeholder="الاسم بالعربية" value={catAr} onChange={(e) => setCatAr(e.target.value)} className="rounded-xl border border-[#63451F]/20 px-3 py-2 text-sm" />
                <input placeholder="الاسم بالإنجليزية" value={catEn} onChange={(e) => setCatEn(e.target.value)} className="rounded-xl border border-[#63451F]/20 px-3 py-2 text-sm" />
                <input required dir="ltr" placeholder="slug-example" value={catSlug} onChange={(e) => setCatSlug(e.target.value)} className="rounded-xl border border-[#63451F]/20 px-3 py-2 text-sm" />
                <input type="number" placeholder="الترتيب" value={catOrder} onChange={(e) => setCatOrder(e.target.value)} className="rounded-xl border border-[#63451F]/20 px-3 py-2 text-sm tabular-nums" />
                <button type="submit" className="rounded-xl bg-[#F2B52B] text-[#242424] font-bold text-sm py-2 cursor-pointer">
                  إضافة تصنيف
                </button>
              </form>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {categories.map((c) => (
                  <div key={c.id} className="bg-white rounded-2xl p-4 border border-[#63451F]/10 flex items-center justify-between">
                    <div>
                      <p className="font-bold text-sm text-[#242424]">{c.nameAr}</p>
                      <p className="text-xs text-[#63451F]">{c.slug}</p>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        await adminDeleteCategory(c.id);
                        await loadAll();
                        await onDataChanged();
                      }}
                      className="p-2 text-[#9B2C2C] hover:bg-red-50 rounded-xl cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'reports' && (
            <div className="space-y-3">
              {reports.length === 0 ? (
                <p className="bg-white rounded-2xl p-8 text-center text-sm text-[#63451F]">لا توجد بلاغات حالياً.</p>
              ) : (
                reports.map((r) => (
                  <div key={r.id} className="bg-white rounded-2xl p-4 border border-[#63451F]/10 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="font-bold text-sm text-[#242424]">{r.targetTitle}</p>
                      <p className="text-xs text-[#63451F]">{r.reason} · الحالة: {r.status}</p>
                    </div>
                    <div className="flex gap-2">
                      {(['reviewed', 'resolved', 'dismissed'] as const).map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={async () => {
                            await adminUpdateReportStatus(r.id, st);
                            await loadAll();
                          }}
                          className="px-3 py-1 rounded-lg border border-[#63451F]/20 text-xs font-semibold cursor-pointer"
                        >
                          {st === 'reviewed' ? 'تمت المراجعة' : st === 'resolved' ? 'تم الحل' : 'تجاهل'}
                        </button>
                      ))}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {tab === 'ads' && (
            <div className="space-y-6">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  await adminSaveFeaturedAd({
                    title: adTitle,
                    subtitle: adSubtitle,
                    targetType: adTargetType,
                    targetId: adTargetId,
                    imageUrl: adImageUrl,
                    isActive: true,
                    sortOrder: ads.length + 1,
                  });
                  setAdTitle('');
                  setAdSubtitle('');
                  setAdTargetId('');
                  setMsg('تم نشر الإعلان المميز في الصفحة الرئيسية.');
                  await loadAll();
                  await onDataChanged();
                }}
                className="bg-white rounded-2xl p-5 border border-[#63451F]/10 grid grid-cols-1 sm:grid-cols-2 gap-3"
              >
                <input required placeholder="عنوان الإعلان المميز" value={adTitle} onChange={(e) => setAdTitle(e.target.value)} className="rounded-xl border border-[#63451F]/20 px-3 py-2 text-sm" />
                <input placeholder="وصف مختصر" value={adSubtitle} onChange={(e) => setAdSubtitle(e.target.value)} className="rounded-xl border border-[#63451F]/20 px-3 py-2 text-sm" />
                <select value={adTargetType} onChange={(e) => setAdTargetType(e.target.value as TargetType)} className="rounded-xl border border-[#63451F]/20 px-3 py-2 text-sm bg-white">
                  <option value="product">منتج</option>
                  <option value="service">خدمة</option>
                  <option value="store">متجر</option>
                </select>
                <input placeholder="معرف الهدف (اختياري)" value={adTargetId} onChange={(e) => setAdTargetId(e.target.value)} className="rounded-xl border border-[#63451F]/20 px-3 py-2 text-sm" />
                <input dir="ltr" placeholder="رابط الصورة https://" value={adImageUrl} onChange={(e) => setAdImageUrl(e.target.value)} className="sm:col-span-2 rounded-xl border border-[#63451F]/20 px-3 py-2 text-sm" />
                <button type="submit" className="sm:col-span-2 rounded-xl bg-[#F2B52B] text-[#242424] font-bold text-sm py-2.5 cursor-pointer">
                  إضافة إعلان مميز
                </button>
              </form>

              <div className="space-y-2.5">
                {ads.map((ad) => (
                  <div key={ad.id} className="bg-white rounded-2xl p-4 border border-[#63451F]/10 flex items-center justify-between">
                    <div>
                      <p className="font-bold text-sm text-[#242424]">{ad.title}</p>
                      <p className="text-xs text-[#63451F]">{ad.subtitle}</p>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        await adminDeleteFeaturedAd(ad.id);
                        await loadAll();
                        await onDataChanged();
                      }}
                      className="p-2 text-[#9B2C2C] hover:bg-red-50 rounded-xl cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'settings' && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setSaving(true);
                try {
                  await savePlatformSettings({
                    siteNameAr,
                    siteNameEn,
                    description: siteDesc,
                    supportPhone,
                    supportWhatsapp,
                    requireListingApproval: requireApproval,
                  });
                  await onDataChanged();
                  setMsg('تم حفظ إعدادات المنصة بنجاح.');
                } catch (err) {
                  setMsg(translateFirebaseError(err));
                } finally {
                  setSaving(false);
                }
              }}
              className="max-w-xl bg-white rounded-3xl p-6 border border-[#63451F]/10 space-y-4"
            >
              <div>
                <label className="block text-sm font-semibold mb-1">اسم المنصة بالعربية</label>
                <input required value={siteNameAr} onChange={(e) => setSiteNameAr(e.target.value)} className="w-full rounded-xl border border-[#63451F]/20 px-3.5 py-2.5 text-sm" />
              </div>
              <div>
                <label className="block text-sm font-semibold mb-1">اسم المنصة بالإنجليزية</label>
                <input required value={siteNameEn} onChange={(e) => setSiteNameEn(e.target.value)} className="w-full rounded-xl border border-[#63451F]/20 px-3.5 py-2.5 text-sm" />
              </div>
              <div>
                <label className="block text-sm font-semibold mb-1">الوصف</label>
                <textarea rows={3} value={siteDesc} onChange={(e) => setSiteDesc(e.target.value)} className="w-full rounded-xl border border-[#63451F]/20 px-3.5 py-2.5 text-sm" />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-semibold mb-1">هاتف الدعم</label>
                  <input dir="ltr" value={supportPhone} onChange={(e) => setSupportPhone(e.target.value)} className="w-full rounded-xl border border-[#63451F]/20 px-3.5 py-2.5 text-sm" />
                </div>
                <div>
                  <label className="block text-sm font-semibold mb-1">واتساب الدعم</label>
                  <input dir="ltr" value={supportWhatsapp} onChange={(e) => setSupportWhatsapp(e.target.value)} className="w-full rounded-xl border border-[#63451F]/20 px-3.5 py-2.5 text-sm" />
                </div>
              </div>
              <label className="flex items-center gap-2.5 text-sm cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={requireApproval}
                  onChange={(e) => setRequireApproval(e.target.checked)}
                  className="w-4 h-4 accent-[#F2B52B]"
                />
                <span>مراجعة الإعلانات الجديدة من المدير قبل نشرها</span>
              </label>
              <button
                type="submit"
                disabled={saving}
                className="px-6 py-3 rounded-xl bg-[#F2B52B] text-[#242424] font-bold text-sm inline-flex items-center gap-2 cursor-pointer"
              >
                {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                حفظ الإعدادات
              </button>
            </form>
          )}
        </>
      )}

    </div>
  );
};
