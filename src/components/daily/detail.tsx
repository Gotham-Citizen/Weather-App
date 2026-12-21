import { useEffect, useRef } from 'react'
import Icon from '../icon'
import { getWeatherEmoji, formatTime, formatRain, parseDay } from '../../lib/weather'
import type { DailyWeather, RainUnit, Translation } from '../../types'

function formatFullDate(timeStr: string, intl: string): string {
  return parseDay(timeStr).toLocaleDateString(intl, { weekday: 'long', month: 'short', day: 'numeric' })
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
  const backRef = useRef<HTMLButtonElement | null>(null)

  // move focus into the detail view when it opens
  useEffect(() => {
    backRef.current?.focus()
  }, [])

  useEffect(() => {
    if (scrollToIndex === null) return
    const el = listRef.current?.querySelector<HTMLElement>(`[data-day-index="${scrollToIndex}"]`)
    if (!el) return
    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
    el.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' })
  }, [scrollToIndex])

  return (
    <section className="daily-detail-page" aria-labelledby="daily-detail-title">
      <div className="daily-detail-header-bar">
        <button className="daily-detail-back" ref={backRef} onClick={onBack}>
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="15 18 9 12 15 6" />
          </svg>
          {t.back}
        </button>
        <h2 id="daily-detail-title" className="daily-detail-title">{t.dailyTitle}</h2>
      </div>
      <div className="daily-detail-vertical-list" ref={listRef}>
        {daily.time.map((day, i) => {
          const rainSum = daily.precipitation_sum?.[i] ?? 0
          const chance = daily.precipitation_probability_max?.[i] ?? 0
          return (
            <div key={day} className="daily-vertical-card" data-day-index={i}>
              <div className="daily-vertical-header">
                <span className="daily-vertical-date">{formatFullDate(day, t.intl)}</span>
                <span className="visually-hidden">{t.conditions[daily.weather_code[i]] || t.unknownCondition}</span>
                <span className="daily-vertical-emoji" aria-hidden="true">{getWeatherEmoji(daily.weather_code[i])}</span>
              </div>
              <div className="daily-vertical-body">
              <div className="daily-vertical-temps">
                <span className="daily-vertical-high">{Math.round(daily.temperature_2m_max[i])}{unitSymbol}</span>
                <span className="daily-vertical-low">{Math.round(daily.temperature_2m_min[i])}{unitSymbol}</span>
              </div>
              <div className="daily-vertical-details">
                <div className="daily-vertical-detail">
                  <Icon name="rain" style={{ stroke: 'var(--accent)' }} />
                  <span className="daily-vertical-label">{t.precipitation}</span>
                  <span>{chance}%</span>
                  {rainSum > 0 && <span className="daily-vertical-mm">{formatRain(rainSum, rainUnit, rainLabel)}</span>}
                </div>
                <div className="daily-vertical-detail">
                  <Icon name="wind" />
                  <span className="daily-vertical-label">{t.wind}</span>
                  <span>{Math.round(daily.wind_speed_10m_max?.[i] ?? 0)} km/h</span>
                </div>
                <div className="daily-vertical-detail">
                  <Icon name="rain" />
                  <span className="daily-vertical-label">{t.humidity}</span>
                  <span>
                    {daily.relative_humidity_2m_min?.[i] !== undefined && daily.relative_humidity_2m_max?.[i] !== undefined
                      ? `${Math.round(daily.relative_humidity_2m_min[i])}-${Math.round(daily.relative_humidity_2m_max[i])}%`
                      : '--'}
                  </span>
                </div>
                <div className="daily-vertical-detail">
                  <Icon name="sun" style={{ stroke: 'var(--chart-temp)' }} />
                  <span className="daily-vertical-label">{t.sunrise}</span>
                  <span>{formatTime(daily.sunrise?.[i])}</span>
                </div>
                <div className="daily-vertical-detail">
                  <Icon name="sunset" style={{ stroke: 'var(--chart-temp)' }} />
                  <span className="daily-vertical-label">{t.sunset}</span>
                  <span>{formatTime(daily.sunset?.[i])}</span>
                </div>
              </div>
              </div>
            </div>
          )
        })}
      </div>
    </section>
  )
}
