import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Phone,
  MessageCircle,
  Copy,
  Check,
  Heart,
  Flag,
  Store as StoreIcon,
  Minus,
  Plus,
  Loader2,
  CheckCircle2,
} from 'lucide-react';
import {
  getProductById,
  incrementListingViews,
  createOrder,
  createInquiry,
  createReport,
} from '../lib/db';
import {
  formatMad,
  normalizeTelLink,
  normalizeWhatsappLink,
  orderSchema,
  translateFirebaseError,
} from '../lib/validation';
import { useAuth } from '../hooks/useAuth';
import { SmartImage } from '../components/SmartImage';
import { ReviewSection } from '../components/ReviewSection';
import {
  DELIVERY_METHOD_LABELS,
  SIDI_ZOUINE_AREAS,
  type DeliveryMethod,
  type Product,
  type RouteState,
} from '../types/market';

interface ProductDetailPageProps {
  productId: string;
  categoryName?: string;
  isFavorite: (type: string, id: string) => boolean;
  onToggleFav: (type: 'product', item: { id: string; title: string; imageUrl: string; priceMad: number }) => void;
  navigate: (next: RouteState) => void;
}

export const ProductDetailPage: React.FC<ProductDetailPageProps> = ({
  productId,
  categoryName,
  isFavorite,
  onToggleFav,
  navigate,
}) => {
  const { user, profile, openAuthModal } = useAuth();
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeImg, setActiveImg] = useState(0);
  const [qty, setQty] = useState(1);
  const [copied, setCopied] = useState(false);

  // Order modal
  const [orderOpen, setOrderOpen] = useState(false);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerArea, setCustomerArea] = useState('مركز سيدي الزوين');
  const [deliveryMethod, setDeliveryMethod] = useState<DeliveryMethod>('cod');
  const [notes, setNotes] = useState('');
  const [orderSaving, setOrderSaving] = useState(false);
  const [orderError, setOrderError] = useState('');
  const [orderSuccessId, setOrderSuccessId] = useState('');

  // Inquiry & Report
  const [inquiryOpen, setInquiryOpen] = useState(false);
  const [inquiryMsg, setInquiryMsg] = useState('');
  const [inquiryStatus, setInquiryStatus] = useState('');
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState('معلومات مضللة أو غير صحيحة');
  const [reportDetails, setReportDetails] = useState('');
  const [reportDone, setReportDone] = useState(false);

  useEffect(() => {
    setLoading(true);
    setOrderSuccessId('');
    setActiveImg(0);
    setQty(1);
    getProductById(productId)
      .then((p) => {
        setProduct(p);
        if (p && p.status === 'published') {
          void incrementListingViews('products', p.id);
        }
      })
      .catch(() => setProduct(null))
      .finally(() => setLoading(false));
  }, [productId]);

  useEffect(() => {
    if (profile) {
      setCustomerName((v) => v || profile.fullName);
      setCustomerPhone((v) => v || profile.phone);
      setCustomerArea((v) => v || profile.city || 'مركز سيدي الزوين');
    }
  }, [profile]);

  if (loading) {
    return <div className="max-w-7xl mx-auto px-4 py-16 text-center text-[#63451F]">جاري تحميل تفاصيل المنتج...</div>;
  }

  if (!product) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16 text-center">
        <h1 className="text-xl font-bold text-[#242424] mb-3">المنتج غير موجود</h1>
        <button
          type="button"
          onClick={() => navigate({ page: 'explore', kind: 'products' })}
          className="px-5 py-2.5 rounded-xl bg-[#F2B52B] text-[#242424] font-bold text-sm cursor-pointer"
        >
          تصفح المنتجات
        </button>
      </div>
    );
  }

  const fav = isFavorite('product', product.id);
  const waHref = normalizeWhatsappLink(
    product.whatsappNumber || product.contactPhone,
    `السلام عليكم، مهتم بالمنتج "${product.title}" (${formatMad(product.priceMad)}) على سوق سيدي الزوين`,
  );
  const telHref = normalizeTelLink(product.contactPhone);
  const totalMad = Math.round(product.priceMad) * qty;

  const copyPhone = async () => {
    if (!product.contactPhone) return;
    await navigator.clipboard.writeText(product.contactPhone).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleOrderSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      openAuthModal();
      return;
    }
    const parsed = orderSchema.safeParse({
      quantity: qty,
      customerName,
      customerPhone,
      customerArea,
      deliveryMethod,
      notes,
    });
    if (!parsed.success) {
      setOrderError(parsed.error.issues[0]?.message || 'يرجى مراجعة بيانات الطلب');
      return;
    }
    setOrderSaving(true);
    setOrderError('');
    try {
      const id = await createOrder({
        product,
        quantity: parsed.data.quantity,
        customerName: parsed.data.customerName,
        customerPhone: parsed.data.customerPhone,
        customerArea: parsed.data.customerArea,
        deliveryMethod: parsed.data.deliveryMethod,
        notes: parsed.data.notes,
      });
      setOrderSuccessId(id);
      setOrderOpen(false);
    } catch (err) {
      setOrderError(translateFirebaseError(err));
    } finally {
      setOrderSaving(false);
    }
  };

  const handleInquirySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      openAuthModal();
      return;
    }
    if (!inquiryMsg.trim()) return;
    try {
      await createInquiry({
        sellerId: product.ownerId,
        senderName: profile?.fullName || user.displayName || 'مستخدم',
        senderPhone: profile?.phone || '',
        targetType: 'product',
        targetId: product.id,
        targetTitle: product.title,
        message: inquiryMsg,
      });
      setInquiryStatus('تم إرسال استفسارك إلى البائع بنجاح.');
      setInquiryMsg('');
      setInquiryOpen(false);
    } catch (err) {
      setInquiryStatus(translateFirebaseError(err));
    }
  };

  const handleReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      openAuthModal();
      return;
    }
    try {
      await createReport({
        targetType: 'product',
        targetId: product.id,
        targetTitle: product.title,
        reason: reportReason,
        details: reportDetails,
      });
      setReportDone(true);
      setReportOpen(false);
    } catch {
      // handled silently
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 md:px-6 py-6 animate-souk-enter">
      <button
        type="button"
        onClick={() => navigate({ page: 'explore', kind: 'products' })}
        className="inline-flex items-center gap-1.5 text-sm text-[#63451F] hover:text-[#242424] mb-5 cursor-pointer"
      >
        <ArrowRight className="w-4 h-4" />
        العودة إلى المنتجات
      </button>

      {orderSuccessId && (
        <div className="mb-6 rounded-2xl bg-emerald-50 border border-emerald-200 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="w-6 h-6 text-emerald-700 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-emerald-900">تم تأكيد طلبك بنجاح!</p>
              <p className="text-sm text-emerald-800 mt-0.5">
                رقم الطلب: <span className="font-mono">{orderSuccessId}</span> · المبلغ: {formatMad(totalMad)}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => navigate({ page: 'account', tab: 'orders' })}
            className="px-4 py-2 rounded-xl bg-emerald-700 text-white text-sm font-semibold cursor-pointer whitespace-nowrap"
          >
            متابعة طلباتي
          </button>
        </div>
      )}

      {inquiryStatus && (
        <div className="mb-5 rounded-xl bg-[#FCF3DC] border border-[#F2B52B]/40 px-4 py-3 text-sm text-[#63451F]">
          {inquiryStatus}
        </div>
      )}

      {/* Contiguous Purchase Module (PDP) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Gallery */}
        <div className="lg:col-span-7 space-y-3">
          <div className="aspect-[4/3] rounded-3xl overflow-hidden bg-white border border-[#63451F]/10">
            <SmartImage
              src={product.images[activeImg] || product.images[0]}
              alt={product.title}
              kind="product"
              className="w-full h-full object-cover"
            />
          </div>
          {product.images.length > 1 && (
            <div className="flex gap-3 overflow-x-auto no-scrollbar pb-1">
              {product.images.map((img, i) => (
                <button
                  key={`${img}-${i}`}
                  type="button"
                  onClick={() => setActiveImg(i)}
                  className={`w-20 h-20 rounded-xl overflow-hidden shrink-0 border-2 cursor-pointer transition-all ${
                    i === activeImg ? 'border-[#F2B52B]' : 'border-transparent opacity-75 hover:opacity-100'
                  }`}
                >
                  <SmartImage src={img} alt={`صورة ${i + 1}`} className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}

          <div className="bg-white rounded-3xl p-6 border border-[#63451F]/10 mt-6">
            <h2 className="text-lg font-bold text-[#242424] mb-3">وصف المنتج</h2>
            <p className="text-sm sm:text-[15px] text-[#242424]/85 leading-relaxed whitespace-pre-line">
              {product.description}
            </p>
          </div>
        </div>

        {/* Sticky Purchase Panel */}
        <div className="lg:col-span-5 lg:sticky lg:top-20 space-y-4">
          <div className="bg-white rounded-3xl p-6 border border-[#63451F]/10">
            <div className="flex items-center gap-2 text-xs text-[#63451F] mb-2">
              <span>{product.condition === 'used' ? 'مستعمل' : 'جديد'}</span>
              {categoryName && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{categoryName}</span>
                </>
              )}
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{product.viewsCount} مشاهدة</span>
            </div>

            <h1 className="text-2xl font-extrabold text-[#242424] leading-snug mb-3">
              {product.title}
            </h1>

            <div className="flex items-baseline gap-3 mb-4">
              <span className="text-3xl font-extrabold text-[#242424] tabular-nums">
                {formatMad(product.priceMad)}
              </span>
              {product.compareAtPriceMad > product.priceMad && (
                <span className="text-base text-[#63451F]/65 line-through tabular-nums">
                  {formatMad(product.compareAtPriceMad)}
                </span>
              )}
            </div>

            <p className="text-sm text-[#63451F] mb-5">
              المنطقة: <span className="font-semibold text-[#242424]">{product.area}</span>
              {' · '}
              الكمية المتوفرة:{' '}
              <span className="font-semibold text-[#242424] tabular-nums">{product.quantity}</span>
            </p>

            {/* Quantity Stepper */}
            <div className="flex items-center justify-between py-3 border-y border-[#63451F]/10 mb-5">
              <span className="text-sm font-semibold text-[#242424]">الكمية المطلوبة</span>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  className="w-9 h-9 rounded-xl bg-[#FCF3DC] hover:bg-[#F2B52B]/40 flex items-center justify-center cursor-pointer"
                  aria-label="إنقاص الكمية"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="w-8 text-center font-bold tabular-nums">{qty}</span>
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.min(Math.max(1, product.quantity), q + 1))}
                  className="w-9 h-9 rounded-xl bg-[#FCF3DC] hover:bg-[#F2B52B]/40 flex items-center justify-center cursor-pointer"
                  aria-label="زيادة الكمية"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="space-y-2.5">
              <button
                type="button"
                disabled={product.quantity <= 0}
                onClick={() => (user ? setOrderOpen(true) : openAuthModal())}
                className="w-full py-3.5 rounded-2xl bg-[#F2B52B] hover:bg-[#E9A91D] text-[#242424] font-extrabold text-base transition-colors cursor-pointer disabled:opacity-50"
              >
                {product.quantity <= 0 ? 'نفدت الكمية' : `طلب المنتج (${formatMad(totalMad)})`}
              </button>

              <div className="grid grid-cols-2 gap-2.5">
                {waHref && (
                  <a
                    href={waHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="py-2.5 rounded-xl bg-[#1D5E3A] hover:bg-[#174D2F] text-white text-sm font-semibold flex items-center justify-center gap-2"
                  >
                    <MessageCircle className="w-4 h-4" />
                    WhatsApp
                  </a>
                )}
                {telHref && (
                  <a
                    href={telHref}
                    className="py-2.5 rounded-xl bg-[#242424] hover:bg-[#3A3A3A] text-white text-sm font-semibold flex items-center justify-center gap-2"
                  >
                    <Phone className="w-4 h-4" />
                    اتصال
                  </a>
                )}
              </div>

              <div className="flex items-center gap-2 pt-1">
                {product.contactPhone && (
                  <button
                    type="button"
                    onClick={copyPhone}
                    className="flex-1 py-2.5 rounded-xl border border-[#63451F]/20 text-xs font-semibold text-[#242424] hover:bg-[#FFF8E8] flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    {copied ? <Check className="w-4 h-4 text-emerald-700" /> : <Copy className="w-4 h-4" />}
                    {copied ? 'تم نسخ الرقم' : 'نسخ رقم الهاتف'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() =>
                    onToggleFav('product', {
                      id: product.id,
                      title: product.title,
                      imageUrl: product.images[0] || '',
                      priceMad: product.priceMad,
                    })
                  }
                  className="flex-1 py-2.5 rounded-xl border border-[#63451F]/20 text-xs font-semibold text-[#242424] hover:bg-[#FFF8E8] flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Heart className={`w-4 h-4 ${fav ? 'fill-[#E53E3E] text-[#E53E3E]' : 'text-[#63451F]'}`} />
                  {fav ? 'في المفضلة' : 'حفظ للمفضلة'}
                </button>
              </div>
            </div>

            <p className="text-xs text-[#63451F]/80 mt-4 leading-relaxed">
              الدفع عند الاستلام أو الاستلام المباشر من البائع. الدفع الإلكتروني قيد التطوير لإضافته مستقبلاً.
            </p>
          </div>

          {/* Store Card & Secondary Actions */}
          <div className="bg-white rounded-2xl p-5 border border-[#63451F]/10 space-y-3">
            {product.storeId && (
              <button
                type="button"
                onClick={() => navigate({ page: 'store', id: product.storeId })}
                className="w-full flex items-center justify-between text-right hover:bg-[#FFF8E8] p-2 -m-2 rounded-xl transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <span className="w-10 h-10 rounded-xl bg-[#FCF3DC] text-[#63451F] flex items-center justify-center">
                    <StoreIcon className="w-5 h-5" />
                  </span>
                  <div>
                    <p className="text-xs text-[#63451F]">متجر البائع</p>
                    <p className="text-sm font-bold text-[#242424]">
                      {product.storeName || 'زيارة متجر البائع'}
                    </p>
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-[#63451F] rotate-180" />
              </button>
            )}

            <div className="flex items-center justify-between pt-2 border-t border-[#63451F]/10 text-xs">
              <button
                type="button"
                onClick={() => (user ? setInquiryOpen(true) : openAuthModal())}
                className="font-semibold text-[#63451F] hover:text-[#242424] cursor-pointer"
              >
                إرسال استفسار للبائع
              </button>
              <button
                type="button"
                onClick={() => (user ? setReportOpen(true) : openAuthModal())}
                className="inline-flex items-center gap-1 text-[#63451F]/70 hover:text-[#9B2C2C] cursor-pointer"
              >
                <Flag className="w-3.5 h-3.5" />
                {reportDone ? 'تم الإبلاغ' : 'إبلاغ عن إعلان'}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Reviews */}
      <ReviewSection
        targetType="product"
        targetId={product.id}
        targetTitle={product.title}
        targetOwnerId={product.ownerId}
      />

      {/* Order Confirmation Modal */}
      {orderOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md bg-white rounded-3xl p-6 shadow-xl max-h-[90vh] overflow-y-auto">
            <h2 className="text-xl font-extrabold text-[#242424] mb-1">تأكيد طلب المنتج</h2>
            <p className="text-xs text-[#63451F] mb-5">
              {product.title} · {qty} × {formatMad(product.priceMad)} ={' '}
              <span className="font-bold text-[#242424]">{formatMad(totalMad)}</span>
            </p>

            <form onSubmit={handleOrderSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-[#242424] mb-1">الاسم الكامل</label>
                <input
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full rounded-xl border border-[#63451F]/20 px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-[#242424] mb-1">رقم الهاتف</label>
                <input
                  required
                  dir="ltr"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="06XXXXXXXX"
                  className="w-full rounded-xl border border-[#63451F]/20 px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-[#242424] mb-1">الحي أو المنطقة</label>
                <select
                  value={customerArea}
                  onChange={(e) => setCustomerArea(e.target.value)}
                  className="w-full rounded-xl border border-[#63451F]/20 px-3.5 py-2.5 text-sm bg-white"
                >
                  {SIDI_ZOUINE_AREAS.map((a) => (
                    <option key={a} value={a}>{a}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-[#242424] mb-1">طريقة الاستلام والدفع</label>
                <select
                  value={deliveryMethod}
                  onChange={(e) => setDeliveryMethod(e.target.value as DeliveryMethod)}
                  className="w-full rounded-xl border border-[#63451F]/20 px-3.5 py-2.5 text-sm bg-white"
                >
                  {(Object.keys(DELIVERY_METHOD_LABELS) as DeliveryMethod[]).map((k) => (
                    <option key={k} value={k}>{DELIVERY_METHOD_LABELS[k]}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-[#242424] mb-1">ملاحظات إضافية (اختياري)</label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full rounded-xl border border-[#63451F]/20 px-3.5 py-2 text-sm"
                />
              </div>

              {orderError && <p className="text-xs text-[#9B2C2C]">{orderError}</p>}

              <div className="flex gap-2.5 pt-2">
                <button
                  type="submit"
                  disabled={orderSaving}
                  className="flex-1 py-3 rounded-xl bg-[#F2B52B] hover:bg-[#E9A91D] text-[#242424] font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
                >
                  {orderSaving && <Loader2 className="w-4 h-4 animate-spin" />}
                  تأكيد وإرسال الطلب
                </button>
                <button
                  type="button"
                  onClick={() => setOrderOpen(false)}
                  className="px-4 py-3 rounded-xl border border-[#63451F]/20 text-sm cursor-pointer"
                >
                  إلغاء
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Inquiry Modal */}
      {inquiryOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form onSubmit={handleInquirySubmit} className="w-full max-w-md bg-white rounded-3xl p-6 shadow-xl space-y-4">
            <h2 className="text-lg font-bold text-[#242424]">استفسار حول المنتج</h2>
            <textarea
              required
              rows={4}
              value={inquiryMsg}
              onChange={(e) => setInquiryMsg(e.target.value)}
              placeholder="اكتب سؤالك للبائع حول المواصفات أو التوصيل..."
              className="w-full rounded-xl border border-[#63451F]/20 p-3 text-sm"
            />
            <div className="flex gap-2.5">
              <button type="submit" className="flex-1 py-2.5 rounded-xl bg-[#242424] text-white text-sm font-bold cursor-pointer">
                إرسال
              </button>
              <button type="button" onClick={() => setInquiryOpen(false)} className="px-4 py-2.5 rounded-xl border border-[#63451F]/20 text-sm cursor-pointer">
                إلغاء
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Report Modal */}
      {reportOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form onSubmit={handleReportSubmit} className="w-full max-w-md bg-white rounded-3xl p-6 shadow-xl space-y-4">
            <h2 className="text-lg font-bold text-[#242424]">إبلاغ عن إعلان مخالف</h2>
            <select
              value={reportReason}
              onChange={(e) => setReportReason(e.target.value)}
              className="w-full rounded-xl border border-[#63451F]/20 p-2.5 text-sm bg-white"
            >
              <option>معلومات مضللة أو غير صحيحة</option>
              <option>محتوى مخالف أو غير لائق</option>
              <option>سعر وهمي أو احتيال محتمل</option>
              <option>إعلان مكرر</option>
            </select>
            <textarea
              rows={3}
              value={reportDetails}
              onChange={(e) => setReportDetails(e.target.value)}
              placeholder="تفاصيل إضافية (اختياري)"
              className="w-full rounded-xl border border-[#63451F]/20 p-3 text-sm"
            />
            <div className="flex gap-2.5">
              <button type="submit" className="flex-1 py-2.5 rounded-xl bg-[#9B2C2C] text-white text-sm font-bold cursor-pointer">
                إرسال البلاغ
              </button>
              <button type="button" onClick={() => setReportOpen(false)} className="px-4 py-2.5 rounded-xl border border-[#63451F]/20 text-sm cursor-pointer">
                إلغاء
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
