import { wmoCodes, formatTime, UNKNOWN_EMOJI } from '../../lib/weather'
import type { AqiText, Translation, WeatherData } from '../../types'

interface MoonPhase {
  min: number
  max: number
  emoji: string
}

const moonPhases: MoonPhase[] = [
  { min: 0, max: 0.0625, emoji: '\uD83C\uDF11' },
  { min: 0.0625, max: 0.1875, emoji: '\uD83C\uDF12' },
  { min: 0.1875, max: 0.3125, emoji: '\uD83C\uDF13' },
  { min: 0.3125, max: 0.4375, emoji: '\uD83C\uDF14' },
  { min: 0.4375, max: 0.5625, emoji: '\uD83C\uDF15' },
  { min: 0.5625, max: 0.6875, emoji: '\uD83C\uDF16' },
  { min: 0.6875, max: 0.8125, emoji: '\uD83C\uDF17' },
  { min: 0.8125, max: 1, emoji: '\uD83C\uDF18' },
]

function getMoonPhase(value?: number | null): MoonPhase {
  if (value === undefined || value === null) return { min: 0, max: 0, emoji: '' }
  for (const p of moonPhases) {
    if (value >= p.min && value < p.max) return p
  }
  return moonPhases[0]
}

function formatDate(timeStr: string, intl: string): string {
  const d = new Date(timeStr)
  return d.toLocaleDateString(intl, {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  })
}

interface AqiLevel {
  key: keyof AqiText
  color: string
}

function getAQILevel(aqi?: number | null): AqiLevel | null {
  if (aqi === undefined || aqi === null) return null
  if (aqi <= 50) return { key: 'good', color: '#00e400' }
  if (aqi <= 100) return { key: 'moderate', color: '#ffff00' }
  if (aqi <= 150) return { key: 'sensitive', color: '#ff7e00' }
  if (aqi <= 200) return { key: 'unhealthy', color: '#ff0000' }
  if (aqi <= 300) return { key: 'veryUnhealthy', color: '#8f3f97' }
  return { key: 'hazardous', color: '#7e0023' }
}

interface WeatherCardProps {
  data: WeatherData
  unitSymbol?: string
  t: Translation
}

export default function WeatherCard({ data, unitSymbol = '\u00b0C', t }: WeatherCardProps) {
  const { name, country, current, daily, airQuality } = data
  const code = current.weather_code
  const emoji = wmoCodes[code]?.emoji || UNKNOWN_EMOJI
  const label = t.conditions[code] || t.unknownCondition

  const todaySunrise = daily?.sunrise?.[0]
  const todaySunset = daily?.sunset?.[0]
  const todayMoonrise = daily?.moonrise?.[0]
  const todayMoonset = daily?.moonset?.[0]
  const moonPhase = getMoonPhase(daily?.moon_phase?.[0])
  const aqiLevel = getAQILevel(airQuality?.us_aqi)

  return (
    <div className="weather-card">
      <div className="card-header">
        <span className="emoji">{emoji}</span>
        <div className="temp-group">
          <span className="temp">{Math.round(current.temperature_2m)}</span>
          <span className="deg">{unitSymbol}</span>
        </div>
      </div>

      <div className="location">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
          <circle cx="12" cy="10" r="3" />
        </svg>
        {name}, {country}
      </div>

      <div className="detail-row">
        <div className="detail">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10" />
            <polyline points="12 6 12 12 16 14" />
          </svg>
          <span>{formatTime(current.time)}</span>
        </div>
        <div className="detail">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
            <line x1="16" y1="2" x2="16" y2="6" />
            <line x1="8" y1="2" x2="8" y2="6" />
            <line x1="3" y1="10" x2="21" y2="10" />
          </svg>
          <span>{formatDate(current.time, t.intl)}</span>
        </div>
      </div>

      <div className="divider" />

      <div className="stats">
        <div className="stat">
          <span className="stat-label">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z" />
            </svg>
            {t.condition}
          </span>
          <span className="stat-value capitalize">{label}</span>
        </div>
        <div className="stat">
          <span className="stat-label">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 2v20" /><path d="M2 12h20" />
            </svg>
            {t.humidity}
          </span>
          <span className="stat-value">{current.relative_humidity_2m}%</span>
        </div>
        <div className="stat">
          <span className="stat-label">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9.59 4.59A2 2 0 1 1 11 8H2m10.59 11.41A2 2 0 1 0 14 16H2m15.73-8.27A2.5 2.5 0 1 1 19.5 12H2" />
            </svg>
            {t.wind}
          </span>
          <span className="stat-value">{current.wind_speed_10m} km/h</span>
        </div>
        {current.apparent_temperature !== undefined && (
          <div className="stat">
            <span className="stat-label">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 20V10" /><path d="M18 20v-4" /><path d="M6 20v-8" />
              </svg>
              {t.feelsLike}
            </span>
            <span className="stat-value">{Math.round(current.apparent_temperature)}{unitSymbol}</span>
          </div>
        )}
      </div>

      <div className="divider" />

      <div className="sun-moon">
        {todaySunrise && (
          <div className="astro-item">
            <span className="astro-label">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="5" />
                <line x1="12" y1="1" x2="12" y2="3" />
                <line x1="12" y1="21" x2="12" y2="23" />
                <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
                <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
                <line x1="1" y1="12" x2="3" y2="12" />
                <line x1="21" y1="12" x2="23" y2="12" />
                <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
                <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
              </svg>
              {t.sunrise}
            </span>
            <span className="astro-value">{formatTime(todaySunrise)}</span>
            <span className="astro-label">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M17 18a5 5 0 0 0-10 0" />
                <line x1="12" y1="9" x2="12" y2="2" />
                <line x1="4.22" y1="10.22" x2="5.64" y2="11.64" />
                <line x1="1" y1="18" x2="3" y2="18" />
                <line x1="21" y1="18" x2="23" y2="18" />
                <line x1="18.36" y1="11.64" x2="19.78" y2="10.22" />
              </svg>
              {t.sunset}
            </span>
            <span className="astro-value">{formatTime(todaySunset)}</span>
          </div>
        )}
        {todayMoonrise && (
          <div className="astro-item">
            <span className="astro-label">{moonPhase.emoji} {t.moonrise}</span>
            <span className="astro-value">{formatTime(todayMoonrise)}</span>
            <span className="astro-label">{moonPhase.emoji} {t.moonset}</span>
            <span className="astro-value">{formatTime(todayMoonset)}</span>
          </div>
        )}
      </div>

      {aqiLevel && (
        <div className="aqi-row">
          <span className="stat-label">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z" />
            </svg>
            {t.airQuality}
          </span>
          <span className="aqi-badge" style={{ background: aqiLevel.color }}>
            {t.aqi[aqiLevel.key]}
          </span>
          <span className="stat-value">{airQuality.us_aqi} US AQI</span>
        </div>
      )}
    </div>
  )
}
