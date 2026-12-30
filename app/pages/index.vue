<script setup lang="ts">
import type { Shortcut } from '~/utils/startSpaces'
import { startSpaces } from '~/utils/startSpaces'
import { sayingSources } from '#shared/saying'

const { isLoggedIn, user, logout } = useAuth()
const { links, loading, error, fetchLinks, recordClick } = useLinks()
const { saying, fetchSaying, loading: refreshing, source: sayingSource, preferred: preferredSaying } = useSaying()
const sayingOpen = ref(false)
const toast = useToast()
const hot = ref(false)
const now = useNow({ interval: 1000 })
const clock = useDateFormat(now, 'HH:mm')
const date = useDateFormat(now, 'YYYY-MM-DD')
const mounted = ref(false)
const signedIn = computed(() => mounted.value && isLoggedIn.value)
const currentUser = computed(() => signedIn.value ? user.value : null)
const library = computed(() => signedIn.value ? links.value : [])
const load = () => fetchLinks({ all: true })
watch(() => currentUser.value?.id, id => {
  switchSpace(0)
  if (id) load()
})
onMounted(() => {
  mounted.value = true
})
const menu = computed(() => [
  [{ label: currentUser.value?.name || currentUser.value?.email || '我的账户', type: 'label' as const }],
  [
    { label: '我的工作台', icon: 'i-lucide-panels-top-left', to: '/admin' },
    { label: '管理收藏', icon: 'i-lucide-bookmark', to: '/admin/links' },
    { label: '个人信息', icon: 'i-lucide-user', to: '/admin/profile' },
    { label: '设置', icon: 'i-lucide-settings', to: '/admin/settings' },
  ],
  [{ label: '退出登录', icon: 'i-lucide-log-out', onSelect: logout }],
])

const scene = useLocalStorage('lantern:scene', 'personal', { initOnMounted: true })
const personalImage = computed(() => currentUser.value?.useBingWallpaper
  ? 'https://uapis.cn/api/v1/image/bing-daily' : currentUser.value?.homeBackground)
const scenes = computed(() => [
  ...(personalImage.value ? [{ id: 'personal', name: '我的壁纸' }] : []),
  { id: 'lake', name: '晨雾湖畔' }, { id: 'mist', name: '云杉渐变' }, { id: 'plain', name: '纯色' },
])
const selected = computed(() => scenes.value.some(option => option.id === scene.value) ? scene.value : 'lake')

