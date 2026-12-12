import { useMemo } from 'react'
import { formatHour } from '../../lib/weather'
import type { HourlyWeather, Translation } from '../../types'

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
  const precipMax = 100

  const xScale = (i: number) => PAD.left + (i / (data.length - 1 || 1)) * G_W
  const yTemp = (temp: number) => PAD.top + G_H - ((temp - tMin) / (tMax - tMin || 1)) * G_H
  const yPrecip = (p: number) => {
    const clamped = Math.min(100, Math.max(0, p))
    const y = PAD.top + G_H - (clamped / precipMax) * G_H
    // second guard: even a rounding error stays above the x axis
    return Math.min(y, H - PAD.bottom)
  }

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
    <div className="hourly-card">
      <h3 className="section-title">{t.hourlyTitle}</h3>
      <div className="chart-legend">
        <span className="legend-item legend-temp">{t.temperature} ({unitSymbol})</span>
        <span className="legend-item legend-precip">{t.precipitation} (%)</span>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="hourly-chart" preserveAspectRatio="xMidYMid meet">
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
              fontSize="11.5" dominantBaseline="middle"
              style={{ fill: 'var(--text-muted)' }}
            >{Math.round(temp)}°</text>
            <text x={W - PAD.right + 4} y={y.toFixed(1)} textAnchor="start"
              fontSize="11.5" dominantBaseline="middle"
              style={{ fill: 'var(--accent)' }}
            >{Math.round(precip)}%</text>
          </g>
        ))}

        {/* temp line */}
        <path d={tempPath} fill="none" stroke="#f59e0b" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
        {data.map((d, i) => (
          <circle key={`td-${i}`} cx={xScale(i).toFixed(1)} cy={yTemp(d.temp).toFixed(1)} r="3" fill="#f59e0b" />
        ))}

        {/* precip line */}
        <path d={precipPath} fill="none" style={{ stroke: 'var(--accent)' }} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" strokeDasharray="6 3" />
        {data.map((d, i) => (
          <circle key={`pd-${i}`} cx={xScale(i).toFixed(1)} cy={yPrecip(d.precip).toFixed(1)} r="2.5" style={{ fill: 'var(--accent)' }} />
        ))}

        {/* x axis labels */}
        {xLabels.map(({ i, label }) => (
          <text key={`xl-${i}`} x={xScale(i).toFixed(1)} y={H - 6}
            textAnchor="middle" fontSize="10"
            style={{ fill: 'var(--text-muted)' }}
          >{label}</text>
        ))}
      </svg>
    </div>
  )
}
