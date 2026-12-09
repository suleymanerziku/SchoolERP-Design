import React from 'react';
import {Lock} from 'lucide-react';
import {useI18n} from '../../i18n';
import {formatETB} from '../../utils/currency';

export interface MoneyDisplayProps {
  amount: number;
  masked?: boolean;
  align?: 'left' | 'right';
  className?: string;
}

export const MoneyDisplay: React.FC<MoneyDisplayProps> = ({
  amount,
  masked = false,
  align = 'right',
  className = '',
}) => {
  const {locale, t} = useI18n();

  if (masked) {
    return (
      <span
        title={t('states.maskedTooltip')}
        aria-label={t('states.maskedTooltip')}
        className={`inline-flex items-center gap-1 text-[var(--text-muted)] font-mono tracking-wider ${
          align === 'right' ? 'justify-end' : 'justify-start'
        } ${className}`}
      >
        <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>••••</span>
      </span>
    );
  }

  return (
    <span
      className={`tabular-nums-money whitespace-nowrap ${
        align === 'right' ? 'text-right block' : 'text-left inline-block'
      } ${className}`}
    >
      {formatETB(amount, locale)}
    </span>
  );
};
