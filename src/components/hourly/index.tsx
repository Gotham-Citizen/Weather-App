import { useMemo } from 'react'
import { formatHour, parseDay } from '../../lib/weather'
import type { HourlyWeather, Translation } from '../../types'

// the row header of the table: hours after midnight also say which day they are on,
// because the chart window can run past the end of today
function hourRowLabel(time: string, currentDay: string, t: Translation): string {
  const hour = formatHour(time)
  const day = time.slice(0, 10)
  if (day === currentDay) return hour

  const date = parseDay(day)
  const today = parseDay(currentDay)
  const tomorrow = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1)
  if (date.getTime() === tomorrow.getTime()) return `${hour}, ${t.tomorrow}`

  return `${hour}, ${date.toLocaleDateString(t.intl, { weekday: 'short', day: 'numeric', month: 'short' })}`
}

const W = 800
const H = 240
const PAD = { top: 24, right: 32, bottom: 34, left: 44 }
const G_W = W - PAD.left - PAD.right
const G_H = H - PAD.top - PAD.bottom

interface HourPoint {
  time: string
  temp: number
  precip: number
  ts: number
}

interface HourlyForecastProps {
  hourly: HourlyWeather
  currentTime: string
  unitSymbol?: string
  t: Translation
}

export default function HourlyForecast({ hourly, currentTime, unitSymbol = '\u00b0C', t }: HourlyForecastProps) {
  const data = useMemo<HourPoint[]>(() => {
    const now = new Date(currentTime).getTime()
    return hourly.time
      .map((time, i) => ({
        time,
        temp: hourly.temperature_2m[i],
        // clamp to [0, 100], so a bad API value cannot draw the line outside the chart
        precip: Math.min(100, Math.max(0, hourly.precipitation_probability?.[i] ?? 0)),
        ts: new Date(time).getTime(),
      }))
      .filter((item) => item.ts >= now)
      .slice(0, 24)
  }, [hourly, currentTime])

  if (!data.length) return null

  const temps = data.map((d) => d.temp)
  const tMin = Math.min(...temps) - 1
  const tMax = Math.max(...temps) + 1
  const xScale = (i: number) => PAD.left + (i / (data.length - 1 || 1)) * G_W
  // tMax is max + 1 and tMin is min - 1, so the range is always at least 2
  const yTemp = (temp: number) => PAD.top + G_H - ((temp - tMin) / (tMax - tMin)) * G_H
  const yPrecip = (p: number) => PAD.top + G_H - (p / 100) * G_H

  const tempPath = data
    .map((d, i) => `${i === 0 ? 'M' : 'L'} ${xScale(i).toFixed(1)} ${yTemp(d.temp).toFixed(1)}`)
    .join(' ')

  const precipPath = data
    .map((d, i) => `${i === 0 ? 'M' : 'L'} ${xScale(i).toFixed(1)} ${yPrecip(d.precip).toFixed(1)}`)
    .join(' ')

  const gridFractions = [0, 0.25, 0.5, 0.75, 1]
  const sharedGrid = gridFractions.map((f) => ({
    y: PAD.top + f * G_H,
    temp: tMax - f * (tMax - tMin),
    precip: 100 - f * 100,
  }))

  const xLabels: { i: number; label: string }[] = []
  const step = Math.max(1, Math.floor(data.length / 6))
  for (let i = 0; i < data.length; i += step) {
    xLabels.push({ i, label: formatHour(data[i].time) })
  }
  if (!xLabels.some((l) => l.i === data.length - 1)) {
    xLabels.push({ i: data.length - 1, label: formatHour(data[data.length - 1].time) })
  }

  return (
    <section className="hourly-card" aria-labelledby="hourly-title">
      <h2 id="hourly-title" className="section-title">{t.hourlyTitle}</h2>
      <div className="hourly-body">
      <div className="chart-legend">
        <span className="legend-item legend-temp">{t.temperature} ({unitSymbol})</span>
        <span className="legend-item legend-precip">{t.precipitation} (%)</span>
      </div>
      {/* the chart is decorative for a screen reader: the table below has the same values */}
      <svg viewBox={`0 0 ${W} ${H}`} className="hourly-chart" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
        {/* one grid for both lines: temperature and precipitation share the same rows */}
        {sharedGrid.map(({ y, temp, precip }, idx) => (
          <g key={`grid-${idx}`}>
            <line
              x1={PAD.left} y1={y.toFixed(1)}
              x2={W - PAD.right} y2={y.toFixed(1)}
              style={{ stroke: 'var(--grid-line)' }} strokeWidth="1"
              strokeDasharray="4 4"
            />
            <text x={PAD.left - 6} y={y.toFixed(1)} textAnchor="end"
              dominantBaseline="middle"
              style={{ fill: 'var(--text-muted)' }}
            >{Math.round(temp)}°</text>
            <text x={W - PAD.right + 4} y={y.toFixed(1)} textAnchor="start"
              dominantBaseline="middle"
              style={{ fill: 'var(--accent)' }}
            >{Math.round(precip)}%</text>
          </g>
        ))}

        {/* temp line */}
        <path d={tempPath} fill="none" style={{ stroke: 'var(--chart-temp)' }} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
        {data.map((d, i) => (
          <circle key={`td-${i}`} cx={xScale(i).toFixed(1)} cy={yTemp(d.temp).toFixed(1)} r="3" style={{ fill: 'var(--chart-temp)' }} />
        ))}

        {/* precip line */}
        <path d={precipPath} fill="none" style={{ stroke: 'var(--accent)' }} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" strokeDasharray="6 3" />
        {data.map((d, i) => (
          <circle key={`pd-${i}`} cx={xScale(i).toFixed(1)} cy={yPrecip(d.precip).toFixed(1)} r="2.5" style={{ fill: 'var(--accent)' }} />
        ))}

        {/* x axis labels */}
        {xLabels.map(({ i, label }) => (
          <text key={`xl-${i}`} x={xScale(i).toFixed(1)} y={H - 6}
            textAnchor="middle"
            style={{ fill: 'var(--text-muted)' }}
          >{label}</text>
        ))}
      </svg>
      {/* the chart values as text, so a screen reader user gets every hour */}
      <div className="visually-hidden">
      <table>
        <caption>{`${t.hourlyTitle}: ${t.temperature} (${unitSymbol}), ${t.precipitation} (%)`}</caption>
        <thead>
          <tr>
            <th scope="col">{t.hour}</th>
            <th scope="col">{`${t.temperature} (${unitSymbol})`}</th>
            <th scope="col">{`${t.precipitation} (%)`}</th>
          </tr>
        </thead>
        <tbody>
          {data.map((d) => (
            <tr key={d.time}>
              <th scope="row">{hourRowLabel(d.time, currentTime.slice(0, 10), t)}</th>
              <td>{Math.round(d.temp)}</td>
              <td>{Math.round(d.precip)}%</td>
            </tr>
          ))}
        </tbody>
      </table>
      </div>
      </div>
    </section>
  )
}
