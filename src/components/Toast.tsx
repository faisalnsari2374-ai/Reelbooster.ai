import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import type { ToastMessage } from '../types/reelboost';

interface ToastStackProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

export function ToastStack({ toasts, onDismiss }: ToastStackProps) {
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-20 right-4 left-4 sm:left-auto sm:w-96 lg:bottom-6 z-50 flex flex-col gap-2 pointer-events-none"
    >
      {toasts.map((toast) => {
        const icon =
          toast.variant === 'success' ? (
            <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
          ) : toast.variant === 'error' ? (
            <AlertCircle className="h-4 w-4 text-rose-400 shrink-0" />
          ) : (
            <Info className="h-4 w-4 text-blue-400 shrink-0" />
          );

        const borderClass =
          toast.variant === 'success'
            ? 'border-emerald-500/25'
            : toast.variant === 'error'
            ? 'border-rose-500/30'
            : 'border-white/10';

        return (
          <div
            key={toast.id}
            className={`pointer-events-auto animate-enter flex items-center gap-3 rounded-2xl border ${borderClass} bg-[#101524]/95 px-4 py-3 text-sm text-slate-100 shadow-2xl shadow-black/50 backdrop-blur-md`}
          >
            {icon}
            <p className="flex-1 leading-snug">{toast.text}</p>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              className="rounded-lg p-1 text-slate-400 hover:bg-white/5 hover:text-white transition-colors"
              aria-label="Dismiss notification"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
