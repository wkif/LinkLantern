interface CityMatch {
  id: number
  name: string
  latitude: number
  longitude: number
  timezone: string
  country?: string
  admin1?: string
  admin2?: string
}

const findCities = defineCachedFunction(async (name: string) => {
  const { results = [] } = await $fetch<{ results?: CityMatch[] }>('https://geocoding-api.open-meteo.com/v1/search', {
    query: { name, language: 'zh', count: 6 }, timeout: 5000, retry: 0,
  })
  return results.map(({ id, name, latitude, longitude, timezone, admin1, admin2, country }) => ({
    id, name, latitude, longitude, timezone,
    region: [...new Set([admin2, admin1, country].filter(part => part && part !== name))].join(' · '),
  }))
}, { name: 'weather-city-zones', maxAge: 86400 })

export default defineEventHandler(async (event) => {
  const { q } = getQuery(event)
  if (typeof q !== 'string' || q.trim().length < 2 || q.length > 80) {
    throw createError({ statusCode: 400, statusMessage: 'Invalid city name' })
  }
  try {
    return await findCities(q.trim())
  } catch {
    throw createError({ statusCode: 502, statusMessage: 'City search unavailable' })
  }
})
