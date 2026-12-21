import { useMemo } from 'react'
import { formatTime as formatClock, formatRain, rainBarHeight, MM_PER_INCH } from '../../lib/weather'
import { translate } from '../../utils/i18n'
import type { MinutelyWeather, RainUnit, Translation } from '../../types'

const SLOT_MINUTES = 15
const SLOT_COUNT = 8 // two hours
// Rain classes in mm per hour, from the Met Office scale:
// light rain is under 2.5 mm/h and heavy rain is over 7.6 mm/h.
// One slot is 15 minutes, so each value below is a quarter of those rates.
// the API reports small amounts, often 0.03 or 0.05 mm in a slot, so treat
// anything from 0.02 mm (0.08 mm/h) as drizzle and show the faint bar
const LIGHT_MM = 0.02
const MODERATE_MM = 0.63 // 2.5 mm/h: moderate rain and above
const HEAVY_MM = 1.9 // 7.6 mm/h: heavy rain and above

// hidden switch for checking the four bar styles: ?nowcast=demo
// these amounts cover dry, light, moderate and heavy rain
// empty when the switch is off, so demo mode is just a non-empty list
const DEMO_MM: number[] = (() => {
  try {
    if (new URLSearchParams(window.location.search).get('nowcast') !== 'demo') return []
    return [0, 0.05, 0.15, 0.9, 1.4, 2.6, 2.2, 0.3]
  } catch {
    return []
  }
})()

// read once when the module loads, so the render stays pure
const DEMO_NOW = Date.now()

interface Slot {
  time: string
  ts: number
  mm: number
  chance: number
}

// sample slots, starting at the current time of the loaded place
function demoSlots(currentTime?: string): Slot[] {
  const start = currentTime ? new Date(currentTime).getTime() : DEMO_NOW
  return DEMO_MM.map((mm, i) => {
    const ts = start + i * SLOT_MINUTES * 60000
    return { time: new Date(ts).toISOString(), ts, mm, chance: 60 }
  })
}

interface NowcastProps {
  minutely?: MinutelyWeather
  currentTime: string
  rainUnit?: RainUnit
  t: Translation
}

export default function Nowcast({ minutely, currentTime, rainUnit = 'mm', t }: NowcastProps) {
  const rainLabel = rainUnit === 'inch' ? t.rainUnitInch : t.rainUnitMm
  const data = useMemo<Slot[]>(() => {
    if (DEMO_MM.length) return demoSlots(currentTime)
    if (!minutely?.time || !currentTime) return []
    const now = new Date(currentTime).getTime()
    return minutely.time
      .map<Slot>((time, i) => ({
        time,
        ts: new Date(time).getTime(),
        mm: Math.max(0, minutely.precipitation?.[i] ?? 0) * (rainUnit === 'inch' ? MM_PER_INCH : 1),
        chance: minutely.precipitation_probability?.[i] ?? 0,
      }))
      .filter((s) => s.ts >= now)
      .slice(0, SLOT_COUNT)
  }, [minutely, currentTime, rainUnit])

  if (!data.length) return null

  const isWet = (s: Slot) => s.mm >= LIGHT_MM
  // dry: no rain, damp: light rain, moderate: steady rain, wet: heavy rain
  const barClass = (s: Slot) => {
    if (s.mm >= HEAVY_MM) return ' nowcast-bar-wet'
    if (s.mm >= MODERATE_MM) return ' nowcast-bar-moderate'
    if (s.mm >= LIGHT_MM) return ' nowcast-bar-damp'
    return ''
  }
  const rainingNow = isWet(data[0])
  const firstWet = data.findIndex(isWet)
  const dryFrom = data.findIndex((s, i) => i > 0 && isWet(data[i - 1]) && !isWet(s))
  const maxChance = Math.max(...data.map((s) => s.chance))
  const maxMm = Math.max(0, ...data.map((s) => s.mm))

  let message: string
  if (DEMO_MM.length) {
    message = t.nowcastDemo
  } else if (rainingNow && dryFrom > 0) {
    message = translate(t.nowcastStops, { time: formatClock(data[dryFrom].time), minutes: dryFrom * SLOT_MINUTES })
  } else if (rainingNow) {
    message = t.nowcastContinues
  } else if (firstWet > 0) {
    message = translate(t.nowcastStarts, { time: formatClock(data[firstWet].time), minutes: firstWet * SLOT_MINUTES })
  } else if (maxChance >= 40) {
    message = translate(t.nowcastChance, { chance: maxChance })
  } else {
    message = t.nowcastDry
  }

  return (
    <section className="nowcast-card" aria-labelledby="nowcast-title">
      <h2 id="nowcast-title" className="section-title">{t.nowcastTitle}</h2>
      <p className="nowcast-answer">{message}</p>
      <div className="nowcast-bars">
        {data.map((s) => {
          const barLabel = `${formatClock(s.time)} · ${formatRain(s.mm, rainUnit, rainLabel)} · ${s.chance}%`
          return (
            <div className="nowcast-slot" key={s.time}>
              <div className="nowcast-bar-track">
                <div
                  className={`nowcast-bar${barClass(s)}`}
                  style={{ height: `${rainBarHeight(s.mm, maxMm)}%` }}
                  role="img"
                  aria-label={barLabel}
                  title={barLabel}
                />
              </div>
              <span className="nowcast-time" aria-hidden="true">{formatClock(s.time)}</span>
            </div>
          )
        })}
      </div>
    </section>
  )
}
