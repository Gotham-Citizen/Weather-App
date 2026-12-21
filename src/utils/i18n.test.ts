import { describe, it, expect, vi } from 'vitest'
import { locales, detectLanguage, translate } from './i18n'

describe('translate', () => {
  it('returns the text as is when there are no vars', () => {
    expect(translate('Hello')).toBe('Hello')
  })

  it('replaces placeholders', () => {
    expect(translate('Stops at {time} in {minutes} minutes', { time: '14:30', minutes: 30 }))
      .toBe('Stops at 14:30 in 30 minutes')
  })

  it('keeps unknown placeholders', () => {
    expect(translate('Chance {chance}% {missing}', { chance: 40 })).toBe('Chance 40% {missing}')
  })
})

describe('detectLanguage', () => {
  it('prefers the lang query parameter', () => {
    expect(detectLanguage('?lang=es')).toBe('es')
    expect(detectLanguage('?lang=ZH')).toBe('zh')
  })

  it('ignores an unknown lang parameter', () => {
    vi.spyOn(window.navigator, 'language', 'get').mockReturnValue('fr-FR')
    expect(detectLanguage('?lang=de')).toBe('en')
  })

  it('falls back to the browser language', () => {
    vi.spyOn(window.navigator, 'language', 'get').mockReturnValue('es-MX')
    expect(detectLanguage('')).toBe('es')
    vi.spyOn(window.navigator, 'language', 'get').mockReturnValue('zh-CN')
    expect(detectLanguage('')).toBe('zh')
  })

  it('uses English for other browser languages', () => {
    vi.spyOn(window.navigator, 'language', 'get').mockReturnValue('fr-FR')
    expect(detectLanguage('')).toBe('en')
  })

  it('uses English when the browser reports no language', () => {
    vi.spyOn(window.navigator, 'language', 'get').mockReturnValue('')
    expect(detectLanguage('')).toBe('en')
  })

  it('falls back to the browser language when the query cannot be read', () => {
    vi.spyOn(window.navigator, 'language', 'get').mockReturnValue('es-MX')
    const spy = vi.spyOn(globalThis, 'URLSearchParams').mockImplementation(function () {
      throw new Error('no URL')
    })
    try {
      expect(detectLanguage('?lang=en')).toBe('es')
    } finally {
      spy.mockRestore()
    }
  })
})

describe('locale files', () => {
  it('all locales share the same keys', () => {
    const enKeys = Object.keys(locales.en).sort()
    for (const lang of ['es', 'zh'] as const) {
      expect(Object.keys(locales[lang]).sort()).toEqual(enKeys)
      expect(Object.keys(locales[lang].errors).sort()).toEqual(Object.keys(locales.en.errors).sort())
      expect(Object.keys(locales[lang].conditions).sort()).toEqual(Object.keys(locales.en.conditions).sort())
    }
  })
})