const space = ref(0)
const page = ref(0)
const narrow = useMediaQuery('(max-width: 740px)')
const tall = useMediaQuery('(min-height: 760px)')
const extraTall = useMediaQuery('(min-height: 980px)')
const columns = computed(() => narrow.value ? 4 : 8)
const rows = computed(() => extraTall.value ? 4 : tall.value ? 3 : 2)
// Reserve the final slot for the add button.
const pageSize = computed(() => columns.value * rows.value - 1)
const dock = ref<HTMLElement>()
const shortcuts = ref<HTMLElement>()
const spaces = computed(() => {
  if (!signedIn.value) return startSpaces
  const all = library.value
  const groups = new Map<string, Shortcut[]>()
  for (const link of all) {
    const category = link.category || '未分类'
    if (!groups.has(category)) groups.set(category, [])
    groups.get(category)!.push(link)
  }
  return [
    { name: '常用', icon: 'i-lucide-layout-grid', items: [...all].sort((a, b) => b.clicks - a.clicks).slice(0, pageSize.value) },
    { name: '全部', icon: 'i-lucide-bookmark', items: all },
    ...Array.from(groups, ([name, items]) => ({ name, items, icon: 'i-lucide-folder' })),
  ]
})
const current = computed(() => spaces.value[space.value] ?? spaces.value[0]!)
const pageCount = computed(() => Math.ceil(current.value.items.length / pageSize.value))
const visible = computed(() => {
  const start = page.value * pageSize.value
  return current.value.items.slice(start, start + pageSize.value)
})
watch(pageSize, (size, previous) => {
  // Keep the first visible bookmark on screen when the viewport changes.
  page.value = Math.floor(page.value * previous / size)
})
function switchSpace(index: number) {
  space.value = (index + spaces.value.length) % spaces.value.length
  page.value = 0
  nextTick(() => {
    const target = dock.value?.children[space.value]
    if (dock.value && target instanceof HTMLElement) {
      dock.value.scrollLeft += target.getBoundingClientRect().left - dock.value.getBoundingClientRect().left - (dock.value.clientWidth - target.clientWidth) / 2
    }
  })
}
function cycle(direction: number) {
  switchSpace(space.value + direction)
  if (dock.value?.contains(document.activeElement)) {
    const button = dock.value.children[space.value]
    if (button instanceof HTMLElement) button.focus()
  }
}
onKeyStroke(['ArrowLeft', 'ArrowRight'], event => {
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || document.querySelector('[role="dialog"], [role="menu"], [data-state="open"]')) return
  if (event.target instanceof HTMLElement && event.target.closest('input, textarea, select, [contenteditable]')) return
  event.preventDefault()
  cycle(event.key === 'ArrowRight' ? 1 : -1)
})
useSwipe(shortcuts, { threshold: 50, onSwipeEnd(_, direction) {
  if (direction === 'left' || direction === 'right') cycle(direction === 'left' ? 1 : -1)
} })
let lastWheel = 0
function scrollSpaces(event: WheelEvent) {
  if (Math.abs(event.deltaX) <= Math.abs(event.deltaY)) return
  event.preventDefault()
  if (event.timeStamp - lastWheel > 220) cycle(Math.sign(event.deltaX))
  lastWheel = event.timeStamp
}
const addUrl = computed(() => signedIn.value ? '/admin/links?action=add' : '/login?redirect=/admin/links%3Faction%3Dadd')
function visit(site: Shortcut) {
  if (site.id && signedIn.value) recordClick(site.id)
}
function handleImageError() {
  scene.value = 'lake'
  toast.add({ title: '壁纸加载失败，已切换至晨雾湖畔', color: 'warning' })
}
</script>

