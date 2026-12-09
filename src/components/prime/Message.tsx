import React from 'react';
import {AlertCircle, AlertTriangle, CheckCircle2, Info, X} from 'lucide-react';

export type MessageSeverity = 'success' | 'info' | 'warn' | 'danger' | 'secondary';

export interface MessageProps {
  severity?: MessageSeverity;
  icon?: React.ReactNode;
  closable?: boolean;
  onClose?: () => void;
  children: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}

export const Message: React.FC<MessageProps> = ({
  severity = 'info',
  icon,
  closable = false,
  onClose,
  children,
  action,
  className = '',
}) => {
  const styles: Record<MessageSeverity, string> = {
    success: 'bg-[var(--status-success-bg)] border-[var(--status-success-border)] text-[var(--status-success-text)]',
    info: 'bg-[var(--status-info-bg)] border-[var(--status-info-border)] text-[var(--status-info-text)]',
    warn: 'bg-[var(--status-warning-bg)] border-[var(--status-warning-border)] text-[var(--status-warning-text)]',
    danger: 'bg-[var(--status-danger-bg)] border-[var(--status-danger-border)] text-[var(--status-danger-text)]',
    secondary: 'bg-[var(--surface-subtle)] border-[var(--surface-border)] text-[var(--text-primary)]',
  };

  const defaultIcon: Record<MessageSeverity, React.ReactNode> = {
    success: <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />,
    info: <Info className="h-4 w-4 shrink-0" aria-hidden="true" />,
    warn: <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />,
    danger: <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />,
    secondary: <Info className="h-4 w-4 shrink-0" aria-hidden="true" />,
  };

  return (
    <div
      role={severity === 'danger' || severity === 'warn' ? 'alert' : 'status'}
      className={`flex items-start sm:items-center justify-between gap-3 px-4 py-3 border rounded-[var(--radius-md)] text-sm ${styles[severity]} ${className}`}
    >
      <div className="flex items-start sm:items-center gap-2.5 min-w-0">
        <span className="mt-0.5 sm:mt-0 shrink-0">{icon ?? defaultIcon[severity]}</span>
        <div className="min-w-0 leading-relaxed">{children}</div>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        {action}
        {closable && onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close message"
            className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-[var(--radius-sm)] hover:bg-black/5 cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  );
};
