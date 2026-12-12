// WMO weather codes and time helpers, shared by all weather components.

export interface WmoCode {
  emoji: string
  label: string
}

export const wmoCodes: Record<number, WmoCode> = {
  0:  { emoji: '☀️', label: 'Clear sky' },
  1:  { emoji: '🌤️', label: 'Mainly clear' },
  2:  { emoji: '⛅', label: 'Partly cloudy' },
  3:  { emoji: '☁️', label: 'Overcast' },
  45: { emoji: '🌫️', label: 'Foggy' },
  48: { emoji: '🌫️', label: 'Depositing rime fog' },
  51: { emoji: '🌦️', label: 'Light drizzle' },
  53: { emoji: '🌦️', label: 'Moderate drizzle' },
  55: { emoji: '🌦️', label: 'Dense drizzle' },
  56: { emoji: '🌧️', label: 'Freezing drizzle' },
  57: { emoji: '🌧️', label: 'Freezing drizzle' },
  61: { emoji: '🌧️', label: 'Slight rain' },
  63: { emoji: '🌧️', label: 'Moderate rain' },
  65: { emoji: '🌧️', label: 'Heavy rain' },
  66: { emoji: '🌧️', label: 'Freezing rain' },
  67: { emoji: '🌧️', label: 'Freezing rain' },
  71: { emoji: '❄️', label: 'Slight snow' },
  73: { emoji: '❄️', label: 'Moderate snow' },
  75: { emoji: '❄️', label: 'Heavy snow' },
  77: { emoji: '❄️', label: 'Snow grains' },
  80: { emoji: '🌧️', label: 'Slight rain showers' },
  81: { emoji: '🌧️', label: 'Moderate rain showers' },
  82: { emoji: '🌧️', label: 'Violent rain showers' },
  85: { emoji: '❄️', label: 'Slight snow showers' },
  86: { emoji: '❄️', label: 'Heavy snow showers' },
  95: { emoji: '⛈️', label: 'Thunderstorm' },
  96: { emoji: '⛈️', label: 'Thunderstorm with hail' },
  99: { emoji: '⛈️', label: 'Thunderstorm with hail' },
}

export const UNKNOWN_EMOJI = '🌤️'

export function getWeatherEmoji(code: number): string {
  return wmoCodes[code]?.emoji || UNKNOWN_EMOJI
}

// "14:05" from an ISO time string
export function formatTime(timeStr?: string | null): string {
  if (!timeStr) return '--:--'
  const d = new Date(timeStr)
  return `${d.getHours().toString().padStart(2, '0')}:${d.getMinutes().toString().padStart(2, '0')}`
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
const MM_PER_INCH = 25.4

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
