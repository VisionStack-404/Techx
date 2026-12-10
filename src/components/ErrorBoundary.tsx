import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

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
      message: error?.message || 'An unexpected rendering error occurred.',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-tp-bg text-tp-text flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-tp-card border border-tp-border rounded-xl p-6 space-y-4">
            <div className="flex items-center gap-3 text-tp-danger">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              <h1 className="text-lg font-semibold">Unable to render this view</h1>
            </div>
            <p className="text-sm text-tp-text-secondary leading-relaxed">
              TechPulse encountered an error while loading this section. Your saved local data remains intact.
            </p>
            <button
              type="button"
              onClick={() => this.setState({ hasError: false, message: '' })}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-tp-accent text-white text-sm font-medium hover:opacity-90 transition-opacity"
            >
              <RotateCcw className="w-4 h-4" />
              Reload view
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
