import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import DailyDetailView from './detail'
import { locales } from '../../utils/i18n'
import { weatherData } from '../../test/fixtures'

const t = locales.en

describe('DailyDetailView', () => {
  it('shows one card per day with temps and rain', () => {
    const { container } = render(
      <DailyDetailView daily={weatherData.daily} unitSymbol="°C" onBack={vi.fn()} scrollToIndex={null} t={t} />
    )

    expect(container.querySelectorAll('.daily-vertical-card')).toHaveLength(3)
    const highs = [...container.querySelectorAll('.daily-vertical-high')].map((el) => el.textContent)
    expect(highs).toEqual(['24°C', '19°C', '27°C'])
    expect(screen.getByText('80%')).toBeInTheDocument()
    expect(screen.getByText('4.2 mm')).toBeInTheDocument()
  })

  it('formats rain in inches when the rain unit is inch', () => {
    render(
      <DailyDetailView daily={weatherData.daily} rainUnit="inch" onBack={vi.fn()} scrollToIndex={null} t={t} />
    )
    expect(screen.getByText('0.17 in')).toBeInTheDocument()
  })

  it('shows the unknown condition text for an unknown code', () => {
    const daily = { ...weatherData.daily, weather_code: [999, 999, 999] }
    render(<DailyDetailView daily={daily} onBack={vi.fn()} scrollToIndex={null} t={t} />)
    expect(screen.getAllByText(t.unknownCondition)).toHaveLength(3)
  })

  it('calls onBack when the back button is clicked', async () => {
    const user = userEvent.setup()
    const onBack = vi.fn()
    render(<DailyDetailView daily={weatherData.daily} onBack={onBack} scrollToIndex={null} t={t} />)

    await user.click(screen.getByRole('button', { name: t.back }))
    expect(onBack).toHaveBeenCalledTimes(1)
  })

  it('scrolls to the selected day', () => {
    const scrollIntoView = vi.fn()
    Element.prototype.scrollIntoView = scrollIntoView
    render(<DailyDetailView daily={weatherData.daily} onBack={vi.fn()} scrollToIndex={2} t={t} />)

    expect(scrollIntoView).toHaveBeenCalledTimes(1)
  })

  it('scrolls instantly when reduced motion is requested', () => {
    const scrollIntoView = vi.fn()
    Element.prototype.scrollIntoView = scrollIntoView
    vi.stubGlobal('matchMedia', vi.fn().mockReturnValue({ matches: true }))
    try {
      render(<DailyDetailView daily={weatherData.daily} onBack={vi.fn()} scrollToIndex={1} t={t} />)
      expect(scrollIntoView).toHaveBeenCalledWith({ behavior: 'auto', block: 'center' })
    } finally {
      vi.unstubAllGlobals()
    }
  })

  it('does not scroll when the selected day has no card', () => {
    const scrollIntoView = vi.fn()
    Element.prototype.scrollIntoView = scrollIntoView
    render(<DailyDetailView daily={weatherData.daily} onBack={vi.fn()} scrollToIndex={99} t={t} />)

    expect(scrollIntoView).not.toHaveBeenCalled()
  })

  it('shows a humidity placeholder when only the minimum is given', () => {
    const daily = {
      ...weatherData.daily,
      relative_humidity_2m_min: [40, 50, 60],
      relative_humidity_2m_max: undefined,
    }
    render(<DailyDetailView daily={daily} onBack={vi.fn()} scrollToIndex={null} t={t} />)
    expect(screen.getAllByText('--')).toHaveLength(3)
  })

  it('shows the humidity range when both values are given', () => {
    const daily = {
      ...weatherData.daily,
      relative_humidity_2m_min: [40, 50, 60],
      relative_humidity_2m_max: [80, 70, 90],
    }
    render(<DailyDetailView daily={daily} onBack={vi.fn()} scrollToIndex={null} t={t} />)
    expect(screen.getByText('40-80%')).toBeInTheDocument()
    expect(screen.getByText('50-70%')).toBeInTheDocument()
    expect(screen.getByText('60-90%')).toBeInTheDocument()
  })

  it('shows a humidity placeholder when only the maximum is missing', () => {
    const daily = {
      ...weatherData.daily,
      relative_humidity_2m_min: [40, 50, 60],
      relative_humidity_2m_max: undefined,
    }
    render(<DailyDetailView daily={daily} onBack={vi.fn()} scrollToIndex={null} t={t} />)
    expect(screen.getAllByText('--')).toHaveLength(3)
    expect(screen.queryByText(/40-/)).not.toBeInTheDocument()
  })

  it('hides the rain amount when the daily rain is zero', () => {
    const daily = { ...weatherData.daily, precipitation_sum: [0, 0, 0] }
    const { container } = render(
      <DailyDetailView daily={daily} rainUnit="mm" onBack={vi.fn()} scrollToIndex={null} t={t} />
    )
    expect(container.querySelectorAll('.daily-vertical-mm')).toHaveLength(0)
    expect(screen.queryByText('0.0 mm')).not.toBeInTheDocument()
  })

  it('shows placeholders when optional daily values are missing', () => {
    const daily = {
      time: weatherData.daily.time,
      weather_code: weatherData.daily.weather_code,
      temperature_2m_max: weatherData.daily.temperature_2m_max,
      temperature_2m_min: weatherData.daily.temperature_2m_min,
    }
    const { container } = render(
      <DailyDetailView daily={daily} onBack={vi.fn()} scrollToIndex={null} t={t} />
    )

    expect(container.querySelectorAll('.daily-vertical-mm')).toHaveLength(0)
    expect(screen.getAllByText('--')).toHaveLength(3)
    expect(screen.getAllByText('--:--')).toHaveLength(6)
    expect(screen.getAllByText('0 km/h')).toHaveLength(3)
  })
})
