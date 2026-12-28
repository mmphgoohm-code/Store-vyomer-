import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { storage, auth } from './firebase';

const ALLOWED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_FILE_BYTES = 5 * 1024 * 1024; // 5MB

export type UploadFolder = 'listings' | 'stores' | 'avatars';

async function compressImage(file: File, maxDimension = 1400, quality = 0.82): Promise<Blob> {
  if (!ALLOWED_TYPES.has(file.type)) {
    throw new Error('نوع الملف غير مدعوم. يسمح فقط بصور JPG أو PNG أو WEBP.');
  }
  if (file.size > MAX_FILE_BYTES) {
    throw new Error('حجم الصورة يتجاوز الحد الأقصى المسموح (5 ميغابايت).');
  }

  return new Promise((resolve, reject) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      let { width, height } = img;
      if (width > maxDimension || height > maxDimension) {
        const scale = Math.min(maxDimension / width, maxDimension / height);
        width = Math.round(width * scale);
        height = Math.round(height * scale);
      }
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('تعذر معالجة الصورة في المتصفح.'));
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);
      canvas.toBlob(
        (blob) => {
          if (!blob) {
            reject(new Error('تعذر ضغط الصورة.'));
            return;
          }
          resolve(blob);
        },
        'image/webp',
        quality,
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('تعذر قراءة ملف الصورة.'));
    };
    img.src = objectUrl;
  });
}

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

  const blob = await compressImage(file, folder === 'avatars' ? 600 : 1400, 0.82);
  const safeName = `${Date.now()}_${Math.random().toString(36).slice(2, 10)}.webp`;
  const storagePath = `${folder}/${user.uid}/${safeName}`;
  const fileRef = ref(storage, storagePath);

  await uploadBytes(fileRef, blob, {
    contentType: 'image/webp',
    cacheControl: 'public,max-age=31536000',
  });

  return getDownloadURL(fileRef);
}
