import Icon from '../icon'
import { getWeatherEmoji, parseDay } from '../../lib/weather'
import type { DailyWeather, Translation } from '../../types'

// the list starts on "today" in the city's time zone, so index 0 is today
function formatDay(timeStr: string, index: number, t: Translation): string {
  if (index === 0) return t.today
  if (index === 1) return t.tomorrow
  return parseDay(timeStr).toLocaleDateString(t.intl, { weekday: 'short' })
}

interface DailyForecastProps {
  daily: DailyWeather
  onToggleDetail: () => void
  onDayClick?: (index: number) => void
  t: Translation
}

export default function DailyForecast({ daily, onToggleDetail, onDayClick, t }: DailyForecastProps) {
  return (
    <section className="daily-card" aria-labelledby="daily-title">
      <h2 id="daily-title" className="section-title">
        <button type="button" className="section-title-button" onClick={onToggleDetail}>
          {t.dailyTitle}
        </button>
      </h2>
      <div className="daily-list">
        {daily.time.map((day, i) => {
          const hMax = daily.relative_humidity_2m_max?.[i]
          const hMin = daily.relative_humidity_2m_min?.[i]
          const chance = daily.precipitation_probability_max?.[i] ?? 0
          const label = [
            formatDay(day, i, t),
            t.conditions[daily.weather_code[i]] || t.unknownCondition,
            chance > 0 ? `${t.precipitation} ${chance}%` : '',
            `${Math.round(daily.temperature_2m_max[i])}° / ${Math.round(daily.temperature_2m_min[i])}°`,
            hMax !== undefined && hMin !== undefined ? `${t.humidity} ${Math.round(hMin)}-${Math.round(hMax)}%` : '',
          ].filter(Boolean).join(', ')
          return (
            <button key={day} type="button" className="daily-day-card" aria-label={label} onClick={() => onDayClick?.(i)}>
              <span className="daily-day">{formatDay(day, i, t)}</span>
              <span className="daily-emoji" aria-hidden="true">{getWeatherEmoji(daily.weather_code[i])}</span>
              <span className="daily-precip">
                {chance > 0 && (
                  <>
                    <Icon name="rain" />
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
                  <Icon name="rain" />
                  {Math.round(hMin)}-{Math.round(hMax)}%
                </span>
              )}
            </button>
          )
        })}
      </div>
    </section>
  )
}
