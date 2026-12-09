import React from 'react';
import {ChevronDown} from 'lucide-react';

export interface SelectOption<T = string> {
  label: string;
  value: T;
  disabled?: boolean;
}

export interface SelectProps<T extends string | number = string> {
  id: string;
  label?: string;
  value: T | '';
  options: SelectOption<T>[];
  placeholder?: string;
  invalid?: boolean;
  errorText?: string;
  helperText?: string;
  disabled?: boolean;
  required?: boolean;
  onChange: (value: T) => void;
  className?: string;
  size?: 'sm' | 'md';
  ariaLabel?: string;
}

export function Select<T extends string | number = string>({
  id,
  label,
  value,
  options,
  placeholder,
  invalid = false,
  errorText,
  helperText,
  disabled = false,
  required = false,
  onChange,
  className = '',
  size = 'md',
  ariaLabel,
}: SelectProps<T>) {
  const errorId = `${id}-error`;
  const helperId = `${id}-helper`;
  const hasError = invalid || Boolean(errorText);
  const describedBy = [
    hasError && errorText ? errorId : null,
    helperText ? helperId : null,
  ]
    .filter(Boolean)
    .join(' ') || undefined;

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
      <div className="relative">
        <select
          id={id}
          aria-label={!label ? ariaLabel : undefined}
          value={String(value)}
          disabled={disabled}
          required={required}
          aria-invalid={hasError || undefined}
          aria-describedby={describedBy}
          onChange={(e) => {
            const matched = options.find((opt) => String(opt.value) === e.target.value);
            if (matched) {
              onChange(matched.value);
            }
          }}
          className={`appearance-none w-full ${
            size === 'sm' ? 'min-h-[44px] md:min-h-[38px] text-sm' : 'min-h-[44px] text-base md:text-sm'
          } rounded-[var(--radius-md)] bg-[var(--surface-card)] text-[var(--text-primary)] pl-3.5 pr-9 border transition-colors duration-150 cursor-pointer ${
            hasError
              ? 'border-[var(--status-danger-text)]'
              : 'border-[var(--surface-border-strong)] hover:border-[var(--text-muted)] focus:border-[var(--brand-primary)]'
          } disabled:bg-[var(--surface-subtle)] disabled:text-[var(--text-muted)] disabled:cursor-not-allowed`}
        >
          {placeholder && (
            <option value="" disabled>
              {placeholder}
            </option>
          )}
          {options.map((opt) => (
            <option key={String(opt.value)} value={String(opt.value)} disabled={opt.disabled}>
              {opt.label}
            </option>
          ))}
        </select>
        <ChevronDown
          className="h-4 w-4 text-[var(--text-muted)] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
          aria-hidden="true"
        />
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
}
