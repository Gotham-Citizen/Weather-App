import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import DailyForecast from './index'
import { locales } from '../../utils/i18n'
import { weatherData } from '../../test/fixtures'

const t = locales.en

describe('DailyForecast', () => {
  it('labels today and tomorrow and lists all days', () => {
    const { container } = render(<DailyForecast daily={weatherData.daily} onToggleDetail={vi.fn()} t={t} />)

    expect(screen.getByText(t.today)).toBeInTheDocument()
    expect(screen.getByText(t.tomorrow)).toBeInTheDocument()
    expect(container.querySelectorAll('.daily-day-card')).toHaveLength(3)
    const highs = [...container.querySelectorAll('.daily-high')].map((el) => el.textContent)
    const lows = [...container.querySelectorAll('.daily-low')].map((el) => el.textContent)
    expect(highs).toEqual(['24°', '19°', '27°'])
    expect(lows).toEqual(['15°', '12°', '15°'])
    expect(screen.getByText('80%')).toBeInTheDocument()
  })

  it('calls onToggleDetail when the title is clicked', async () => {
    const user = userEvent.setup()
    const onToggleDetail = vi.fn()
    render(<DailyForecast daily={weatherData.daily} onToggleDetail={onToggleDetail} t={t} />)

    await user.click(screen.getByText(t.dailyTitle))
    expect(onToggleDetail).toHaveBeenCalledTimes(1)
  })

  it('calls onDayClick with the day index and does not toggle the view', async () => {
    const user = userEvent.setup()
    const onToggleDetail = vi.fn()
    const onDayClick = vi.fn()
    render(
      <DailyForecast daily={weatherData.daily} onToggleDetail={onToggleDetail} onDayClick={onDayClick} t={t} />
    )

    await user.click(screen.getByText(t.tomorrow))
    expect(onDayClick).toHaveBeenCalledWith(1)
    expect(onToggleDetail).not.toHaveBeenCalled()
  })

  it('does nothing when a day is clicked and there is no onDayClick handler', async () => {
    const user = userEvent.setup()
    const onToggleDetail = vi.fn()
    render(<DailyForecast daily={weatherData.daily} onToggleDetail={onToggleDetail} t={t} />)

    await user.click(screen.getByText(t.tomorrow))
    expect(onToggleDetail).not.toHaveBeenCalled()
  })

  it('hides humidity when only one humidity value is given', () => {
    const daily = {
      ...weatherData.daily,
      relative_humidity_2m_max: [80, 70, 90],
      relative_humidity_2m_min: undefined,
    }
    const { container } = render(<DailyForecast daily={daily} onToggleDetail={vi.fn()} t={t} />)
    expect(container.querySelectorAll('.daily-humidity')).toHaveLength(0)
  })

  it('shows the humidity range when both values are given', () => {
    const daily = {
      ...weatherData.daily,
      relative_humidity_2m_max: [80, 70, 90],
      relative_humidity_2m_min: [40, 50, 60],
    }
    const { container } = render(<DailyForecast daily={daily} onToggleDetail={vi.fn()} t={t} />)
    const humidity = [...container.querySelectorAll('.daily-humidity')].map((el) => el.textContent)
    expect(humidity).toEqual(['40-80%', '50-70%', '60-90%'])
  })

  it('hides humidity when only the minimum humidity value is given', () => {
    const daily = {
      ...weatherData.daily,
      relative_humidity_2m_max: undefined,
      relative_humidity_2m_min: [40, 50, 60],
    }
    const { container } = render(<DailyForecast daily={daily} onToggleDetail={vi.fn()} t={t} />)
    expect(container.querySelectorAll('.daily-humidity')).toHaveLength(0)
  })

  it('names an unknown condition in the day button label', () => {
    const daily = { ...weatherData.daily, weather_code: [999, 999, 999] }
    render(<DailyForecast daily={daily} onToggleDetail={vi.fn()} t={t} />)
    expect(screen.getAllByRole('button', { name: /Unknown/ })).toHaveLength(3)
  })

  it('hides humidity and rain chance when the values are missing', () => {
    const daily = {
      ...weatherData.daily,
      relative_humidity_2m_max: undefined,
      relative_humidity_2m_min: undefined,
      precipitation_probability_max: undefined,
    }
    const { container } = render(<DailyForecast daily={daily} onToggleDetail={vi.fn()} t={t} />)

    expect(container.querySelectorAll('.daily-humidity')).toHaveLength(0)
    for (const precip of container.querySelectorAll('.daily-precip')) {
      expect(precip.textContent).toBe('')
    }
  })
})
