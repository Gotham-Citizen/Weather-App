import { describe, it, expect } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import HourlyForecast from './index'
import { locales } from '../../utils/i18n'
import { weatherData } from '../../test/fixtures'

const t = locales.en

describe('HourlyForecast', () => {
  it('renders the title, legend and one point per future hour', () => {
    const { container } = render(
      <HourlyForecast hourly={weatherData.hourly} currentTime={weatherData.current.time} unitSymbol="°C" t={t} />
    )

    expect(screen.getByText(t.hourlyTitle)).toBeInTheDocument()
    const legend = within(container.querySelector('.chart-legend') as HTMLElement)
    expect(legend.getByText(`${t.temperature} (°C)`)).toBeInTheDocument()
    expect(legend.getByText(`${t.precipitation} (%)`)).toBeInTheDocument()
    // 3 of the 4 hours are at or after 14:00
    expect(container.querySelectorAll('circle')).toHaveLength(6)
  })

  it('gives every hour as text in a table for screen readers', () => {
    const { container } = render(
      <HourlyForecast hourly={weatherData.hourly} currentTime={weatherData.current.time} unitSymbol="°C" t={t} />
    )

    expect(screen.getByRole('table')).toHaveAccessibleName(`${t.hourlyTitle}: ${t.temperature} (°C), ${t.precipitation} (%)`)
    const table = within(container.querySelector('table') as HTMLElement)
    // the header row plus the 3 future hours
    expect(table.getAllByRole('row')).toHaveLength(4)
    expect(table.getByRole('columnheader', { name: t.hour })).toBeInTheDocument()
    expect(table.getByRole('rowheader', { name: '14:00' })).toBeInTheDocument()
    // first future hour: 14:00, 21.6 C, 10% chance
    const firstRow = table.getAllByRole('row')[1]
    expect(within(firstRow).getByText('22')).toBeInTheDocument()
    expect(within(firstRow).getByText('10%')).toBeInTheDocument()
  })

  it('shows only the time on the current day and adds the day after midnight', () => {
    const times = ['2026-06-01T22:00', '2026-06-01T23:00', '2026-06-02T00:00', '2026-06-02T01:00']
    const hourly = {
      time: times,
      temperature_2m: times.map(() => 20),
      weather_code: times.map(() => 1),
      wind_speed_10m: times.map(() => 10),
    }
    const { container } = render(
      <HourlyForecast hourly={hourly} currentTime="2026-06-01T22:00" t={t} />
    )
    const table = within(container.querySelector('table') as HTMLElement)
    expect(table.getByRole('rowheader', { name: '22:00' })).toBeInTheDocument()
    expect(table.getByRole('rowheader', { name: '23:00' })).toBeInTheDocument()
    expect(table.getByRole('rowheader', { name: `00:00, ${t.tomorrow}` })).toBeInTheDocument()
    expect(table.getByRole('rowheader', { name: `01:00, ${t.tomorrow}` })).toBeInTheDocument()
  })

  it('shows the weekday and date for hours more than one day after the current day', () => {
    const times = ['2026-06-01T22:00', '2026-06-03T10:00']
    const hourly = {
      time: times,
      temperature_2m: times.map(() => 20),
      weather_code: times.map(() => 1),
      wind_speed_10m: times.map(() => 10),
    }
    const { container } = render(
      <HourlyForecast hourly={hourly} currentTime="2026-06-01T22:00" t={t} />
    )
    const table = within(container.querySelector('table') as HTMLElement)
    expect(table.getByRole('rowheader', { name: '10:00, Wed, Jun 3' })).toBeInTheDocument()
  })

  it('draws one line for temperature and one for precipitation', () => {
    const { container } = render(
      <HourlyForecast hourly={weatherData.hourly} currentTime={weatherData.current.time} t={t} />
    )
    const paths = container.querySelectorAll('path')
    expect(paths).toHaveLength(2)
    expect(paths[0].getAttribute('d')).toMatch(/^M /)
    expect(paths[1].getAttribute('d')).toMatch(/^M /)
  })

  it('skips hours before the current time', () => {
    const { container } = render(
      <HourlyForecast hourly={weatherData.hourly} currentTime={weatherData.current.time} t={t} />
    )
    const chart = within(container.querySelector('.hourly-chart') as HTMLElement)
    expect(chart.queryByText('13:00')).not.toBeInTheDocument()
    expect(chart.getByText('14:00')).toBeInTheDocument()
  })

  it('renders nothing when no hour is in the future', () => {
    const { container } = render(
      <HourlyForecast hourly={weatherData.hourly} currentTime="2027-01-01T00:00" t={t} />
    )
    expect(container).toBeEmptyDOMElement()
  })

  it('adds the last hour label when the step skips it', () => {
    const times = Array.from({ length: 14 }, (_, i) => {
      const d = new Date(2026, 5, 1, 14 + i)
      const pad = (n: number) => String(n).padStart(2, '0')
      return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
    })
    const hourly = {
      time: times,
      temperature_2m: times.map(() => 20),
      weather_code: times.map(() => 1),
      wind_speed_10m: times.map(() => 10),
    }
    const { container } = render(<HourlyForecast hourly={hourly} currentTime="2026-06-01T14:00" t={t} />)
    const chart = within(container.querySelector('.hourly-chart') as HTMLElement)
    expect(chart.getAllByText('03:00')).toHaveLength(1)
  })

  it('clamps precipitation to 0-100 so the line stays inside the chart', () => {
    const hourly = {
      time: ['2026-06-01T14:00', '2026-06-01T15:00'],
      temperature_2m: [20, 20],
      weather_code: [1, 1],
      wind_speed_10m: [10, 10],
      precipitation_probability: [-20, 150],
    }
    const { container } = render(
      <HourlyForecast hourly={hourly} currentTime="2026-06-01T14:00" t={t} />
    )
    const precipPath = container.querySelectorAll('path')[1]
    // -20% is clamped to 0 (bottom edge, y = 206); 150% is clamped to 100 (top edge, y = 24)
    expect(precipPath.getAttribute('d')).toBe('M 44.0 206.0 L 768.0 24.0')
  })

  it('draws a single future hour at the left edge of the chart', () => {
    const hourly = {
      time: ['2026-06-01T14:00'],
      temperature_2m: [20],
      weather_code: [1],
      wind_speed_10m: [10],
      precipitation_probability: [0],
    }
    const { container } = render(
      <HourlyForecast hourly={hourly} currentTime="2026-06-01T14:00" t={t} />
    )
    // one point: x = left padding, y = middle of the chart (tMin 19 and tMax 21)
    expect(container.querySelectorAll('path')[0].getAttribute('d')).toBe('M 44.0 115.0')
  })

  it('does not repeat the last hour label when it is already shown', () => {
    const times = ['14:00', '15:00', '16:00', '17:00', '18:00', '19:00']
    const hourly = {
      time: times.map((hm) => `2026-06-01T${hm}`),
      temperature_2m: times.map((_, i) => 20 + i),
      weather_code: times.map(() => 1),
      wind_speed_10m: times.map(() => 10),
    }
    const { container } = render(<HourlyForecast hourly={hourly} currentTime="2026-06-01T14:00" t={t} />)
    const chart = within(container.querySelector('.hourly-chart') as HTMLElement)
    expect(chart.getAllByText('19:00')).toHaveLength(1)
  })
})
