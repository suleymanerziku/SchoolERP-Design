import React from 'react';
import {Calendar} from 'lucide-react';
import {Select} from './Select';
import {useI18n} from '../../i18n';
import {
  EthDate,
  formatGregorianShort,
  getEthiopianMonthDays,
} from '../../utils/ethiopianDate';

export interface DatePickerProps {
  id: string;
  label?: string;
  value: EthDate;
  onChange: (next: EthDate) => void;
  minYear?: number;
  maxYear?: number;
  disabled?: boolean;
  invalid?: boolean;
  errorText?: string;
}

export const DatePicker: React.FC<DatePickerProps> = ({
  id,
  label,
  value,
  onChange,
  minYear = 2005,
  maxYear = 2025,
  disabled = false,
  invalid = false,
  errorText,
}) => {
  const {t, tArray} = useI18n();
  const monthNames = tArray('calendar.months');
  const maxDays = getEthiopianMonthDays(value.year, value.month);

  const dayOptions = Array.from({length: maxDays}, (_, idx) => ({
    label: String(idx + 1),
    value: idx + 1,
  }));

  const monthOptions = monthNames.map((name, idx) => ({
    label: `${idx + 1}. ${name}`,
    value: idx + 1,
  }));

  const yearOptions = Array.from({length: maxYear - minYear + 1}, (_, idx) => {
    const yr = minYear + idx;
    return {label: String(yr), value: yr};
  });

  const handleYearChange = (year: number) => {
    const nextMax = getEthiopianMonthDays(year, value.month);
    onChange({year, month: value.month, day: Math.min(value.day, nextMax)});
  };

  const handleMonthChange = (month: number) => {
    const nextMax = getEthiopianMonthDays(value.year, month);
    onChange({year: value.year, month, day: Math.min(value.day, nextMax)});
  };

  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <span className="text-sm font-medium text-[var(--text-primary)] inline-flex items-center gap-1.5">
          <Calendar className="h-4 w-4 text-[var(--text-muted)]" aria-hidden="true" />
          <span>{label}</span>
        </span>
      )}
      <div className="grid grid-cols-12 gap-2">
        <div className="col-span-3">
          <Select<number>
            id={`${id}-day`}
            ariaLabel={t('calendar.day')}
            value={value.day}
            options={dayOptions}
            disabled={disabled}
            invalid={invalid}
            onChange={(day) => onChange({...value, day})}
          />
        </div>
        <div className="col-span-5">
          <Select<number>
            id={`${id}-month`}
            ariaLabel={t('calendar.month')}
            value={value.month}
            options={monthOptions}
            disabled={disabled}
            invalid={invalid}
            onChange={handleMonthChange}
          />
        </div>
        <div className="col-span-4">
          <Select<number>
            id={`${id}-year`}
            ariaLabel={t('calendar.year')}
            value={value.year}
            options={yearOptions}
            disabled={disabled}
            invalid={invalid}
            onChange={handleYearChange}
          />
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
        <span>
          {t('common.gregorianEquivalent')}: {formatGregorianShort(value)}
        </span>
        {value.month === 13 && (
          <span>
            Pagume: {maxDays} days
          </span>
        )}
      </div>
      {errorText && (
        <p role="alert" className="text-xs font-medium text-[var(--status-danger-text)]">
          {errorText}
        </p>
      )}
    </div>
  );
};
