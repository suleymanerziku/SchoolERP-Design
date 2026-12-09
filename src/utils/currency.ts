import type {Locale} from '../i18n';

export function formatETB(amount: number, locale: Locale): string {
  const formattedNumber = new Intl.NumberFormat('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);

  if (locale === 'am') {
    return `${formattedNumber} ብር`;
  }
  return `ETB ${formattedNumber}`;
}
