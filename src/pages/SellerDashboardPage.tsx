import React, { useEffect, useState, useCallback } from 'react';
import {
  Plus,
  Edit3,
  Trash2,
  Eye,
  EyeOff,
  PauseCircle,
  PlayCircle,
  Loader2,
  ExternalLink,
  MessageSquare,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import {
  listMyProducts,
  listMyServices,
  listSellerOrders,
  listSellerInquiries,
  replyToInquiry,
  saveStore,
  updateProduct,
  deleteProduct,
  updateService,
  deleteService,
  updateOrderStatus,
} from '../lib/db';
import { formatMad, storeSchema, translateFirebaseError } from '../lib/validation';
import { ImageUploader } from '../components/ImageUploader';
import { SmartImage } from '../components/SmartImage';
import {
  DELIVERY_METHOD_LABELS,
  LISTING_STATUS_LABELS,
  ORDER_STATUS_LABELS,
  SIDI_ZOUINE_AREAS,
  type Inquiry,
  type Order,
  type OrderStatus,
  type Product,
  type RouteState,
  type Service,
} from '../types/market';

interface SellerDashboardPageProps {
  initialTab?: string;
  onDataChanged: () => Promise<void>;
  navigate: (next: RouteState) => void;
}

type SellerTab = 'overview' | 'products' | 'services' | 'orders' | 'inquiries' | 'store';

export const SellerDashboardPage: React.FC<SellerDashboardPageProps> = ({
  initialTab,
  onDataChanged,
  navigate,
}) => {
  const { user, profile, myStore, refreshUserData, openAuthModal } = useAuth();
  const [tab, setTab] = useState<SellerTab>((initialTab as SellerTab) || 'overview');
  const [products, setProducts] = useState<Product[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [inquiries, setInquiries] = useState<Inquiry[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState('');
  const [replyTextById, setReplyTextById] = useState<Record<string, string>>({});

  // Store editor fields
  const [storeName, setStoreName] = useState('');
  const [storeDesc, setStoreDesc] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [whatsappNumber, setWhatsappNumber] = useState('');
  const [area, setArea] = useState('مركز سيدي الزوين');
  const [coverImgs, setCoverImgs] = useState<string[]>([]);
  const [logoImgs, setLogoImgs] = useState<string[]>([]);
  const [savingStore, setSavingStore] = useState(false);

  const loadAll = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const [p, s, o, inq] = await Promise.all([
        listMyProducts(user.uid),
        listMyServices(user.uid),
        listSellerOrders(user.uid),
        listSellerInquiries(user.uid),
      ]);
      setProducts(p);
      setServices(s);
      setOrders(o);
      setInquiries(inq);
    } catch (err) {
      setFeedback(translateFirebaseError(err));
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  useEffect(() => {
    if (myStore) {
      setStoreName(myStore.name);
      setStoreDesc(myStore.description);
      setOwnerName(myStore.ownerName);
      setContactPhone(myStore.contactPhone);
      setWhatsappNumber(myStore.whatsappNumber);
      setArea(myStore.area);
      setCoverImgs(myStore.coverUrl ? [myStore.coverUrl] : []);
      setLogoImgs(myStore.logoUrl ? [myStore.logoUrl] : []);
    } else if (profile) {
      setOwnerName((v) => v || profile.fullName);
      setContactPhone((v) => v || profile.phone);
      setWhatsappNumber((v) => v || profile.phone);
      setArea((v) => v || profile.city || 'مركز سيدي الزوين');
    }
  }, [myStore, profile]);

  if (!user) {
    return (
      <div className="max-w-lg mx-auto px-4 py-20 text-center">
        <h1 className="text-2xl font-extrabold text-[#242424] mb-3">لوحة تحكم البائع</h1>
        <p className="text-sm text-[#63451F] mb-6">
          سجّل الدخول لإنشاء متجرك وإدارة منتجاتك وخدماتك واستقبال طلبات الزبائن.
        </p>
        <button
          type="button"
          onClick={openAuthModal}
          className="px-6 py-3 rounded-xl bg-[#F2B52B] hover:bg-[#E9A91D] text-[#242424] font-bold text-sm cursor-pointer"
        >
          تسجيل الدخول
        </button>
      </div>
    );
  }

  const totalViews =
    products.reduce((s, p) => s + p.viewsCount, 0) +
    services.reduce((s, srv) => s + srv.viewsCount, 0);
  const newOrdersCount = orders.filter((o) => o.status === 'new').length;
  const completedOrdersCount = orders.filter((o) => o.status === 'completed').length;

  const handleSaveStore = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = storeSchema.safeParse({
      name: storeName,
      description: storeDesc,
      coverUrl: coverImgs[0] || '',
      logoUrl: logoImgs[0] || '',
      ownerName,
      contactPhone,
      whatsappNumber,
      area,
    });
    if (!parsed.success) {
      setFeedback(parsed.error.issues[0]?.message || 'يرجى مراجعة بيانات المتجر');
      return;
    }
    setSavingStore(true);
    setFeedback('');
    try {
      await saveStore(parsed.data, myStore?.id);
      await refreshUserData();
      await onDataChanged();
      setFeedback(myStore ? 'تم تحديث بيانات متجرك بنجاح.' : 'تم إنشاء متجرك بنجاح! أصبح الآن ظاهراً في السوق.');
    } catch (err) {
      setFeedback(translateFirebaseError(err));
    } finally {
      setSavingStore(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 md:px-6 py-8 animate-souk-enter">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold text-[#242424]">لوحة تحكم البائع</h1>
          <p className="text-sm text-[#63451F] mt-1">
            {myStore ? `متجرك: ${myStore.name}` : 'أنشئ متجرك الخاص لعرض منتجاتك وخدماتك'}
          </p>
        </div>
        <div className="flex gap-2">
          {myStore && (
            <button
              type="button"
              onClick={() => navigate({ page: 'store', id: myStore.id })}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-[#63451F]/20 text-sm font-semibold text-[#242424] hover:bg-[#FCF3DC] cursor-pointer whitespace-nowrap"
            >
              <ExternalLink className="w-4 h-4" />
              عرض متجري
            </button>
          )}
          <button
            type="button"
            onClick={() => navigate({ page: 'publish' })}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#F2B52B] hover:bg-[#E9A91D] text-[#242424] text-sm font-bold cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            أضف إعلاناً
          </button>
        </div>
      </div>

      {feedback && (
        <div className="mb-5 rounded-xl bg-[#FCF3DC] border border-[#F2B52B]/40 px-4 py-3 text-sm text-[#63451F]">
          {feedback}
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-1.5 p-1.5 bg-[#FCF3DC] rounded-2xl overflow-x-auto no-scrollbar mb-6">
        {(
          [
            { id: 'overview', label: 'نظرة عامة' },
            { id: 'products', label: `المنتجات (${products.length})` },
            { id: 'services', label: `الخدمات (${services.length})` },
            { id: 'orders', label: `الطلبات (${orders.length})` },
            { id: 'inquiries', label: `الاستفسارات (${inquiries.length})` },
            { id: 'store', label: myStore ? 'إعدادات المتجر' : 'إنشاء متجر' },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              tab === t.id ? 'bg-white text-[#242424] shadow-xs' : 'text-[#63451F]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="py-12 text-center text-[#63451F]">جاري تحميل بيانات لوحة البائع...</div>
      ) : (
        <>
          {tab === 'overview' && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
                {[
                  { label: 'المنتجات', value: products.length },
                  { label: 'الخدمات', value: services.length },
                  { label: 'المشاهدات', value: totalViews },
                  { label: 'طلبات جديدة', value: newOrdersCount },
                  { label: 'طلبات مكتملة', value: completedOrdersCount },
                ].map((kpi) => (
                  <div key={kpi.label} className="bg-white rounded-2xl p-5 border border-[#63451F]/10">
                    <p className="text-xs text-[#63451F] mb-1">{kpi.label}</p>
                    <p className="text-2xl font-extrabold text-[#242424] tabular-nums">{kpi.value}</p>
                  </div>
                ))}
              </div>

              {!myStore && (
                <div className="bg-white rounded-3xl p-6 border border-[#63451F]/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h2 className="text-lg font-bold text-[#242424]">لم تنشئ متجرك بعد</h2>
                    <p className="text-sm text-[#63451F] mt-1">
                      افتح صفحة متجر خاصة باسمك وشعارك ليكسب الزبائن ثقة أكبر عند الطلب منك.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setTab('store')}
                    className="px-5 py-2.5 rounded-xl bg-[#242424] text-white text-sm font-bold cursor-pointer whitespace-nowrap"
                  >
                    إنشاء المتجر الآن
                  </button>
                </div>
              )}
            </div>
          )}

          {tab === 'products' && (
            <div className="space-y-3">
              {products.length === 0 ? (
                <p className="bg-white rounded-2xl p-8 text-center text-sm text-[#63451F] border border-[#63451F]/10">
                  لم تضف أي منتجات بعد.
                </p>
              ) : (
                products.map((p) => (
                  <div key={p.id} className="bg-white rounded-2xl p-4 border border-[#63451F]/10 flex flex-col sm:flex-row sm:items-center gap-4">
                    <div className="w-20 h-16 rounded-xl overflow-hidden bg-[#FCF3DC] shrink-0">
                      <SmartImage src={p.images[0]} alt={p.title} className="w-full h-full object-cover" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-bold text-sm text-[#242424] truncate">{p.title}</h3>
                      <p className="text-xs text-[#63451F] mt-1 tabular-nums">
                        {formatMad(p.priceMad)} · الكمية: {p.quantity} · {p.viewsCount} مشاهدة ·{' '}
                        <span className={LISTING_STATUS_LABELS[p.status].colorClass}>
                          {LISTING_STATUS_LABELS[p.status].label}
                        </span>
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <button
                        type="button"
                        onClick={() => navigate({ page: 'publish', kind: 'product', editId: p.id })}
                        className="p-2 rounded-xl hover:bg-[#FCF3DC] text-[#63451F] cursor-pointer"
                        title="تعديل"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      {p.status !== 'rejected' && (
                        <>
                          <button
                            type="button"
                            onClick={async () => {
                              const next = p.status === 'published' ? 'paused' : 'published';
                              await updateProduct(p.id, { status: next });
                              await loadAll();
                              await onDataChanged();
                            }}
                            className="p-2 rounded-xl hover:bg-[#FCF3DC] text-[#63451F] cursor-pointer"
                            title={p.status === 'published' ? 'إيقاف مؤقت' : 'إعادة نشر'}
                          >
                            {p.status === 'published' ? (
                              <PauseCircle className="w-4 h-4" />
                            ) : (
                              <PlayCircle className="w-4 h-4" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              const next = p.status === 'hidden' ? 'published' : 'hidden';
                              await updateProduct(p.id, { status: next });
                              await loadAll();
                              await onDataChanged();
                            }}
                            className="p-2 rounded-xl hover:bg-[#FCF3DC] text-[#63451F] cursor-pointer"
                            title={p.status === 'hidden' ? 'إظهار' : 'إخفاء'}
                          >
                            {p.status === 'hidden' ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                          </button>
                        </>
                      )}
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
                ))
              )}
            </div>
          )}

          {tab === 'services' && (
            <div className="space-y-3">
              {services.length === 0 ? (
                <p className="bg-white rounded-2xl p-8 text-center text-sm text-[#63451F] border border-[#63451F]/10">
                  لم تضف أي خدمات بعد.
                </p>
              ) : (
                services.map((s) => (
                  <div key={s.id} className="bg-white rounded-2xl p-4 border border-[#63451F]/10 flex flex-col sm:flex-row sm:items-center gap-4">
                    <div className="w-20 h-16 rounded-xl overflow-hidden bg-[#FCF3DC] shrink-0">
                      <SmartImage src={s.images[0]} alt={s.title} kind="service" className="w-full h-full object-cover" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-bold text-sm text-[#242424] truncate">{s.title}</h3>
                      <p className="text-xs text-[#63451F] mt-1 tabular-nums">
                        {s.priceType === 'fixed' ? formatMad(s.priceMad) : 'السعر عند الاتفاق'} · {s.viewsCount} مشاهدة ·{' '}
                        <span className={LISTING_STATUS_LABELS[s.status].colorClass}>
                          {LISTING_STATUS_LABELS[s.status].label}
                        </span>
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => navigate({ page: 'publish', kind: 'service', editId: s.id })}
                        className="p-2 rounded-xl hover:bg-[#FCF3DC] text-[#63451F] cursor-pointer"
                        title="تعديل"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      {s.status !== 'rejected' && (
                        <button
                          type="button"
                          onClick={async () => {
                            await updateService(s.id, { status: s.status === 'published' ? 'paused' : 'published' });
                            await loadAll();
                            await onDataChanged();
                          }}
                          className="p-2 rounded-xl hover:bg-[#FCF3DC] text-[#63451F] cursor-pointer"
                        >
                          {s.status === 'published' ? <PauseCircle className="w-4 h-4" /> : <PlayCircle className="w-4 h-4" />}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={async () => {
                          await deleteService(s.id);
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
                ))
              )}
            </div>
          )}

          {tab === 'orders' && (
            <div className="space-y-4">
              {orders.length === 0 ? (
                <p className="bg-white rounded-2xl p-8 text-center text-sm text-[#63451F] border border-[#63451F]/10">
                  لا توجد طلبات واردة حالياً.
                </p>
              ) : (
                orders.map((o) => {
                  const locked = o.status === 'completed' || o.status === 'cancelled';
                  return (
                    <div key={o.id} className="bg-white rounded-2xl p-5 border border-[#63451F]/10 space-y-3">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <h3 className="font-bold text-[#242424]">{o.productTitle}</h3>
                          <p className="text-xs text-[#63451F] mt-1 tabular-nums">
                            الكمية: {o.quantity} · الإجمالي: <strong className="text-[#242424]">{formatMad(o.totalMad)}</strong> ·{' '}
                            {DELIVERY_METHOD_LABELS[o.deliveryMethod]}
                          </p>
                        </div>
                        <span className={`text-sm font-bold ${ORDER_STATUS_LABELS[o.status].colorClass}`}>
                          {ORDER_STATUS_LABELS[o.status].label}
                        </span>
                      </div>

                      <div className="text-sm text-[#242424]/85 bg-[#FFF8E8]/60 rounded-xl p-3 space-y-1">
                        <p>الزبون: <strong>{o.customerName}</strong> · الهاتف: <span dir="ltr" className="tabular-nums">{o.customerPhone}</span></p>
                        <p>المنطقة: {o.customerArea}</p>
                        {o.notes && <p className="text-xs text-[#63451F]">ملاحظات: {o.notes}</p>}
                      </div>

                      {!locked && (
                        <div className="flex flex-wrap items-center gap-2 pt-1">
                          {(
                            ['processing', 'accepted', 'ready', 'completed', 'cancelled'] as OrderStatus[]
                          ).map((st) => (
                            <button
                              key={st}
                              type="button"
                              disabled={o.status === st}
                              onClick={async () => {
                                try {
                                  await updateOrderStatus(o, st, ORDER_STATUS_LABELS[st].label);
                                  await loadAll();
                                  setFeedback(`تم تحديث حالة الطلب إلى: ${ORDER_STATUS_LABELS[st].label}`);
                                } catch (err) {
                                  setFeedback(translateFirebaseError(err));
                                }
                              }}
                              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer transition-colors disabled:opacity-40 ${
                                st === 'cancelled'
                                  ? 'border-red-200 text-[#9B2C2C] hover:bg-red-50'
                                  : 'border-[#63451F]/20 text-[#242424] hover:bg-[#FCF3DC]'
                              }`}
                            >
                              {ORDER_STATUS_LABELS[st].label}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          )}

          {tab === 'inquiries' && (
            <div className="space-y-4">
              {inquiries.length === 0 ? (
                <p className="bg-white rounded-2xl p-8 text-center text-sm text-[#63451F] border border-[#63451F]/10">
                  لا توجد استفسارات من الزبائن حالياً.
                </p>
              ) : (
                inquiries.map((inq) => (
                  <div key={inq.id} className="bg-white rounded-2xl p-5 border border-[#63451F]/10 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-xs text-[#63451F]">{inq.targetTitle}</p>
                        <h3 className="font-bold text-sm text-[#242424] mt-0.5">{inq.senderName}</h3>
                      </div>
                      <MessageSquare className="w-4 h-4 text-[#E9A91D]" />
                    </div>
                    <p className="text-sm text-[#242424]/85 bg-[#FFF8E8]/60 rounded-xl p-3">{inq.message}</p>
                    {inq.reply ? (
                      <p className="text-sm text-emerald-800 bg-emerald-50 rounded-xl p-3">ردك: {inq.reply}</p>
                    ) : (
                      <div className="flex gap-2">
                        <input
                          value={replyTextById[inq.id] || ''}
                          onChange={(e) => setReplyTextById((p) => ({ ...p, [inq.id]: e.target.value }))}
                          placeholder="اكتب ردك هنا..."
                          className="flex-1 rounded-xl border border-[#63451F]/20 px-3 py-2 text-sm"
                        />
                        <button
                          type="button"
                          onClick={async () => {
                            const txt = (replyTextById[inq.id] || '').trim();
                            if (!txt) return;
                            await replyToInquiry(inq.id, txt);
                            await loadAll();
                          }}
                          className="px-4 py-2 rounded-xl bg-[#242424] text-white text-sm font-semibold cursor-pointer"
                        >
                          رد
                        </button>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          )}

          {tab === 'store' && (
            <form onSubmit={handleSaveStore} className="max-w-2xl bg-white rounded-3xl p-6 sm:p-8 border border-[#63451F]/10 space-y-5">
              <h2 className="text-xl font-bold text-[#242424]">
                {myStore ? 'تعديل بيانات المتجر' : 'إنشاء متجرك الإلكتروني'}
              </h2>
              <div>
                <label className="block text-sm font-semibold text-[#242424] mb-1.5">اسم المتجر</label>
                <input
                  required
                  value={storeName}
                  onChange={(e) => setStoreName(e.target.value)}
                  className="w-full rounded-xl border border-[#63451F]/20 bg-[#FFF8E8]/40 px-4 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-[#242424] mb-1.5">وصف المتجر</label>
                <textarea
                  rows={3}
                  value={storeDesc}
                  onChange={(e) => setStoreDesc(e.target.value)}
                  className="w-full rounded-xl border border-[#63451F]/20 bg-[#FFF8E8]/40 px-4 py-2.5 text-sm"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-[#242424] mb-1.5">اسم صاحب المتجر</label>
                  <input
                    required
                    value={ownerName}
                    onChange={(e) => setOwnerName(e.target.value)}
                    className="w-full rounded-xl border border-[#63451F]/20 bg-[#FFF8E8]/40 px-4 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-[#242424] mb-1.5">المنطقة</label>
                  <select
                    value={area}
                    onChange={(e) => setArea(e.target.value)}
                    className="w-full rounded-xl border border-[#63451F]/20 bg-white px-4 py-2.5 text-sm"
                  >
                    {SIDI_ZOUINE_AREAS.map((a) => (
                      <option key={a} value={a}>{a}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-[#242424] mb-1.5">رقم التواصل</label>
                  <input
                    dir="ltr"
                    value={contactPhone}
                    onChange={(e) => setContactPhone(e.target.value)}
                    className="w-full rounded-xl border border-[#63451F]/20 bg-[#FFF8E8]/40 px-4 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-[#242424] mb-1.5">رقم WhatsApp</label>
                  <input
                    dir="ltr"
                    value={whatsappNumber}
                    onChange={(e) => setWhatsappNumber(e.target.value)}
                    className="w-full rounded-xl border border-[#63451F]/20 bg-[#FFF8E8]/40 px-4 py-2.5 text-sm"
                  />
                </div>
              </div>

              <ImageUploader images={logoImgs} onChange={setLogoImgs} folder="stores" maxImages={1} label="شعار المتجر" />
              <ImageUploader images={coverImgs} onChange={setCoverImgs} folder="stores" maxImages={1} label="صورة غلاف المتجر" />

              <button
                type="submit"
                disabled={savingStore}
                className="px-6 py-3 rounded-xl bg-[#F2B52B] hover:bg-[#E9A91D] text-[#242424] font-bold text-sm inline-flex items-center gap-2 cursor-pointer"
              >
                {savingStore && <Loader2 className="w-4 h-4 animate-spin" />}
                {myStore ? 'حفظ تعديلات المتجر' : 'إنشاء المتجر الآن'}
              </button>
            </form>
          )}
        </>
      )}
    </div>
  );
};
