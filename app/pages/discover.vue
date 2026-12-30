<script setup lang="ts">
import type { PublicLink } from '~/composables/useLinks'

definePageMeta({ layout: false })
useHead({ title: '发现 · LinkLantern' })

const { isLoggedIn, user } = useAuth()
const { fetchPublicLinks, publicLinks, publicError, recordClick } = useLinks()
const sortOptions = [
  { value: 'popular', label: '热门', icon: 'i-lucide-trending-up' },
  { value: 'recent', label: '最新', icon: 'i-lucide-clock' },
] as const
type Sort = typeof sortOptions[number]['value']
const sort = ref<Sort>('popular')
const category = ref('')
const directory = ref<HTMLElement>()
const shareTarget = computed(() => isLoggedIn.value
  ? '/admin/links?action=add'
  : { path: '/login', query: { redirect: '/admin/links?action=add' } })

const { data, status, refresh } = await useLazyAsyncData('discover-public-links', async () => {
  await fetchPublicLinks({ sort: sort.value, limit: 48 })
  return { links: publicLinks.value, error: publicError.value }
})
const pending = computed(() => status.value === 'pending' || status.value === 'idle')
const groups = computed(() => {
  const byCategory = new Map<string, PublicLink[]>()
  for (const link of data.value?.links ?? []) {
    const title = link.category?.trim() || '未分类'
    const items = byCategory.get(title)
    if (items) items.push(link)
    else byCategory.set(title, [link])
  }
  return Array.from(byCategory, ([title, items]) => ({ title, items }))
})
const visibleGroups = computed(() => category.value
  ? groups.value.filter(group => group.title === category.value)
  : groups.value)

async function changeSort(next: Sort) {
  if (pending.value || sort.value === next) return
  sort.value = next
  await refresh()
  if (!visibleGroups.value.length) category.value = ''
}

function selectCategory(title: string) {
  category.value = title
  if (directory.value && directory.value.getBoundingClientRect().top < 0) {
    directory.value.scrollIntoView({ block: 'start' })
  }
}
</script>

<template>
  <div class="discover-page">
    <header class="masthead">
      <nav class="page-width flex items-center justify-between gap-3 py-4" aria-label="主导航">
        <NuxtLink to="/" class="inline-flex shrink-0 items-center gap-2 rounded-lg text-lg font-semibold tracking-tight" aria-label="LinkLantern 首页">
          <LanternMark class="size-8" /><span class="hidden sm:inline">LinkLantern</span>
        </NuxtLink>
        <div class="flex min-w-0 items-center gap-2 sm:gap-4">
          <SearchLauncher />
          <ColorModeToggle />
          <UButton v-if="isLoggedIn" to="/admin" color="neutral" variant="outline" icon="i-lucide-layout-dashboard" class="shrink-0 rounded-lg">管理</UButton>
          <UButton v-else :to="{ path: '/login', query: { redirect: '/discover' } }" class="shrink-0 rounded-lg px-4">登录</UButton>
        </div>
      </nav>
    </header>

    <main class="page-width pb-20">
      <div class="intro">
        <div>
          <h1 class="text-3xl font-semibold tracking-tight sm:text-4xl">发现</h1>
          <p class="mt-2 text-sm leading-6 text-[var(--ll-muted)]">浏览大家公开分享的网站。</p>
        </div>
        <div class="sort-control" role="group" aria-label="链接排序">
          <button
            v-for="option in sortOptions"
            :key="option.value"
            type="button"
            :disabled="pending"
            :aria-pressed="sort === option.value"
            @click="changeSort(option.value)"
          >
            <UIcon :name="option.icon" class="size-4" />{{ option.label }}
          </button>
        </div>
      </div>

      <div v-if="pending" class="directory" aria-busy="true" aria-label="正在加载公开链接">
        <div class="hidden space-y-4 md:block">
          <USkeleton v-for="n in 5" :key="n" class="h-8 rounded-lg" />
        </div>
        <div class="space-y-8">
          <USkeleton class="h-6 w-32" />
          <div v-for="n in 5" :key="n" class="flex gap-4">
            <USkeleton class="size-10 shrink-0 rounded-xl" />
            <div class="flex-1 space-y-3">
              <USkeleton class="h-5 w-2/5" />
              <USkeleton class="h-4 w-4/5" />
              <USkeleton class="h-3 w-1/4" />
            </div>
          </div>
        </div>
      </div>

      <div v-else-if="data?.error || status === 'error'" class="notice" role="alert">
        <UIcon name="i-lucide-cloud-off" class="size-8" />
        <p>{{ data?.error || '暂时无法加载公开链接。' }}</p>
        <UButton variant="outline" icon="i-lucide-refresh-cw" @click="refresh()">重新加载</UButton>
      </div>

      <div v-else-if="!data?.links.length" class="notice" role="status">
        <UIcon name="i-lucide-bookmark-plus" class="size-8" />
        <h2 class="text-lg font-semibold text-[var(--ll-text)]">还没有公开分享的网站</h2>
        <p>添加收藏时选择「公开」，就能在这里分享网站。</p>
        <UButton :to="shareTarget" icon="i-lucide-plus">分享网站</UButton>
      </div>

      <div v-else ref="directory" class="directory">
        <aside class="filters" aria-label="筛选与分享">
          <div role="group" aria-label="网站分类" class="hidden space-y-1 md:block">
            <button class="category" type="button" :aria-pressed="!category" @click="selectCategory('')">
              <span>全部分类</span><span>{{ data.links.length }}</span>
            </button>
            <button
              v-for="group in groups"
              :key="group.title"
              class="category"
              type="button"
              :aria-pressed="category === group.title"
              @click="selectCategory(group.title)"
            >
              <span class="min-w-0 wrap-anywhere">{{ group.title }}</span><span>{{ group.items.length }}</span>
            </button>
          </div>
          <label class="relative min-w-0 flex-1 md:hidden">
            <select v-model="category" aria-label="网站分类" class="category-select">
              <option value="">全部分类 ({{ data.links.length }})</option>
              <option v-for="group in groups" :key="group.title" :value="group.title">{{ group.title }} ({{ group.items.length }})</option>
            </select>
            <UIcon name="i-lucide-chevron-down" class="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2" />
          </label>
          <UButton :to="shareTarget" variant="soft" icon="i-lucide-plus" class="h-10 shrink-0 justify-center rounded-lg px-4 md:mt-5 md:w-full">分享网站</UButton>
        </aside>

        <div class="min-w-0 space-y-10">
          <section v-for="group in visibleGroups" :key="group.title" :aria-label="group.title">
            <h2 class="group-title">
              <span class="min-w-0 wrap-anywhere">{{ group.title }}</span>
              <span class="shrink-0 text-sm font-normal text-[var(--ll-muted)] tabular-nums">{{ group.items.length }}</span>
            </h2>
            <LinkEntry
              v-for="link in group.items"
              :key="link.id"
              :link="link"
              shared
              @open="user?.id === link.sharedBy.id && recordClick(link.id)"
            />
          </section>
          <div class="flex items-center justify-between gap-3 text-xs text-[var(--ll-muted)]">
            <span>按{{ sort === 'popular' ? '访问量' : '添加时间' }}排序，最多展示 48 条</span>
            <UButton to="/" size="sm" color="neutral" variant="ghost" icon="i-lucide-arrow-left" class="shrink-0">返回首页</UButton>
          </div>
        </div>
      </div>
    </main>
  </div>
