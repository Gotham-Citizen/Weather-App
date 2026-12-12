import { getWeatherEmoji } from '../../lib/weather'
import type { DailyWeather, Translation } from '../../types'

// the list starts on "today" in the city's time zone, so index 0 is today
function formatDay(timeStr: string, index: number, t: Translation): string {
  const [y, m, d] = timeStr.split('-')
  const date = new Date(+y, +m - 1, +d)
  if (index === 0) return t.today
  if (index === 1) return t.tomorrow
  return date.toLocaleDateString(t.intl, { weekday: 'short' })
}

interface DailyForecastProps {
  daily: DailyWeather
  onToggleDetail: () => void
  onDayClick?: (index: number) => void
  t: Translation
}

export default function DailyForecast({ daily, onToggleDetail, onDayClick, t }: DailyForecastProps) {
  return (
    <div className="daily-card">
      <h3 className="section-title" style={{ cursor: 'pointer', userSelect: 'none' }} onClick={onToggleDetail}>
        {t.dailyTitle}
      </h3>
      <div className="daily-list">
        {daily.time.map((day, i) => {
          const hMax = daily.relative_humidity_2m_max?.[i]
          const hMin = daily.relative_humidity_2m_min?.[i]
          const chance = daily.precipitation_probability_max?.[i] ?? 0
          return (
            <div key={day} className="daily-day-card" onClick={(e) => { e.stopPropagation(); onDayClick?.(i) }}>
              <span className="daily-day">{formatDay(day, i, t)}</span>
              <span className="daily-emoji">{getWeatherEmoji(daily.weather_code[i])}</span>
              <span className="daily-precip">
                {chance > 0 && (
                  <>
                    <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z" />
                    </svg>
                    {chance}%
                  </>
                )}
              </span>
              <span className="daily-temps">
                <span className="daily-high">{Math.round(daily.temperature_2m_max[i])}&deg;</span>
                <span className="daily-low">{Math.round(daily.temperature_2m_min[i])}&deg;</span>
              </span>
              {hMax !== undefined && hMin !== undefined && (
                <span className="daily-humidity">
                  <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z" />
                  </svg>
                  {Math.round(hMin)}-{Math.round(hMax)}%
                </span>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
