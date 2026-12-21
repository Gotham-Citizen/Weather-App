import { describe, it, expect, vi } from 'vitest'
import { readFileSync } from 'node:fs'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import axe from 'axe-core'
import App from './App'
import { locales } from './utils/i18n'
import { jsonResponse, mockApi } from './test/api'

// jsdom has no layout or real CSS, so axe cannot measure colors here.
// Contrast is checked against the theme tokens in styles/index.css.
const axeOptions = { rules: { 'color-contrast': { enabled: false } } }

// these rules must run and pass on every view, so a missing landmark, language or
// title cannot pass silently. The skip link, single <main> and single <h1> are
// checked in expectPageStructure: in jsdom the skip-link rule needs the offscreen
// CSS to apply, and landmark-one-main and page-has-heading-one come back incomplete.
const requiredRules = ['bypass', 'region', 'landmark-unique', 'heading-order', 'html-has-lang', 'document-title']

async function expectNoViolations() {
  const results = await axe.run(document, axeOptions)
  const problems = results.violations.map(
    (v) => `${v.id}: ${v.help} -> ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`
  )
  expect(problems).toEqual([])

  for (const id of requiredRules) {
    expect(results.passes.some((r) => r.id === id), `axe rule ${id} did not run`).toBe(true)
  }
}

// checks the page frame that must stay the same in every view and language
function expectPageStructure(skipLinkName: string = locales.en.skipToContent) {
  const skipLink = screen.getByRole('link', { name: skipLinkName })
  expect(skipLink).toHaveAttribute('href', '#main')
  expect(document.getElementById('main')).toHaveAttribute('tabindex', '-1')

  const focusable = document.querySelectorAll<HTMLElement>(
    'a[href], button, input, select, textarea, [tabindex]:not([tabindex="-1"])'
  )
  expect(focusable[0]).toBe(skipLink)

  expect(screen.getAllByRole('banner')).toHaveLength(1)
  expect(screen.getAllByRole('main')).toHaveLength(1)

  const levels = screen.getAllByRole('heading').map((h) => Number(h.tagName.slice(1)))
  expect(levels.filter((level) => level === 1)).toHaveLength(1)
  for (let i = 1; i < levels.length; i++) {
    expect(levels[i] - levels[i - 1]).toBeLessThanOrEqual(1)
  }
}

describe('App accessibility (axe)', () => {
  it('has no violations on the first page', async () => {
    render(<App />)
    expectPageStructure()
    await expectNoViolations()
  })

  it('has no violations when the dashboard is shown', async () => {
    const user = userEvent.setup()
    mockApi()
    render(<App />)

    await user.type(screen.getByPlaceholderText('Search city...'), 'Paris')
    await user.click(screen.getByRole('button', { name: 'Search' }))
    await screen.findByText(/Paris/)

    expectPageStructure()
    await expectNoViolations()
  })

  it('gives the search input a visible focus outline when reached by Tab', async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.tab() // skip link
    await user.tab() // search input
    const input = screen.getByPlaceholderText('Search city...')
    expect(input).toHaveFocus()
    expect(input.matches(':focus-visible')).toBe(true)

    // jsdom does not apply the CSS files, so check the rules in styles/App.css:
    // the bar border and glow show focus, and the input adds no second ring
    const css = readFileSync('styles/App.css', 'utf8')
    const barRule = css.match(/\.search-bar:focus-within\s*\{[^}]*\}/)?.[0]
    expect(barRule, 'missing .search-bar:focus-within rule').toBeDefined()
    expect(barRule).toMatch(/border-color:\s*var\(--accent\)/)
    expect(barRule).toMatch(/box-shadow:/)
    const inputRule = css.match(/\.search-bar input:focus-visible\s*\{[^}]*\}/)?.[0]
    expect(inputRule, 'missing .search-bar input:focus-visible rule').toBeDefined()
    expect(inputRule).toMatch(/outline:\s*none/)
  })

  it('has no violations in the daily detail view', async () => {
    const user = userEvent.setup()
    mockApi()
    render(<App />)

    await user.type(screen.getByPlaceholderText('Search city...'), 'Paris')
    await user.click(screen.getByRole('button', { name: 'Search' }))
    await screen.findByText(/Paris/)
    await user.click(screen.getByRole('button', { name: '10-Day Forecast' }))
    await screen.findByRole('button', { name: 'Back' })

    expectPageStructure()
    await expectNoViolations()
  })

  it('has no violations in the error state', async () => {
    const user = userEvent.setup()
    mockApi({ geo: () => jsonResponse({ results: [] }) })
    render(<App />)

    await user.type(screen.getByPlaceholderText('Search city...'), 'Nowhere')
    await user.click(screen.getByRole('button', { name: 'Search' }))
    // the alert is always mounted, so wait for its text, not for the element
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('City not found'))

    expectPageStructure()
    await expectNoViolations()
  })

  it('has no violations in the loading state', async () => {
    const user = userEvent.setup()
    // a request that never settles keeps the loading message on screen
    vi.stubGlobal('fetch', vi.fn(() => new Promise<Response>(() => {})))
    render(<App />)

    await user.type(screen.getByPlaceholderText('Search city...'), 'Paris')
    await user.click(screen.getByRole('button', { name: 'Search' }))
    // the status region is always mounted, so wait for its text, not for the element
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Loading...'))

    expectPageStructure()
    await expectNoViolations()
  })
})

