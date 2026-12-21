import { describe, it, expect } from 'vitest'
import {
  UNKNOWN_EMOJI,
  getWeatherEmoji,
  formatTime,
  formatHour,
  formatRain,
  rainBarHeight,
  RAIN_BAR_WET_HEIGHT,
} from './weather'

describe('getWeatherEmoji', () => {
  it('returns the emoji for a known code', () => {
    expect(getWeatherEmoji(0)).toBe('☀️')
    expect(getWeatherEmoji(95)).toBe('⛈️')
  })

  it('returns the fallback emoji for an unknown code', () => {
    expect(getWeatherEmoji(12345)).toBe(UNKNOWN_EMOJI)
  })

})

describe('formatTime and formatHour', () => {
  it('formats a local time as HH:MM', () => {
    expect(formatTime('2026-06-01T14:05')).toBe('14:05')
    expect(formatHour('2026-06-01T09:30')).toBe('09:00')
  })

  it('returns a placeholder when time is missing', () => {
    expect(formatTime(undefined)).toBe('--:--')
    expect(formatTime(null)).toBe('--:--')
  })
})

describe('formatRain', () => {
  it('formats mm with one decimal for larger amounts', () => {
    expect(formatRain(4.2, 'mm')).toBe('4.2 mm')
  })

  it('uses two decimals for small mm amounts', () => {
    expect(formatRain(0.03, 'mm')).toBe('0.03 mm')
  })

  it('converts mm to inches and uses the given label', () => {
    expect(formatRain(25.4, 'inch', 'in')).toBe('1.00 in')
  })

  it('uses three decimals for very small inch amounts', () => {
    expect(formatRain(0.03, 'inch', 'in')).toBe('0.001 in')
  })
})

describe('rainBarHeight', () => {
  it('returns a thin bar when there is no rain', () => {
    expect(rainBarHeight(0, 3)).toBeLessThan(RAIN_BAR_WET_HEIGHT)
    expect(rainBarHeight(-1, 3)).toBeLessThan(RAIN_BAR_WET_HEIGHT)
  })

  it('gives any rain at least the wet height', () => {
    expect(rainBarHeight(0.01, 3)).toBeGreaterThanOrEqual(RAIN_BAR_WET_HEIGHT)
  })

  it('reaches 100% at the top of the scale', () => {
    expect(rainBarHeight(3, 3)).toBe(100)
    expect(rainBarHeight(10, 10)).toBe(100)
  })

  it('clamps the maximum to the minimum light-rain scale', () => {
    // maxMm of 0.2 is lifted to 1, so 0.2 mm gets the same height as with maxMm 1
    expect(rainBarHeight(0.2, 0.2)).toBe(rainBarHeight(0.2, 1))
  })

  it('uses the minimum scale when the largest amount is zero', () => {
    expect(rainBarHeight(0.2, 0)).toBe(rainBarHeight(0.2, 1))
  })
})
