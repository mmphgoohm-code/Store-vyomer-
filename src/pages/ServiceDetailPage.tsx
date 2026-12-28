import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Phone,
  MessageCircle,
  Copy,
  Check,
  Heart,
  Clock,
  MapPin,
  User,
  Flag,
} from 'lucide-react';
import { getServiceById, incrementListingViews, createInquiry, createReport } from '../lib/db';
import { formatMad, normalizeTelLink, normalizeWhatsappLink, translateFirebaseError } from '../lib/validation';
import { useAuth } from '../hooks/useAuth';
import { SmartImage } from '../components/SmartImage';
import { ReviewSection } from '../components/ReviewSection';
import type { RouteState, Service } from '../types/market';

interface ServiceDetailPageProps {
  serviceId: string;
  categoryName?: string;
  isFavorite: (type: string, id: string) => boolean;
  onToggleFav: (type: 'service', item: { id: string; title: string; imageUrl: string; priceMad: number }) => void;
  navigate: (next: RouteState) => void;
}

export const ServiceDetailPage: React.FC<ServiceDetailPageProps> = ({
  serviceId,
  categoryName,
  isFavorite,
  onToggleFav,
  navigate,
}) => {
  const { user, profile, openAuthModal } = useAuth();
  const [service, setService] = useState<Service | null>(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const [inquiryOpen, setInquiryOpen] = useState(false);
  const [inquiryMsg, setInquiryMsg] = useState('');
  const [inquiryStatus, setInquiryStatus] = useState('');
  const [reportDone, setReportDone] = useState(false);

  useEffect(() => {
    setLoading(true);
    getServiceById(serviceId)
      .then((s) => {
        setService(s);
        if (s && s.status === 'published') {
          void incrementListingViews('services', s.id);
        }
      })
      .catch(() => setService(null))
      .finally(() => setLoading(false));
  }, [serviceId]);

  if (loading) {
    return <div className="max-w-7xl mx-auto px-4 py-16 text-center text-[#63451F]">جاري تحميل الخدمة...</div>;
  }

  if (!service) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16 text-center">
        <h1 className="text-xl font-bold text-[#242424] mb-3">الخدمة غير موجودة</h1>
        <button
          type="button"
          onClick={() => navigate({ page: 'explore', kind: 'services' })}
          className="px-5 py-2.5 rounded-xl bg-[#F2B52B] text-[#242424] font-bold text-sm cursor-pointer"
        >
          تصفح الخدمات
        </button>
      </div>
    );
  }

  const fav = isFavorite('service', service.id);
  const waHref = normalizeWhatsappLink(
    service.whatsappNumber || service.contactPhone,
    `السلام عليكم، أستفسر عن خدمة "${service.title}" على سوق سيدي الزوين`,
  );
  const telHref = normalizeTelLink(service.contactPhone);

  const copyPhone = async () => {
    if (!service.contactPhone) return;
    await navigator.clipboard.writeText(service.contactPhone).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleInquiry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      openAuthModal();
      return;
    }
    try {
      await createInquiry({
        sellerId: service.ownerId,
        senderName: profile?.fullName || user.displayName || 'مستخدم',
        senderPhone: profile?.phone || '',
        targetType: 'service',
        targetId: service.id,
        targetTitle: service.title,
        message: inquiryMsg,
      });
      setInquiryStatus('تم إرسال استفسارك إلى مقدم الخدمة.');
      setInquiryMsg('');
      setInquiryOpen(false);
    } catch (err) {
      setInquiryStatus(translateFirebaseError(err));
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 md:px-6 py-6 animate-souk-enter">
      <button
        type="button"
        onClick={() => navigate({ page: 'explore', kind: 'services' })}
        className="inline-flex items-center gap-1.5 text-sm text-[#63451F] hover:text-[#242424] mb-5 cursor-pointer"
      >
        <ArrowRight className="w-4 h-4" />
        العودة إلى الخدمات
      </button>

      {inquiryStatus && (
        <div className="mb-5 rounded-xl bg-[#FCF3DC] border border-[#F2B52B]/40 px-4 py-3 text-sm text-[#63451F]">
          {inquiryStatus}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 space-y-6">
          <div className="aspect-[4/3] rounded-3xl overflow-hidden bg-white border border-[#63451F]/10">
            <SmartImage src={service.images[0]} alt={service.title} kind="service" className="w-full h-full object-cover" />
          </div>

          <div className="bg-white rounded-3xl p-6 border border-[#63451F]/10">
            <h2 className="text-lg font-bold text-[#242424] mb-3">تفاصيل الخدمة</h2>
            <p className="text-sm sm:text-[15px] text-[#242424]/85 leading-relaxed whitespace-pre-line">
              {service.description}
            </p>
          </div>
        </div>

        <div className="lg:col-span-5 lg:sticky lg:top-20 space-y-4">
          <div className="bg-white rounded-3xl p-6 border border-[#63451F]/10">
            <div className="flex items-center gap-2 text-xs text-[#63451F] mb-2">
              <span>خدمة محلية</span>
              {categoryName && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{categoryName}</span>
                </>
              )}
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{service.viewsCount} مشاهدة</span>
            </div>

            <h1 className="text-2xl font-extrabold text-[#242424] leading-snug mb-3">
              {service.title}
            </h1>

            <div className="text-2xl font-extrabold text-[#63451F] mb-5 tabular-nums">
              {service.priceType === 'fixed' && service.priceMad > 0
                ? formatMad(service.priceMad)
                : 'السعر عند الاتفاق'}
            </div>

            <div className="space-y-2.5 text-sm text-[#63451F] py-4 border-y border-[#63451F]/10 mb-5">
              <p className="flex items-center gap-2">
                <User className="w-4 h-4 text-[#E9A91D]" />
                <span>مقدم الخدمة: <strong className="text-[#242424]">{service.providerName}</strong></span>
              </p>
              <p className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-[#E9A91D]" />
                <span>{service.area}</span>
              </p>
              {service.workingHours && (
                <p className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-[#E9A91D]" />
                  <span>{service.workingHours}</span>
                </p>
              )}
            </div>

            <div className="space-y-2.5">
              {waHref && (
                <a
                  href={waHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-3 rounded-2xl bg-[#1D5E3A] hover:bg-[#174D2F] text-white font-bold text-sm flex items-center justify-center gap-2"
                >
                  <MessageCircle className="w-4 h-4" />
                  تواصل عبر WhatsApp
                </a>
              )}
              {telHref && (
                <a
                  href={telHref}
                  className="w-full py-3 rounded-2xl bg-[#F2B52B] hover:bg-[#E9A91D] text-[#242424] font-bold text-sm flex items-center justify-center gap-2"
                >
                  <Phone className="w-4 h-4" />
                  اتصال هاتفي
                </a>
              )}
              <div className="flex gap-2">
                {service.contactPhone && (
                  <button
                    type="button"
                    onClick={copyPhone}
                    className="flex-1 py-2.5 rounded-xl border border-[#63451F]/20 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    {copied ? <Check className="w-4 h-4 text-emerald-700" /> : <Copy className="w-4 h-4" />}
                    {copied ? 'تم النسخ' : 'نسخ الرقم'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() =>
                    onToggleFav('service', {
                      id: service.id,
                      title: service.title,
                      imageUrl: service.images[0] || '',
                      priceMad: service.priceMad,
                    })
                  }
                  className="flex-1 py-2.5 rounded-xl border border-[#63451F]/20 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Heart className={`w-4 h-4 ${fav ? 'fill-[#E53E3E] text-[#E53E3E]' : 'text-[#63451F]'}`} />
                  {fav ? 'في المفضلة' : 'حفظ'}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between pt-4 mt-4 border-t border-[#63451F]/10 text-xs">
              <button
                type="button"
                onClick={() => (user ? setInquiryOpen(true) : openAuthModal())}
                className="font-semibold text-[#63451F] hover:text-[#242424] cursor-pointer"
              >
                إرسال استفسار
              </button>
              <button
                type="button"
                onClick={async () => {
                  if (!user) return openAuthModal();
                  await createReport({
                    targetType: 'service',
                    targetId: service.id,
                    targetTitle: service.title,
                    reason: 'محتوى مخالف أو غير دقيق',
                    details: '',
                  }).catch(() => {});
                  setReportDone(true);
                }}
                className="inline-flex items-center gap-1 text-[#63451F]/70 hover:text-[#9B2C2C] cursor-pointer"
              >
                <Flag className="w-3.5 h-3.5" />
                {reportDone ? 'تم الإبلاغ' : 'إبلاغ'}
              </button>
            </div>
          </div>
        </div>
      </div>

      <ReviewSection
        targetType="service"
        targetId={service.id}
        targetTitle={service.title}
        targetOwnerId={service.ownerId}
      />

      {inquiryOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form onSubmit={handleInquiry} className="w-full max-w-md bg-white rounded-3xl p-6 shadow-xl space-y-4">
            <h2 className="text-lg font-bold text-[#242424]">استفسار عن الخدمة</h2>
            <textarea
              required
              rows={4}
              value={inquiryMsg}
              onChange={(e) => setInquiryMsg(e.target.value)}
              placeholder="اكتب تفاصيل طلبك أو استفسارك..."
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
    </div>
  );
};
