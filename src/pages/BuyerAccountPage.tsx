import React, { useEffect, useState, useCallback } from 'react';
import { Loader2, Trash2, CheckCircle, Store, Bell, ShieldCheck, LogOut } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import {
  listBuyerOrders,
  listMySentInquiries,
  updateMyProfile,
  updateOrderStatus,
  toggleFavorite,
  markNotificationRead,
} from '../lib/db';
import { formatMad, translateFirebaseError } from '../lib/validation';
import { ImageUploader } from '../components/ImageUploader';
import { SmartImage } from '../components/SmartImage';
import {
  DELIVERY_METHOD_LABELS,
  ORDER_STATUS_LABELS,
  SIDI_ZOUINE_AREAS,
  type Inquiry,
  type Order,
  type RouteState,
} from '../types/market';

interface BuyerAccountPageProps {
  initialTab?: string;
  navigate: (next: RouteState) => void;
}

type AccountTab = 'profile' | 'orders' | 'favorites' | 'inquiries' | 'notifications';

export const BuyerAccountPage: React.FC<BuyerAccountPageProps> = ({ initialTab, navigate }) => {
  const {
    user,
    profile,
    favorites,
    notifications,
    isAdmin,
    refreshUserData,
    refreshFavorites,
    refreshNotifications,
    openAuthModal,
    logout,
  } = useAuth();
  const [tab, setTab] = useState<AccountTab>((initialTab as AccountTab) || 'orders');
  const [orders, setOrders] = useState<Order[]>([]);
  const [inquiries, setInquiries] = useState<Inquiry[]>([]);
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('مركز سيدي الزوين');
  const [avatarImgs, setAvatarImgs] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');

  const loadAccountLists = useCallback(async () => {
    if (!user) return;
    const [o, inq] = await Promise.all([
      listBuyerOrders(user.uid).catch(() => []),
      listMySentInquiries(user.uid).catch(() => []),
    ]);
    setOrders(o);
    setInquiries(inq);
  }, [user]);

  useEffect(() => {
    void loadAccountLists();
  }, [loadAccountLists]);

  useEffect(() => {
    if (profile) {
      setFullName(profile.fullName);
      setPhone(profile.phone);
      setCity(profile.city || 'مركز سيدي الزوين');
      setAvatarImgs(profile.photoURL ? [profile.photoURL] : []);
    }
  }, [profile]);

  if (!user) {
    return (
      <div className="max-w-lg mx-auto px-4 py-20 text-center">
        <h1 className="text-2xl font-extrabold text-[#242424] mb-3">حسابي</h1>
        <p className="text-sm text-[#63451F] mb-6">سجّل الدخول لإدارة طلباتك، المفضلة والإشعارات.</p>
        <button
          type="button"
          onClick={openAuthModal}
          className="px-6 py-3 rounded-xl bg-[#F2B52B] text-[#242424] font-bold text-sm cursor-pointer"
        >
          تسجيل الدخول
        </button>
      </div>
    );
  }

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMsg('');
    try {
      await updateMyProfile(user.uid, {
        fullName,
        phone,
        city,
        photoURL: avatarImgs[0] || '',
      });
      await refreshUserData();
      setMsg('تم حفظ بيانات الملف الشخصي بنجاح.');
    } catch (err) {
      setMsg(translateFirebaseError(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 md:px-6 py-8 animate-souk-enter">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold text-[#242424]">
            مرحباً، {profile?.fullName || user.displayName || 'مستخدم'}
          </h1>
          <p className="text-xs text-[#63451F] mt-1">{user.email}</p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => navigate({ page: 'seller' })}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#F2B52B] text-[#242424] text-xs sm:text-sm font-bold cursor-pointer"
          >
            <Store className="w-4 h-4" />
            لوحة البائع
          </button>
          {isAdmin && (
            <button
              type="button"
              onClick={() => navigate({ page: 'admin' })}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#242424] text-[#F2B52B] text-xs sm:text-sm font-bold cursor-pointer"
            >
              <ShieldCheck className="w-4 h-4" />
              لوحة الإدارة
            </button>
          )}
          <button
            type="button"
            onClick={async () => {
              await logout();
              navigate({ page: 'home' });
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#63451F]/20 text-xs text-[#9B2C2C] cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            خروج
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
            { id: 'orders', label: `طلباتي (${orders.length})` },
            { id: 'favorites', label: `المفضلة (${favorites.length})` },
            { id: 'notifications', label: `الإشعارات (${notifications.length})` },
            { id: 'inquiries', label: `استفساراتي (${inquiries.length})` },
            { id: 'profile', label: 'الملف الشخصي' },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
              tab === t.id ? 'bg-white text-[#242424] shadow-xs' : 'text-[#63451F]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'orders' && (
        <div className="space-y-3">
          {orders.length === 0 ? (
            <p className="bg-white rounded-2xl p-8 text-center text-sm text-[#63451F] border border-[#63451F]/10">
              لم تقم بأي طلبات شراء بعد.
            </p>
          ) : (
            orders.map((o) => (
              <div key={o.id} className="bg-white rounded-2xl p-5 border border-[#63451F]/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h3 className="font-bold text-[#242424]">{o.productTitle}</h3>
                  <p className="text-xs text-[#63451F] mt-1 tabular-nums">
                    {o.quantity}× · {formatMad(o.totalMad)} · {DELIVERY_METHOD_LABELS[o.deliveryMethod]}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className={`text-sm font-bold ${ORDER_STATUS_LABELS[o.status].colorClass}`}>
                    {ORDER_STATUS_LABELS[o.status].label}
                  </span>
                  {(o.status === 'new' || o.status === 'processing') && (
                    <button
                      type="button"
                      onClick={async () => {
                        await updateOrderStatus(o, 'cancelled', 'ملغى');
                        await loadAccountLists();
                      }}
                      className="text-xs text-[#9B2C2C] font-semibold hover:underline cursor-pointer"
                    >
                      إلغاء الطلب
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'favorites' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {favorites.length === 0 ? (
            <p className="col-span-full bg-white rounded-2xl p-8 text-center text-sm text-[#63451F] border border-[#63451F]/10">
              قائمة المفضلة فارغة حالياً.
            </p>
          ) : (
            favorites.map((fav) => (
              <div key={fav.id} className="bg-white rounded-2xl p-3 border border-[#63451F]/10 flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    if (fav.targetType === 'store') navigate({ page: 'store', id: fav.targetId });
                    else if (fav.targetType === 'service') navigate({ page: 'service', id: fav.targetId });
                    else navigate({ page: 'product', id: fav.targetId });
                  }}
                  className="flex items-center gap-3 flex-1 min-w-0 text-right cursor-pointer"
                >
                  <div className="w-16 h-16 rounded-xl overflow-hidden bg-[#FCF3DC] shrink-0">
                    <SmartImage src={fav.imageUrl} alt={fav.title} className="w-full h-full object-cover" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-bold text-sm text-[#242424] truncate">{fav.title}</p>
                    <p className="text-xs text-[#63451F] mt-0.5 tabular-nums">
                      {fav.targetType === 'store'
                        ? 'متجر'
                        : fav.priceMad > 0
                        ? formatMad(fav.priceMad)
                        : 'السعر عند الاتفاق'}
                    </p>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await toggleFavorite({
                      targetType: fav.targetType,
                      targetId: fav.targetId,
                      title: fav.title,
                      imageUrl: fav.imageUrl,
                      priceMad: fav.priceMad,
                      isCurrentlyFavorited: true,
                    });
                    await refreshFavorites();
                  }}
                  className="p-2 text-[#9B2C2C] hover:bg-red-50 rounded-xl cursor-pointer"
                  aria-label="إزالة"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'notifications' && (
        <div className="space-y-3">
          {notifications.length === 0 ? (
            <p className="bg-white rounded-2xl p-8 text-center text-sm text-[#63451F] border border-[#63451F]/10">
              لا توجد إشعارات حالياً.
            </p>
          ) : (
            notifications.map((n) => (
              <div
                key={n.id}
                className={`rounded-2xl p-4 border flex items-start justify-between gap-4 ${
                  n.isRead ? 'bg-white border-[#63451F]/10' : 'bg-[#FCF3DC]/70 border-[#F2B52B]/40'
                }`}
              >
                <div className="flex items-start gap-3">
                  <Bell className="w-4 h-4 text-[#E9A91D] mt-1 shrink-0" />
                  <div>
                    <p className="font-bold text-sm text-[#242424]">{n.title}</p>
                    <p className="text-xs text-[#63451F] mt-0.5 leading-relaxed">{n.message}</p>
                  </div>
                </div>
                {!n.isRead && (
                  <button
                    type="button"
                    onClick={async () => {
                      await markNotificationRead(n.id);
                      await refreshNotifications();
                    }}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#63451F] hover:text-[#242424] cursor-pointer whitespace-nowrap"
                  >
                    <CheckCircle className="w-3.5 h-3.5" />
                    مقروء
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'inquiries' && (
        <div className="space-y-3">
          {inquiries.length === 0 ? (
            <p className="bg-white rounded-2xl p-8 text-center text-sm text-[#63451F] border border-[#63451F]/10">
              لم ترسل أي استفسارات بعد.
            </p>
          ) : (
            inquiries.map((inq) => (
              <div key={inq.id} className="bg-white rounded-2xl p-4 border border-[#63451F]/10 space-y-2">
                <p className="text-xs text-[#63451F] font-semibold">{inq.targetTitle}</p>
                <p className="text-sm text-[#242424]">{inq.message}</p>
                {inq.reply ? (
                  <p className="text-sm text-emerald-800 bg-emerald-50 rounded-xl p-3">رد البائع: {inq.reply}</p>
                ) : (
                  <p className="text-xs text-[#63451F]/70">بانتظار رد البائع</p>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'profile' && (
        <form onSubmit={handleSaveProfile} className="max-w-xl bg-white rounded-3xl p-6 border border-[#63451F]/10 space-y-4">
          <div>
            <label className="block text-sm font-semibold text-[#242424] mb-1.5">الاسم الكامل</label>
            <input
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full rounded-xl border border-[#63451F]/20 bg-[#FFF8E8]/40 px-4 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-[#242424] mb-1.5">رقم الهاتف</label>
            <input
              dir="ltr"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full rounded-xl border border-[#63451F]/20 bg-[#FFF8E8]/40 px-4 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-[#242424] mb-1.5">المدينة / المنطقة</label>
            <select
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="w-full rounded-xl border border-[#63451F]/20 bg-white px-4 py-2.5 text-sm"
            >
              {SIDI_ZOUINE_AREAS.map((a) => (
                <option key={a} value={a}>{a}</option>
              ))}
            </select>
          </div>
          <ImageUploader images={avatarImgs} onChange={setAvatarImgs} folder="avatars" maxImages={1} label="الصورة الشخصية" />
          <button
            type="submit"
            disabled={saving}
            className="px-6 py-3 rounded-xl bg-[#F2B52B] hover:bg-[#E9A91D] text-[#242424] font-bold text-sm inline-flex items-center gap-2 cursor-pointer"
          >
            {saving && <Loader2 className="w-4 h-4 animate-spin" />}
            حفظ التغييرات
          </button>
        </form>
      )}
    </div>
  );
};
