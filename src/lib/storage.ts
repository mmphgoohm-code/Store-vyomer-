import { auth } from './firebase';

const ALLOWED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_FILE_BYTES = 5 * 1024 * 1024; // 5MB

// Target <= 95,000 chars (~71KB binary) for listing/store photos so up to 6 photos
// stay comfortably below Firestore's 1MB document limit when using the zero-config fallback.
const DEFAULT_FALLBACK_MAX_CHARS = 95_000;
const AVATAR_FALLBACK_MAX_CHARS = 70_000;
export const HARD_MAX_DATA_URL_CHARS = 140_000;

export type UploadFolder = 'listings' | 'stores' | 'avatars';

export type ActiveUploadProvider = 'cloudinary' | 'imgbb' | 'compressed_inline';

function getCloudinaryConfig(): { cloudName: string; uploadPreset: string } | null {
  const cloudName = String(import.meta.env.VITE_CLOUDINARY_CLOUD_NAME || '').trim();
  const uploadPreset = String(import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET || '').trim();
  if (cloudName && uploadPreset) {
    return { cloudName, uploadPreset };
  }
  return null;
}

function getImgBbApiKey(): string | null {
  const key = String(import.meta.env.VITE_IMGBB_API_KEY || '').trim();
  return key || null;
}

export function getActiveUploadProvider(): ActiveUploadProvider {
  if (getCloudinaryConfig()) return 'cloudinary';
  if (getImgBbApiKey()) return 'imgbb';
  return 'compressed_inline';
}

function validateFile(file: File): void {
  if (!ALLOWED_TYPES.has(file.type)) {
    throw new Error('نوع الملف غير مدعوم. يسمح فقط بصور JPG أو PNG أو WEBP.');
  }
  if (file.size > MAX_FILE_BYTES) {
    throw new Error('حجم الصورة يتجاوز الحد الأقصى المسموح (5 ميغابايت).');
  }
}

function loadImageElement(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('تعذر قراءة ملف الصورة.'));
    };
    img.src = objectUrl;
  });
}

function drawScaled(img: HTMLImageElement, maxDimension: number): HTMLCanvasElement {
  let { width, height } = img;
  if (width > maxDimension || height > maxDimension) {
    const scale = Math.min(maxDimension / width, maxDimension / height);
    width = Math.max(1, Math.round(width * scale));
    height = Math.max(1, Math.round(height * scale));
  }
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('تعذر معالجة الصورة في المتصفح.');
  }
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, width, height);
  return canvas;
}

function canvasToBlob(canvas: HTMLCanvasElement, mimeType: string, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error('تعذر ضغط الصورة.'));
          return;
        }
        resolve(blob);
      },
      mimeType,
      quality,
    );
  });
}

function canvasToSafeDataUrl(canvas: HTMLCanvasElement, quality: number): string {
  const webp = canvas.toDataURL('image/webp', quality);
  if (webp.startsWith('data:image/webp;base64,')) {
    return webp;
  }
  // Fallback for browsers without WebP canvas encoding (older Safari).
  return canvas.toDataURL('image/jpeg', quality);
}

async function compressToBlob(file: File, maxDimension = 1400, quality = 0.82): Promise<Blob> {
  const img = await loadImageElement(file);
  const canvas = drawScaled(img, maxDimension);
  try {
    const blob = await canvasToBlob(canvas, 'image/webp', quality);
    if (blob.type === 'image/webp') return blob;
    return canvasToBlob(canvas, 'image/jpeg', quality);
  } catch {
    return canvasToBlob(canvas, 'image/jpeg', quality);
  }
}

