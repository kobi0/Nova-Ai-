import React, { Component, ErrorInfo, ReactNode } from 'react';

interface Props {
  children?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

/**
 * ErrorBoundary component to catch rendering errors in the application.
 */
export class AppErrorBoundary extends Component<Props, State> {
  // Explicitly declare properties that should be inherited but seem missing in this environment's TS view
  public props: Props;
  public state: State;

  constructor(props: Props) {
    super(props);
    this.props = props;
    this.state = { hasError: false, error: null };
  }

  /**
   * Updates state so the next render will show the fallback UI when an error is caught.
   */
  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  /**
   * Lifecycle method to catch errors in child components.
   */
  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("Uncaught error:", error, errorInfo);
  }

  /**
   * Resets application data and reloads the page to recover from a critical error.
   */
  private handleReset = () => {
    localStorage.clear();
    window.location.reload();
  };

  public render() {
    const hasError = this.state.hasError;
    const error = this.state.error;
    const children = this.props.children;

    if (hasError) {
      // Fallback UI to be displayed when an error is caught.
      return (
        <div className="fixed inset-0 bg-slate-900 text-white flex flex-col items-center justify-center p-6 text-center z-50">
          <div className="bg-slate-800 border border-red-500/30 p-8 rounded-2xl max-w-md shadow-2xl">
            <h1 className="text-2xl font-bold text-red-400 mb-4">System Critical Error</h1>
            <p className="text-slate-300 mb-6">
              Nova encountered an unexpected issue.
            </p>
            <div className="bg-slate-900 p-4 rounded-lg mb-6 text-left overflow-auto max-h-32 border border-slate-700">
                <code className="text-xs text-red-300 font-mono">
                    {error?.message || "Unknown Error"}
                </code>
            </div>
            <div className="flex space-x-4 justify-center">
                <button
                  onClick={() => window.location.reload()}
                  className="px-6 py-2 bg-blue-600 hover:bg-blue-700 rounded-lg font-semibold transition-colors"
                >
                  Reload
                </button>
                <button
                  onClick={this.handleReset}
                  className="px-6 py-2 bg-slate-700 hover:bg-slate-600 border border-slate-500 rounded-lg font-semibold transition-colors"
                >
                  Reset Data
                </button>
            </div>
          </div>
        </div>
      );
    }

    // Return the child components or null if none were provided.
    return children || null;
  }
}