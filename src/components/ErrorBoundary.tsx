import React from 'react';
import { RotateCcw } from 'lucide-react';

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
      message: error?.message || 'Une erreur inattendue est survenue.',
    };
  }

  override render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-pink-50/40 dark:bg-slate-950 p-4">
          <div className="max-w-md w-full bg-white dark:bg-slate-900 border-2 border-pink-200 dark:border-slate-700 rounded-3xl p-6 space-y-4 text-center">
            <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-100">
              Oups, petit souci technique
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              Passale a rencontré une interruption lors du chargement ou de la
              synchronisation.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-bold rounded-2xl bg-gradient-to-r from-pink-600 to-sky-600 text-white cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Recharger Passale</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
