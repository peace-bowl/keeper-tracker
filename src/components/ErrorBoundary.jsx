import React from 'react';
import { AlertTriangle, RotateCcw, RefreshCw } from 'lucide-react';

export class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null, errorInfo: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    this.setState({ errorInfo });
    console.error('ErrorBoundary caught an error:', error, errorInfo);
  }

  handleResetData = () => {
    try {
      localStorage.removeItem('coc_7e_gm_dashboard_state_v1');
      localStorage.removeItem('coc_7e_investigator_state_v1');
      localStorage.removeItem('coc_7e_selected_role');
      localStorage.removeItem('coc_7e_selected_game_system');
    } catch (err) {
      console.error('Failed to clear localStorage', err);
    }
    window.location.reload();
  };

  handleReload = () => {
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center p-4 bg-[#141816] text-[#EBE6DB] font-sans">
          <div className="max-w-xl w-full bg-[#1C2320] border-2 border-[#E65A2B] rounded-sm p-6 shadow-retro-orange space-y-5">
            <div className="flex items-start gap-3 border-b-2 border-[#2D3732] pb-4">
              <AlertTriangle className="w-7 h-7 shrink-0 text-[#E65A2B] mt-0.5" />
              <div>
                <span className="stamp-badge text-[10px] border-[#E65A2B] text-[#E65A2B] mb-2">
                  Dossier Fault
                </span>
                <h1 className="text-lg font-bold font-display uppercase tracking-wider text-[#F4EFE3]">
                  View Interrupted
                </h1>
                <p className="text-xs font-typewriter text-[#A8B2AC] mt-1">
                  An unexpected error interrupted this dossier view. Your saved campaign data is intact.
                </p>
              </div>
            </div>

            <div className="bg-[#141816] border-2 border-[#2D3732] rounded-sm p-3 text-xs font-typewriter text-[#E65A2B] space-y-2">
              <p className="font-bold break-words">{this.state.error?.toString()}</p>
              {this.state.errorInfo?.componentStack && (
                <details className="text-[#A8B2AC]">
                  <summary className="cursor-pointer font-display uppercase tracking-wider text-[11px] font-bold text-[#A8B2AC] hover:text-[#EBE6DB] select-none py-1">
                    Technical Stack Trace
                  </summary>
                  <pre className="mt-2 text-[11px] text-[#A8B2AC] whitespace-pre-wrap overflow-auto max-h-40 border-t border-[#2D3732] pt-2">
                    {this.state.errorInfo.componentStack}
                  </pre>
                </details>
              )}
            </div>

            <div className="flex flex-col sm:flex-row gap-3 pt-1">
              <button
                type="button"
                onClick={this.handleReload}
                className="flex-1 min-h-[44px] inline-flex items-center justify-center px-4 py-2.5 rounded-sm text-xs font-display uppercase font-bold tracking-wider bg-[#252E2A] hover:bg-[#2F3A35] text-[#EBE6DB] border-2 border-[#090C0A] btn-retro transition-colors"
              >
                <RefreshCw className="w-4 h-4 mr-2" />
                Reload Application
              </button>

              <button
                type="button"
                onClick={this.handleResetData}
                className="flex-1 min-h-[44px] inline-flex items-center justify-center px-4 py-2.5 rounded-sm text-xs font-display uppercase font-bold tracking-wider bg-[#E65A2B]/20 hover:bg-[#E65A2B]/30 text-[#F4EFE3] border-2 border-[#E65A2B] btn-retro transition-colors"
              >
                <RotateCcw className="w-4 h-4 mr-2" />
                Reset Campaign Data &amp; Reload
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
