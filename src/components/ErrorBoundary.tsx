import React from 'react';
import { ShieldAlert, RotateCcw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'An unexpected error occurred.',
    };
  }

  override render() {
    if (this.state.hasError) {
      let friendlyMsg = this.state.message;
      try {
        const parsed = JSON.parse(this.state.message) as { error?: string; operationType?: string };
        if (parsed?.error) {
          friendlyMsg = `Database sync notice (${parsed.operationType || 'operation'}): ${parsed.error}`;
        }
      } catch {
        // Keep raw message
      }

      return (
        <div className="flex min-h-screen items-center justify-center bg-[#07080C] p-6 text-[#F6F4EF]">
          <div className="gloss-panel max-w-md rounded-2xl border border-[#E5BE7D]/40 p-6 text-center">
            <ShieldAlert className="mx-auto h-9 w-9 text-[#E5BE7D]" />
            <h2 className="mt-3 font-display text-xl font-bold">Something Interrupted the Page</h2>
            <p className="mt-2 text-xs leading-relaxed text-[#9CA3AF]">{friendlyMsg}</p>
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, message: '' });
                window.location.reload();
              }}
              className="gloss-gold-btn mt-5 inline-flex min-h-[44px] items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-semibold"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reload Experience
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
