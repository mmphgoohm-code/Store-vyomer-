import React, { useState, useRef } from 'react';
import { UploadCloud, X, Link as LinkIcon, Loader2 } from 'lucide-react';
import { uploadImageToStorage, type UploadFolder } from '../lib/storage';
import { sanitizeImageSrc, translateFirebaseError } from '../lib/validation';
import { SmartImage } from './SmartImage';

interface ImageUploaderProps {
  images: string[];
  onChange: (next: string[]) => void;
  folder: UploadFolder;
  maxImages?: number;
  label?: string;
}

export const ImageUploader: React.FC<ImageUploaderProps> = ({
  images,
  onChange,
  folder,
  maxImages = 6,
  label = 'الصور',
}) => {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [urlInput, setUrlInput] = useState('');
  const [showUrlField, setShowUrlField] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    setError('');
    setUploading(true);
    try {
      const remaining = maxImages - images.length;
      const toUpload = files.slice(0, remaining);
      const uploaded: string[] = [];
      for (const file of toUpload) {
        const url = await uploadImageToStorage(file, folder);
        uploaded.push(url);
      }
      onChange([...images, ...uploaded]);
    } catch (err) {
      setError(translateFirebaseError(err));
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const handleAddUrl = () => {
    const trimmed = urlInput.trim();
    if (!trimmed.startsWith('https://') || trimmed.length > 2000) {
      setError('يرجى إدخال رابط صورة صحيح يبدأ بـ https://');
      return;
    }
    const safe = sanitizeImageSrc(trimmed);
    if (!safe) {
      setError('يرجى إدخال رابط صورة صحيح يبدأ بـ https://');
      return;
    }
    if (images.length >= maxImages) return;
    onChange([...images, safe]);
    setUrlInput('');
    setShowUrlField(false);
    setError('');
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <label className="text-sm font-semibold text-[#242424] min-w-0">
          {label}{' '}
          <span className="text-xs font-normal text-[#63451F]">
            ({images.length}/{maxImages})
          </span>
        </label>
        <button
          type="button"
          onClick={() => setShowUrlField((v) => !v)}
          className="text-xs font-medium text-[#63451F] hover:text-[#242424] inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <LinkIcon className="w-3.5 h-3.5 shrink-0" />
          <span>إضافة رابط صورة</span>
        </button>
      </div>

      {showUrlField && (
        <div className="flex gap-2">
          <input
            type="url"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            placeholder="https://example.com/photo.jpg"
            dir="ltr"
            className="flex-1 rounded-xl border border-[#63451F]/20 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#F2B52B]"
          />
          <button
            type="button"
            onClick={handleAddUrl}
            className="px-4 py-2 rounded-xl bg-[#242424] text-white text-sm font-medium shrink-0 cursor-pointer"
          >
            إضافة
          </button>
        </div>
      )}

      <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
        {images.map((url, idx) => (
          <div
            key={`${idx}-${url.length}-${url.slice(0, 36)}`}
            className="relative aspect-square rounded-xl overflow-hidden bg-[#FCF3DC] border border-[#63451F]/10"
          >
            <SmartImage src={url} alt={`صورة ${idx + 1}`} className="w-full h-full object-cover" />
            <button
              type="button"
              onClick={() => onChange(images.filter((_, i) => i !== idx))}
              aria-label="حذف الصورة"
              className="absolute top-1.5 left-1.5 w-7 h-7 rounded-full bg-[#242424]/80 text-white flex items-center justify-center hover:bg-red-600 transition-colors cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}

        {images.length < maxImages && (
          <button
            type="button"
            disabled={uploading}
            onClick={() => fileRef.current?.click()}
            className="aspect-square rounded-xl border-2 border-dashed border-[#63451F]/25 bg-[#FFF8E8]/60 hover:bg-[#FCF3DC] hover:border-[#F2B52B] flex flex-col items-center justify-center gap-1.5 text-[#63451F] transition-colors cursor-pointer disabled:opacity-60"
          >
            {uploading ? (
              <Loader2 className="w-6 h-6 animate-spin text-[#E9A91D]" />
            ) : (
              <UploadCloud className="w-6 h-6" />
            )}
            <span className="text-[11px] font-medium px-2 text-center">
              {uploading ? 'جاري الضغط والرفع...' : 'رفع صورة'}
            </span>
          </button>
        )}
      </div>

      <input
        ref={fileRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple={maxImages > 1}
        className="hidden"
        onChange={handleFiles}
      />

      <p className="text-xs text-[#63451F]/75">
        يتم ضغط الصور تلقائياً بصيغة WebP لتعمل بسرعة ومجاناً (JPG، PNG، WEBP · حتى 5 ميغابايت للصورة).
      </p>

      {error && (
        <div className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs text-[#9B2C2C]">
          {error}
        </div>
      )}
    </div>
  );
};
