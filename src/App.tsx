import { useState, useEffect, useRef } from 'react'
import SearchBar from './components/search'
import WeatherCard from './components/weather'
import HourlyForecast from './components/hourly'
import Nowcast from './components/nowcast'
import DailyForecast from './components/daily'
import DailyDetailView from './components/daily/detail'
import { locales, detectLanguage } from './utils/i18n'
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

function getWeatherBackground(code?: number): string | null {
  if (code === undefined) return null
  if (code === 0) return 'linear-gradient(135deg, #7A9EB0 0%, #B09870 100%)'
  if (code === 1) return 'linear-gradient(135deg, #89A8B8 0%, #B8A080 100%)'
  if (code === 2) return 'linear-gradient(135deg, #5B6E8A 0%, #3D4A5C 100%)'
  if (code === 3) return 'linear-gradient(135deg, #3D4A5C 0%, #2C3848 100%)'
  if (code >= 45 && code <= 48) return 'linear-gradient(135deg, #6B6B7B 0%, #4A4A5A 100%)'
  if ((code >= 51 && code <= 57) || (code >= 61 && code <= 67) || (code >= 80 && code <= 82))
    return 'linear-gradient(135deg, #4A5B6E 0%, #2E3B4E 100%)'
  if ((code >= 71 && code <= 77) || code === 85 || code === 86)
    return 'linear-gradient(135deg, #C8D8E8 0%, #A0B8D0 100%)'
  if (code >= 95 && code <= 99)
    return 'linear-gradient(135deg, #2E1E3E 0%, #1A122A 100%)'
  return null
}

function getWeatherTheme(code: number): 'light' | 'dark' {
  if (code === 0 || code === 1 || (code >= 71 && code <= 77) || code === 85 || code === 86) return 'light'
  return 'dark'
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
  // the browser language, or ?lang=xx, does not change while the page is open
  const [language] = useState<Language>(detectLanguage)
  const t = locales[language]

  async function fetchWeather(target: Place, requestedUnit: Unit = unit) {
    if (!target) return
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

      if (!forecastRes || !forecastRes.ok) {
        let reason = ''
        try {
          const errJson: { reason?: string } = await forecastRes.json()
          reason = errJson.reason || ''
        } catch {
          // the error body is optional; keep the message short
        }
        throw new Error(`${t.errors.fetchFailed} (${forecastRes.status}) ${reason}`.trim())
      }

      if (!aqRes || !aqRes.ok) {
        throw new Error(`${t.errors.airQualityFailed} (${aqRes ? aqRes.status : 'network'})`)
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
    setLoading(true)
    setError('')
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
  }, [t.htmlLang])

  useEffect(() => {
    const bg = weatherData ? getWeatherBackground(weatherData.current.weather_code) : null
    document.body.style.background = bg || 'linear-gradient(135deg, #0c0e1a 0%, #1a1e3a 40%, #2a1e3c 70%, #0c0e1a 100%)'
    document.body.style.backgroundAttachment = 'fixed'
    document.body.dataset.weatherBg = weatherData ? getWeatherTheme(weatherData.current.weather_code) : 'dark'
  }, [weatherData])

  return (
    <div className="app">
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
      {loading && <p className="status">{t.loading}</p>}
      {error && <p className="status error">{error}</p>}
      {weatherData && !dailyDetailView && (
        <div className="dashboard">
          <div className="dashboard-row">
            <WeatherCard data={weatherData} unitSymbol={unitSymbol} t={t} />
            <div className="forecast-panel">
              <DailyForecast
                daily={weatherData.daily}
                t={t}
                onToggleDetail={() => { setScrollToDayIndex(null); setDailyDetailView(true) }}
                onDayClick={(i) => { setScrollToDayIndex(i); setDailyDetailView(true) }}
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
    </div>
  )
}

export default App
