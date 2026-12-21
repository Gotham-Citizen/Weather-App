import { describe, it, expect, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from './App'
import { aqiResponse, forecastResponse } from './test/fixtures'
import { jsonResponse, mockApi } from './test/api'

describe('App', () => {
  it('shows the title and search bar', () => {
    render(<App />)
    expect(screen.getByRole('heading', { name: 'Weather' })).toBeInTheDocument()
    expect(screen.getByPlaceholderText('Search city...')).toBeInTheDocument()
  })

  it('searches a city and shows the weather dashboard', async () => {
    const user = userEvent.setup()
    const fetchMock = mockApi()
    render(<App />)

    await user.type(screen.getByPlaceholderText('Search city...'), 'Paris')
    await user.click(screen.getByRole('button', { name: 'Search' }))

    expect(await screen.findByText(/Paris/)).toBeInTheDocument()
    expect(screen.getByText('22', { selector: '.temp' })).toBeInTheDocument()
    expect(screen.getByText('Rain Nowcast')).toBeInTheDocument()
    expect(screen.getByText('Hourly Forecast')).toBeInTheDocument()
    expect(screen.getByText('10-Day Forecast')).toBeInTheDocument()

    const forecastCall = fetchMock.mock.calls.map((c) => String(c[0])).find((u) => u.includes('/v1/forecast'))
    expect(forecastCall).toContain('temperature_unit=celsius')
    expect(forecastCall).toContain('latitude=48.85')
  })

  it('shows an error when the city is not found', async () => {
    const user = userEvent.setup()
    mockApi({ geo: () => jsonResponse({ results: [] }) })
    render(<App />)

    await user.type(screen.getByPlaceholderText('Search city...'), 'Nowhere')
    await user.click(screen.getByRole('button', { name: 'Search' }))

    expect(await screen.findByText('City not found')).toBeInTheDocument()
  })

  it('shows an error when the forecast request fails', async () => {
    const user = userEvent.setup()
    mockApi({ forecast: () => jsonResponse({ reason: 'bad place' }, false, 400) })
    render(<App />)

    await user.type(screen.getByPlaceholderText('Search city...'), 'Paris')
    await user.click(screen.getByRole('button', { name: 'Search' }))

    expect(await screen.findByText(/Failed to fetch weather data \(400\) bad place/)).toBeInTheDocument()
  })

  it('shows an error when the air quality request fails', async () => {
    const user = userEvent.setup()
    mockApi({ aqi: () => jsonResponse({}, false, 503) })
    render(<App />)

    await user.type(screen.getByPlaceholderText('Search city...'), 'Paris')
    await user.click(screen.getByRole('button', { name: 'Search' }))

    expect(await screen.findByText(/Failed to fetch air quality data \(503\)/)).toBeInTheDocument()
  })

  it('fetches again in fahrenheit when the unit changes', async () => {
    const user = userEvent.setup()
    const fetchMock = mockApi()
    render(<App />)

    await user.type(screen.getByPlaceholderText('Search city...'), 'Paris')
    await user.click(screen.getByRole('button', { name: 'Search' }))
    await screen.findByText(/Paris/)

    await user.click(screen.getByRole('button', { name: '°F' }))

    await waitFor(() => {
      const calls = fetchMock.mock.calls.map((c) => String(c[0]))
      expect(calls.some((u) => u.includes('temperature_unit=fahrenheit') && u.includes('precipitation_unit=inch'))).toBe(true)
    })
    expect(screen.getByRole('button', { name: '°F' })).toHaveAttribute('aria-pressed', 'true')

    // clicking the active unit does not fetch again
    const countAfterF = fetchMock.mock.calls.length
    await user.click(screen.getByRole('button', { name: '°F' }))
    expect(fetchMock.mock.calls.length).toBe(countAfterF)

    // switching back to celsius fetches in celsius
    await user.click(screen.getByRole('button', { name: '°C' }))
    await waitFor(() => {
      const calls = fetchMock.mock.calls.map((c) => String(c[0]))
      expect(calls.filter((u) => u.includes('temperature_unit=celsius')).length).toBeGreaterThan(1)
    })
    expect(screen.getByRole('button', { name: '°C' })).toHaveAttribute('aria-pressed', 'true')
  })

  it('opens and closes the daily detail view', async () => {
    const user = userEvent.setup()
    mockApi()
    render(<App />)

    await user.type(screen.getByPlaceholderText('Search city...'), 'Paris')
    await user.click(screen.getByRole('button', { name: 'Search' }))
    await screen.findByText('10-Day Forecast')

    await user.click(screen.getByText('10-Day Forecast'))
    expect(screen.getByRole('button', { name: 'Back' })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Back' }))
    expect(screen.queryByRole('button', { name: 'Back' })).not.toBeInTheDocument()
    expect(screen.getByText('Hourly Forecast')).toBeInTheDocument()
  })

  it('uses geolocation and the reverse geocoder for My location', async () => {
    const user = userEvent.setup()
    mockApi()
    vi.stubGlobal('navigator', {
      ...navigator,
      language: 'en-US',
      geolocation: {
        getCurrentPosition: (ok: PositionCallback) =>
          ok({ coords: { latitude: 45.76, longitude: 4.83 } } as GeolocationPosition),
      },
    })
    render(<App />)

    await user.click(screen.getByRole('button', { name: 'Use my location' }))

    expect(await screen.findByText(/Lyon/)).toBeInTheDocument()
  })

  it('shows an error when location access fails', async () => {
    const user = userEvent.setup()
    mockApi()
    vi.stubGlobal('navigator', {
      ...navigator,
      language: 'en-US',
      geolocation: {
        getCurrentPosition: (_ok: PositionCallback, fail?: PositionErrorCallback) =>
          fail?.({ code: 1, message: 'denied' } as GeolocationPositionError),
      },
    })
    render(<App />)

    await user.click(screen.getByRole('button', { name: 'Use my location' }))
    expect(await screen.findByText('Location is not available. Allow location access and try again.')).toBeInTheDocument()
  })

  it('shows an error when the browser has no geolocation', async () => {
    const user = userEvent.setup()
    mockApi()
    vi.stubGlobal('navigator', { ...navigator, language: 'en-US', geolocation: undefined })
    render(<App />)

    await user.click(screen.getByRole('button', { name: 'Use my location' }))
    expect(await screen.findByText('Location is not available in this browser')).toBeInTheDocument()
  })

  it('shows an error when the geocoding request fails', async () => {
    const user = userEvent.setup()
    mockApi({ geo: () => jsonResponse({}, false, 500) })
    render(<App />)

    await user.type(screen.getByPlaceholderText('Search city...'), 'Paris')
    await user.click(screen.getByRole('button', { name: 'Search' }))

    expect(await screen.findByText('Geocoding failed')).toBeInTheDocument()
  })

  it('uses the locality when the reverse geocoder has no city', async () => {
    const user = userEvent.setup()
    mockApi({ reverse: () => jsonResponse({ locality: 'Villeurbanne', countryCode: 'FR' }) })
    vi.stubGlobal('navigator', {
      ...navigator,
      language: 'en-US',
      geolocation: {
        getCurrentPosition: (ok: PositionCallback) =>
          ok({ coords: { latitude: 45.76, longitude: 4.83 } } as GeolocationPosition),
      },
    })
    render(<App />)

    await user.click(screen.getByRole('button', { name: 'Use my location' }))
    expect(await screen.findByText(/Villeurbanne/)).toBeInTheDocument()
  })

  it('uses My location when the reverse geocoder fails', async () => {
    const user = userEvent.setup()
    mockApi({ reverse: () => jsonResponse({}, false, 500) })
    vi.stubGlobal('navigator', {
      ...navigator,
      language: 'en-US',
      geolocation: {
        getCurrentPosition: (ok: PositionCallback) =>
          ok({ coords: { latitude: 45.76, longitude: 4.83 } } as GeolocationPosition),
      },
    })
    render(<App />)

    await user.click(screen.getByRole('button', { name: 'Use my location' }))
    expect(await screen.findByText(/My location/)).toBeInTheDocument()
  })

  it('sets a dark background for rain from the weather code', async () => {
    const user = userEvent.setup()
    mockApi({
      forecast: () =>
        jsonResponse({
          ...forecastResponse,
          current: { ...forecastResponse.current, weather_code: 61 },
        }),
    })
    render(<App />)

    await user.type(screen.getByPlaceholderText('Search city...'), 'Paris')
    await user.click(screen.getByRole('button', { name: 'Search' }))
    await screen.findByText(/Paris/)

    await waitFor(() => expect(document.body.dataset.weatherBg).toBe('dark'))
    expect(document.body.style.background).toContain('var(--weather-bg-rain)')
  })

  it.each([
    [0, 'var(--weather-bg-clear)', 'light'],
    [2, 'var(--weather-bg-partly-cloudy)', 'dark'],
    [3, 'var(--weather-bg-overcast)', 'dark'],
    [45, 'var(--weather-bg-fog)', 'dark'],
    [71, 'var(--weather-bg-snow)', 'light'],
    [95, 'var(--weather-bg-thunder)', 'dark'],
    [999, 'var(--weather-bg-default)', 'dark'],
  ] as const)('sets the background and theme for weather code %i', async (code, bgVar, theme) => {
    const user = userEvent.setup()
    mockApi({
      forecast: () =>
        jsonResponse({
          ...forecastResponse,
          current: { ...forecastResponse.current, weather_code: code },
        }),
    })
    render(<App />)

    await user.type(screen.getByPlaceholderText('Search city...'), 'Paris')
    await user.click(screen.getByRole('button', { name: 'Search' }))
    await screen.findByText(/Paris/)

    await waitFor(() => expect(document.body.dataset.weatherBg).toBe(theme))
    expect(document.body.style.background).toContain(bgVar)
  })

  it('shows the forecast error without a reason when the body has none', async () => {
    const user = userEvent.setup()
    mockApi({ forecast: () => jsonResponse({}, false, 500) })
    render(<App />)

    await user.type(screen.getByPlaceholderText('Search city...'), 'Paris')
    await user.click(screen.getByRole('button', { name: 'Search' }))

    expect(await screen.findByText('Failed to fetch weather data (500)')).toBeInTheDocument()
  })

  it('uses the subdivision and no country when the reverse geocoder has only those', async () => {
    const user = userEvent.setup()
    mockApi({ reverse: () => jsonResponse({ principalSubdivision: 'Auvergne-Rhone-Alpes' }) })
    vi.stubGlobal('navigator', {
      ...navigator,
      language: 'en-US',
      geolocation: {
        getCurrentPosition: (ok: PositionCallback) =>
          ok({ coords: { latitude: 45.76, longitude: 4.83 } } as GeolocationPosition),
      },
    })
    render(<App />)

    await user.click(screen.getByRole('button', { name: 'Use my location' }))
    expect(await screen.findByText(/Auvergne-Rhone-Alpes/)).toBeInTheDocument()
  })

  it('uses My location when the reverse geocoder request throws', async () => {
    const user = userEvent.setup()
    mockApi({ reverse: () => { throw new Error('network') } })
    vi.stubGlobal('navigator', {
      ...navigator,
      language: 'en-US',
      geolocation: {
        getCurrentPosition: (ok: PositionCallback) =>
          ok({ coords: { latitude: 45.76, longitude: 4.83 } } as GeolocationPosition),
      },
    })
    render(<App />)

    await user.click(screen.getByRole('button', { name: 'Use my location' }))
    expect(await screen.findByText(/My location/)).toBeInTheDocument()
  })

  it('uses My location when the reverse geocoder returns no name', async () => {
    const user = userEvent.setup()
    mockApi({ reverse: () => jsonResponse({}) })
    vi.stubGlobal('navigator', {
      ...navigator,
      language: 'en-US',
      geolocation: {
        getCurrentPosition: (ok: PositionCallback) =>
          ok({ coords: { latitude: 45.76, longitude: 4.83 } } as GeolocationPosition),
      },
    })
    render(<App />)

    await user.click(screen.getByRole('button', { name: 'Use my location' }))
    expect(await screen.findByText(/My location/)).toBeInTheDocument()
  })

  it('ignores an empty search', () => {
    const fetchMock = mockApi()
    render(<App />)

    fireEvent.submit(screen.getByPlaceholderText('Search city...').closest('form')!)
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('does not fetch when the unit changes before a place is chosen', async () => {
    const user = userEvent.setup()
    const fetchMock = mockApi()
    render(<App />)

    await user.click(screen.getByRole('button', { name: '°F' }))
    expect(screen.getByRole('button', { name: '°F' })).toHaveAttribute('aria-pressed', 'true')
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('ignores an older forecast response after a newer request starts', async () => {
    const user = userEvent.setup()
    let resolveSlow: (r: Response) => void = () => {}
    const slow = new Promise<Response>((resolve) => { resolveSlow = resolve })
    let forecastCalls = 0
    vi.stubGlobal('fetch', vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input)
      if (url.includes('geocoding-api')) {
        return jsonResponse({ results: [{ name: 'Paris', latitude: 48.85, longitude: 2.35, country_code: 'FR', timezone: 'Europe/Paris' }] })
      }
      if (url.includes('air-quality-api')) return jsonResponse(aqiResponse)
      if (url.includes('api.open-meteo.com')) {
        forecastCalls += 1
        if (forecastCalls === 1) return slow
        return jsonResponse({ ...forecastResponse, current: { ...forecastResponse.current, temperature_2m: 22 } })
      }
      throw new Error(`Unexpected fetch: ${url}`)
    }))
    render(<App />)

    await user.type(screen.getByPlaceholderText('Search city...'), 'Paris')
    await user.click(screen.getByRole('button', { name: 'Search' }))
    await user.click(screen.getByRole('button', { name: '\u00b0F' }))
    expect(await screen.findByText('22', { selector: '.temp' })).toBeInTheDocument()

    resolveSlow(jsonResponse({ ...forecastResponse, current: { ...forecastResponse.current, temperature_2m: 11 } }))
    await new Promise((r) => setTimeout(r, 0))
    expect(screen.getByText('22', { selector: '.temp' })).toBeInTheDocument()
    expect(screen.queryByText('11')).not.toBeInTheDocument()
  })

  it('ignores an error from an older forecast request', async () => {
    const user = userEvent.setup()
    let rejectSlow: (e: unknown) => void = () => {}
    const slow = new Promise<Response>((_, reject) => { rejectSlow = reject })
    let forecastCalls = 0
    vi.stubGlobal('fetch', vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input)
      if (url.includes('geocoding-api')) {
        return jsonResponse({ results: [{ name: 'Paris', latitude: 48.85, longitude: 2.35, country_code: 'FR', timezone: 'Europe/Paris' }] })
      }
      if (url.includes('air-quality-api')) return jsonResponse(aqiResponse)
      if (url.includes('api.open-meteo.com')) {
        forecastCalls += 1
        if (forecastCalls === 1) return slow
        return jsonResponse(forecastResponse)
      }
      throw new Error(`Unexpected fetch: ${url}`)
    }))
    render(<App />)

    await user.type(screen.getByPlaceholderText('Search city...'), 'Paris')
    await user.click(screen.getByRole('button', { name: 'Search' }))
    await user.click(screen.getByRole('button', { name: '\u00b0F' }))
    expect(await screen.findByText('22', { selector: '.temp' })).toBeInTheDocument()

    rejectSlow(new Error('late failure'))
    await new Promise((r) => setTimeout(r, 0))
    expect(screen.queryByText('late failure')).not.toBeInTheDocument()
    expect(screen.getByText('22', { selector: '.temp' })).toBeInTheDocument()
  })

  it('shows a thrown non-Error value as the error text', async () => {
    const user = userEvent.setup()
    mockApi({
      forecast: () => ({ ok: true, status: 200, json: () => Promise.reject('boom') } as unknown as Response),
    })
    render(<App />)

    await user.type(screen.getByPlaceholderText('Search city...'), 'Paris')
    await user.click(screen.getByRole('button', { name: 'Search' }))

    expect(await screen.findByText('boom')).toBeInTheDocument()
  })

  it('opens the detail view on the clicked day', async () => {
    const user = userEvent.setup()
    mockApi()
    const scrollIntoView = vi.fn()
    Element.prototype.scrollIntoView = scrollIntoView
    render(<App />)

    await user.type(screen.getByPlaceholderText('Search city...'), 'Paris')
    await user.click(screen.getByRole('button', { name: 'Search' }))
    await screen.findByText('10-Day Forecast')

    await user.click(screen.getByText('Tomorrow'))
    expect(screen.getByRole('button', { name: 'Back' })).toBeInTheDocument()
    expect(scrollIntoView).toHaveBeenCalledWith({ behavior: 'smooth', block: 'center' })
  })
})
