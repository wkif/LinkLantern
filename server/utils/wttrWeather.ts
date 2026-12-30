import type { WeatherReport } from '#shared/weather'

interface WttrForecast {
  current_condition: {
    temp_C: string; FeelsLikeC: string; humidity: string; windspeedKmph: string
    weatherCode: string; observation_time: string
  }[]
  weather: {
    date: string; mintempC: string; maxtempC: string
    hourly: { time: string; weatherCode: string }[]
  }[]
}

// Convert World Weather Online condition identifiers to WMO groups.
const codes: Record<string, number> = {
  113: 0, 116: 2, 119: 3, 122: 3, 143: 45, 149: 45, 176: 80, 179: 85, 182: 66,
  185: 56, 200: 95, 227: 73, 230: 75, 248: 45, 260: 48, 263: 51, 266: 53,
  281: 56, 284: 57, 293: 61, 296: 61, 299: 63, 302: 63, 305: 65, 308: 65,
  311: 66, 314: 67, 317: 66, 320: 67, 323: 71, 326: 71, 329: 73, 332: 73,
  335: 75, 338: 75, 350: 77, 353: 80, 356: 81, 359: 82, 362: 66, 365: 67,
  368: 85, 371: 86, 374: 77, 377: 77, 386: 95, 389: 95, 392: 96, 395: 99,
}

export async function wttrWeather(lat: number, lon: number, timezone: string): Promise<WeatherReport> {
  const { current_condition, weather } = await $fetch<WttrForecast>(`https://wttr.in/${lat},${lon}`, {
    query: { format: 'j1' }, retry: 0, timeout: 8000, responseType: 'json',
  })
  const reading = current_condition[0]
  if (!reading) throw new Error('No wttr.in observations')
  const hour = Number(new Intl.DateTimeFormat('en-GB', { timeZone: timezone, hour: '2-digit' }).format())
  return {
    current: {
      time: `观测时间 ${reading.observation_time} UTC`, temperature: Number(reading.temp_C),
      apparent: Number(reading.FeelsLikeC), humidity: Number(reading.humidity),
      wind: Number(reading.windspeedKmph), daylight: hour >= 6 && hour < 18, code: codes[reading.weatherCode],
    },
    days: weather.slice(0, 5).map(day => ({
      date: day.date, low: Number(day.mintempC), high: Number(day.maxtempC),
      code: codes[day.hourly.find(item => item.time === '1200')?.weatherCode ?? ''],
    })),
    aqi: null,
  }
}
