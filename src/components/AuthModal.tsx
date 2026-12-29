import React, { useState } from 'react';
import { X, Loader2, Mail } from 'lucide-react';
import {
  signInWithGoogle,
  signInWithEmail,
  registerWithEmail,
  resetUserPassword,
} from '../lib/firebase';
import { translateFirebaseError } from '../lib/validation';
import { useAuth } from '../hooks/useAuth';

export const AuthModal: React.FC = () => {
  const { authModalOpen, closeAuthModal, refreshUserData } = useAuth();
  const [mode, setMode] = useState<'login' | 'register' | 'reset'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [googleError, setGoogleError] = useState('');
  const [success, setSuccess] = useState('');

  if (!authModalOpen) return null;

  const handleGoogle = async () => {
    setError('');
    setGoogleError('');
    setSuccess('');
    setLoading(true);
    try {
      const result = await signInWithGoogle();
      if (result) {
        await refreshUserData();
        closeAuthModal();
      }
    } catch (err) {
      setGoogleError(translateFirebaseError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);
    try {
      if (mode === 'login') {
        await signInWithEmail(email.trim(), password);
        await refreshUserData();
        closeAuthModal();
      } else if (mode === 'register') {
        await registerWithEmail(email.trim(), password, fullName);
        await refreshUserData();
        closeAuthModal();
      } else {
        await resetUserPassword(email.trim());
        setSuccess('تم إرسال رابط استعادة كلمة المرور إلى بريدك الإلكتروني.');
      }
    } catch (err) {
      setError(translateFirebaseError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="w-full max-w-md bg-white rounded-3xl p-6 sm:p-8 shadow-xl border border-[#63451F]/10 relative animate-souk-enter">
        <button
          type="button"
          onClick={closeAuthModal}
          aria-label="إغلاق"
          className="absolute top-4 left-4 p-2 rounded-xl text-[#63451F] hover:bg-[#FFF8E8] cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <h2 id="auth-modal-title" className="text-2xl font-extrabold text-[#242424] mb-1">
          {mode === 'login' ? 'تسجيل الدخول' : mode === 'register' ? 'إنشاء حساب جديد' : 'استعادة كلمة المرور'}
        </h2>
        <p className="text-sm text-[#63451F] mb-6">
          انضم إلى سوق سيدي الزوين للبيع والشراء وإدارة متجرك.
        </p>

        <button
          type="button"
          onClick={handleGoogle}
          disabled={loading}
          className="w-full py-3 px-4 rounded-xl bg-[#242424] hover:bg-[#363636] text-white font-semibold text-sm flex items-center justify-center gap-2.5 transition-colors cursor-pointer disabled:opacity-60 mb-5"
        >
          {loading ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <span className="w-5 h-5 rounded-full bg-white text-[#242424] text-xs font-extrabold flex items-center justify-center">
              G
            </span>
          )}
          المتابعة بحساب Google
        </button>

        {googleError && (
          <div className="mb-4 rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs text-[#9B2C2C] leading-relaxed break-words">
            {googleError}
          </div>
        )}

        <div className="relative flex items-center justify-center mb-5">
          <div className="w-full border-t border-[#63451F]/12" />
          <span className="bg-white px-3 text-xs text-[#63451F]/70 absolute">
            أو عبر البريد الإلكتروني
          </span>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'register' && (
            <div>
              <label className="block text-sm font-medium text-[#242424] mb-1.5">الاسم الكامل</label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="مثال: محمد الإدريسي"
                className="w-full rounded-xl border border-[#63451F]/20 bg-[#FFF8E8]/50 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#F2B52B]"
              />
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-[#242424] mb-1.5">البريد الإلكتروني</label>
            <input
              type="email"
              required
              dir="ltr"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              className="w-full rounded-xl border border-[#63451F]/20 bg-[#FFF8E8]/50 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#F2B52B]"
            />
          </div>

          {mode !== 'reset' && (
            <div>
              <label className="block text-sm font-medium text-[#242424] mb-1.5">كلمة المرور</label>
              <input
                type="password"
                required
                minLength={6}
                dir="ltr"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-[#63451F]/20 bg-[#FFF8E8]/50 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#F2B52B]"
              />
            </div>
          )}

          {error && (
            <div className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs text-[#9B2C2C] leading-relaxed">
              {error}
            </div>
          )}
          {success && (
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 text-xs text-emerald-800">
              {success}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl bg-[#F2B52B] hover:bg-[#E9A91D] text-[#242424] font-bold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Mail className="w-4 h-4" />}
            {mode === 'login' ? 'دخول' : mode === 'register' ? 'إنشاء الحساب' : 'إرسال رابط الاستعادة'}
          </button>
        </form>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-2 text-xs text-[#63451F]">
          {mode === 'login' ? (
            <>
              <button type="button" onClick={() => setMode('register')} className="hover:text-[#242424] font-semibold cursor-pointer">
                ليس لديك حساب؟ أنشئ حساباً
              </button>
              <button type="button" onClick={() => setMode('reset')} className="hover:text-[#242424] cursor-pointer">
                نسيت كلمة المرور؟
              </button>
            </>
          ) : (
            <button type="button" onClick={() => setMode('login')} className="hover:text-[#242424] font-semibold cursor-pointer">
              العودة إلى تسجيل الدخول
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
