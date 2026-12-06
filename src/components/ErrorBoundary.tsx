import React from 'react';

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
    return {
      hasError: true,
      message: error?.message || 'An unexpected error occurred.',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#0A0A0B] text-[#F5F3EE] flex items-center justify-center p-6">
          <div className="max-w-lg w-full border border-[#C6A15B]/30 bg-[#121215] p-8">
            <p className="text-xs tracking-widest uppercase text-[#DFC48E] font-medium">
              ZevoraTech Storefront Notice
            </p>
            <h1 className="font-display text-3xl mt-2 font-semibold text-white">
              We encountered a momentary interruption
            </h1>
            <p className="mt-3 text-sm text-white/70 leading-relaxed">
              Please reload the page to restore your session and continue browsing.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-6 px-6 py-2.5 bg-[#C6A15B] text-[#0A0A0B] text-sm font-semibold hover:bg-[#DFC48E] transition-colors cursor-pointer"
            >
              Reload Storefront
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
