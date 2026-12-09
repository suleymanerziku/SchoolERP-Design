import React from 'react';
import {useI18n} from '../../i18n';
import {
  EthDate,
  formatEthiopianDate,
  formatGregorianShort,
  gregorianToEthiopian,
} from '../../utils/ethiopianDate';

export interface EthDateDisplayProps {
  date: EthDate | string;
  inlineSecondary?: boolean;
  className?: string;
}

export const EthDateDisplay: React.FC<EthDateDisplayProps> = ({
  date,
  inlineSecondary = false,
  className = '',
}) => {
  const {locale} = useI18n();
  const eth: EthDate = typeof date === 'string' ? gregorianToEthiopian(date) : date;
  const ethFormatted = formatEthiopianDate(eth, locale);
  const gregFormatted = formatGregorianShort(eth);

  if (inlineSecondary) {
    return (
      <span title={gregFormatted} className={`inline-flex flex-wrap items-baseline gap-1.5 ${className}`}>
        <span className="text-[var(--text-primary)]">{ethFormatted}</span>
        <span className="text-xs text-[var(--text-muted)]">({gregFormatted})</span>
      </span>
    );
  }

  return (
    <span title={gregFormatted} className={`inline-flex flex-col ${className}`}>
      <span className="text-[var(--text-primary)]">{ethFormatted}</span>
      <span className="text-xs text-[var(--text-muted)]">{gregFormatted}</span>
    </span>
  );
};
