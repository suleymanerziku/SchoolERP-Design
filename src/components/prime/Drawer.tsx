import React, {useEffect} from 'react';
import {X} from 'lucide-react';

export interface DrawerProps {
  visible: boolean;
  onHide: () => void;
  header?: React.ReactNode;
  position?: 'left' | 'right' | 'bottom';
  children: React.ReactNode;
  footer?: React.ReactNode;
  closeLabel?: string;
}

export const Drawer: React.FC<DrawerProps> = ({
  visible,
  onHide,
  header,
  position = 'right',
  children,
  footer,
  closeLabel = 'Close',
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

  const positionClasses = {
    left: 'inset-y-0 left-0 w-[85vw] max-w-xs border-r rounded-r-[var(--radius-lg)]',
    right: 'inset-y-0 right-0 w-[92vw] max-w-md border-l rounded-l-[var(--radius-lg)]',
    bottom: 'inset-x-0 bottom-0 max-h-[82vh] border-t rounded-t-[var(--radius-xl)]',
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/45"
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) onHide();
      }}
    >
      <div
        className={`fixed ${positionClasses[position]} bg-[var(--surface-card)] border-[var(--surface-border)] shadow-[var(--shadow-overlay)] flex flex-col`}
      >
        <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-[var(--surface-border)]">
          <h2 className="text-base font-semibold text-[var(--text-primary)] truncate">
            {header}
          </h2>
          <button
            type="button"
            onClick={onHide}
            aria-label={closeLabel}
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-[var(--radius-md)] text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] cursor-pointer shrink-0"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-4">{children}</div>
        {footer && (
          <div className="px-4 py-3 border-t border-[var(--surface-border)] bg-[var(--surface-subtle)]/40">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
};
