import type { ForecastResponse, AirQualityResponse, WeatherData } from '../types'

export const forecastResponse: ForecastResponse = {
  timezone: 'Europe/Paris',
  current: {
    time: '2026-06-01T14:00',
    temperature_2m: 21.6,
    apparent_temperature: 20.2,
    weather_code: 1,
    wind_speed_10m: 12,
    relative_humidity_2m: 55,
  },
  hourly: {
    time: ['2026-06-01T13:00', '2026-06-01T14:00', '2026-06-01T15:00', '2026-06-01T16:00'],
    temperature_2m: [20, 21.6, 22.4, 21],
    weather_code: [1, 1, 2, 2],
    wind_speed_10m: [10, 12, 14, 11],
    precipitation_probability: [0, 10, 40, 20],
  },
  daily: {
    time: ['2026-06-01', '2026-06-02', '2026-06-03'],
    weather_code: [1, 61, 0],
    temperature_2m_max: [24.4, 19.2, 26.8],
    temperature_2m_min: [14.6, 12.1, 15.3],
    sunrise: ['2026-06-01T05:50', '2026-06-02T05:49', '2026-06-03T05:49'],
    sunset: ['2026-06-01T21:40', '2026-06-02T21:41', '2026-06-03T21:42'],
    precipitation_sum: [0, 4.2, 0],
    precipitation_probability_max: [10, 80, 0],
  },
  minutely_15: {
    time: ['2026-06-01T13:45', '2026-06-01T14:00', '2026-06-01T14:15', '2026-06-01T14:30'],
    precipitation: [0, 0.9, 0.1, 0],
    precipitation_probability: [10, 80, 60, 20],
  },
}

export const aqiResponse: AirQualityResponse = {
  current: { us_aqi: 42, pm2_5: 10, pm10: 18 },
}

export const weatherData: WeatherData = {
  name: 'Paris',
  country: 'FR',
  timezone: 'Europe/Paris',
  current: forecastResponse.current,
  hourly: forecastResponse.hourly,
  daily: forecastResponse.daily,
  minutely: forecastResponse.minutely_15,
  airQuality: aqiResponse.current,
}
