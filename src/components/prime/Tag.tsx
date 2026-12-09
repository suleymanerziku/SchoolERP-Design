import React from 'react';

export type TagSeverity = 'success' | 'info' | 'warn' | 'danger' | 'secondary' | 'contrast';

export interface TagProps {
  value: string;
  severity?: TagSeverity;
  icon?: React.ReactNode;
  rounded?: boolean;
  className?: string;
}

export const Tag: React.FC<TagProps> = ({
  value,
  severity = 'secondary',
  icon,
  rounded = false,
  className = '',
}) => {
  const severityStyles: Record<TagSeverity, string> = {
    success:
      'bg-[var(--status-success-bg)] text-[var(--status-success-text)] border border-[var(--status-success-border)]',
    info:
      'bg-[var(--status-info-bg)] text-[var(--status-info-text)] border border-[var(--status-info-border)]',
    warn:
      'bg-[var(--status-warning-bg)] text-[var(--status-warning-text)] border border-[var(--status-warning-border)]',
    danger:
      'bg-[var(--status-danger-bg)] text-[var(--status-danger-text)] border border-[var(--status-danger-border)]',
    secondary:
      'bg-[var(--surface-subtle)] text-[var(--text-secondary)] border border-[var(--surface-border)]',
    contrast:
      'bg-[var(--text-primary)] text-white border border-[var(--text-primary)]',
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 text-xs font-medium whitespace-nowrap shrink-0 ${
        rounded ? 'rounded-full' : 'rounded-[var(--radius-sm)]'
      } ${severityStyles[severity]} ${className}`}
    >
      {icon && <span className="shrink-0 inline-flex items-center" aria-hidden="true">{icon}</span>}
      <span>{value}</span>
    </span>
  );
};
