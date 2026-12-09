import React from 'react';
import {Check} from 'lucide-react';

export interface StepItem {
  value: number;
  label: string;
}

export interface StepperProps {
  value: number;
  steps: StepItem[];
  onChange?: (step: number) => void;
  className?: string;
}

export const Stepper: React.FC<StepperProps> = ({
  value,
  steps,
  onChange,
  className = '',
}) => {
  return (
    <nav aria-label="Progress" className={className}>
      <ol className="flex flex-wrap items-center gap-2 sm:gap-4">
        {steps.map((step, idx) => {
          const isComplete = step.value < value;
          const isCurrent = step.value === value;
          return (
            <li key={step.value} className="flex items-center gap-2">
              <button
                type="button"
                disabled={!onChange}
                onClick={() => onChange?.(step.value)}
                className={`min-h-[44px] inline-flex items-center gap-2 text-left rounded-[var(--radius-md)] px-2 py-1 transition-colors ${
                  onChange ? 'cursor-pointer hover:bg-[var(--surface-subtle)]' : 'cursor-default'
                }`}
                aria-current={isCurrent ? 'step' : undefined}
              >
                <span
                  className={`h-7 w-7 rounded-full inline-flex items-center justify-center text-xs font-semibold shrink-0 tabular-nums-money ${
                    isComplete
                      ? 'bg-[var(--brand-primary)] text-[var(--brand-on-primary)]'
                      : isCurrent
                      ? 'border-2 border-[var(--brand-primary)] text-[var(--brand-primary-text)] bg-[var(--brand-primary-soft)]'
                      : 'border border-[var(--surface-border-strong)] text-[var(--text-muted)] bg-[var(--surface-card)]'
                  }`}
                >
                  {isComplete ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : step.value}
                </span>
                <span
                  className={`text-sm ${
                    isCurrent
                      ? 'font-semibold text-[var(--text-primary)]'
                      : isComplete
                      ? 'font-medium text-[var(--text-secondary)]'
                      : 'text-[var(--text-muted)]'
                  }`}
                >
                  {step.label}
                </span>
              </button>
              {idx < steps.length - 1 && (
                <span
                  aria-hidden="true"
                  className="hidden sm:inline-block w-6 h-px bg-[var(--surface-border-strong)]"
                />
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
};
