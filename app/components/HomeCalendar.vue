<script setup lang="ts">
import { calendarDay, calendarMonth, holidaySchedule } from '~/utils/calendar'

const props = defineProps<{ today: string }>()
const open = ref(false)
const selected = ref(props.today)
const countdown = useLocalStorage('lantern:countdown', '', { initOnMounted: true })
const today = computed(() => calendarDay(new Date(props.today)))
const active = computed(() => calendarDay(new Date(selected.value)))
const year = computed(() => Number(selected.value.slice(0, 4)))
const month = computed(() => active.value.month - 1)
const cells = computed(() => calendarMonth(year.value, month.value))
const schedule = computed(() => holidaySchedule(year.value))
const daysUntil = (key: string) => (Date.parse(key) - Date.parse(props.today)) / 86400000
const distance = computed(() => daysUntil(selected.value))
const detail = computed(() => {
  if (countdown.value && daysUntil(countdown.value) >= 0) {
    const event = calendarDay(new Date(countdown.value))
    const label = event.festival || `${event.month}月${event.day}日`
    return countdown.value === props.today ? `${label}到了` : `距${label} ${daysUntil(countdown.value)} 天`
  }
  return today.value.festival || (today.value.lunar && `农历${today.value.lunar}`)
})
watch(open, value => { if (value) selected.value = countdown.value >= props.today ? countdown.value : props.today })

function moveMonth(delta: number) {
  const end = new Date(Date.UTC(year.value, month.value + delta + 1, 0)).getUTCDate()
  selected.value = new Date(Date.UTC(year.value, month.value + delta, Math.min(end, active.value.day))).toISOString().slice(0, 10)
}
const grid = ref<HTMLElement>()
function focusDate(event: KeyboardEvent) {
  const offsets: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }
  const offset = offsets[event.key]
  if (!offset) return
  event.preventDefault()
  event.stopPropagation()
  selected.value = new Date(Date.UTC(year.value, month.value, active.value.day + offset)).toISOString().slice(0, 10)
  nextTick(() => grid.value?.querySelector<HTMLButtonElement>('[tabindex="0"]')?.focus())
}
</script>

<template>
  <UPopover v-model:open="open" :content="{ side: 'bottom', align: 'center', sideOffset: 10, collisionPadding: 10 }">
    <button class="date-trigger" type="button" title="打开日历" aria-label="打开日历" :aria-description="`${today.month}月${today.day}日 ${today.weekday} ${detail}`">
      <span>{{ today.month }}月{{ today.day }}日</span><span>{{ today.weekday }}</span>
      <span v-if="detail" class="date-detail">{{ detail }}</span>
      <span v-if="today.shift" class="today-shift" :title="today.schedule">{{ today.shift }}</span>
      <UIcon name="i-lucide-calendar-days" class="size-4" />
    </button>
    <template #content>
      <section class="calendar" aria-label="月历">
        <header>
          <h2 aria-live="polite">{{ year }}年 {{ month + 1 }}月</h2>
          <button aria-label="上个月" @click="moveMonth(-1)"><UIcon name="i-lucide-chevron-left" /></button>
          <button class="today" @click="selected = props.today">今天</button>
          <button aria-label="下个月" @click="moveMonth(1)"><UIcon name="i-lucide-chevron-right" /></button>
        </header>
        <div class="week" aria-hidden="true"><span v-for="name in '一二三四五六日'" :key="name">{{ name }}</span></div>
        <div ref="grid" class="month" role="group" aria-label="使用方向键选择日期" @keydown="focusDate">
          <button v-for="cell in cells" :key="cell.key" :class="{ adjacent: cell.month !== month + 1, festival: cell.festival }"
            :aria-label="`${cell.key} ${cell.weekday} ${cell.lunar} ${cell.festival || ''} ${cell.schedule}`"
            :title="cell.schedule || cell.festival || cell.lunar"
            :aria-current="cell.key === props.today ? 'date' : undefined" :aria-pressed="selected === cell.key"
            :tabindex="selected === cell.key ? 0 : -1" @click="selected = cell.key">
            {{ cell.day }}<small>{{ cell.caption }}</small>
            <span v-if="cell.shift" class="shift" :class="{ work: cell.shift === '班' }">{{ cell.shift }}</span>
          </button>
        </div>
        <div class="day-info">
          <div aria-live="polite">
            <strong>{{ active.month }}月{{ active.day }}日 · {{ active.weekday }}</strong>
            <p>{{ active.lunar }} {{ active.festival }} {{ distance === 0 ? '今天' : distance > 0 ? `${distance} 天后` : `${-distance} 天前` }}</p>
            <p v-if="active.schedule" class="schedule">{{ active.schedule }}</p>
          </div>
          <button v-if="distance > 0 || selected === countdown" class="pin" @click="countdown = selected === countdown ? '' : selected">
            <UIcon :name="selected === countdown ? 'i-lucide-pin-off' : 'i-lucide-pin'" />{{ selected === countdown ? '取消倒计时' : '设为倒计时' }}
          </button>
        </div>
        <footer v-if="schedule.available">
          <span><b class="shift">休</b> 放假　<b class="shift work">班</b> 调休上班</span>
          <a v-if="schedule.notice" :href="schedule.notice" target="_blank" rel="noopener noreferrer">国务院通知 ↗</a>
          <span v-else>中国大陆</span>
        </footer>
        <footer v-else>{{ year }} 年暂无中国大陆放假调休数据</footer>
      </section>
    </template>
  </UPopover>
