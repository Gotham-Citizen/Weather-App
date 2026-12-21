import { useState, useEffect, useRef } from 'react'
import SearchBar from './components/search'
import WeatherCard from './components/weather'
import HourlyForecast from './components/hourly'
import Nowcast from './components/nowcast'
import DailyForecast from './components/daily'
import DailyDetailView from './components/daily/detail'
import { locales, detectLanguage } from './utils/i18n'
import { DEFAULT_BG, getWeatherLookup } from './lib/weather'
import type {
  AirQualityResponse,
  ForecastResponse,
  GeocodingResponse,
  Language,
  Place,
  RainUnit,
  ReverseGeocodeResponse,
  Unit,
  WeatherData,
} from './types'
import '../styles/App.css'

const GEO_URL = 'https://geocoding-api.open-meteo.com/v1/search'
const FORECAST_URL = 'https://api.open-meteo.com/v1/forecast'
const AQ_URL = 'https://air-quality-api.open-meteo.com/v1/air-quality'
const REVERSE_URL = 'https://api.bigdatacloud.net/data/reverse-geocode-client'

interface PlaceName {
  name: string
  country: string
}

// turn coordinates into a city name; returns null when the lookup is not possible
async function reverseGeocode(latitude: number, longitude: number): Promise<PlaceName | null> {
  try {
    const res = await fetch(
      `${REVERSE_URL}?latitude=${latitude}&longitude=${longitude}&localityLanguage=en`
    )
    if (!res.ok) return null
    const data: ReverseGeocodeResponse = await res.json()
    return {
      name: data.city || data.locality || data.principalSubdivision || '',
      country: data.countryCode || '',
    }
  } catch {
    return null
  }
}