<template>
  <div class="start" :class="[`scene-${selected}`, { scenic: selected === 'lake' || selected === 'personal', dense: current.items.length > 7 }]">
    <img v-if="selected === 'lake'" class="wallpaper" src="/daybreak.webp" fetchpriority="high" alt="" />
    <template v-if="selected === 'personal' && personalImage">
      <img class="wallpaper" :src="personalImage" alt="" :style="{ filter: `blur(${currentUser?.backgroundBlur ?? 8}px)` }" @error="handleImageError" />
      <div class="wallpaper" :style="{ background: 'var(--ll-bg)', opacity: (currentUser?.backgroundOpacity ?? 80) / 100 }" />
    </template>
    <header class="topbar">
      <div class="identity">
        <h1><LanternMark class="size-9" /><span>LinkLantern</span></h1>
        <HomeWeather />
      </div>
      <nav aria-label="首页导航">
        <NuxtLink to="/discover" aria-label="发现网站"><UIcon name="i-lucide-compass" /><span class="nav-label">发现</span></NuxtLink>
        <USlideover v-model:open="hot" title="实时热榜" description="切换平台，查看最新话题" :ui="{ content: 'max-w-lg' }">
          <button type="button" aria-label="实时热榜"><UIcon name="i-lucide-flame" /><span class="nav-label">热榜</span></button>
          <template #body><HotboardList /></template>
        </USlideover>
        <i aria-hidden="true"></i>
        <ColorModeToggle />
        <NuxtLink v-if="signedIn" to="/admin/links" aria-label="管理收藏" title="管理收藏"><UIcon name="i-lucide-bookmark" /></NuxtLink>
        <UDropdownMenu v-if="signedIn" :items="menu" :content="{ align: 'end' }">
          <button type="button" aria-label="打开账户菜单"><UAvatar :src="currentUser?.avatar || undefined" :alt="currentUser?.name || currentUser?.email" /></button>
        </UDropdownMenu>
        <NuxtLink v-else class="sign-in" to="/login"><UIcon name="i-lucide-user-round" />登录</NuxtLink>
      </nav>
    </header>

    <main class="stage">
      <div class="clock">
        <ClientOnly>
          <time :datetime="clock">{{ clock }}</time>
          <LazyHomeCalendar :today="date" />
        </ClientOnly>
      </div>
      <SearchLauncher :library="library" />
      <section ref="shortcuts" class="shortcuts" :aria-label="`${current.name}网站`" @wheel="scrollSpaces">
        <div v-if="signedIn && error" class="load-error">无法加载收藏 <button @click="load">重试</button></div>
        <div v-else-if="signedIn && loading" class="sites" aria-label="正在加载收藏" aria-busy="true"><USkeleton v-for="n in 8" :key="n" class="size-14 rounded-2xl" /></div>
        <div v-else :key="`${space}:${page}:${signedIn}`" class="sites">
          <a v-for="site in visible" :key="site.id ?? site.url" :href="site.url" target="_blank" rel="noopener noreferrer" :title="site.title" @click="visit(site)">
            <span class="tile"><ShortcutIcon :item="site" /></span>
            <span class="label">{{ site.title }}</span>
          </a>
          <NuxtLink :to="addUrl" aria-label="添加收藏" class="add">
            <span class="tile"><UIcon name="i-lucide-plus" /></span><span class="label">添加</span>
          </NuxtLink>
          <NuxtLink v-if="signedIn && !library.length" to="/admin/links"><span class="tile"><UIcon name="i-lucide-import" /></span><span class="label">导入书签</span></NuxtLink>
        </div>
        <div v-if="pageCount > 1" class="pages">
          <button :disabled="!page" aria-label="上一页" @click="page--"><UIcon name="i-lucide-chevron-left" /></button>
          <span aria-live="polite">{{ page + 1 }} / {{ pageCount }}</span>
          <button :disabled="page + 1 === pageCount" aria-label="下一页" @click="page++"><UIcon name="i-lucide-chevron-right" /></button>
        </div>
      </section>
    </main>

    <footer>
      <nav ref="dock" class="dock" aria-label="切换空间">
        <button v-for="(item, index) in spaces" :key="index" type="button" :aria-pressed="space === index" :title="item.name" @click="switchSpace(index)">
          <UIcon :name="item.icon" /><span>{{ item.name }}</span>
        </button>
      </nav>
      <div class="saying" role="group" aria-label="一言">
        <UPopover v-model:open="sayingOpen" :content="{ side: 'top', align: 'start', sideOffset: 10, collisionPadding: 12 }">
          <button type="button" class="saying-text" :title="`查看全文和切换来源：${sayingSource.name}`" aria-label="查看一言和切换来源">
            <span aria-live="polite">{{ saying?.text || (refreshing || !mounted ? '正在获取一言…' : '一言暂不可用，点击切换来源') }}</span>
            <UIcon name="i-lucide-chevron-down" class="size-3.5 shrink-0" />
          </button>
          <template #content>
            <div class="w-76 max-w-[calc(100vw-2rem)] p-4">
              <blockquote v-if="saying" class="mb-4 text-sm leading-relaxed">
                {{ saying.text }}
                <cite v-if="saying.author || saying.work" class="mt-2 block text-xs text-muted not-italic">
                  {{ saying.author }}<template v-if="saying.work">《{{ saying.work }}》</template>
                </cite>
              </blockquote>
              <h2 class="mb-1 text-xs font-medium text-muted">一言来源</h2>
              <button v-for="item in sayingSources" :key="item.id" type="button"
                class="flex w-full items-center justify-between rounded-lg p-2 text-sm hover:bg-muted"
                :aria-pressed="sayingSource.id === item.id" @click="preferredSaying = item.id; sayingOpen = false">
                {{ item.name }}<UIcon v-if="sayingSource.id === item.id" name="i-lucide-check" class="text-primary" />
              </button>
            </div>
          </template>
        </UPopover>
        <button type="button" class="refresh-saying" title="换一句" aria-label="刷新一言" :disabled="refreshing" :aria-busy="refreshing" @click="fetchSaying">
          <UIcon name="i-lucide-refresh-cw" class="size-4" :class="{ 'motion-safe:animate-spin': refreshing }" />
        </button>
      </div>
      <UPopover :content="{ side: 'top', align: 'end', sideOffset: 14 }">
        <button type="button" class="customize" aria-label="自定义主页" title="自定义主页"><UIcon name="i-lucide-sliders-horizontal" /></button>
        <template #content>
          <div class="w-64 p-4">
            <h2 class="mb-3 text-sm font-semibold">主页背景</h2>
            <button v-for="option in scenes" :key="option.id" class="flex w-full items-center gap-3 rounded-lg p-2 text-sm hover:bg-muted" :aria-pressed="selected === option.id" @click="scene = option.id">
              <span class="swatch" :class="`scene-${option.id}`"><img v-if="option.id === 'lake' || option.id === 'personal'" :src="option.id === 'lake' ? '/daybreak.webp' : personalImage" alt="" /></span>
              {{ option.name }} <UIcon v-if="selected === option.id" name="i-lucide-check" class="ml-auto text-primary" />
            </button>
            <NuxtLink class="mt-3 flex items-center justify-between border-t border-default px-2 pt-3 text-sm" :to="signedIn ? '/admin/settings' : '/login?redirect=/admin/settings'">
              {{ signedIn ? '更多背景设置' : '登录后上传壁纸' }}<UIcon name="i-lucide-arrow-up-right" />
            </NuxtLink>
          </div>
        </template>
      </UPopover>
    </footer>
  </div>
