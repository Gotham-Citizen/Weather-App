import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import Nowcast from './index'
import { locales, translate } from '../../utils/i18n'
import type { MinutelyWeather } from '../../types'

const t = locales.en

const currentTime = '2026-06-01T14:00'

function localTime(offsetMinutes: number): string {
  const d = new Date(currentTime)
  d.setMinutes(d.getMinutes() + offsetMinutes)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

function minutely(precip: number[], chance: number[] = []): MinutelyWeather {
  return {
    time: precip.map((_, i) => localTime(i * 15)),
    precipitation: precip,
    precipitation_probability: chance,
  }
}

describe('Nowcast', () => {
  it('renders nothing without data', () => {
    const { container } = render(<Nowcast currentTime={currentTime} t={t} />)
    expect(container).toBeEmptyDOMElement()
  })

  it('shows the dry message when there is no rain', () => {
    render(<Nowcast minutely={minutely([0, 0, 0, 0], [0, 5, 10, 10])} currentTime={currentTime} t={t} />)
    expect(screen.getByText(t.nowcastDry)).toBeInTheDocument()
  })

  it('shows the chance message when rain is likely but not expected', () => {
    render(<Nowcast minutely={minutely([0, 0, 0, 0], [10, 50, 30, 10])} currentTime={currentTime} t={t} />)
    expect(screen.getByText(translate(t.nowcastChance, { chance: 50 }))).toBeInTheDocument()
  })

  it('shows when rain starts', () => {
    // 14:00 dry, 14:15 dry, 14:30 rain
    render(<Nowcast minutely={minutely([0, 0, 0.5, 0.2], [10, 10, 80, 70])} currentTime={currentTime} t={t} />)
    expect(screen.getByText(/Rain starts at/)).toBeInTheDocument()
    expect(screen.getByText(/30 minutes/)).toBeInTheDocument()
  })

  it('shows when rain stops', () => {
    render(<Nowcast minutely={minutely([0.5, 0.4, 0, 0], [80, 70, 10, 0])} currentTime={currentTime} t={t} />)
    expect(screen.getByText(/It stops at/)).toBeInTheDocument()
    expect(screen.getByText(/30 minutes/)).toBeInTheDocument()
  })

  it('shows that rain continues when it never stops in the window', () => {
    render(<Nowcast minutely={minutely([0.5, 0.4, 0.3, 0.2], [80, 70, 60, 60])} currentTime={currentTime} t={t} />)
    expect(screen.getByText(t.nowcastContinues)).toBeInTheDocument()
  })

  it('shows only slots at or after the current time', () => {
    // first slot is before currentTime
    const m: MinutelyWeather = {
      time: ['2026-06-01T13:45', '2026-06-01T14:00', '2026-06-01T14:15'],
      precipitation: [0.5, 0, 0],
      precipitation_probability: [50, 0, 0],
    }
    render(<Nowcast minutely={m} currentTime={currentTime} t={t} />)
    expect(screen.getByText(t.nowcastDry)).toBeInTheDocument()
    expect(screen.getAllByText('14:00').length).toBeGreaterThan(0)
    expect(screen.queryByText('13:45')).not.toBeInTheDocument()
  })

  it('uses the dry, light, moderate and heavy bar styles', () => {
    // negative amounts are clamped to zero
    render(<Nowcast minutely={minutely([-0.1, 0.05, 0.9, 2.6])} currentTime={currentTime} t={t} />)
    const bars = [...document.querySelectorAll('.nowcast-bar')]
    expect(bars.map((b) => b.className)).toEqual([
      'nowcast-bar',
      'nowcast-bar nowcast-bar-damp',
      'nowcast-bar nowcast-bar-moderate',
      'nowcast-bar nowcast-bar-wet',
    ])
  })

  it('treats missing precipitation and chance arrays as zero', () => {
    const m: MinutelyWeather = { time: [localTime(0), localTime(15)] }
    render(<Nowcast minutely={m} currentTime={currentTime} t={t} />)
    expect(screen.getByText(t.nowcastDry)).toBeInTheDocument()
    const bar = document.querySelector('.nowcast-bar')
    expect(bar?.getAttribute('title')).toContain('0.00 mm')
    expect(bar?.getAttribute('title')).toContain('0%')
  })

  it('uses inches in bar labels when the rain unit is inch', () => {
    // the API sends precipitation in inches when the unit is inch
    render(
      <Nowcast minutely={minutely([0.1, 0], [80, 0])} currentTime={currentTime} rainUnit="inch" t={t} />
    )
    const bar = document.querySelector('.nowcast-bar')
    expect(bar?.getAttribute('title')).toContain('0.10 in')
  })

  it('shows the demo nowcast with the demo switch on', async () => {
    window.history.replaceState({}, '', '/?nowcast=demo')
    try {
      vi.resetModules()
      const { render: freshRender } = await import('@testing-library/react')
      const DemoNowcast = (await import('./index')).default
      const utils = freshRender(<DemoNowcast currentTime="" t={t} />)
      expect(utils.getByText(t.nowcastDemo)).toBeInTheDocument()
      expect(utils.container.querySelectorAll('.nowcast-bar')).toHaveLength(8)
      utils.unmount()
    } finally {
      window.history.replaceState({}, '', '/')
    }
  })

  it('starts the demo slots at the current time when it is given', async () => {
    window.history.replaceState({}, '', '/?nowcast=demo')
    try {
      vi.resetModules()
      const { render: freshRender } = await import('@testing-library/react')
      const DemoNowcast = (await import('./index')).default
      const utils = freshRender(<DemoNowcast currentTime={currentTime} t={t} />)
      expect(utils.getAllByText('14:00').length).toBeGreaterThan(0)
      expect(utils.container.querySelectorAll('.nowcast-bar')).toHaveLength(8)
      utils.unmount()
    } finally {
      window.history.replaceState({}, '', '/')
    }
  })

  it('uses the current time as the start of the demo slots when it is missing', async () => {
    window.history.replaceState({}, '', '/?nowcast=demo')
    try {
      vi.resetModules()
      const { render: freshRender } = await import('@testing-library/react')
      const DemoNowcast = (await import('./index')).default
      const utils = freshRender(<DemoNowcast currentTime="" t={t} />)
      const bars = [...utils.container.querySelectorAll('.nowcast-bar')]
      expect(bars).toHaveLength(8)
      // the fallback start time is the module load time, so every label is a valid HH:MM
      for (const label of utils.container.querySelectorAll('.nowcast-time')) {
        expect(label.textContent).toMatch(/^\d{2}:\d{2}$/)
      }
      utils.unmount()
    } finally {
      window.history.replaceState({}, '', '/')
    }
  })

  it('uses the normal view when the demo switch cannot be read', async () => {
    vi.resetModules()
    const spy = vi.spyOn(globalThis, 'URLSearchParams').mockImplementation(function () {
      throw new Error('no URL')
    })
    try {
      const { render: freshRender } = await import('@testing-library/react')
      const DemoNowcast = (await import('./index')).default
      const utils = freshRender(
        <DemoNowcast minutely={minutely([0, 0])} currentTime={currentTime} t={t} />
      )
      expect(utils.getByText(t.nowcastDry)).toBeInTheDocument()
      utils.unmount()
    } finally {
      spy.mockRestore()
    }
  })
})
