import { vi } from 'vitest'
import { aqiResponse, forecastResponse } from './fixtures'

export function jsonResponse(body: unknown, ok = true, status = 200) {
  return {
    ok,
    status,
    json: async () => body,
  } as Response
}

export function mockApi(overrides: { forecast?: () => Response; aqi?: () => Response; geo?: () => Response; reverse?: () => Response } = {}) {
  const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
    const url = String(input)
    if (url.includes('geocoding-api')) {
      return overrides.geo
        ? overrides.geo()
        : jsonResponse({ results: [{ name: 'Paris', latitude: 48.85, longitude: 2.35, country_code: 'FR', timezone: 'Europe/Paris' }] })
    }
    if (url.includes('air-quality-api')) {
      return overrides.aqi ? overrides.aqi() : jsonResponse(aqiResponse)
    }
    if (url.includes('api.open-meteo.com')) {
      return overrides.forecast ? overrides.forecast() : jsonResponse(forecastResponse)
    }
    if (url.includes('bigdatacloud')) {
      return overrides.reverse
        ? overrides.reverse()
        : jsonResponse({ city: 'Lyon', countryCode: 'FR' })
    }
    throw new Error(`Unexpected fetch: ${url}`)
  })
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}
