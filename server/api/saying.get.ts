import { sayingSources } from '#shared/saying'

const options = { timeout: 5000, retry: 0, cache: 'no-store' } as const

async function getQuote(source: typeof sayingSources[number]['id']) {
  if (source === 'jinrishici') {
    const { content, author, origin } = await $fetch<{
      content: string; author: string; origin: string
    }>('https://v1.jinrishici.com/all.json', options)
    return { text: content.trim(), author, work: origin }
  }
  const { hitokoto, from_who, from } = await $fetch<{
    hitokoto: string; from_who: string | null; from: string
  }>('https://v1.hitokoto.cn/', { ...options, query: { max_length: 42 } })
  return { text: hitokoto.trim(), author: from_who, work: from }
}

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'no-store')
  const { source = sayingSources[0].id } = getQuery(event)
  const provider = sayingSources.find(item => item.id === source)
  if (!provider) throw createError({ statusCode: 400, statusMessage: 'Invalid saying source' })

  try {
    const data = await getQuote(provider.id)
    if (!data.text) throw new Error('Empty quote')
    return { success: true, data: { ...data, source: provider.id } }
  } catch {
    throw createError({ statusCode: 502, statusMessage: 'Saying unavailable' })
  }
})
