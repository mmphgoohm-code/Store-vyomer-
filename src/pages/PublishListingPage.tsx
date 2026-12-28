import React, { useState, useEffect } from 'react';
import { Loader2, ArrowRight } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { ImageUploader } from '../components/ImageUploader';
import {
  createProduct,
  createService,
  getProductById,
  getServiceById,
  updateProduct,
  updateService,
} from '../lib/db';
import { productSchema, serviceSchema, translateFirebaseError } from '../lib/validation';
import {
  DEFAULT_CATEGORIES_SEED,
  SIDI_ZOUINE_AREAS,
  type Category,
  type ItemCondition,
  type PlatformSettings,
  type PriceType,
  type RouteState,
} from '../types/market';

interface PublishListingPageProps {
  initialKind?: 'product' | 'service';
  editId?: string;
  categories: Category[];
  settings: PlatformSettings;
  onPublished: () => Promise<void>;
  navigate: (next: RouteState) => void;
}

export const PublishListingPage: React.FC<PublishListingPageProps> = ({
  initialKind = 'product',
  editId,
  categories,
  settings,
  onPublished,
  navigate,
}) => {
  const { user, profile, myStore, openAuthModal } = useAuth();
  const [kind, setKind] = useState<'product' | 'service'>(initialKind);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState('cat-electronics');
  const [area, setArea] = useState('مركز سيدي الزوين');
  const [contactPhone, setContactPhone] = useState('');
  const [whatsappNumber, setWhatsappNumber] = useState('');
  const [images, setImages] = useState<string[]>([]);

  // Product fields
  const [priceMad, setPriceMad] = useState('');
  const [compareAtPriceMad, setCompareAtPriceMad] = useState('');
  const [condition, setCondition] = useState<ItemCondition>('new');
  const [quantity, setQuantity] = useState('1');

  // Service fields
  const [priceType, setPriceType] = useState<PriceType>('negotiable');
  const [providerName, setProviderName] = useState('');
  const [workingHours, setWorkingHours] = useState('');

  const [loadingEdit, setLoadingEdit] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const displayCategories = categories.length > 0 ? categories : DEFAULT_CATEGORIES_SEED;

  useEffect(() => {
    if (profile) {
      setContactPhone((v) => v || profile.phone || myStore?.contactPhone || '');
      setWhatsappNumber((v) => v || profile.phone || myStore?.whatsappNumber || '');
      setProviderName((v) => v || profile.fullName || myStore?.ownerName || '');
      setArea((v) => v || profile.city || 'مركز سيدي الزوين');
    }
  }, [profile, myStore]);

  useEffect(() => {
    if (!editId) return;
    setLoadingEdit(true);
    const load = async () => {
      if (kind === 'product') {
        const p = await getProductById(editId);
        if (p) {
          setTitle(p.title);
          setDescription(p.description);
          setCategoryId(p.categoryId);
          setArea(p.area);
          setContactPhone(p.contactPhone);
          setWhatsappNumber(p.whatsappNumber);
          setImages(p.images);
          setPriceMad(String(p.priceMad));
          setCompareAtPriceMad(p.compareAtPriceMad ? String(p.compareAtPriceMad) : '');
          setCondition(p.condition);
          setQuantity(String(p.quantity));
        }
      } else {
        const s = await getServiceById(editId);
        if (s) {
          setTitle(s.title);
          setDescription(s.description);
          setCategoryId(s.categoryId);
          setArea(s.area);
          setContactPhone(s.contactPhone);
          setWhatsappNumber(s.whatsappNumber);
          setImages(s.images);
          setPriceType(s.priceType);
          setPriceMad(s.priceMad ? String(s.priceMad) : '');
          setProviderName(s.providerName);
          setWorkingHours(s.workingHours);
        }
      }
    };
    void load().finally(() => setLoadingEdit(false));
  }, [editId, kind]);

  if (!user) {
    return (
      <div className="max-w-lg mx-auto px-4 py-20 text-center">
        <h1 className="text-2xl font-extrabold text-[#242424] mb-3">سجّل الدخول لنشر إعلانك</h1>
        <p className="text-sm text-[#63451F] mb-6">
          أنشئ حساباً مجانياً لبيع منتجاتك أو عرض خدماتك لسكان سيدي الزوين.
        </p>
        <button
          type="button"
          onClick={openAuthModal}
          className="px-6 py-3 rounded-xl bg-[#F2B52B] hover:bg-[#E9A91D] text-[#242424] font-bold text-sm cursor-pointer"
        >
          تسجيل الدخول / إنشاء حساب
        </button>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      if (kind === 'product') {
        const parsed = productSchema.safeParse({
          title,
          description,
          priceMad: Number(priceMad || 0),
          compareAtPriceMad: Number(compareAtPriceMad || 0),
          images,
          categoryId,
          condition,
          quantity: Number(quantity || 1),
          area,
          contactPhone,
          whatsappNumber,
        });
        if (!parsed.success) {
          setError(parsed.error.issues[0]?.message || 'يرجى التحقق من الحقول');
          setSaving(false);
          return;
        }
        if (editId) {
          await updateProduct(editId, {
            ...parsed.data,
            storeId: myStore?.id || '',
            storeName: myStore?.name || '',
          });
          await onPublished();
          navigate({ page: 'product', id: editId });
        } else {
          const newId = await createProduct(
            {
              ...parsed.data,
              storeId: myStore?.id || '',
              storeName: myStore?.name || '',
            },
            settings.requireListingApproval,
          );
          await onPublished();
          navigate({ page: settings.requireListingApproval ? 'seller' : 'product', id: newId } as RouteState);
        }
      } else {
        const parsed = serviceSchema.safeParse({
          title,
          description,
          priceType,
          priceMad: priceType === 'fixed' ? Number(priceMad || 0) : 0,
          images,
          categoryId,
          providerName,
          contactPhone,
          whatsappNumber,
          area,
          workingHours,
        });
        if (!parsed.success) {
          setError(parsed.error.issues[0]?.message || 'يرجى التحقق من الحقول');
          setSaving(false);
          return;
        }
        if (editId) {
          await updateService(editId, { ...parsed.data, storeId: myStore?.id || '' });
          await onPublished();
          navigate({ page: 'service', id: editId });
        } else {
          const newId = await createService(
            { ...parsed.data, storeId: myStore?.id || '' },
            settings.requireListingApproval,
          );
          await onPublished();
          navigate({ page: settings.requireListingApproval ? 'seller' : 'service', id: newId } as RouteState);
        }
      }
    } catch (err) {
      setError(translateFirebaseError(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 md:px-6 py-8 animate-souk-enter">
      <button
        type="button"
        onClick={() => navigate({ page: 'home' })}
        className="inline-flex items-center gap-1.5 text-sm text-[#63451F] hover:text-[#242424] mb-4 cursor-pointer"
      >
        <ArrowRight className="w-4 h-4" />
        العودة
      </button>

      <h1 className="text-2xl md:text-3xl font-extrabold text-[#242424] mb-2">
        {editId ? 'تعديل الإعلان' : 'أضف إعلانك في سوق سيدي الزوين'}
      </h1>
      <p className="text-sm text-[#63451F] mb-6">
        يمكنك بيع منتج جديد أو مستعمل، أو عرض خدمة أو حرفة تقدمها لسكان المدينة.
      </p>

      {!editId && (
        <div className="grid grid-cols-2 gap-3 mb-6 p-1.5 bg-[#FCF3DC] rounded-2xl">
          <button
            type="button"
            onClick={() => setKind('product')}
            className={`py-3 rounded-xl text-sm font-bold cursor-pointer transition-colors ${
              kind === 'product' ? 'bg-white text-[#242424] shadow-xs' : 'text-[#63451F]'
            }`}
          >
            بيع منتج
          </button>
          <button
            type="button"
            onClick={() => setKind('service')}
            className={`py-3 rounded-xl text-sm font-bold cursor-pointer transition-colors ${
              kind === 'service' ? 'bg-white text-[#242424] shadow-xs' : 'text-[#63451F]'
            }`}
          >
            تقديم خدمة
          </button>
        </div>
      )}

      {loadingEdit ? (
        <div className="py-12 text-center text-[#63451F]">جاري تحميل بيانات الإعلان...</div>
      ) : (
        <form onSubmit={handleSubmit} className="bg-white rounded-3xl p-6 sm:p-8 border border-[#63451F]/10 space-y-5">
          <div>
            <label className="block text-sm font-semibold text-[#242424] mb-1.5">
              {kind === 'product' ? 'اسم المنتج' : 'اسم الخدمة'}
            </label>
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={
                kind === 'product'
                  ? 'مثال: زيت زيتون بكر ممتاز سيدي الزوين'
                  : 'مثال: إصلاح الهواتف الذكية وتغيير الشاشات'
              }
              className="w-full rounded-xl border border-[#63451F]/20 bg-[#FFF8E8]/40 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#F2B52B]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-[#242424] mb-1.5">التصنيف</label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full rounded-xl border border-[#63451F]/20 bg-white px-4 py-3 text-sm"
              >
                {displayCategories.map((c) => (
                  <option key={c.id} value={c.id}>{c.nameAr}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-semibold text-[#242424] mb-1.5">المنطقة</label>
              <select
                value={area}
                onChange={(e) => setArea(e.target.value)}
                className="w-full rounded-xl border border-[#63451F]/20 bg-white px-4 py-3 text-sm"
              >
                {SIDI_ZOUINE_AREAS.map((a) => (
                  <option key={a} value={a}>{a}</option>
                ))}
              </select>
            </div>
          </div>

          {kind === 'product' ? (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-semibold text-[#242424] mb-1.5">السعر (د.م.)</label>
                <input
                  required
                  type="number"
                  min={0}
                  value={priceMad}
                  onChange={(e) => setPriceMad(e.target.value)}
                  placeholder="150"
                  className="w-full rounded-xl border border-[#63451F]/20 bg-[#FFF8E8]/40 px-4 py-3 text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-[#242424] mb-1.5">السعر قبل التخفيض (اختياري)</label>
                <input
                  type="number"
                  min={0}
                  value={compareAtPriceMad}
                  onChange={(e) => setCompareAtPriceMad(e.target.value)}
                  placeholder="200"
                  className="w-full rounded-xl border border-[#63451F]/20 bg-[#FFF8E8]/40 px-4 py-3 text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-[#242424] mb-1.5">الكمية المتاحة</label>
                <input
                  required
                  type="number"
                  min={0}
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  className="w-full rounded-xl border border-[#63451F]/20 bg-[#FFF8E8]/40 px-4 py-3 text-sm tabular-nums"
                />
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold text-[#242424] mb-1.5">التسعير</label>
                <select
                  value={priceType}
                  onChange={(e) => setPriceType(e.target.value as PriceType)}
                  className="w-full rounded-xl border border-[#63451F]/20 bg-white px-4 py-3 text-sm"
                >
                  <option value="negotiable">السعر عند الاتفاق</option>
                  <option value="fixed">سعر محدد (د.م.)</option>
                </select>
              </div>
              {priceType === 'fixed' ? (
                <div>
                  <label className="block text-sm font-semibold text-[#242424] mb-1.5">سعر الخدمة (د.م.)</label>
                  <input
                    required
                    type="number"
                    min={0}
                    value={priceMad}
                    onChange={(e) => setPriceMad(e.target.value)}
                    className="w-full rounded-xl border border-[#63451F]/20 bg-[#FFF8E8]/40 px-4 py-3 text-sm tabular-nums"
                  />
                </div>
              ) : (
                <div>
                  <label className="block text-sm font-semibold text-[#242424] mb-1.5">اسم مقدم الخدمة</label>
                  <input
                    required
                    value={providerName}
                    onChange={(e) => setProviderName(e.target.value)}
                    className="w-full rounded-xl border border-[#63451F]/20 bg-[#FFF8E8]/40 px-4 py-3 text-sm"
                  />
                </div>
              )}
            </div>
          )}

          {kind === 'product' && (
            <div className="flex gap-3">
              {(['new', 'used'] as const).map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCondition(c)}
                  className={`flex-1 py-2.5 rounded-xl border text-sm font-semibold cursor-pointer ${
                    condition === c
                      ? 'bg-[#242424] text-white border-[#242424]'
                      : 'bg-white text-[#63451F] border-[#63451F]/20'
                  }`}
                >
                  {c === 'new' ? 'جديد' : 'مستعمل'}
                </button>
              ))}
            </div>
          )}

          {kind === 'service' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {priceType === 'fixed' && (
                <div>
                  <label className="block text-sm font-semibold text-[#242424] mb-1.5">اسم مقدم الخدمة</label>
                  <input
                    required
                    value={providerName}
                    onChange={(e) => setProviderName(e.target.value)}
                    className="w-full rounded-xl border border-[#63451F]/20 bg-[#FFF8E8]/40 px-4 py-3 text-sm"
                  />
                </div>
              )}
              <div className={priceType === 'fixed' ? '' : 'sm:col-span-2'}>
                <label className="block text-sm font-semibold text-[#242424] mb-1.5">أوقات العمل (اختياري)</label>
                <input
                  value={workingHours}
                  onChange={(e) => setWorkingHours(e.target.value)}
                  placeholder="مثال: يومياً من 09:00 إلى 19:00"
                  className="w-full rounded-xl border border-[#63451F]/20 bg-[#FFF8E8]/40 px-4 py-3 text-sm"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-sm font-semibold text-[#242424] mb-1.5">وصف تفصيلي</label>
            <textarea
              required
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="اكتب كل التفاصيل التي تساعد المشتري على اتخاذ القرار..."
              className="w-full rounded-xl border border-[#63451F]/20 bg-[#FFF8E8]/40 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#F2B52B]"
            />
          </div>

          <ImageUploader
            images={images}
            onChange={setImages}
            folder="listings"
            maxImages={6}
            label={kind === 'product' ? 'صور المنتج (حتى 6 صور)' : 'صور الخدمة أو أعمالك السابقة'}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            <div>
              <label className="block text-sm font-semibold text-[#242424] mb-1.5">رقم الهاتف للتواصل</label>
              <input
                required
                dir="ltr"
                value={contactPhone}
                onChange={(e) => setContactPhone(e.target.value)}
                placeholder="06XXXXXXXX"
                className="w-full rounded-xl border border-[#63451F]/20 bg-[#FFF8E8]/40 px-4 py-3 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-[#242424] mb-1.5">رقم WhatsApp</label>
              <input
                dir="ltr"
                value={whatsappNumber}
                onChange={(e) => setWhatsappNumber(e.target.value)}
                placeholder="06XXXXXXXX"
                className="w-full rounded-xl border border-[#63451F]/20 bg-[#FFF8E8]/40 px-4 py-3 text-sm"
              />
            </div>
          </div>

          {error && (
            <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-[#9B2C2C]">
              {error}
            </div>
          )}

          <div className="pt-2 flex gap-3">
            <button
              type="submit"
              disabled={saving}
              className="flex-1 py-3.5 rounded-2xl bg-[#F2B52B] hover:bg-[#E9A91D] text-[#242424] font-extrabold text-base flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              {saving && <Loader2 className="w-5 h-5 animate-spin" />}
              {editId ? 'حفظ التعديلات' : settings.requireListingApproval ? 'إرسال للمراجعة' : 'نشر الإعلان الآن'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
};
