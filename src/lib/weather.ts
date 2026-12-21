// WMO weather codes and time helpers, shared by all weather components.

export interface WmoCode {
  emoji: string
}

export const wmoCodes: Record<number, WmoCode> = {
  0:  { emoji: '☀️' },
  1:  { emoji: '🌤️' },
  2:  { emoji: '⛅' },
  3:  { emoji: '☁️' },
  45: { emoji: '🌫️' },
  48: { emoji: '🌫️' },
  51: { emoji: '🌦️' },
  53: { emoji: '🌦️' },
  55: { emoji: '🌦️' },
  56: { emoji: '🌧️' },
  57: { emoji: '🌧️' },
  61: { emoji: '🌧️' },
  63: { emoji: '🌧️' },
  65: { emoji: '🌧️' },
  66: { emoji: '🌧️' },
  67: { emoji: '🌧️' },
  71: { emoji: '❄️' },
  73: { emoji: '❄️' },
  75: { emoji: '❄️' },
  77: { emoji: '❄️' },
  80: { emoji: '🌧️' },
  81: { emoji: '🌧️' },
  82: { emoji: '🌧️' },
  85: { emoji: '❄️' },
  86: { emoji: '❄️' },
  95: { emoji: '⛈️' },
  96: { emoji: '⛈️' },
  99: { emoji: '⛈️' },
}

export const UNKNOWN_EMOJI = '🌤️'

export function getWeatherEmoji(code: number): string {
  return wmoCodes[code]?.emoji || UNKNOWN_EMOJI
}

export const DEFAULT_BG = 'var(--weather-bg-default)'

// background token and text theme for a weather code (gradients live in styles/index.css)
export function getWeatherLookup(code: number): { bg: string; theme: 'light' | 'dark' } {
  if (code === 0) return { bg: 'var(--weather-bg-clear)', theme: 'light' }
  if (code === 1) return { bg: 'var(--weather-bg-mainly-clear)', theme: 'light' }
  if (code === 2) return { bg: 'var(--weather-bg-partly-cloudy)', theme: 'dark' }
  if (code === 3) return { bg: 'var(--weather-bg-overcast)', theme: 'dark' }
  if (code >= 45 && code <= 48) return { bg: 'var(--weather-bg-fog)', theme: 'dark' }
  if ((code >= 51 && code <= 57) || (code >= 61 && code <= 67) || (code >= 80 && code <= 82))
    return { bg: 'var(--weather-bg-rain)', theme: 'dark' }
  if ((code >= 71 && code <= 77) || code === 85 || code === 86)
    return { bg: 'var(--weather-bg-snow)', theme: 'light' }
  if (code >= 95 && code <= 99)
    return { bg: 'var(--weather-bg-thunder)', theme: 'dark' }
  return { bg: DEFAULT_BG, theme: 'dark' }
}

// "14:05" from an ISO time string
export function formatTime(timeStr?: string | null): string {
  if (!timeStr) return '--:--'
  const d = new Date(timeStr)
  return `${d.getHours().toString().padStart(2, '0')}:${d.getMinutes().toString().padStart(2, '0')}`
}

// "2026-06-01" as a local date, so the day does not shift with the time zone
export function parseDay(timeStr: string): Date {
  const [y, m, d] = timeStr.split('-')
  return new Date(+y, +m - 1, +d)
}

// "14:00" for hour labels
export function formatHour(timeStr: string): string {
  const d = new Date(timeStr)
  return `${d.getHours().toString().padStart(2, '0')}:00`
}

// rain amount in mm (or inches when the unit is 'inch') with a readable unit,
// shared by the nowcast and the daily detail view.
// drizzle is often 0.03 mm, which is 0.001 inch, so small amounts get more
// decimals; larger amounts keep the short format
export const MM_PER_INCH = 25.4

// `label` is the localized name of the unit; it defaults to the API unit name
export function formatRain(mm: number, unit: string, label: string = unit): string {
  const value = unit === 'inch' ? mm / MM_PER_INCH : mm
  const decimals = unit === 'inch'
    ? (value < 0.01 ? 3 : 2)
    : (value < 0.1 ? 2 : 1)
  return `${value.toFixed(decimals)} ${label}`
}

// The square root curve lifts small amounts, so drizzle is easy to see.
// The top of the scale is clamped: a light shower is not scaled down to nothing,
// and a downpour is not scaled up to fill the whole card.
export const RAIN_BAR_MAX_MM = 3 // one 15 minute slot: very heavy rain
export const RAIN_BAR_MIN_MAX_MM = 1 // a slot with only light rain still fills the card
const RAIN_BAR_DRY_HEIGHT = 3 // no rain: a thin line
export const RAIN_BAR_WET_HEIGHT = 9 // any rain: tall enough to see

// height in percent of the bar track, from the amount in mm and the largest amount
// of the same set of slots
export function rainBarHeight(mm: number, maxMm: number): number {
  if (!(mm > 0)) return RAIN_BAR_DRY_HEIGHT
  const max = Math.min(RAIN_BAR_MAX_MM, Math.max(RAIN_BAR_MIN_MAX_MM, maxMm || 0))
  const share = Math.min(1, mm / max)
  return Math.max(RAIN_BAR_WET_HEIGHT, Math.round(Math.sqrt(share) * 100))
}