function App() {
  const [weatherData, setWeatherData] = useState<WeatherData | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [dailyDetailView, setDailyDetailView] = useState(false)
  const [scrollToDayIndex, setScrollToDayIndex] = useState<number | null>(null)
  const [unit, setUnit] = useState<Unit>('celsius')
  const [place, setPlace] = useState<Place | null>(null)
  const requestId = useRef(0)
  // the element that opened the daily detail view, so focus can go back to it
  const detailTriggerRef = useRef<HTMLElement | null>(null)
  // the weather theme on the page now, kept while a new search loads or fails
  const appliedTheme = useRef<'light' | 'dark' | null>(null)
  // the browser language, or ?lang=xx, does not change while the page is open
  const [language] = useState<Language>(detectLanguage)
  const t = locales[language]

  async function fetchWeather(target: Place, requestedUnit: Unit = unit) {
    const id = ++requestId.current
    setLoading(true)
    setError('')
    setWeatherData(null)
    try {
      let name = ''
      let country = ''
      let latitude: number
      let longitude: number
      let timezone: string | undefined

      if (target.kind === 'coords') {
        latitude = target.latitude
        longitude = target.longitude
        const found = await reverseGeocode(latitude, longitude)
        name = found?.name || t.myLocation
        country = found?.country || ''
      } else {
        const geoRes = await fetch(
          `${GEO_URL}?name=${encodeURIComponent(target.city)}&count=1&language=en&format=json`
        )
        if (!geoRes.ok) throw new Error(t.errors.geocodingFailed)
        const geoData: GeocodingResponse = await geoRes.json()
        if (!geoData.results || geoData.results.length === 0) {
          throw new Error(t.errors.cityNotFound)
        }
        const result = geoData.results[0]
        name = result.name
        latitude = result.latitude
        longitude = result.longitude
        country = result.country_code
        timezone = result.timezone
      }

      const forecastParams = new URLSearchParams({
        latitude: String(latitude),
        longitude: String(longitude),
        current: 'temperature_2m,apparent_temperature,weather_code,wind_speed_10m,relative_humidity_2m',
        hourly: 'temperature_2m,weather_code,wind_speed_10m,precipitation_probability',
        daily: 'temperature_2m_max,temperature_2m_min,weather_code,sunrise,sunset,moonrise,moonset,moon_phase,precipitation_sum,precipitation_probability_max,wind_speed_10m_max,relative_humidity_2m_max,relative_humidity_2m_min',
        minutely_15: 'precipitation,precipitation_probability',
        timezone: 'auto',
        // let the API start on "today" in the city's time zone, not the browser's
        forecast_days: '10',
        temperature_unit: requestedUnit,
        precipitation_unit: requestedUnit === 'fahrenheit' ? 'inch' : 'mm',
      })

      const aqParams = new URLSearchParams({
        latitude: String(latitude),
        longitude: String(longitude),
        current: 'us_aqi,pm2_5,pm10',
      })

      const [forecastRes, aqRes] = await Promise.all([
        fetch(`${FORECAST_URL}?${forecastParams}`),
        fetch(`${AQ_URL}?${aqParams}`),
      ])

      if (!forecastRes.ok) {
        let reason = ''
        try {
          const errJson: { reason?: string } = await forecastRes.json()
          reason = errJson.reason || ''
        } catch {
          // the error body is optional; keep the message short
        }
        throw new Error(`${t.errors.fetchFailed} (${forecastRes.status}) ${reason}`.trim())
      }

      if (!aqRes.ok) {
        throw new Error(`${t.errors.airQualityFailed} (${aqRes.status})`)
      }

      const [forecastJson, aqJson]: [ForecastResponse, AirQualityResponse] = await Promise.all([
        forecastRes.json(),
        aqRes.json(),
      ])

      if (id !== requestId.current) return

      setWeatherData({
        name,
        country,
        timezone: timezone || forecastJson.timezone,
        current: forecastJson.current,
        hourly: forecastJson.hourly,
        daily: forecastJson.daily,
        minutely: forecastJson.minutely_15,
        airQuality: aqJson.current,
      })
    } catch (err) {
      if (id === requestId.current) {
        setError(err instanceof Error ? err.message : String(err))
      }
    } finally {
      if (id === requestId.current) setLoading(false)
    }
  }

  function handleSearch(city: string) {
    if (!city.trim()) return
    const target: Place = { kind: 'city', city: city.trim() }
    setPlace(target)
    fetchWeather(target)
  }

  function handleLocate() {
    if (!navigator.geolocation) {
      setError(t.errors.noGeolocation)
      return
    }
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const target: Place = {
          kind: 'coords',
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        }
        setPlace(target)
        fetchWeather(target)
      },
      () => {
        setLoading(false)
        setError(t.errors.locationFailed)
      },
      { timeout: 10000, maximumAge: 300000 }
    )
  }

  function handleUnitChange(nextUnit: Unit) {
    if (nextUnit === unit) return
    setUnit(nextUnit)
    if (place) fetchWeather(place, nextUnit)
  }

  const unitSymbol = unit === 'fahrenheit' ? '\u00b0F' : '\u00b0C'
  const rainUnit: RainUnit = unit === 'fahrenheit' ? 'inch' : 'mm'

  useEffect(() => {
    document.documentElement.lang = t.htmlLang
    document.title = t.appTitle
  }, [t.htmlLang, t.appTitle])

  useEffect(() => {
    if (dailyDetailView || !detailTriggerRef.current) return
    detailTriggerRef.current.focus()
    detailTriggerRef.current = null
  }, [dailyDetailView])

  function openDailyDetail(scrollIndex: number | null) {
    detailTriggerRef.current = document.activeElement as HTMLElement | null
    setScrollToDayIndex(scrollIndex)
    setDailyDetailView(true)
  }

  useEffect(() => {
    const lookup = weatherData ? getWeatherLookup(weatherData.current.weather_code) : null
    // the default dark theme applies once; after that the last theme stays, so a
    // loading or failed search does not switch the page back to the dark background
    if (!lookup && appliedTheme.current) return
    document.body.style.background = lookup?.bg ?? DEFAULT_BG
    document.body.dataset.weatherBg = lookup?.theme ?? 'dark'
    appliedTheme.current = lookup?.theme ?? 'dark'
  }, [weatherData])

  return (
    <div className="app">
      <a className="skip-link" href="#main">{t.skipToContent}</a>
      <header className="app-header">
      <h1 className="title">{t.appTitle}</h1>
      <div className="top-bar">
        <SearchBar onSearch={handleSearch} onLocate={handleLocate} loading={loading} t={t} />
        <div className="unit-toggle" role="group" aria-label={t.temperatureUnit}>
          <button
            type="button"
            className={unit === 'celsius' ? 'active' : ''}
            aria-pressed={unit === 'celsius'}
            onClick={() => handleUnitChange('celsius')}
          >
            &deg;C
          </button>
          <button
            type="button"
            className={unit === 'fahrenheit' ? 'active' : ''}
            aria-pressed={unit === 'fahrenheit'}
            onClick={() => handleUnitChange('fahrenheit')}
          >
            &deg;F
          </button>
        </div>
      </div>
      {/* both regions stay mounted for the whole page, so a change of text is announced */}
      <div className="status-region">
        <p className="status" role="status" aria-live="polite">
          {loading && <span className="spinner" aria-hidden="true" />}
          {loading ? t.loading : null}
        </p>
        <p className={error ? 'status error' : 'status'} role="alert">{error}</p>
      </div>
      </header>
      <main id="main" tabIndex={-1}>
      {weatherData && !dailyDetailView && (
        <div className="dashboard">
          <div className="dashboard-row">
            <WeatherCard data={weatherData} unitSymbol={unitSymbol} t={t} />
            <div className="forecast-panel">
              <DailyForecast
                daily={weatherData.daily}
                t={t}
                onToggleDetail={() => openDailyDetail(null)}
                onDayClick={(i) => openDailyDetail(i)}
              />
            </div>
          </div>
          <Nowcast minutely={weatherData.minutely} currentTime={weatherData.current.time} rainUnit={rainUnit} t={t} />
          <HourlyForecast hourly={weatherData.hourly} currentTime={weatherData.current.time} unitSymbol={unitSymbol} t={t} />
        </div>
      )}
      {weatherData && dailyDetailView && (
        <DailyDetailView daily={weatherData.daily} unitSymbol={unitSymbol} rainUnit={rainUnit} t={t} onBack={() => setDailyDetailView(false)} scrollToIndex={scrollToDayIndex} />
      )}
      </main>
    </div>
  )
}

export default App
