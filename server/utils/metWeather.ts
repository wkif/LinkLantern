import type { WeatherReport } from '#shared/weather'

interface Period { summary: { symbol_code: string } }
interface MetForecast {
  properties: { timeseries: {
    time: string
    data: {
      instant: { details: { air_temperature: number; relative_humidity: number; wind_speed: number } }
      next_1_hours?: Period
      next_6_hours?: Period
      next_12_hours?: Period
    }
  }[] }
}

// Respect the provider's own expiry even across multiple 15-minute refreshes.
async function loadForecast(lat: number, lon: number) {
  const cache = useStorage('cache')
  const key = `met-no:${lat}:${lon}`
  const saved = await cache.getItem<{ expires: number; modified: string; body: MetForecast }>(key)
  if (saved && saved.expires > Date.now()) return saved.body
  const response = await $fetch.raw<MetForecast>('https://api.met.no/weatherapi/locationforecast/2.0/compact', {
    query: { lat, lon }, timeout: 7000, retry: 0,
    headers: {
      'User-Agent': `LinkLantern/1.0 ${process.env.VERCEL_PROJECT_PRODUCTION_URL || ''}`.trim(),
      ...(saved?.modified && { 'If-Modified-Since': saved.modified }),
    },
  })
  const body = response.status === 304 ? saved?.body : response._data
  if (!body?.properties.timeseries.length) throw new Error('No MET weather observations')
  const expires = Date.parse(response.headers.get('expires') || '') || Date.now() + 900_000
  const modified = response.headers.get('last-modified') || saved?.modified || ''
  await cache.setItem(key, { expires, modified, body })
  return body
}

function symbolCode(symbol: string) {
  if (symbol.includes('thunder')) return 95
  if (symbol.includes('snow')) return 73
  if (symbol.includes('sleet')) return 66
  if (symbol.includes('rain')) return symbol.includes('heavy') ? 65 : symbol.includes('light') ? 61 : 63
  if (symbol.startsWith('clearsky')) return 0
  if (symbol.startsWith('fair')) return 1
  if (symbol.startsWith('partlycloudy')) return 2
  if (symbol.startsWith('cloudy')) return 3
  if (symbol.startsWith('fog')) return 45
}

export async function metWeather(lat: number, lon: number, timezone: string): Promise<WeatherReport> {
  const { properties } = await loadForecast(lat, lon)
  const clock = new Intl.DateTimeFormat('sv-SE', {
    timeZone: timezone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit',
  })
  const now = Date.now()
  const currentHour = Math.floor(now / 3600000) * 3600000
  const today = clock.format(now).slice(0, 10)
  const days: WeatherReport['days'] = []
  let current: WeatherReport['current'] | undefined
  let closest = Infinity
  for (const { time, data } of properties.timeseries) {
    const timestamp = Date.parse(time)
    if (timestamp < currentHour) continue
    const local = clock.format(timestamp)
    const date = local.slice(0, 10)
    const hour = Number(local.slice(11, 13))
    const period = data.next_1_hours || data.next_6_hours || data.next_12_hours
    const symbol = period?.summary.symbol_code || ''
    const code = symbolCode(symbol)
    const { air_temperature: temperature, relative_humidity, wind_speed } = data.instant.details
    if (!current) {
      current = {
        time: `当地时间 ${local.slice(11)}`, temperature, apparent: null,
        humidity: Math.round(relative_humidity), wind: Math.round(wind_speed * 36) / 10,
        daylight: !symbol.endsWith('_night') && !symbol.endsWith('_polartwilight'), code,
      }
    }
    // Include future days only: a partial first day has no reliable daily minimum.
    if (date === today) continue
    let day = days.at(-1)
    if (!day || day.date !== date) {
      if (days.length === 5) break
      day = { date, low: temperature, high: temperature, code }
      days.push(day)
      closest = Infinity
    }
    day.low = Math.min(day.low, temperature)
    day.high = Math.max(day.high, temperature)
    if (Math.abs(hour - 12) < closest) {
      closest = Math.abs(hour - 12)
      day.code = code
    }
  }
  if (!current) throw new Error('MET forecast expired')
  return { current, days, aqi: null }
}