describe.each(['es', 'zh'] as const)('App accessibility in %s', (lang) => {
  const t = locales[lang]

  it('has no violations and keeps headings, labels and landmarks in the dashboard and detail view', async () => {
    window.history.replaceState({}, '', `/?lang=${lang}`)
    try {
      const user = userEvent.setup()
      mockApi()
      render(<App />)

      expect(document.documentElement.lang).toBe(t.htmlLang)
      expect(document.title).toBe(t.appTitle)

      await user.type(screen.getByPlaceholderText(t.searchPlaceholder), 'Paris')
      await user.click(screen.getByRole('button', { name: t.search }))
      await screen.findByText(/Paris/)

      expect(screen.getByRole('heading', { level: 2, name: t.dailyTitle })).toBeInTheDocument()
      expectPageStructure(t.skipToContent)
      await expectNoViolations()

      await user.click(screen.getByRole('button', { name: t.dailyTitle }))
      await screen.findByRole('button', { name: t.back })

      expectPageStructure(t.skipToContent)
      await expectNoViolations()
    } finally {
      window.history.replaceState({}, '', '/')
    }
  })
})

// Color contrast with axe's own color math. jsdom has no layout, so the axe
// color-contrast rule cannot run here; instead we read the tokens from the CSS
// and check the text colors against the glass card over every weather gradient
// stop. The glass layer is blended over each stop with axe's flattenColors.
const tokensCss = readFileSync('styles/index.css', 'utf8')

interface AxeColor {
  parseString(text: string): AxeColor
}
interface AxeColorUtils {
  Color: new () => AxeColor
  getContrast(bg: AxeColor, fg: AxeColor): number
  flattenColors(fg: AxeColor, bg: AxeColor): AxeColor
}
const colorUtils = (axe.commons as unknown as { color: AxeColorUtils }).color

function tokenBlock(selector: string): Record<string, string> {
  const start = tokensCss.indexOf(selector)
  if (start === -1) throw new Error(`${selector} is missing in styles/index.css`)
  const open = tokensCss.indexOf('{', start)
  const close = tokensCss.indexOf('}', open)
  const tokens: Record<string, string> = {}
  for (const line of tokensCss.slice(open + 1, close).split(';')) {
    const match = line.match(/(--[a-z0-9-]+)\s*:\s*(.+)/)
    if (match) tokens[match[1]] = match[2].trim()
  }
  return tokens
}

function parseColor(value: string): AxeColor {
  const color = new colorUtils.Color()
  color.parseString(value)
  return color
}

function contrast(bg: AxeColor | string, fg: AxeColor | string): number {
  const bgColor = typeof bg === 'string' ? parseColor(bg) : bg
  const fgColor = typeof fg === 'string' ? parseColor(fg) : fg
  return colorUtils.getContrast(bgColor, fgColor)
}

function stops(gradient: string): string[] {
  return gradient.match(/#[0-9a-fA-F]{6}/g) ?? []
}

const rootTokens = tokenBlock(':root')

// which gradient belongs to which theme, same as getWeatherLookup in App.tsx
const lightBackgrounds = ['--weather-bg-clear', '--weather-bg-mainly-clear', '--weather-bg-snow']
const darkBackgrounds = [
  '--weather-bg-default',
  '--weather-bg-partly-cloudy',
  '--weather-bg-overcast',
  '--weather-bg-fog',
  '--weather-bg-rain',
  '--weather-bg-thunder',
]

const themes = [
  { name: 'light', tokens: tokenBlock('body[data-weather-bg="light"]'), backgrounds: lightBackgrounds },
  { name: 'dark', tokens: tokenBlock('body[data-weather-bg="dark"]'), backgrounds: darkBackgrounds },
]

// the rules in styles/App.css that color text with --text-muted, with any opacity they set
const appCss = readFileSync('styles/App.css', 'utf8')
const mutedTextRules = (appCss.match(/\.[a-z0-9-][^{}]*\{[^}]*\}/g) ?? [])
  .filter((rule) => /color:\s*var\(--text-muted\)/.test(rule))
  .map((rule) => ({
    selector: rule.slice(0, rule.indexOf('{')).trim(),
    opacity: Number(rule.match(/opacity:\s*([0-9.]+)/)?.[1] ?? 1),
  }))

