<script setup lang="ts">
import { weatherCondition } from '~/utils/weather'
import { weatherSources } from '#shared/weather'

const city = useLocalStorage('lantern:weather-city', { name: '北京', latitude: 39.9075, longitude: 116.39723, timezone: 'Asia/Shanghai' }, { initOnMounted: true })
const preferred = useLocalStorage('lantern:weather-source', 'open-meteo', { initOnMounted: true })
const source = computed(() => weatherSources.find(item => item.id === preferred.value) ?? weatherSources[0])
const open = ref(false)
const choosing = ref(false)
const query = ref('')
const field = ref<HTMLInputElement>()
const search = ref('')
const searching = ref(false)
let latestSearch = 0
interface City {
  id: number
  name: string
  region: string
  timezone: string
  latitude: number
  longitude: number
}
const matches = ref<City[]>([])
const searchError = ref(false)
const { data, status, refresh } = useFetch('/api/weather', {
  server: false, retry: 0,
  query: computed(() => ({
    lat: city.value.latitude, lon: city.value.longitude, tz: city.value.timezone, source: source.value.id,
  })),
})
const current = computed(() => status.value === 'success' && data.value?.source === source.value.id ? data.value.current : undefined)
const condition = computed(() => weatherCondition(current.value?.code, current.value?.daylight))
const temperature = (value: number | null | undefined) => value == null ? '—' : `${Math.round(value)}°`
const summary = computed(() => current.value ? `${condition.value.label} ${temperature(current.value.temperature)}C` : '天气')
const weekdays = new Intl.DateTimeFormat('zh-CN', { weekday: 'short', timeZone: 'UTC' })
const days = computed(() => {
  const report = data.value
  if (!report) return []
  return report.days.map(day => {
    const diff = Date.parse(day.date) - Date.parse(report.today)
    const name = diff === 0 ? '今天' : diff === 86400000 ? '明天' : weekdays.format(new Date(day.date))
    return { ...day, ...weatherCondition(day.code), name }
  })
})

const visibility = useDocumentVisibility()
let updated = 0
watch(status, value => { if (value === 'success') updated = Date.now() })
function refreshIfStale() {
  if (visibility.value === 'visible' && status.value !== 'pending' && Date.now() - updated >= 900_000) refresh()
}
useIntervalFn(refreshIfStale, 900_000)
watch(visibility, refreshIfStale)
watch(open, value => {
  if (value) refreshIfStale()
  else choosing.value = false
})
function changeCity() {
  choosing.value = true
  latestSearch++
  searching.value = false
  query.value = ''
  search.value = ''
  matches.value = []
  searchError.value = false
  nextTick(() => field.value?.focus())
}
async function lookup() {
  const q = query.value.trim()
  if (q.length < 2) return
  const id = ++latestSearch
  search.value = q
  searchError.value = false
  searching.value = true
  try {
    const results = await $fetch('/api/weather/cities', { query: { q }, retry: 0 })
    if (id === latestSearch) matches.value = results
  } catch {
    if (id === latestSearch) searchError.value = true
  } finally {
    if (id === latestSearch) searching.value = false
  }
}
function choose({ name, latitude, longitude, timezone }: City) {
  city.value = { name, latitude, longitude, timezone }
  choosing.value = false
}
</script>

