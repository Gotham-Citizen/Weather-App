import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import appSource from './App.tsx?raw'
import weatherSource from './lib/weather.ts?raw'

// vitest runs from the project root
const tokensCss = readFileSync('styles/index.css', 'utf8')
const appCss = readFileSync('styles/App.css', 'utf8')

const componentSources = import.meta.glob<string>('./components/**/*.tsx', {
  query: '?raw',
  import: 'default',
  eager: true,
})

const componentFiles = Object.entries(componentSources)
  .filter(([path]) => !path.endsWith('.test.tsx'))
  .map(([, source]) => source)

// a misspelled CSS variable would leave the element on its fallback or inherit
// color with no error, so check every token the code uses is defined in the CSS
function expectAllDefined(names: Iterable<string>) {
  const used = [...names]
  expect(used.length).toBeGreaterThan(0)

  for (const name of used) {
    expect(tokensCss, `${name} is missing in styles/index.css`).toMatch(
      new RegExp(`${name}\\s*:`)
    )
  }
}

describe('CSS tokens', () => {
  it('defines every --weather-bg-* token that lib/weather.ts uses', () => {
    expectAllDefined(weatherSource.match(/--weather-bg-[a-z-]+/g) ?? [])
  })

  it('defines every var(--*) token used in App.css and the src components', () => {
    const names = new Set<string>()
    for (const source of [appSource, weatherSource, appCss, ...componentFiles]) {
      for (const match of source.matchAll(/var\((--[a-z0-9-]+)\)/g)) {
        names.add(match[1])
      }
    }
    expectAllDefined(names)
  })
})

// tokens with a px value, by group, e.g. { '--type-size-sm': 13 }
function pxTokens(group: string): Record<string, number> {
  const found: Record<string, number> = {}
  for (const match of tokensCss.matchAll(new RegExp(`${group}-[a-z0-9]+:\\s*(\\d+)px`, 'g'))) {
    found[match[0].split(':')[0]] = Number(match[1])
  }
  return found
}

describe('typography tokens', () => {
  it('type sizes come from one 1.25 scale on a 16px base', () => {
    // 16 x 1.25^k, rounded; the 11px overline is the minimum readable size
    const scale = [11, 13, 16, 20, 25, 31, 39, 49, 61]
    const values = Object.values(pxTokens('--type-size')).sort((a, b) => a - b)
    expect(values).toEqual(scale)

    for (const value of values.filter((v) => v > 11)) {
      const onScale = [-2, -1, 0, 1, 2, 3, 4, 5, 6].some((k) => Math.round(16 * 1.25 ** k) === value)
      expect(onScale, `${value}px is off the scale`).toBe(true)
    }
  })

  it('uses at most three font weights', () => {
    const weights = [...tokensCss.matchAll(/--type-weight-[a-z]+:\s*(\d+);/g)].map((m) => Number(m[1]))
    expect(weights.length).toBeGreaterThan(0)
    expect(weights.length).toBeLessThanOrEqual(3)
    for (const weight of weights) {
      expect(weight).toBeGreaterThanOrEqual(100)
      expect(weight).toBeLessThanOrEqual(900)
    }

    const declared = [...appCss.matchAll(/font-weight:\s*([^;]+);/g)].map((m) => m[1].trim())
    for (const value of declared) {
      expect(value, `raw font-weight ${value} in App.css`).toMatch(/^var\(--type-weight-[a-z]+\)$/)
    }
    expect(new Set(declared).size).toBeLessThanOrEqual(3)
  })

  it('uses only scale tokens for font sizes in App.css', () => {
    const declared = [...appCss.matchAll(/font-size:\s*([^;]+);/g)].map((m) => m[1].trim())
    expect(declared.length).toBeGreaterThan(0)
    for (const value of declared) {
      expect(value, `raw font-size ${value} in App.css`).toMatch(/^var\(--type-size-[a-z0-9]+\)$/)
    }
  })

  it('has no raw font sizes in the src components', () => {
    for (const source of [appSource, ...componentFiles]) {
      expect(source).not.toMatch(/fontSize\s*=/)
      expect(source).not.toMatch(/font-size\s*:/)
    }
  })
})
