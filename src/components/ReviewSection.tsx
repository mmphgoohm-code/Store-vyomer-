import React, { useEffect, useState, useCallback } from 'react';
import { Star, Trash2, Loader2 } from 'lucide-react';
import { listReviewsForTarget, submitReview, deleteReview } from '../lib/db';
import { translateFirebaseError } from '../lib/validation';
import { useAuth } from '../hooks/useAuth';
import type { Review, TargetType } from '../types/market';

interface ReviewSectionProps {
  targetType: TargetType;
  targetId: string;
  targetTitle: string;
  targetOwnerId?: string;
}

export const ReviewSection: React.FC<ReviewSectionProps> = ({
  targetType,
  targetId,
  targetTitle,
  targetOwnerId,
}) => {
  const { user, profile, isAdmin, openAuthModal } = useAuth();
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const list = await listReviewsForTarget(targetType, targetId);
      setReviews(list);
      if (user) {
        const mine = list.find((r) => r.userId === user.uid);
        if (mine) {
          setRating(mine.rating);
          setComment(mine.comment);
        }
      }
    } catch {
      // silent fallback to empty list
    } finally {
      setLoading(false);
    }
  }, [targetType, targetId, user]);

  useEffect(() => {
    void load();
  }, [load]);

  const avg = reviews.length
    ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
    : 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      openAuthModal();
      return;
    }
    setSaving(true);
    setErr('');
    setMsg('');
    try {
      await submitReview({
        targetType,
        targetId,
        targetOwnerId,
        targetTitle,
        rating,
        comment,
        authorName: profile?.fullName || user.displayName || 'مستخدم',
      });
      setMsg('تم حفظ تقييمك بنجاح.');
      await load();
    } catch (error) {
      setErr(translateFirebaseError(error));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteReview(id);
      await load();
    } catch (error) {
      setErr(translateFirebaseError(error));
    }
  };

  return (
    <section className="mt-10 pt-8 border-t border-[#63451F]/12">
      <div className="flex flex-wrap items-baseline justify-between gap-3 mb-6">
        <h2 className="text-xl font-bold text-[#242424]">التقييمات والتعليقات</h2>
        {reviews.length > 0 && (
          <div className="flex items-center gap-1.5 text-sm text-[#63451F] tabular-nums">
            <Star className="w-4 h-4 fill-[#F2B52B] text-[#E9A91D]" />
            <span className="font-bold text-[#242424]">{avg.toFixed(1)}</span>
            <span>·</span>
            <span>{reviews.length} تقييم</span>
          </div>
        )}
      </div>

      <form onSubmit={handleSubmit} className="bg-white rounded-2xl p-5 border border-[#63451F]/10 mb-6">
        <p className="text-sm font-semibold text-[#242424] mb-3">
          {user && reviews.some((r) => r.userId === user.uid)
            ? 'تحديث تقييمك السابق (لا يُسمح بتكرار التقييم)'
            : 'أضف تقييمك'}
        </p>

        <div className="flex items-center gap-1.5 mb-3">
          {[1, 2, 3, 4, 5].map((num) => (
            <button
              key={num}
              type="button"
              onClick={() => setRating(num)}
              className="p-1 cursor-pointer"
              aria-label={`${num} نجوم`}
            >
              <Star
                className={`w-6 h-6 transition-colors ${
                  num <= rating ? 'fill-[#F2B52B] text-[#E9A91D]' : 'text-[#63451F]/30'
                }`}
              />
            </button>
          ))}
        </div>

        <textarea
          rows={3}
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder="شارك تجربتك مع البائع أو جودة المنتج/الخدمة..."
          maxLength={1000}
          className="w-full rounded-xl border border-[#63451F]/20 bg-[#FFF8E8]/40 p-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#F2B52B] mb-3"
        />

        {err && <p className="text-xs text-[#9B2C2C] mb-2">{err}</p>}
        {msg && <p className="text-xs text-emerald-700 mb-2">{msg}</p>}

        <button
          type="submit"
          disabled={saving}
          className="px-5 py-2.5 rounded-xl bg-[#242424] hover:bg-[#3A3A3A] text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
        >
          {saving && <Loader2 className="w-4 h-4 animate-spin" />}
          {user ? 'نشر التقييم' : 'سجل الدخول للتقييم'}
        </button>
      </form>

      {loading ? (
        <div className="py-6 text-center text-sm text-[#63451F]">جاري تحميل التقييمات...</div>
      ) : reviews.length === 0 ? (
        <p className="text-sm text-[#63451F]/75 py-4">لا توجد تقييمات بعد. كن أول من يشارك تجربته.</p>
      ) : (
        <div className="divide-y divide-[#63451F]/10 bg-white rounded-2xl border border-[#63451F]/10">
          {reviews.map((rev) => (
            <div key={rev.id} className="p-4 sm:p-5 flex items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="font-bold text-sm text-[#242424]">{rev.authorName}</span>
                  <span className="text-xs text-[#E9A91D] flex items-center gap-0.5 tabular-nums">
                    <Star className="w-3.5 h-3.5 fill-[#F2B52B]" />
                    {rev.rating}/5
                  </span>
                </div>
                {rev.comment && (
                  <p className="text-sm text-[#63451F] leading-relaxed">{rev.comment}</p>
                )}
              </div>
              {(isAdmin || user?.uid === rev.userId) && (
                <button
                  type="button"
                  onClick={() => handleDelete(rev.id)}
                  aria-label="حذف التقييم"
                  className="p-2 text-[#63451F]/60 hover:text-[#9B2C2C] cursor-pointer shrink-0"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
};
