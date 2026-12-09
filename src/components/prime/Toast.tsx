import React, {createContext, useCallback, useContext, useState} from 'react';
import {AlertCircle, AlertTriangle, CheckCircle2, Info, X} from 'lucide-react';

export type ToastSeverity = 'success' | 'info' | 'warn' | 'error';

export interface ToastMessage {
  id: string;
  severity: ToastSeverity;
  summary: string;
  detail?: string;
  life?: number;
}

interface ToastContextValue {
  add: (msg: Omit<ToastMessage, 'id'>) => void;
  clear: () => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export const ToastProvider: React.FC<{children: React.ReactNode}> = ({children}) => {
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const remove = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const add = useCallback(
    (msg: Omit<ToastMessage, 'id'>) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const life = msg.life ?? 4000;
      setToasts((prev) => [...prev.slice(-3), {...msg, id}]);
      if (life > 0) {
        window.setTimeout(() => remove(id), life);
      }
    },
    [remove],
  );

  const clear = useCallback(() => setToasts([]), []);

  const styles: Record<ToastSeverity, string> = {
    success: 'bg-[var(--surface-card)] border-[var(--status-success-border)] text-[var(--text-primary)]',
    info: 'bg-[var(--surface-card)] border-[var(--status-info-border)] text-[var(--text-primary)]',
    warn: 'bg-[var(--surface-card)] border-[var(--status-warning-border)] text-[var(--text-primary)]',
    error: 'bg-[var(--surface-card)] border-[var(--status-danger-border)] text-[var(--text-primary)]',
  };

  const icons: Record<ToastSeverity, React.ReactNode> = {
    success: <CheckCircle2 className="h-5 w-5 text-[var(--status-success-text)] shrink-0" aria-hidden="true" />,
    info: <Info className="h-5 w-5 text-[var(--status-info-text)] shrink-0" aria-hidden="true" />,
    warn: <AlertTriangle className="h-5 w-5 text-[var(--status-warning-text)] shrink-0" aria-hidden="true" />,
    error: <AlertCircle className="h-5 w-5 text-[var(--status-danger-text)] shrink-0" aria-hidden="true" />,
  };

  return (
    <ToastContext.Provider value={{add, clear}}>
      {children}
      <div
        aria-live="polite"
        aria-atomic="true"
        className="fixed bottom-20 md:bottom-5 right-3 left-3 sm:left-auto sm:w-96 z-50 flex flex-col gap-2 pointer-events-none"
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            role="status"
            className={`pointer-events-auto flex items-start gap-3 p-3.5 rounded-[var(--radius-lg)] border shadow-[var(--shadow-overlay)] ${styles[toast.severity]}`}
          >
            <span className="mt-0.5">{icons[toast.severity]}</span>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-[var(--text-primary)]">{toast.summary}</p>
              {toast.detail && (
                <p className="text-xs text-[var(--text-secondary)] mt-0.5 leading-relaxed">
                  {toast.detail}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => remove(toast.id)}
              aria-label="Dismiss notification"
              className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-[var(--radius-sm)] text-[var(--text-muted)] hover:bg-[var(--surface-subtle)] cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
};

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used within ToastProvider');
  }
  return ctx;
}
