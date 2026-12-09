import React, {useEffect} from 'react';
import {X} from 'lucide-react';

export interface DialogProps {
  visible: boolean;
  onHide: () => void;
  header?: React.ReactNode;
  footer?: React.ReactNode;
  children: React.ReactNode;
  maxWidthClass?: string;
}

export const Dialog: React.FC<DialogProps> = ({
  visible,
  onHide,
  header,
  footer,
  children,
  maxWidthClass = 'max-w-lg',
}) => {
  useEffect(() => {
    if (!visible) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onHide();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [visible, onHide]);

  if (!visible) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/45"
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) onHide();
      }}
    >
      <div
        className={`w-full ${maxWidthClass} bg-[var(--surface-card)] border border-[var(--surface-border)] rounded-[var(--radius-lg)] shadow-[var(--shadow-overlay)] flex flex-col max-h-[90vh]`}
      >
        <div className="flex items-center justify-between gap-3 px-4 py-3 md:px-5 border-b border-[var(--surface-border)]">
          <h2 className="text-base md:text-lg font-semibold text-[var(--text-primary)] leading-snug">
            {header}
          </h2>
          <button
            type="button"
            onClick={onHide}
            aria-label="Close dialog"
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-[var(--radius-md)] text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] cursor-pointer"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
        <div className="p-4 md:p-5 overflow-y-auto text-sm text-[var(--text-secondary)] leading-relaxed">
          {children}
        </div>
        {footer && (
          <div className="flex flex-wrap items-center justify-end gap-2 px-4 py-3 md:px-5 border-t border-[var(--surface-border)] bg-[var(--surface-subtle)]/40 rounded-b-[var(--radius-lg)]">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
};
