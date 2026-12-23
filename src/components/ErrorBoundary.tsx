import { Component, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error): void {
    console.error('Application error:', error.message);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-gv-bg flex items-center justify-center px-4">
          <div className="max-w-md w-full bg-white rounded-[18px] p-7 text-center shadow-[0_2px_16px_rgba(23,35,61,0.06)]">
            <h1 className="text-xl font-bold text-gv-text">Something went wrong</h1>
            <p className="text-sm text-gv-muted mt-2 leading-relaxed">
              GiftVault ran into an unexpected problem. Reload the page to continue.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 h-11 px-6 bg-gv-primary hover:bg-gv-primary-hover text-white text-sm font-semibold rounded-[11px] cursor-pointer transition-colors"
            >
              Reload GiftVault
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
