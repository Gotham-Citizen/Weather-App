// Shared types for the weather data, the settings and the locale files.

export type Language = 'en' | 'es' | 'zh'
export type Unit = 'celsius' | 'fahrenheit'
export type RainUnit = 'mm' | 'inch'

export interface CurrentWeather {
  time: string
  temperature_2m: number
  apparent_temperature?: number
  weather_code: number
  wind_speed_10m: number
  relative_humidity_2m: number
}

export interface DailyWeather {
  time: string[]
  weather_code: number[]
  temperature_2m_max: number[]
  temperature_2m_min: number[]
  sunrise?: string[]
  sunset?: string[]
  moonrise?: string[]
  moonset?: string[]
  moon_phase?: number[]
  precipitation_sum?: number[]
  precipitation_probability_max?: number[]
  wind_speed_10m_max?: number[]
  relative_humidity_2m_max?: number[]
  relative_humidity_2m_min?: number[]
}

export interface HourlyWeather {
  time: string[]
  temperature_2m: number[]
  weather_code: number[]
  wind_speed_10m: number[]
  precipitation_probability?: number[]
}

export interface MinutelyWeather {
  time: string[]
  precipitation?: number[]
  precipitation_probability?: number[]
}

export interface AirQuality {
  us_aqi?: number
  pm2_5?: number
  pm10?: number
}

// everything one place needs, merged from the forecast and air quality calls
export interface WeatherData {
  name: string
  country: string
  timezone: string
  current: CurrentWeather
  hourly: HourlyWeather
  daily: DailyWeather
  minutely?: MinutelyWeather
  airQuality: AirQuality
}

export interface ForecastResponse {
  timezone: string
  current: CurrentWeather
  hourly: HourlyWeather
  daily: DailyWeather
  minutely_15?: MinutelyWeather
}

export interface AirQualityResponse {
  current: AirQuality
}

export interface GeocodingResult {
  name: string
  latitude: number
  longitude: number
  country_code: string
  timezone?: string
}

export interface GeocodingResponse {
  results?: GeocodingResult[]
}

export interface ReverseGeocodeResponse {
  city?: string
  locality?: string
  principalSubdivision?: string
  countryCode?: string
}

// a search target: a typed city name or the browser position
export type Place =
  | { kind: 'city'; city: string }
  | { kind: 'coords'; latitude: number; longitude: number }

export interface AqiText {
  good: string
  moderate: string
  sensitive: string
  unhealthy: string
  veryUnhealthy: string
  hazardous: string
}

export interface AppErrors {
  noGeolocation: string
  locationFailed: string
  cityNotFound: string
  geocodingFailed: string
  fetchFailed: string
  airQualityFailed: string
}

// the shape of src/utils/locales/*/translation.ts
export interface Translation {
  code: string
  htmlLang: string
  intl: string
  appTitle: string
  skipToContent: string
  loading: string
  temperatureUnit: string
  searchPlaceholder: string
  useMyLocation: string
  search: string
  myLocation: string
  condition: string
  humidity: string
  wind: string
  feelsLike: string
  sunrise: string
  sunset: string
  moonrise: string
  moonset: string
  airQuality: string
  aqi: AqiText
  conditions: Record<number, string>
  unknownCondition: string
  nowcastTitle: string
  nowcastDemo: string
  nowcastStops: string
  nowcastContinues: string
  nowcastStarts: string
  nowcastChance: string
  nowcastDry: string
  hourlyTitle: string
  hour: string
  temperature: string
  precipitation: string
  dailyTitle: string
  today: string
  tomorrow: string
  back: string
  rainUnitMm: string
  rainUnitInch: string
  errors: AppErrors
}
