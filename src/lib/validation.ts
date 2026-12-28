import { z } from 'zod';

export const safeUrlSchema = z
  .string()
  .max(1000)
  .refine(
    (val) => val === '' || val.startsWith('https://') || val.startsWith('/src/assets/'),
    'يجب أن يبدأ رابط الصورة بـ https://',
  );

export const storeSchema = z.object({
  name: z.string().trim().min(2, 'اسم المتجر قصير جداً').max(100, 'اسم المتجر طويل جداً'),
  description: z.string().trim().max(1500, 'الوصف يتجاوز الحد المسموح'),
  coverUrl: safeUrlSchema,
  logoUrl: safeUrlSchema,
  ownerName: z.string().trim().min(1, 'يرجى إدخال اسم صاحب المتجر').max(100),
  contactPhone: z.string().trim().max(30),
  whatsappNumber: z.string().trim().max(30),
  area: z.string().trim().min(1, 'يرجى اختيار المنطقة').max(100),
});

export const productSchema = z.object({
  title: z.string().trim().min(2, 'اسم المنتج قصير جداً').max(140, 'اسم المنتج طويل جداً'),
  description: z.string().trim().min(5, 'يرجى إضافة وصف تفصيلي للمنتج').max(3000),
  priceMad: z.number().finite().min(0, 'السعر غير صالح').max(100000000),
  compareAtPriceMad: z.number().finite().min(0).max(100000000),
  images: z.array(safeUrlSchema).max(6, 'الحد الأقصى 6 صور'),
  categoryId: z.string().trim().min(1, 'يرجى اختيار التصنيف').max(128),
  condition: z.enum(['new', 'used']),
  quantity: z.number().int().min(0).max(1000000),
  area: z.string().trim().min(1, 'يرجى تحديد المنطقة').max(100),
  contactPhone: z.string().trim().max(30),
  whatsappNumber: z.string().trim().max(30),
});

export const serviceSchema = z.object({
  title: z.string().trim().min(2, 'اسم الخدمة قصير جداً').max(140),
  description: z.string().trim().min(5, 'يرجى شرح الخدمة بوضوح').max(3000),
  priceType: z.enum(['fixed', 'negotiable']),
  priceMad: z.number().finite().min(0).max(100000000),
  images: z.array(safeUrlSchema).max(6, 'الحد الأقصى 6 صور'),
  categoryId: z.string().trim().min(1, 'يرجى اختيار التصنيف').max(128),
  providerName: z.string().trim().min(1, 'يرجى إدخال اسم مقدم الخدمة').max(100),
  contactPhone: z.string().trim().max(30),
  whatsappNumber: z.string().trim().max(30),
  area: z.string().trim().min(1, 'يرجى تحديد المنطقة').max(100),
  workingHours: z.string().trim().max(120),
});

export const orderSchema = z.object({
  quantity: z.number().int().min(1, 'الكمية يجب أن تكون 1 على الأقل').max(1000),
  customerName: z.string().trim().min(2, 'يرجى إدخال الاسم الكامل').max(120),
  customerPhone: z.string().trim().min(6, 'يرجى إدخال رقم هاتف صحيح').max(30),
  customerArea: z.string().trim().min(2, 'يرجى تحديد الحي أو المنطقة').max(120),
  deliveryMethod: z.enum(['cod', 'pickup', 'whatsapp']),
  notes: z.string().trim().max(800),
});

export const categorySchema = z.object({
  nameAr: z.string().trim().min(1, 'يرجى إدخال الاسم بالعربية').max(80),
  nameEn: z.string().trim().max(80),
  slug: z
    .string()
    .trim()
    .min(1)
    .max(80)
    .regex(/^[a-z0-9-]+$/, 'المعرف يجب أن يحتوي على حروف إنجليزية صغيرة وأرقام وشرطة فقط'),
  icon: z.string().trim().max(40),
  sortOrder: z.number().int().min(0).max(1000),
});

export function formatMad(amount: number): string {
  const rounded = Number.isFinite(amount) ? Math.round(amount) : 0;
  return `${rounded.toLocaleString('fr-MA')} د.م.`;
}

export function normalizeWhatsappLink(phone: string, text?: string): string | null {
  const digits = phone.replace(/[^\d]/g, '');
  if (!digits || digits.length < 8) return null;
  let international = digits;
  if (digits.startsWith('0')) {
    international = `212${digits.slice(1)}`;
  } else if (digits.startsWith('00')) {
    international = digits.slice(2);
  }
  const query = text ? `?text=${encodeURIComponent(text)}` : '';
  return `https://wa.me/${international}${query}`;
}

export function normalizeTelLink(phone: string): string | null {
  const cleaned = phone.replace(/[^\d+]/g, '');
  if (!cleaned || cleaned.length < 6) return null;
  return `tel:${cleaned}`;
}

export function sanitizeImageSrc(url: string | undefined | null): string {
  if (!url) return '';
  if (url.startsWith('https://') || url.startsWith('/src/assets/')) {
    return url;
  }
  return '';
}

export function translateFirebaseError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes('Quota exceeded')) {
    return 'تم تجاوز حصة القراءة أو الكتابة اليومية المجانية. يرجى المحاولة لاحقاً.';
  }
  if (raw.includes('auth/popup-closed-by-user')) {
    return 'تم إغلاق نافذة تسجيل الدخول قبل إتمام العملية.';
  }
  if (raw.includes('auth/operation-not-allowed')) {
    return 'طريقة تسجيل الدخول بالبريد الإلكتروني غير مفعّلة حالياً في إعدادات Firebase. يمكنك الدخول مباشرة باستخدام حساب Google أو تفعيل Email/Password من لوحة Firebase.';
  }
  if (raw.includes('auth/invalid-credential') || raw.includes('auth/wrong-password') || raw.includes('auth/user-not-found')) {
    return 'البريد الإلكتروني أو كلمة المرور غير صحيحة.';
  }
  if (raw.includes('auth/email-already-in-use')) {
    return 'هذا البريد الإلكتروني مسجل مسبقاً. يرجى تسجيل الدخول.';
  }
  if (raw.includes('auth/weak-password')) {
    return 'كلمة المرور ضعيفة، يجب أن تحتوي على 6 أحرف على الأقل.';
  }
  if (raw.includes('auth/invalid-email')) {
    return 'صيغة البريد الإلكتروني غير صحيحة.';
  }
  if (raw.includes('auth/network-request-failed')) {
    return 'تعذر الاتصال بالإنترنت، يرجى التحقق من الشبكة والمحاولة مجدداً.';
  }
  if (raw.includes('storage/unauthorized') || raw.includes('storage/')) {
    return 'تعذر رفع الصورة إلى التخزين السحابي. يرجى التأكد من تفعيل Firebase Storage وصلاحياته أو استخدام رابط صورة HTTPS.';
  }
  if (raw.includes('Missing or insufficient permissions')) {
    return 'ليست لديك الصلاحية الكافية لتنفيذ هذا الإجراء.';
  }
  return 'حدث خطأ غير متوقع، يرجى المحاولة مرة أخرى.';
}
