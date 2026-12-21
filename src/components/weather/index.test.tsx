import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import WeatherCard from './index'
import { locales } from '../../utils/i18n'
import { weatherData } from '../../test/fixtures'

const t = locales.en

describe('WeatherCard', () => {
  it('shows place, rounded temperature and unit', () => {
    render(<WeatherCard data={weatherData} unitSymbol="°C" t={t} />)

    expect(screen.getByText(/Paris/)).toBeInTheDocument()
    expect(screen.getByText('22')).toBeInTheDocument()
    expect(screen.getByText('°C')).toBeInTheDocument()
  })

  it('shows current condition, humidity, wind and feels-like', () => {
    render(<WeatherCard data={weatherData} t={t} />)

    expect(screen.getByText('Mainly clear')).toBeInTheDocument()
    expect(screen.getByText('55%')).toBeInTheDocument()
    expect(screen.getByText('12 km/h')).toBeInTheDocument()
    expect(screen.getByText('20°C')).toBeInTheDocument()
  })

  it('shows the air quality level and value', () => {
    render(<WeatherCard data={weatherData} t={t} />)

    expect(screen.getByText(t.airQuality)).toBeInTheDocument()
    expect(screen.getByText('Good')).toBeInTheDocument()
    expect(screen.getByText('42 US AQI')).toBeInTheDocument()
  })

  it('hides air quality when there is no AQI value', () => {
    render(<WeatherCard data={{ ...weatherData, airQuality: {} }} t={t} />)
    expect(screen.queryByText(t.airQuality)).not.toBeInTheDocument()
  })

  it('uses the unknown condition text for an unknown code', () => {
    const data = { ...weatherData, current: { ...weatherData.current, weather_code: 999 } }
    render(<WeatherCard data={data} t={t} />)
    expect(screen.getByText(t.unknownCondition)).toBeInTheDocument()
  })

  it('shows moonrise, moonset and the moon phase emoji', () => {
    const daily = {
      ...weatherData.daily,
      moonrise: ['2026-06-01T20:10'],
      moonset: ['2026-06-01T05:30'],
      moon_phase: [0.5],
    }
    render(<WeatherCard data={{ ...weatherData, daily }} t={t} />)

    const label = screen.getByText(/Moonrise/)
    expect(label).toHaveTextContent('\uD83C\uDF15 Moonrise')
    expect(label.querySelector('[aria-hidden="true"]')).toHaveTextContent('\uD83C\uDF15')
    expect(screen.getByText('20:10')).toBeInTheDocument()
    expect(screen.getByText('05:30')).toBeInTheDocument()
  })

  it('falls back to the new moon emoji for an out-of-range phase', () => {
    const daily = {
      ...weatherData.daily,
      moonrise: ['2026-06-01T20:10'],
      moon_phase: [1.5],
    }
    render(<WeatherCard data={{ ...weatherData, daily }} t={t} />)

    const label = screen.getByText(/Moonrise/)
    expect(label).toHaveTextContent('\uD83C\uDF11 Moonrise')
    expect(label.querySelector('[aria-hidden="true"]')).toHaveTextContent('\uD83C\uDF11')
  })

  it.each([
    [0, 'good'],
    [50, 'good'],
    [51, 'moderate'],
    [75, 'moderate'],
    [100, 'moderate'],
    [101, 'sensitive'],
    [120, 'sensitive'],
    [150, 'sensitive'],
    [151, 'unhealthy'],
    [180, 'unhealthy'],
    [200, 'unhealthy'],
    [201, 'veryUnhealthy'],
    [250, 'veryUnhealthy'],
    [300, 'veryUnhealthy'],
    [301, 'hazardous'],
    [350, 'hazardous'],
  ] as const)('shows the air quality level for AQI %i', (us_aqi, key) => {
    render(<WeatherCard data={{ ...weatherData, airQuality: { us_aqi } }} t={t} />)
    expect(screen.getByText(t.aqi[key])).toBeInTheDocument()
  })
})