</template>

<style scoped>
.start { position: relative; isolation: isolate; display: flex; flex-direction: column; min-height: 100svh; color: var(--ll-text); background-color: var(--ll-bg); }
.wallpaper, .scenic::before { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; pointer-events: none; z-index: -2; }
.scenic::before { content: ''; z-index: -1; background: linear-gradient(to bottom, oklch(0.97 0.01 185 / .18), transparent 38%, oklch(0.13 0.04 185 / .22) 65%, transparent 77%, oklch(0.14 0.035 185 / .36)); }
.dark .scenic::before { background: linear-gradient(oklch(0.15 0.03 200 / .68), oklch(0.17 0.04 210 / .35) 52%, oklch(0.1 0.025 210 / .62)); }
.scene-mist { background: radial-gradient(ellipse at 15% 90%, var(--color-primary-200), transparent 70%), linear-gradient(150deg, var(--ll-bg) 36%, oklch(.93 .055 70)); }
.dark .scene-mist { background: radial-gradient(ellipse at 15% 90%, var(--color-primary-800), transparent 70%), linear-gradient(150deg, var(--ll-bg) 36%, oklch(.29 .035 50)); }
.scene-plain { background-color: var(--ll-bg); }
.scene-personal::before { background: linear-gradient(var(--ll-bg), transparent 55%, oklch(.17 .03 185 / .5)); }
.swatch { width: 46px; height: 30px; border: 1px solid var(--ll-border); border-radius: 6px; overflow: hidden; }
.swatch img { width: 100%; height: 100%; object-fit: cover; }
.topbar, .topbar h1, .topbar nav, .topbar nav > a, .topbar nav > button, .stage, .sites > a, .dock, .dock button, .pages { display: flex; align-items: center; }
.topbar { justify-content: space-between; gap: 8px; padding: 26px 3vw; }
.topbar h1 { gap: 10px; font-size: 20px; font-weight: 670; letter-spacing: -.045em; }
.identity { min-width: 0; display: flex; align-items: center; gap: 20px; }
.identity h1 { flex-shrink: 0; }
.identity h1::after { content: ''; height: 18px; width: 1px; background: currentColor; opacity: .18; margin-left: 18px; }
.topbar nav { flex-shrink: 0; gap: 8px; font-size: 14px; font-weight: 550; }
.topbar nav > a, .topbar nav > button { min-height: 38px; justify-content: center; gap: 7px; padding-inline: 11px; border-radius: 20px; transition: background-color var(--ll-ease); }
.topbar nav :deep(.iconify) { font-size: 18px; }
.topbar nav > :is(button, a):hover { background: color-mix(in oklch, currentColor 9%, transparent); }
.topbar nav i { width: 1px; height: 18px; background: currentColor; opacity: .18; margin: 0 5px; }
.topbar nav .sign-in { padding-inline: 17px; margin-left: 6px; background: color-mix(in oklch, var(--ll-surface) 68%, transparent); border: 1px solid color-mix(in oklch, var(--ll-surface) 42%, transparent); }
.stage { flex: 1; flex-direction: column; padding: max(32px, calc(19svh - 90px)) 24px 44px; }
.clock { text-align: center; margin-bottom: clamp(30px, 5svh, 58px); min-height: 140px; color: var(--color-primary-950); }
.dark .clock { color: var(--ll-text); }
.clock time { display: block; margin-bottom: 8px; font-size: 104px; font-weight: 410; letter-spacing: -.065em; line-height: 1.03; font-variant-numeric: tabular-nums; }
.shortcuts { display: grid; grid-template-columns: minmax(0, 1fr); justify-items: center; width: min(100%, 730px); margin-top: clamp(34px, 6svh, 64px); touch-action: pan-y; }
.sites { display: flex; flex-wrap: wrap; justify-content: center; row-gap: 20px; width: 100%; animation: reveal var(--ll-ease); }
.sites > * { width: 12.5%; min-width: 0; flex-direction: column; gap: 11px; border-radius: 16px; }
.tile { width: 58px; height: 58px; display: grid; place-items: center; background: oklch(.992 .002 180); color: var(--color-primary-800); border-radius: 18px; box-shadow: 0 4px 14px oklch(.16 .04 195 / .12); font-size: 31px; transition: transform var(--ll-ease), box-shadow var(--ll-ease); }
.add .tile { font-size: 26px; background: color-mix(in oklch, var(--ll-surface) 74%, transparent); color: var(--ll-text); }
.sites a:hover .tile { transform: translateY(-4px); box-shadow: 0 8px 20px oklch(.16 .04 195 / .2); }
.sites a:active .tile { transform: scale(.96); }
.label { padding-inline: 6px; max-width: 100%; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; font-size: 13px; font-weight: 550; }
.scenic .label, .scenic .saying { color: oklch(.995 .003 180); text-shadow: 0 1px 4px oklch(.08 .022 185 / .9), 0 1px 14px oklch(.1 .03 185 / .8); }
.pages, .load-error { margin-top: 18px; background: var(--ll-surface); padding: 4px 10px; gap: 10px; border-radius: 24px; font-size: 13px; }
.pages button { display: grid; place-items: center; padding: 6px; }
.pages button:disabled { opacity: .35; }
.load-error button { color: var(--ll-accent); }
footer { display: grid; justify-items: center; position: relative; flex-shrink: 0; padding: 0 24px max(28px, env(safe-area-inset-bottom)); }
.dock { max-width: min(100%, 680px); overflow: auto; scrollbar-width: none; gap: 4px; padding: 6px; border-radius: 24px; background: color-mix(in oklch, var(--ll-surface) 91%, transparent); border: 1px solid color-mix(in oklch, var(--ll-surface) 65%, transparent); box-shadow: var(--ll-shadow); }
.dock button { gap: 7px; padding: 12px 18px; border-radius: 18px; font-size: 14px; font-weight: 500; white-space: nowrap; transition: color var(--ll-ease), background var(--ll-ease); }
.dock button span:not(.iconify) { overflow: hidden; text-overflow: ellipsis; max-width: 120px; }
.dock button :deep(.iconify) { font-size: 17px; flex-shrink: 0; }
.dock button:hover { background: var(--ll-subtle); }
.dock button[aria-pressed=true] { color: var(--ui-text-inverted); background: var(--ll-accent); }
.saying, .customize { position: absolute; bottom: max(32px, env(safe-area-inset-bottom)); }
.saying { left: 3vw; display: flex; align-items: center; max-width: calc(47vw - 360px); font-size: 13px; }
.saying-text { display: flex; gap: 6px; align-items: center; min-width: 0; min-height: 40px; text-align: start; }
.saying-text span:first-child { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; overflow-wrap: anywhere; }
.refresh-saying { flex: none; display: grid; place-items: center; width: 40px; height: 40px; border-radius: 50%; }
.refresh-saying:hover, .refresh-saying:focus-visible { background: color-mix(in oklch, currentColor 12%, transparent); }
.refresh-saying:disabled { opacity: .65; cursor: wait; }
.scenic .saying :deep(.iconify) { filter: drop-shadow(0 1px 3px oklch(.08 .022 185 / .8)); }
.customize { display: grid; place-items: center; right: 3vw; width: 40px; height: 40px; border-radius: 50%; font-size: 19px; background: color-mix(in oklch, var(--ll-surface) 80%, transparent); }
.customize:hover { background: var(--ll-surface); }
@keyframes reveal { from { transform: translateY(4px); opacity: .35; } }
@media (max-width: 1120px) {
  .saying { position: static; max-width: 80vw; margin-top: 8px; }
  .dock { max-width: 78vw; }
}
@media (max-width: 740px) {
  .topbar { padding: 18px 16px; }
  .topbar h1 { font-size: 17px; gap: 7px; }
  .topbar h1 img { width: 31px; height: 31px; }
  .topbar nav { gap: 0; font-size: 13px; }
  .topbar nav > a, .topbar nav > button { padding-inline: 8px; }
  .topbar nav i, .topbar .nav-label { display: none; }
  .topbar nav .sign-in { padding-inline: 12px; margin-left: 4px; min-height: 34px; }
  .topbar .sign-in :deep(.iconify) { display: none; }
  .clock { min-height: 109px; margin-bottom: 30px; }
  .clock time { font-size: 76px; margin-bottom: 6px; }
  .identity { gap: 6px; }
  .identity h1::after { display: none; }
  .stage { padding: max(30px, calc(16svh - 74px)) 18px 48px; }
  .shortcuts { margin-top: 38px; max-width: 400px; }
  .sites { row-gap: 24px; }
  .sites > * { width: 25%; gap: 8px; }
  .tile { width: 53px; height: 53px; font-size: 27px; border-radius: 16px; }
  .label { font-size: 12px; }
  footer { padding-inline: 10px; }
  .dock { max-width: calc(100vw - 28px); border-radius: 20px; padding: 4px; gap: 1px; }
  .dock button { flex-direction: column; min-width: min(17vw, 72px); gap: 4px; font-size: 11px; padding: 8px; border-radius: 16px; }
  .dock button span:not(.iconify) { max-width: 62px; }
  .saying { max-width: calc(100vw - 32px); }
  .customize { right: 12px; bottom: calc(100% + 12px); width: 34px; height: 34px; font-size: 16px; }
  .wallpaper { object-position: 54% center; }
}
@media (max-width: 580px) {
  .topbar h1 span { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
}
@media (max-width: 390px) {
  .topbar { padding-inline: 10px; }
  .topbar h1 { font-size: 15px; }
  .topbar nav > a, .topbar nav > button { padding-inline: 6px; }
  .topbar h1 img { width: 26px; height: 26px; }
}
@media (max-height: 700px) {
  .stage { padding-top: 18px; }
  .clock time { font-size: 68px; }
  .clock { min-height: 100px; margin-bottom: 24px; }
}
.dense .stage { padding-block: clamp(12px, 32svh - 232px, 120px) 24px; }
.dense .clock { min-height: 0; margin-bottom: clamp(20px, 4svh - 10px, 36px); }
.dense .clock time { font-size: 84px; margin-bottom: 0; }
.dense .shortcuts { margin-top: clamp(24px, 6svh - 20px, 44px); }
.dense .sites { justify-content: flex-start; row-gap: 16px; }
.dense .sites > a { gap: 8px; }
.dense .pages { margin-top: 14px; }
@media (max-width: 1120px), (max-height: 820px) {
  .dense .topbar { padding-block: 16px; }
  .dense .clock time { font-size: 68px; }
  .dense .stage { padding-bottom: 16px; }
}
@media (max-width: 740px) {
  .dense .stage { padding-bottom: 52px; }
  .dense .clock time { font-size: 62px; }
  .dense .sites { row-gap: 14px; }
  .dense .sites > a { gap: 6px; }
}
</style>