function withAlpha(hex: string, alpha: number): string {
  const n = parseInt(hex.slice(1), 16)
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`
}

describe('Theme color contrast (axe color math)', () => {
  it.each(themes)('$name theme: text tokens have 4.5:1 on the glass card over every weather background', ({ tokens, backgrounds }) => {
    for (const token of ['--text', '--text-muted', '--accent']) {
      const fg = tokens[token]
      expect(fg, `${token} is not defined`).toBeDefined()

      for (const bgToken of backgrounds) {
        const gradient = rootTokens[bgToken]
        expect(gradient, `${bgToken} is not defined`).toBeDefined()

        for (const stop of stops(gradient)) {
          const bg = colorUtils.flattenColors(parseColor(tokens['--glass-bg']), parseColor(stop))
          const ratio = contrast(bg, fg)
          expect(ratio, `${token} (${fg}) on ${bgToken} ${stop}`).toBeGreaterThanOrEqual(4.5)
        }
      }
    }
  })

  it.each(themes)('$name theme: --text-muted at its CSS opacity has 4.5:1 on the glass card over every weather background', ({ tokens, backgrounds }) => {
    expect(mutedTextRules.length, 'no muted text rules found in styles/App.css').toBeGreaterThan(0)
    const fg = tokens['--text-muted']
    expect(fg, '--text-muted is not defined').toBeDefined()

    for (const { selector, opacity } of mutedTextRules) {
      for (const bgToken of backgrounds) {
        const gradient = rootTokens[bgToken]
        expect(gradient, `${bgToken} is not defined`).toBeDefined()

        for (const stop of stops(gradient)) {
          const bg = colorUtils.flattenColors(parseColor(tokens['--glass-bg']), parseColor(stop))
          // text with opacity is blended with the card behind it before contrast is measured
          const text = colorUtils.flattenColors(parseColor(withAlpha(fg, opacity)), bg)
          const ratio = contrast(bg, text)
          expect(ratio, `${selector} (--text-muted at opacity ${opacity}) on ${bgToken} ${stop}`).toBeGreaterThanOrEqual(4.5)
        }
      }
    }
  })

  it.each(themes)('$name theme: --on-accent has 4.5:1 on --accent', ({ tokens }) => {
    expect(contrast(tokens['--accent'], tokens['--on-accent'])).toBeGreaterThanOrEqual(4.5)
  })

  // the error message has the glass surface, so check its text against the
  // glass blended over every stop of the weather backgrounds of that theme
  it.each(themes)('$name theme: --color-error has 4.5:1 on the error message over every weather background', ({ tokens, backgrounds }) => {
    // same cascade as the CSS: the theme block wins, otherwise :root applies
    const fg = tokens['--color-error'] ?? rootTokens['--color-error']
    expect(fg, '--color-error is not defined').toBeDefined()
    const glass = tokens['--glass-bg']
    expect(glass, '--glass-bg is not defined').toBeDefined()

    for (const bgToken of backgrounds) {
      const gradient = rootTokens[bgToken]
      expect(gradient, `${bgToken} is not defined`).toBeDefined()

      for (const stop of stops(gradient)) {
        const bg = colorUtils.flattenColors(parseColor(glass), parseColor(stop))
        const ratio = contrast(bg, fg)
        expect(ratio, `--color-error (${fg}) on ${bgToken} ${stop}`).toBeGreaterThanOrEqual(4.5)
      }
    }
  })

  it.each([
    ['good', '--aqi-good-text', '--aqi-good'],
    ['moderate', '--aqi-moderate-text', '--aqi-moderate'],
    ['sensitive', '--aqi-sensitive-text', '--aqi-sensitive'],
    ['unhealthy', '--aqi-unhealthy-text', '--aqi-unhealthy'],
    ['very unhealthy', '--aqi-very-unhealthy-text', '--aqi-very-unhealthy'],
    ['hazardous', '--aqi-hazardous-text', '--aqi-hazardous'],
  ])('AQI %s badge text has 4.5:1 on its background', (_name, fgToken, bgToken) => {
    expect(contrast(rootTokens[bgToken], rootTokens[fgToken]), `${fgToken} on ${bgToken}`).toBeGreaterThanOrEqual(4.5)
  })

  it('--color-error has 4.5:1 on the default background', () => {
    for (const stop of stops(rootTokens['--weather-bg-default'])) {
      expect(contrast(stop, rootTokens['--color-error']), `--color-error on ${stop}`).toBeGreaterThanOrEqual(4.5)
    }
  })
})