<template>
  <UPopover v-model:open="open" :content="{ side: 'bottom', align: 'end', sideOffset: 12, collisionPadding: 10 }">
    <button type="button" class="weather-trigger" :aria-label="`${city.name} ${summary}，查看天气预报`" :title="`${city.name} · ${summary}`">
      <UIcon :name="current ? condition.icon : 'i-lucide-cloud-sun'" class="size-5 shrink-0" />
      <span class="city">{{ city.name }}</span>
      <span class="shrink-0">{{ current ? `${temperature(current.temperature)}C` : '天气' }}</span>
    </button>
    <template #content>
      <section class="weather-panel" aria-label="天气预报">
        <template v-if="choosing">
          <header>
            <h2>切换城市</h2>
            <button class="action" @click="choosing = false">返回天气</button>
          </header>
          <form class="city-form" @submit.prevent="lookup">
            <input ref="field" v-model="query" type="search" aria-label="输入城市名称" placeholder="输入城市名称或拼音" minlength="2" maxlength="80" required />
            <UButton type="submit" :loading="searching" :disabled="query.trim().length < 2">搜索</UButton>
          </form>
          <div role="status" class="feedback">
            <p v-if="searching">正在搜索城市…</p>
            <p v-else-if="searchError">城市搜索暂时不可用，请重新搜索。</p>
            <p v-else-if="!search">只在此浏览器记住你的选择。</p>
            <p v-else-if="!matches.length">没有找到「{{ search }}」，试试拼音或其他名称。</p>
            <button v-for="match in !searching && !searchError ? matches : []" :key="match.id" class="match" @click="choose(match)">
              <strong>{{ match.name }}</strong><span>{{ match.region }}</span>
            </button>
          </div>
        </template>
        <template v-else>
          <header>
            <h2 class="truncate"><UIcon name="i-lucide-map-pin" />{{ city.name }}</h2>
            <button class="action" @click="changeCity">切换城市<UIcon name="i-lucide-chevrons-up-down" /></button>
          </header>
          <div class="providers" role="group" aria-label="天气信息来源">
            <button v-for="item in weatherSources" :key="item.id" :aria-pressed="source.id === item.id" @click="preferred = item.id">{{ item.name }}</button>
          </div>
          <div v-if="status === 'pending' || status === 'idle'" class="my-6 space-y-4" aria-label="正在加载天气" aria-busy="true">
            <USkeleton class="h-14 w-28" /><USkeleton v-for="n in 5" :key="n" class="h-5 w-full" />
          </div>
          <div v-else-if="!current || status === 'error'" class="empty-state" role="status">
            <UIcon name="i-lucide-cloud-off" /><h3>{{ source.name }} 暂时不可用</h3>
            <p>可切换上方的天气来源，或稍后重试。</p>
            <UButton variant="soft" class="mt-4" icon="i-lucide-refresh-cw" @click="refresh()">重试</UButton>
          </div>
          <template v-else>
            <div class="conditions">
              <UIcon :name="condition.icon" class="size-10 text-primary" />
              <strong>{{ temperature(current.temperature) }}</strong>
              <div>{{ condition.label }}<small v-if="current.apparent != null">体感 {{ temperature(current.apparent) }}</small></div>
            </div>
            <div class="details">
              <span>湿度 {{ current.humidity }}%</span>
              <span>风速 {{ current.wind }} km/h</span>
              <span v-if="data?.aqi != null">美标 AQI {{ data.aqi }}</span>
            </div>
            <ol :aria-label="`${days.length} 日天气预报`">
              <li v-for="day in days" :key="day.date">
                <span>{{ day.name }}</span><UIcon :name="day.icon" class="size-4.5 text-primary" /><span>{{ day.label }}</span>
                <span class="low">{{ temperature(day.low) }}</span><span class="high">{{ temperature(day.high) }}</span>
              </li>
            </ol>
            <small>{{ current.time }} · 温度单位 °C</small>
          </template>
        </template>
        <small v-if="choosing" class="sources">城市数据：GeoNames · Open-Meteo</small>
        <small v-else class="sources">
          数据：<a :href="source.url" target="_blank" rel="noopener noreferrer">{{ source.credit }}</a>
          <template v-if="source.id !== 'wttr'"> · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">CC BY 4.0</a></template>
          <template v-if="source.id === 'met'"> · 分时预报汇总</template>
        </small>
      </section>
    </template>
  </UPopover>
</template>

<style scoped>
.weather-trigger, header, h2, .action, .conditions, .city-form, .details, .match { display: flex; align-items: center; gap: 8px; }
.weather-trigger { min-width: 0; min-height: 36px; padding: 6px 10px; border-radius: 20px; font-size: 14px; font-weight: 500; transition: background var(--ll-ease); }
.weather-trigger:hover, .weather-trigger[aria-expanded=true] { background: color-mix(in oklch, currentColor 9%, transparent); }
.city { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 8em; }
.weather-panel { width: min(355px, 100vw - 24px); max-height: min(80dvh, var(--reka-popover-content-available-height, 80dvh)); overflow: auto; padding: 20px; background: var(--ll-surface); color: var(--ll-text); font-size: 14px; border-radius: 16px; }
header, .match, .details { justify-content: space-between; }
h2 { font-size: 16px; font-weight: 650; }
.action { font-size: 13px; flex-shrink: 0; min-height: 32px; color: var(--ll-accent); }
.action:hover, .sources a:hover { text-decoration: underline; }
.providers { display: flex; padding: 3px; margin-top: 10px; border-radius: 11px; background: var(--ll-subtle); }
.providers button { flex: 1; min-height: 32px; border-radius: 8px; color: var(--ll-muted); font-size: 12px; font-weight: 550; }
.providers button:hover { color: var(--ll-text); }
.providers button[aria-pressed=true] { color: var(--ll-accent); background: var(--ll-surface); box-shadow: 0 1px 4px oklch(.2 .03 185 / .1); }
.conditions { margin: 16px 0 10px; gap: 15px; }
.conditions strong { font-size: 44px; font-weight: 500; line-height: 1.15; letter-spacing: -.04em; }
small, .details, .feedback { color: var(--ll-muted); font-size: 12px; line-height: 1.65; }
small { display: block; }
.details { flex-wrap: wrap; gap: 4px 8px; }
ol { margin: 16px 0; padding: 10px 0; border-block: 1px solid var(--ll-border); }
li { display: grid; grid-template-columns: 46px 22px 1fr 36px 36px; gap: 6px; align-items: center; min-height: 36px; font-variant-numeric: tabular-nums; }
.low, .high { text-align: right; }
.low { color: var(--ll-muted); }
.sources { margin-top: 4px; font-size: 11px; }
.city-form { margin-block: 12px; }
.city-form input { flex: 1; min-width: 0; border: 1px solid var(--ll-border); border-radius: 8px; padding: 8px; }
.feedback { margin-bottom: 16px; overflow-wrap: anywhere; }
.match { padding: 10px 6px; width: 100%; text-align: left; border-radius: 8px; }
.match strong { font-size: 14px; color: var(--ll-text); font-weight: 500; }
.match:hover { background: var(--ll-subtle); }
@media (max-width: 740px) {
  .weather-trigger { font-size: 13px; gap: 5px; padding-inline: 4px; }
  .city { max-width: 5em; }
}
@media (max-width: 365px) { .city { display: none; } }
</style>
