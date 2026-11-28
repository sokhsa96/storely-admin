import { formatDistanceToNow } from 'date-fns'
import { ar, enUS } from 'date-fns/locale'

import type { Language } from '@/i18n/languages'

/**
 * All money, number and date formatting goes through here so both languages
 * stay consistent. Arabic uses Latin digits (`nu-latn`) for readability.
 */
const INTL_LOCALES: Record<Language, string> = {
  en: 'en-US',
  ar: 'ar-SA-u-nu-latn',
}

const DATE_FNS_LOCALES = { en: enUS, ar } as const

export const STORE_CURRENCY = 'SAR'
export const STORE_TIME_ZONE = 'Asia/Riyadh'

export function getIntlLocale(language: Language) {
  return INTL_LOCALES[language]
}

export function formatCurrency(value: number, language: Language) {
  return new Intl.NumberFormat(INTL_LOCALES[language], {
    style: 'currency',
    currency: STORE_CURRENCY,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value)
}

export function formatNumber(
  value: number,
  language: Language,
  options?: Intl.NumberFormatOptions,
) {
  return new Intl.NumberFormat(INTL_LOCALES[language], options).format(value)
}

/** e.g. "+12.5%" / "-3%". Pass a ratio (0.125 → 12.5%). */
export function formatPercentChange(ratio: number, language: Language) {
  return new Intl.NumberFormat(INTL_LOCALES[language], {
    style: 'percent',
    maximumFractionDigits: 1,
    signDisplay: 'exceptZero',
  }).format(ratio)
}

type DateInput = string | number | Date

function toDate(value: DateInput) {
  return value instanceof Date ? value : new Date(value)
}

/** "Nov 26, 2026" / "٢٦ نوفمبر ٢٠٢٦" (with Latin digits). Shown in store time. */
export function formatDate(value: DateInput, language: Language) {
  return new Intl.DateTimeFormat(INTL_LOCALES[language], {
    dateStyle: 'medium',
    timeZone: STORE_TIME_ZONE,
  }).format(toDate(value))
}

/** Date and time, e.g. "Nov 26, 2026, 3:45 PM". */
export function formatDateTime(value: DateInput, language: Language) {
  return new Intl.DateTimeFormat(INTL_LOCALES[language], {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: STORE_TIME_ZONE,
  }).format(toDate(value))
}

/** "3 hours ago" / "منذ ٣ ساعات". */
export function formatRelativeTime(value: DateInput, language: Language) {
  return formatDistanceToNow(toDate(value), {
    addSuffix: true,
    locale: DATE_FNS_LOCALES[language],
  })
}

/**
 * Calendar days (`yyyy-MM-dd`, e.g. a date filter) have no time or zone, so
 * they're formatted as UTC midnight in UTC: the day never shifts with the
 * viewer's time zone.
 */
function dayToUtcDate(day: string) {
  return new Date(`${day}T00:00:00Z`)
}

/** "Nov 26, 2026" for a `yyyy-MM-dd` day. */
export function formatDay(day: string, language: Language) {
  return new Intl.DateTimeFormat(INTL_LOCALES[language], {
    dateStyle: 'medium',
    timeZone: 'UTC',
  }).format(dayToUtcDate(day))
}

/** "Nov 26" for a `yyyy-MM-dd` day: short labels like chart axis ticks. */
export function formatDayShort(day: string, language: Language) {
  return new Intl.DateTimeFormat(INTL_LOCALES[language], {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(dayToUtcDate(day))
}

/** "Nov 1 – 26, 2026" for two `yyyy-MM-dd` days. */
export function formatDayRange(from: string, to: string, language: Language) {
  return new Intl.DateTimeFormat(INTL_LOCALES[language], {
    dateStyle: 'medium',
    timeZone: 'UTC',
  }).formatRange(dayToUtcDate(from), dayToUtcDate(to))
}

/**
 * "#10001". The same in both languages on purpose: it's an identifier people
 * read out and search for, so it stays plain digits without grouping.
 */
export function formatOrderNumber(orderNumber: number): string {
  return `#${orderNumber}`
}
