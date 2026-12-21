import Icon from '../icon'
import { getWeatherEmoji, formatTime } from '../../lib/weather'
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
  text: string
}

function getAQILevel(aqi?: number | null): AqiLevel | null {
  if (aqi === undefined || aqi === null) return null
  if (aqi <= 50) return { key: 'good', color: 'var(--aqi-good)', text: 'var(--aqi-good-text)' }
  if (aqi <= 100) return { key: 'moderate', color: 'var(--aqi-moderate)', text: 'var(--aqi-moderate-text)' }
  if (aqi <= 150) return { key: 'sensitive', color: 'var(--aqi-sensitive)', text: 'var(--aqi-sensitive-text)' }
  if (aqi <= 200) return { key: 'unhealthy', color: 'var(--aqi-unhealthy)', text: 'var(--aqi-unhealthy-text)' }
  if (aqi <= 300) return { key: 'veryUnhealthy', color: 'var(--aqi-very-unhealthy)', text: 'var(--aqi-very-unhealthy-text)' }
  return { key: 'hazardous', color: 'var(--aqi-hazardous)', text: 'var(--aqi-hazardous-text)' }
}

interface WeatherCardProps {
  data: WeatherData
  unitSymbol?: string
  t: Translation
}

export default function WeatherCard({ data, unitSymbol = '\u00b0C', t }: WeatherCardProps) {
  const { name, country, current, daily, airQuality } = data
  const code = current.weather_code
  const emoji = getWeatherEmoji(code)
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
        <span className="emoji" aria-hidden="true">{emoji}</span>
        <div className="temp-group">
          <span className="temp">{Math.round(current.temperature_2m)}</span>
          <span className="deg">{unitSymbol}</span>
        </div>
      </div>

      <div className="location">
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
          <circle cx="12" cy="10" r="3" />
        </svg>
        {name}, {country}
      </div>

      <div className="detail-row">
        <div className="detail">
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10" />
            <polyline points="12 6 12 12 16 14" />
          </svg>
          <span>{formatTime(current.time)}</span>
        </div>
        <div className="detail">
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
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
            <Icon name="rain" />
            {t.condition}
          </span>
          <span className="stat-value capitalize">{label}</span>
        </div>
        <div className="stat">
          <span className="stat-label">
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 2v20" /><path d="M2 12h20" />
            </svg>
            {t.humidity}
          </span>
          <span className="stat-value">{current.relative_humidity_2m}%</span>
        </div>
        <div className="stat">
          <span className="stat-label">
            <Icon name="wind" />
            {t.wind}
          </span>
          <span className="stat-value">{current.wind_speed_10m} km/h</span>
        </div>
        {current.apparent_temperature !== undefined && (
          <div className="stat">
            <span className="stat-label">
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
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
              <Icon name="sun" />
              {t.sunrise}
            </span>
            <span className="astro-value">{formatTime(todaySunrise)}</span>
            <span className="astro-label">
              <Icon name="sunset" />
              {t.sunset}
            </span>
            <span className="astro-value">{formatTime(todaySunset)}</span>
          </div>
        )}
        {todayMoonrise && (
          <div className="astro-item">
            <span className="astro-label"><span aria-hidden="true">{moonPhase.emoji}</span> {t.moonrise}</span>
            <span className="astro-value">{formatTime(todayMoonrise)}</span>
            <span className="astro-label"><span aria-hidden="true">{moonPhase.emoji}</span> {t.moonset}</span>
            <span className="astro-value">{formatTime(todayMoonset)}</span>
          </div>
        )}
      </div>

      {aqiLevel && (
        <div className="aqi-row">
          <span className="stat-label">
            <Icon name="rain" />
            {t.airQuality}
          </span>
          <span className="aqi-badge" style={{ background: aqiLevel.color, color: aqiLevel.text }}>
            {t.aqi[aqiLevel.key]}
          </span>
          <span className="stat-value">{airQuality.us_aqi} US AQI</span>
        </div>
      )}
    </div>
  )
}
