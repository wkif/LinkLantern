import { weatherSources, type SourceId, type WeatherReport } from '#shared/weather'
import { metWeather } from '../../utils/metWeather'
import { wttrWeather } from '../../utils/wttrWeather'

interface Forecast {
  current: {
    time: string
    temperature_2m: number
    relative_humidity_2m: number
    apparent_temperature: number
    is_day: number
    weather_code: number
    wind_speed_10m: number
  }
  daily: {
    time: string[]
    temperature_2m_min: number[]
    temperature_2m_max: number[]
    weather_code: number[]
  }
}

async function openMeteo(latitude: number, longitude: number): Promise<WeatherReport> {
  const location = { latitude, longitude, timezone: 'auto' }
  const [{ current, daily }, air] = await Promise.all([
    $fetch<Forecast>('https://api.open-meteo.com/v1/forecast', {
      query: {
        ...location, forecast_days: 5,
        current: 'temperature_2m,relative_humidity_2m,apparent_temperature,is_day,weather_code,wind_speed_10m',
        daily: 'weather_code,temperature_2m_max,temperature_2m_min',
      },
      timeout: 6000, retry: 0,
    }),
    // Air quality is optional; a missing observation must not hide the forecast.
    $fetch<{ current: { us_aqi: number | null } }>('https://air-quality-api.open-meteo.com/v1/air-quality', {
      query: { ...location, current: 'us_aqi' }, timeout: 3000, retry: 0,
    }).catch(() => null),
  ])
  return {
    current: {
      time: `当地时间 ${current.time.slice(11, 16)}`, temperature: current.temperature_2m,
      apparent: current.apparent_temperature, humidity: current.relative_humidity_2m,
      wind: current.wind_speed_10m, code: current.weather_code, daylight: current.is_day === 1,
    },
    aqi: air?.current?.us_aqi ?? null,
    days: daily.time.map((date, i) => ({
      date, code: daily.weather_code[i], low: daily.temperature_2m_min[i], high: daily.temperature_2m_max[i],
    })),
  }
}

const providers = { 'open-meteo': openMeteo, met: metWeather, wttr: wttrWeather }
const forecast = defineCachedFunction(async (source: SourceId, lat: number, lon: number, timezone: string) => {
  const report = await providers[source](lat, lon, timezone)
  if (!Number.isFinite(report.current.temperature) || !report.days.length ||
      report.days.some(day => !Number.isFinite(day.low) || !Number.isFinite(day.high))) {
    throw new Error('Incomplete weather data')
  }
  const today = new Intl.DateTimeFormat('sv-SE', { timeZone: timezone }).format()
  return { ...report, source, today }
}, { name: 'provider-forecast', maxAge: 900, swr: false })

export default defineEventHandler(async (event) => {
  const { lat, lon, tz = 'Asia/Shanghai', source = 'open-meteo' } = getQuery(event)
  const provider = weatherSources.find(item => item.id === source)
  if (!provider || typeof tz !== 'string' || tz.length > 64) {
    throw createError({ statusCode: 400, statusMessage: 'Invalid weather source or timezone' })
  }
  let timezone: string
  try {
    timezone = new Intl.DateTimeFormat('en', { timeZone: tz }).resolvedOptions().timeZone
  } catch {
    throw createError({ statusCode: 400, statusMessage: 'Invalid timezone' })
  }
  function coordinate(input: unknown, limit: number) {
    if (typeof input !== 'string' || !/^-?\d{1,3}(\.\d+)?$/.test(input) || Math.abs(Number(input)) > limit) {
      throw createError({ statusCode: 400, statusMessage: 'Invalid coordinates' })
    }
    return Math.round(Number(input) * 100) / 100
  }
  const latitude = coordinate(lat, 90)
  const longitude = coordinate(lon, 180)
  try {
    return await forecast(provider.id, latitude, longitude, timezone)
  } catch {
    throw createError({ statusCode: 502, statusMessage: 'Forecast unavailable' })
  }
})