async function compressToCompactDataUrl(file: File, folder: UploadFolder): Promise<string> {
  const img = await loadImageElement(file);
  const targetMaxChars = folder === 'avatars' ? AVATAR_FALLBACK_MAX_CHARS : DEFAULT_FALLBACK_MAX_CHARS;
  const dimensions = folder === 'avatars' ? [360, 280, 220] : [720, 600, 480, 380, 300];
  const qualities = [0.78, 0.68, 0.58, 0.48, 0.38];

  let smallest = '';
  for (const maxDim of dimensions) {
    const canvas = drawScaled(img, maxDim);
    for (const quality of qualities) {
      const dataUrl = canvasToSafeDataUrl(canvas, quality);
      if (!smallest || dataUrl.length < smallest.length) {
        smallest = dataUrl;
      }
      if (dataUrl.length <= targetMaxChars) {
        return dataUrl;
      }
    }
  }

  if (smallest && smallest.length <= HARD_MAX_DATA_URL_CHARS) {
    return smallest;
  }

  throw new Error('حجم الصورة كبير جداً بعد الضغط. يرجى اختيار صورة أصغر أو استخدام رابط صورة HTTPS.');
}

async function uploadToCloudinary(
  blob: Blob,
  folder: UploadFolder,
  cloudName: string,
  uploadPreset: string,
): Promise<string> {
  const ext = blob.type === 'image/jpeg' ? 'jpg' : 'webp';
  const formData = new FormData();
  formData.append('file', blob, `photo_${Date.now()}.${ext}`);
  formData.append('upload_preset', uploadPreset);
  formData.append('folder', `sidi-zouine/${folder}`);

  const response = await fetch(`https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/upload`, {
    method: 'POST',
    body: formData,
  });

  if (!response.ok) {
    throw new Error('cloudinary_upload_failed');
  }

  const data = (await response.json()) as { secure_url?: unknown };
  const secureUrl = typeof data.secure_url === 'string' ? data.secure_url.trim() : '';
  if (!secureUrl.startsWith('https://')) {
    throw new Error('cloudinary_invalid_url');
  }
  return secureUrl;
}

function blobToBase64Payload(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = result.indexOf(',');
      if (commaIdx === -1) {
        reject(new Error('imgbb_invalid_base64'));
        return;
      }
      resolve(result.slice(commaIdx + 1));
    };
    reader.onerror = () => reject(new Error('imgbb_read_failed'));
    reader.readAsDataURL(blob);
  });
}

async function uploadToImgBb(blob: Blob, apiKey: string): Promise<string> {
  const base64Payload = await blobToBase64Payload(blob);
  const formData = new FormData();
  formData.append('image', base64Payload);

  const response = await fetch(`https://api.imgbb.com/1/upload?key=${encodeURIComponent(apiKey)}`, {
    method: 'POST',
    body: formData,
  });

  if (!response.ok) {
    throw new Error('imgbb_upload_failed');
  }

  const data = (await response.json()) as { data?: { url?: unknown } };
  const url = typeof data.data?.url === 'string' ? data.data.url.trim() : '';
  if (!url.startsWith('https://')) {
    throw new Error('imgbb_invalid_url');
  }
  return url;
}

/**
 * 3-tier 100% free image uploader (zero credit card required):
 * 1) Cloudinary Unsigned Upload (when VITE_CLOUDINARY_CLOUD_NAME + VITE_CLOUDINARY_UPLOAD_PRESET are set)
 * 2) ImgBB Free API (when VITE_IMGBB_API_KEY is set)
 * 3) Zero-config client-side adaptive WebP compression stored safely as a compact data URL
 */
export async function uploadImageToStorage(
  file: File,
  folder: UploadFolder,
): Promise<string> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('يرجى تسجيل الدخول أولاً لرفع الصور.');
  }
  if (!user.emailVerified) {
    throw new Error('يرجى تأكيد البريد الإلكتروني أولاً قبل رفع الصور.');
  }

  validateFile(file);

  const cloudinary = getCloudinaryConfig();
  if (cloudinary) {
    try {
      const blob = await compressToBlob(file, folder === 'avatars' ? 600 : 1400, 0.82);
      return await uploadToCloudinary(blob, folder, cloudinary.cloudName, cloudinary.uploadPreset);
    } catch {
      // Fall through cleanly to the next free option so user uploads never break.
    }
  }

  const imgBbKey = getImgBbApiKey();
  if (imgBbKey) {
    try {
      const blob = await compressToBlob(file, folder === 'avatars' ? 600 : 1400, 0.82);
      return await uploadToImgBb(blob, imgBbKey);
    } catch {
      // Fall through cleanly to zero-config compressed WebP fallback.
    }
  }

  return compressToCompactDataUrl(file, folder);
}
