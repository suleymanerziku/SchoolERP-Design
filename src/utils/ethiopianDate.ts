export interface EthDate {
  year: number;
  month: number; // 1..13 (13 = Pagume)
  day: number;   // 1..30 (or 1..5 / 1..6 for Pagume)
}

export const ETH_MONTHS_EN = [
  'Meskerem',
  'Tikimt',
  'Hidar',
  'Tahsas',
  'Tir',
  'Yekatit',
  'Megabit',
  'Miazia',
  'Ginbot',
  'Sene',
  'Hamle',
  'Nehase',
  'Pagume',
];

export const ETH_MONTHS_AM = [
  'መስከረም',
  'ጥቅምት',
  'ኅዳር',
  'ታኅሣሥ',
  'ጥር',
  'የካቲት',
  'መጋቢት',
  'ሚያዝያ',
  'ግንቦት',
  'ሰኔ',
  'ሐምሌ',
  'ነሐሴ',
  'ጳጉሜን',
];

const GREGORIAN_MONTHS_SHORT = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

// Ethiopian leap year happens when (year + 1) % 4 === 0 (i.e. year % 4 === 3)
export function isEthiopianLeapYear(ethYear: number): boolean {
  return (ethYear + 1) % 4 === 0;
}

export function getEthiopianMonthDays(ethYear: number, ethMonth: number): number {
  if (ethMonth === 13) {
    return isEthiopianLeapYear(ethYear) ? 6 : 5;
  }
  return 30;
}

// Julian Day Number (JDN) epoch for Ethiopian calendar: JD 1724220.5 -> integer JDN 1724221 (Aug 29, 8 CE Julian)
const ETH_EPOCH = 1723856;

export function gregorianToJdn(year: number, month: number, day: number): number {
  const a = Math.floor((14 - month) / 12);
  const y = year + 4800 - a;
  const m = month + 12 * a - 3;
  return (
    day +
    Math.floor((153 * m + 2) / 5) +
    365 * y +
    Math.floor(y / 4) -
    Math.floor(y / 100) +
    Math.floor(y / 400) -
    32045
  );
}

export function jdnToGregorian(jdn: number): {year: number; month: number; day: number} {
  const a = jdn + 32044;
  const b = Math.floor((4 * a + 3) / 146097);
  const c = a - Math.floor((146097 * b) / 4);
  const d = Math.floor((4 * c + 3) / 1461);
  const e = c - Math.floor((1461 * d) / 4);
  const m = Math.floor((5 * e + 2) / 153);

  const day = e - Math.floor((153 * m + 2) / 5) + 1;
  const month = m + 3 - 12 * Math.floor(m / 10);
  const year = 100 * b + d - 4800 + Math.floor(m / 10);

  return {year, month, day};
}

export function ethiopianToJdn(eth: EthDate): number {
  return (
    ETH_EPOCH +
    365 +
    365 * (eth.year - 1) +
    Math.floor(eth.year / 4) +
    30 * eth.month +
    eth.day -
    31
  );
}

export function jdnToEthiopian(jdn: number): EthDate {
  const r = (jdn - ETH_EPOCH) % 1461;
  const n = (r % 365) + 365 * Math.floor(r / 1460);
  const year =
    4 * Math.floor((jdn - ETH_EPOCH) / 1461) +
    Math.floor(r / 365) -
    Math.floor(r / 1460);
  const month = Math.floor(n / 30) + 1;
  const day = (n % 30) + 1;
  return {year, month, day};
}

export function gregorianToEthiopian(isoOrDate: string | Date): EthDate {
  const d = typeof isoOrDate === 'string' ? new Date(isoOrDate + 'T12:00:00Z') : isoOrDate;
  const jdn = gregorianToJdn(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate());
  return jdnToEthiopian(jdn);
}

export function ethiopianToGregorian(eth: EthDate): {year: number; month: number; day: number; iso: string} {
  const jdn = ethiopianToJdn(eth);
  const g = jdnToGregorian(jdn);
  const mm = String(g.month).padStart(2, '0');
  const dd = String(g.day).padStart(2, '0');
  return {...g, iso: `${g.year}-${mm}-${dd}`};
}

export function formatEthiopianDate(eth: EthDate, locale: 'en' | 'am'): string {
  const monthNames = locale === 'am' ? ETH_MONTHS_AM : ETH_MONTHS_EN;
  const monthName = monthNames[eth.month - 1] ?? monthNames[0];
  return `${monthName} ${eth.day}, ${eth.year}`;
}

export function formatGregorianShort(eth: EthDate): string {
  const g = ethiopianToGregorian(eth);
  const mon = GREGORIAN_MONTHS_SHORT[g.month - 1] ?? '';
  return `${g.day} ${mon} ${g.year}`;
}
