import { useEffect, useRef } from 'react'
import { getWeatherEmoji, formatTime, formatRain } from '../../lib/weather'
import type { DailyWeather, RainUnit, Translation } from '../../types'

function formatFullDate(timeStr: string, intl: string): string {
  const [y, m, d] = timeStr.split('-')
  const date = new Date(+y, +m - 1, +d)
  return date.toLocaleDateString(intl, { weekday: 'long', month: 'short', day: 'numeric' })
}

interface DailyDetailViewProps {
  daily: DailyWeather
  unitSymbol?: string
  rainUnit?: RainUnit
  onBack: () => void
  scrollToIndex: number | null
  t: Translation
}

export default function DailyDetailView({
  daily,
  unitSymbol = '\u00b0C',
  rainUnit = 'mm',
  onBack,
  scrollToIndex,
  t,
}: DailyDetailViewProps) {
  const rainLabel = rainUnit === 'inch' ? t.rainUnitInch : t.rainUnitMm
  const listRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (scrollToIndex === null || scrollToIndex === undefined) return
    const el = listRef.current?.querySelector<HTMLElement>(`[data-day-index="${scrollToIndex}"]`)
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }, [scrollToIndex])

  return (
    <div className="daily-detail-page">
      <div className="daily-detail-header-bar">
        <button className="daily-detail-back" onClick={onBack}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="15 18 9 12 15 6" />
          </svg>
          {t.back}
        </button>
        <h2 className="daily-detail-title">{t.dailyTitle}</h2>
      </div>
      <div className="daily-detail-vertical-list" ref={listRef}>
        {daily.time.map((day, i) => {
          const rainSum = daily.precipitation_sum?.[i] ?? 0
          const chance = daily.precipitation_probability_max?.[i] ?? 0
          return (
            <div key={day} className="daily-vertical-card" data-day-index={i}>
              <div className="daily-vertical-header">
                <span className="daily-vertical-date">{formatFullDate(day, t.intl)}</span>
                <span className="daily-vertical-emoji">{getWeatherEmoji(daily.weather_code[i])}</span>
              </div>
              <div className="daily-vertical-temps">
                <span className="daily-vertical-high">{Math.round(daily.temperature_2m_max[i])}{unitSymbol}</span>
                <span className="daily-vertical-low">{Math.round(daily.temperature_2m_min[i])}{unitSymbol}</span>
              </div>
              <div className="daily-vertical-details">
                <div className="daily-vertical-detail">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" style={{ stroke: 'var(--accent)' }} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z" style={{ stroke: 'var(--accent)' }} />
                  </svg>
                  <span className="daily-vertical-label">{t.precipitation}</span>
                  <span>{chance}%</span>
                  {rainSum > 0 && <span className="daily-vertical-mm">{formatRain(rainSum, rainUnit, rainLabel)}</span>}
                </div>
                <div className="daily-vertical-detail">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M9.59 4.59A2 2 0 1 1 11 8H2m10.59 11.41A2 2 0 1 0 14 16H2m15.73-8.27A2.5 2.5 0 1 1 19.5 12H2" />
                  </svg>
                  <span className="daily-vertical-label">{t.wind}</span>
                  <span>{Math.round(daily.wind_speed_10m_max?.[i] ?? 0)} km/h</span>
                </div>
                <div className="daily-vertical-detail">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z" />
                  </svg>
                  <span className="daily-vertical-label">{t.humidity}</span>
                  <span>
                    {daily.relative_humidity_2m_min?.[i] !== undefined && daily.relative_humidity_2m_max?.[i] !== undefined
                      ? `${Math.round(daily.relative_humidity_2m_min[i])}-${Math.round(daily.relative_humidity_2m_max[i])}%`
                      : '--'}
                  </span>
                </div>
                <div className="daily-vertical-detail">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#f59e0b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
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
                  <span className="daily-vertical-label">{t.sunrise}</span>
                  <span>{formatTime(daily.sunrise?.[i])}</span>
                </div>
                <div className="daily-vertical-detail">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#f59e0b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M17 18a5 5 0 0 0-10 0" />
                    <line x1="12" y1="9" x2="12" y2="2" />
                    <line x1="4.22" y1="10.22" x2="5.64" y2="11.64" />
                    <line x1="1" y1="18" x2="3" y2="18" />
                    <line x1="21" y1="18" x2="23" y2="18" />
                    <line x1="18.36" y1="11.64" x2="19.78" y2="10.22" />
                  </svg>
                  <span className="daily-vertical-label">{t.sunset}</span>
                  <span>{formatTime(daily.sunset?.[i])}</span>
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
