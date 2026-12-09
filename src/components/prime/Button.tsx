import React from 'react';
import {Loader2} from 'lucide-react';

export type ButtonSeverity = 'primary' | 'secondary' | 'success' | 'warn' | 'danger' | 'contrast';
export type ButtonVariant = 'solid' | 'outlined' | 'text';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  label?: string;
  icon?: React.ReactNode;
  iconPos?: 'left' | 'right';
  severity?: ButtonSeverity;
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  fluid?: boolean;
}

export const Button: React.FC<ButtonProps> = ({
  label,
  icon,
  iconPos = 'left',
  severity = 'primary',
  variant = 'solid',
  size = 'md',
  loading = false,
  disabled = false,
  fluid = false,
  type = 'button',
  className = '',
  children,
  ...rest
}) => {
  const isDisabled = disabled || loading;

  const sizeClasses: Record<ButtonSize, string> = {
    sm: 'min-h-[44px] md:min-h-[38px] px-3 py-1.5 text-xs gap-1.5',
    md: 'min-h-[44px] px-4 py-2 text-sm gap-2',
    lg: 'min-h-[48px] px-5 py-2.5 text-base gap-2.5',
  };

  const getStyleClasses = (): string => {
    if (variant === 'outlined') {
      switch (severity) {
        case 'danger':
          return 'border border-[var(--status-danger-border)] text-[var(--status-danger-text)] bg-[var(--surface-card)] hover:bg-[var(--status-danger-bg)]';
        case 'secondary':
          return 'border border-[var(--surface-border-strong)] text-[var(--text-primary)] bg-[var(--surface-card)] hover:bg-[var(--surface-subtle)]';
        case 'warn':
          return 'border border-[var(--status-warning-border)] text-[var(--status-warning-text)] bg-[var(--surface-card)] hover:bg-[var(--status-warning-bg)]';
        default:
          return 'border border-[var(--brand-primary)] text-[var(--brand-primary-text)] bg-[var(--surface-card)] hover:bg-[var(--brand-primary-soft)]';
      }
    }

    if (variant === 'text') {
      switch (severity) {
        case 'danger':
          return 'text-[var(--status-danger-text)] hover:bg-[var(--status-danger-bg)]';
        case 'secondary':
          return 'text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)]';
        default:
          return 'text-[var(--brand-primary-text)] hover:bg-[var(--brand-primary-soft)]';
      }
    }

    switch (severity) {
      case 'secondary':
        return 'bg-[var(--surface-subtle)] text-[var(--text-primary)] border border-[var(--surface-border)] hover:bg-[var(--surface-border)]';
      case 'success':
        return 'bg-[var(--status-success-text)] text-white hover:opacity-95';
      case 'warn':
        return 'bg-[var(--status-warning-text)] text-white hover:opacity-95';
      case 'danger':
        return 'bg-[var(--status-danger-text)] text-white hover:opacity-95';
      case 'contrast':
        return 'bg-[var(--text-primary)] text-white hover:opacity-90';
      case 'primary':
      default:
        return 'bg-[var(--brand-primary)] text-[var(--brand-on-primary)] hover:bg-[var(--brand-primary-hover)] active:bg-[var(--brand-primary-active)]';
    }
  };

  const content = children ?? (
    <>
      {loading ? (
        <Loader2 className="h-4 w-4 animate-spin shrink-0" aria-hidden="true" />
      ) : (
        icon && iconPos === 'left' && <span className="shrink-0 inline-flex items-center">{icon}</span>
      )}
      {label && <span className="whitespace-nowrap">{label}</span>}
      {!loading && icon && iconPos === 'right' && (
        <span className="shrink-0 inline-flex items-center">{icon}</span>
      )}
    </>
  );

  return (
    <button
      type={type}
      disabled={isDisabled}
      className={`inline-flex items-center justify-center font-medium rounded-[var(--radius-md)] transition-colors duration-150 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${sizeClasses[size]} ${getStyleClasses()} ${fluid ? 'w-full' : ''} ${className}`}
      {...rest}
    >
      {content}
    </button>
  );
};
