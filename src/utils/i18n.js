// Locale registry and helpers, shared by all components.
import en from './locales/en/translation.js'
import es from './locales/es/translation.js'
import zh from './locales/zh/translation.js'

export const locales = { en, es, zh }

// the browser language picks the text; English is the fallback
// ?lang=es in the URL wins over it, to test the other languages
export function detectLanguage(search = window.location.search) {
  try {
    const wanted = (new URLSearchParams(search).get('lang') || '').toLowerCase().slice(0, 2)
    if (locales[wanted]) return wanted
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
export function translate(text, vars) {
  if (!vars) return text
  return text.replace(/\{(\w+)\}/g, (match, key) => (vars[key] ?? match))
}
