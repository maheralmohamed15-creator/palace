import React from 'react';
import { logger } from '../lib/logger';

interface ErrorBoundaryProps {
  children: React.ReactNode;
  variant?: 'site' | 'admin';
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  override componentDidCatch(error: Error, info: React.ErrorInfo): void {
    logger.error('React ErrorBoundary caught an error', { error, info });
  }

  private handleReload = (): void => {
    this.setState({ hasError: false });
    window.location.reload();
  };

  override render(): React.ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    const isArabic = document.documentElement.lang !== 'en';
    const isAdmin = this.props.variant === 'admin';

    return (
      <div
        className={
          isAdmin
            ? 'min-h-[60vh] flex items-center justify-center p-6 bg-[#F7F6F3] text-[#1A1A1A]'
            : 'min-h-[60vh] flex items-center justify-center p-6 bg-[#0B0B0B] text-[#F5F1E6]'
        }
      >
        <div
          className={
            isAdmin
              ? 'max-w-md w-full border border-[#E5E1D8] bg-white p-8 text-center space-y-4'
              : 'max-w-md w-full border border-white/10 bg-[#151515] p-8 text-center space-y-4'
          }
        >
          <h2 className="font-display text-2xl font-bold">
            {isArabic ? 'حدث خطأ غير متوقع' : 'Something went wrong'}
          </h2>
          <p className={isAdmin ? 'text-sm text-[#656058]' : 'text-sm text-[#A8A39A]'}>
            {isArabic
              ? 'نعتذر عن هذا الخلل المؤقت. يمكنك إعادة تحميل الصفحة للمتابعة.'
              : 'We apologize for the interruption. Please reload the page to continue.'}
          </p>
          <button
            type="button"
            onClick={this.handleReload}
            className="inline-flex items-center justify-center px-5 py-2.5 text-sm font-medium bg-[#C9A24B] text-[#0B0B0B] hover:bg-[#DDB864] transition-colors cursor-pointer"
          >
            {isArabic ? 'إعادة التحميل' : 'Reload Page'}
          </button>
        </div>
      </div>
    );
  }
}
