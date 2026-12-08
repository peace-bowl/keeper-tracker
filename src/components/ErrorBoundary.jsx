import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null, errorInfo: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('[Campaign Desk ErrorBoundary]', error, errorInfo);
    this.setState({ errorInfo });
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] flex items-center justify-center p-6">
          <div className="w-full max-w-lg bg-[var(--bg-surface)] border border-[var(--border-strong)] rounded-xl p-6 space-y-4">
            <div className="flex items-center gap-2.5 text-[var(--status-danger)]">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              <h1 className="font-editorial text-xl font-semibold text-[var(--text-primary)]">
                Something went wrong
              </h1>
            </div>

            <p className="text-[14px] text-[var(--text-muted)]">
              {this.state.error?.message || 'An unexpected error interrupted this screen.'}
            </p>

            {this.state.errorInfo?.componentStack && (
              <details className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 text-[12px] text-[var(--text-muted)]">
                <summary className="cursor-pointer font-medium text-[var(--text-primary)]">
                  Technical details
                </summary>
                <pre className="mt-2 whitespace-pre-wrap overflow-x-auto">
                  {this.state.errorInfo.componentStack}
                </pre>
              </details>
            )}

            <button
              type="button"
              onClick={() => window.location.reload()}
              className="min-h-[40px] px-4 py-2 rounded-lg bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-fg)] text-[14px] font-medium inline-flex items-center gap-2 cursor-pointer transition-surface"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Reload app</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
