import React from 'react';

export interface InputTextProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'size'> {
  id: string;
  label?: string;
  value: string;
  onChange: (value: string) => void;
  invalid?: boolean;
  errorText?: string;
  helperText?: string;
  leadingIcon?: React.ReactNode;
  trailingAction?: React.ReactNode;
  size?: 'sm' | 'md';
}

export const InputText: React.FC<InputTextProps> = ({
  id,
  label,
  value,
  onChange,
  invalid = false,
  errorText,
  helperText,
  leadingIcon,
  trailingAction,
  required = false,
  disabled = false,
  className = '',
  size = 'md',
  ...rest
}) => {
  const errorId = `${id}-error`;
  const helperId = `${id}-helper`;
  const describedBy = [
    invalid && errorText ? errorId : null,
    helperText ? helperId : null,
  ]
    .filter(Boolean)
    .join(' ') || undefined;

  const hasError = invalid || Boolean(errorText);

  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      {label && (
        <label htmlFor={id} className="text-sm font-medium text-[var(--text-primary)]">
          {label}
          {required && (
            <span className="text-[var(--status-danger-text)] ml-1" aria-hidden="true">
              *
            </span>
          )}
        </label>
      )}
      <div className="relative flex items-center">
        {leadingIcon && (
          <span
            className="absolute left-3 text-[var(--text-muted)] pointer-events-none inline-flex items-center"
            aria-hidden="true"
          >
            {leadingIcon}
          </span>
        )}
        <input
          id={id}
          value={value}
          disabled={disabled}
          required={required}
          aria-invalid={hasError || undefined}
          aria-describedby={describedBy}
          onChange={(e) => onChange(e.target.value)}
          className={`w-full ${size === 'sm' ? 'min-h-[44px] md:min-h-[38px] text-sm' : 'min-h-[44px] text-base md:text-sm'} rounded-[var(--radius-md)] bg-[var(--surface-card)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] border transition-colors duration-150 ${
            leadingIcon ? 'pl-10' : 'pl-3.5'
          } ${trailingAction ? 'pr-11' : 'pr-3.5'} ${
            hasError
              ? 'border-[var(--status-danger-text)] focus:outline-none focus:ring-2 focus:ring-[var(--status-danger-border)]'
              : 'border-[var(--surface-border-strong)] hover:border-[var(--text-muted)] focus:border-[var(--brand-primary)]'
          } disabled:bg-[var(--surface-subtle)] disabled:text-[var(--text-muted)] disabled:cursor-not-allowed`}
          {...rest}
        />
        {trailingAction && (
          <div className="absolute right-1.5 flex items-center">{trailingAction}</div>
        )}
      </div>
      {hasError && errorText && (
        <p id={errorId} role="alert" className="text-xs font-medium text-[var(--status-danger-text)]">
          {errorText}
        </p>
      )}
      {!hasError && helperText && (
        <p id={helperId} className="text-xs text-[var(--text-muted)]">
          {helperText}
        </p>
      )}
    </div>
  );
};