</template>

<style scoped>
.discover-page { min-height: 100dvh; color: var(--ll-text); background: var(--ll-bg); }
.page-width { width: min(100% - 80px, 1080px); margin-inline: auto; }
.masthead { border-bottom: 1px solid var(--ll-line); }
.intro { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 16px; padding-block: 56px 40px; }
.sort-control {
  display: inline-flex;
  padding: 3px;
  background: var(--ll-rail);
  border: 1px solid var(--ll-line);
  border-radius: 11px;
}
.sort-control button, .category {
  display: flex;
  align-items: center;
  gap: 8px;
  border-radius: 8px;
  color: var(--ll-muted);
  font-size: 0.875rem;
  transition: background-color 180ms ease-out, color 180ms ease-out;
}
.sort-control button { padding: 7px 16px; font-weight: 500; }
.sort-control button:disabled { cursor: wait; }
.sort-control button:enabled:hover { color: var(--ll-text); }
.sort-control button[aria-pressed='true'] {
  color: var(--ll-text);
  background: var(--ll-surface);
  box-shadow: 0 1px 4px color-mix(in oklch, var(--ll-text) 10%, transparent);
}
.directory {
  display: grid;
  grid-template-columns: 12.5rem minmax(0, 1fr);
  align-items: start;
  gap: 6%;
  scroll-margin-top: 24px;
}
.filters { position: sticky; top: 24px; max-height: calc(100dvh - 48px); overflow-y: auto; }
.category { width: 100%; justify-content: space-between; padding: 10px 14px; text-align: left; }
.category span:last-child { font-size: 0.8125rem; font-variant-numeric: tabular-nums; }
.category:hover { background: var(--ll-subtle); color: var(--ll-text); }
.category[aria-pressed='true'] { background: var(--ll-accent-soft); color: var(--ll-accent); font-weight: 600; }
.category:focus-visible { outline-offset: -2px; }
.group-title {
  display: flex;
  align-items: baseline;
  gap: 10px;
  padding: 4px 4px 14px;
  font-size: 1.25rem;
  font-weight: 600;
  border-bottom: 1px solid var(--ll-border);
}
.notice {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;
  padding-block: 12vh;
  text-align: center;
  font-size: 0.875rem;
  color: var(--ll-muted);
}
@media (max-width: 767px) {
  .page-width { width: calc(100% - 40px); }
  .intro { padding-block: 32px 24px; }
  .sort-control button { padding-inline: 10px; gap: 5px; }
  .directory { grid-template-columns: minmax(0, 1fr); gap: 28px; }
  .filters { position: static; display: flex; align-items: center; gap: 12px; max-height: none; overflow: visible; }
  .category-select {
    width: 100%;
    height: 40px;
    padding: 0 36px 0 12px;
    appearance: none;
    text-overflow: ellipsis;
    font-size: 1rem;
    border: 1px solid var(--ll-border);
    background: var(--ll-surface);
    border-radius: 8px;
  }
  .group-title { font-size: 1.125rem; padding-inline: 0; }
}
</style>
