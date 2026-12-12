// Locale registry and helpers, shared by all components.
import en from './locales/en/translation'
import es from './locales/es/translation'
import zh from './locales/zh/translation'
import type { Language, Translation } from '../types'

export const locales: Record<Language, Translation> = { en, es, zh }

// the browser language picks the text; English is the fallback
// ?lang=es in the URL wins over it, to test the other languages
export function detectLanguage(search: string = window.location.search): Language {
  try {
    const wanted = (new URLSearchParams(search).get('lang') || '').toLowerCase().slice(0, 2)
    if (wanted in locales) return wanted as Language
  } catch {
    // no URL query: fall through to the browser language
  }
  try {
    const browser = (navigator.language || 'en').toLowerCase()
    if (browser.startsWith('zh')) return 'zh'
    if (browser.startsWith('es')) return 'es'
  } catch {
    // no navigator: fall through to English
  }
  return 'en'
}

// replace {name} placeholders with values
export function translate(text: string, vars?: Record<string, string | number>): string {
  if (!vars) return text
  return text.replace(/\{(\w+)\}/g, (match, key: string) => {
    const value = vars[key]
    return value === undefined ? match : String(value)
  })
}
