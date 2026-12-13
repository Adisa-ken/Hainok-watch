import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = {
    hasError: false,
    message: '',
  };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Application ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#F7F5F0] p-6 text-[#141416]">
          <div className="w-full max-w-md rounded-2xl border border-[#141416]/15 bg-white p-6 text-center">
            <h1 className="font-display text-2xl font-semibold text-[#141416]">
              Something went wrong
            </h1>
            <p className="mt-2 text-sm text-[#4E4C46]">
              We encountered an error while loading this view. Refresh the page to recover.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 rounded-lg bg-[#141416] px-5 py-2.5 text-sm font-semibold text-[#F7F5F0] hover:bg-[#27272B] cursor-pointer"
            >
              Reload Page
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