</template>

<style scoped>
.date-trigger, header, header button, .day-info, .pin { display: flex; align-items: center; }
.date-trigger { margin-inline: auto; font-size: 15px; font-weight: 500; letter-spacing: .035em; gap: 10px; padding: 4px 10px; border-radius: 12px; transition: background var(--ll-ease); }
.date-trigger:hover, .date-trigger[aria-expanded=true] { background: color-mix(in oklch, currentColor 8%, transparent); }
.date-detail { display: flex; align-items: center; gap: 10px; }
.date-detail::before { content: ''; width: 3px; height: 3px; border-radius: 50%; background: currentColor; opacity: .65; }
.calendar { width: min(374px, 100vw - 24px); max-height: min(82dvh, var(--reka-popover-content-available-height, 82dvh)); overflow: auto; padding: 16px; border-radius: 16px; background: var(--ll-surface); color: var(--ll-text); font-size: 14px; text-align: center; }
header { gap: 4px; }
h2 { font-size: 17px; font-weight: 650; margin-right: auto; }
header button { justify-content: center; min-height: 32px; min-width: 32px; border-radius: 8px; font-size: 17px; }
.today, .pin { font-size: 13px; font-weight: 550; color: var(--ll-accent); background: var(--ll-accent-soft); padding-inline: 9px; }
.week, .month { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 2px; }
.week { margin: 14px 0 6px; color: var(--ll-muted); font-size: 12px; }
.month button { position: relative; display: grid; place-content: center; min-height: 48px; line-height: 1.25; font-weight: 550; border-radius: 10px; font-variant-numeric: tabular-nums; }
.month button small { max-width: 100%; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.today-shift, .shift { font-size: 10px; font-weight: 650; line-height: 1.2; }
.today-shift { border: 1px solid; padding: 2px; border-radius: 4px; }
.shift { color: var(--ll-accent); }
.work { color: oklch(.5 .14 40); }
.dark .work { color: oklch(.8 .11 52); }
.month .shift { position: absolute; right: 2px; top: 2px; }
.month [aria-pressed=true] .shift { color: inherit; }
.day-info .schedule { color: var(--ll-accent); font-weight: 600; }
footer { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; margin-top: 12px; font-size: 11px; color: var(--ll-muted); }
footer a:hover { text-decoration: underline; }
.month small { font-weight: 400; font-size: 10px; margin-top: 3px; color: var(--ll-muted); }
.month .adjacent { color: var(--ll-muted); }
.month .festival small, .week span:nth-last-child(-n+2) { color: var(--ll-accent); font-weight: 600; }
header button:hover, .month button[aria-pressed=false]:hover { background: var(--ll-subtle); }
.month [aria-current] { box-shadow: inset 0 0 0 1px var(--ll-accent); }
.month [aria-pressed=true] { color: var(--ui-text-inverted); background: var(--ll-accent); }
.month [aria-pressed=true] small { color: inherit; }
.day-info { margin-top: 12px; padding: 14px 2px 0; border-top: 1px solid var(--ll-border); justify-content: space-between; text-align: left; gap: 8px; }
.day-info p { color: var(--ll-muted); font-size: 12px; margin-top: 3px; }
.pin { border-radius: 8px; min-height: 34px; flex-shrink: 0; gap: 5px; }
.pin:hover { text-decoration: underline; }
@media (max-width: 480px) {
  .date-trigger { font-size: 13px; gap: 6px; letter-spacing: 0; padding-inline: 0; }
  .date-detail { gap: 6px; }
  .calendar { padding: 12px; }
  .month button { min-height: 42px; }
  .month .shift { top: 1px; right: 1px; font-size: 9px; }
}
</style>
