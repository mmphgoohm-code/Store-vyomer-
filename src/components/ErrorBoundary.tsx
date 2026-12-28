import React from 'react';
import { RefreshCw } from 'lucide-react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message };
  }

  componentDidCatch(error: Error) {
    console.error('UI ErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#FFF8E8] flex items-center justify-center p-6" dir="rtl">
          <div className="max-w-md w-full bg-white rounded-3xl p-8 text-center border border-[#63451F]/10 shadow-sm">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-[#F2B52B]/20 flex items-center justify-center text-[#63451F] mb-5">
              <RefreshCw className="w-6 h-6" />
            </div>
            <h1 className="text-xl font-bold text-[#242424] mb-2">عذراً، حدث خطأ غير متوقع</h1>
            <p className="text-sm text-[#63451F] mb-6 leading-relaxed">
              نعمل على عرض الصفحة بشكل سليم. يمكنك إعادة تحميل التطبيق للمتابعة.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-6 py-3 rounded-xl bg-[#F2B52B] hover:bg-[#E9A91D] text-[#242424] font-semibold text-sm transition-colors cursor-pointer"
            >
              إعادة تحميل الصفحة
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
