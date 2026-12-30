<script setup lang="ts">
definePageMeta({ middleware: 'auth', layout: 'admin' })

const { user } = useAuth()
const { links, categories, loading, error, fetchLinks } = useLinks()
const loadLibrary = () => fetchLinks({ all: true })
onMounted(loadLibrary)

const stats = computed(() => {
  let clicks = 0
  let shared = 0
  for (const link of links.value) {
    clicks += link.clicks
    if (link.isPublic) shared++
  }
  return [
    { label: '全部链接', icon: 'i-lucide-bookmark', value: links.value.length },
    { label: '分类', icon: 'i-lucide-folder', value: categories.value.length },
    { label: '公开', icon: 'i-lucide-globe', value: shared },
    { label: '私密', icon: 'i-lucide-lock-keyhole', value: links.value.length - shared },
    { label: '累计点击', icon: 'i-lucide-mouse-pointer-2', value: clicks },
  ]
})
const recentLinks = computed(() => links.value.slice(0, 5))
const popularLinks = computed(() => [...links.value].sort((a, b) => b.clicks - a.clicks).slice(0, 5))
const formatRelativeTime = (date: string) => {
  const past = new Date(date)
  const seconds = (Date.now() - past.getTime()) / 1000
  if (seconds < 60) return '刚刚'
  if (seconds < 3600) return `${Math.floor(seconds / 60)} 分钟前`
  if (seconds < 86400) return `${Math.floor(seconds / 3600)} 小时前`
  if (seconds < 604800) return `${Math.floor(seconds / 86400)} 天前`
  return past.toLocaleDateString('zh-CN')
}
</script>

<template>
  <div class="admin-page overview">
    <header class="admin-page-header">
      <h1 class="flex min-w-0"><span class="truncate">{{ user?.name || user?.email?.split('@')[0] || '我' }}</span><span class="shrink-0">的收藏库</span></h1>
      <div class="flex flex-wrap gap-2">
        <UButton to="/admin/links" color="neutral" variant="outline" icon="i-lucide-library">管理链接</UButton>
        <UButton to="/admin/links?action=add" icon="i-lucide-plus">添加链接</UButton>
      </div>
    </header>
    <div v-if="loading" role="status" aria-label="正在加载收藏" class="space-y-5">
      <USkeleton class="h-10 w-2/3 rounded-lg" />
      <USkeleton v-for="n in 5" :key="n" class="h-14 rounded-lg" />
    </div>
    <div v-else-if="error" class="admin-panel admin-empty" role="alert">
      <UIcon name="i-lucide-cloud-off" /><h2 class="font-medium">{{ error }}</h2>
      <UButton color="neutral" variant="outline" @click="loadLibrary">重新加载</UButton>
    </div>
    <template v-else>
      <dl class="stats" aria-label="收藏概况">
        <div v-for="stat in stats" :key="stat.label">
          <dt><UIcon :name="stat.icon" class="size-4" />{{ stat.label }}</dt>
          <dd>{{ stat.value.toLocaleString('zh-CN') }}</dd>
        </div>
      </dl>
      <div v-if="!links.length" class="admin-panel admin-empty">
        <UIcon name="i-lucide-bookmark-plus" />
        <h2 class="font-semibold">从常用的网站开始</h2>
        <p class="admin-description">添加网址或导入浏览器书签后，这里会显示最近收藏和常用链接。</p>
        <UButton to="/admin/links?action=add" icon="i-lucide-plus" variant="soft">添加第一个链接</UButton>
      </div>
      <div v-else class="streams">
        <section class="admin-group">
          <h2>
            最近添加
            <UButton to="/admin/links" color="neutral" size="sm" variant="link" class="ml-auto p-0" trailing-icon="i-lucide-arrow-right">全部链接</UButton>
          </h2>
          <ul class="admin-panel">
            <li v-for="link in recentLinks" :key="link.id">
              <a :href="link.url" target="_blank" rel="noopener noreferrer" :title="link.title" class="entry">
                <UAvatar :src="link.icon || undefined" icon="i-lucide-globe" size="md" class="rounded-lg bg-[var(--ll-subtle)]" :ui="{ image: 'rounded-lg object-contain p-1.5' }" />
                <span class="min-w-0 flex-1">
                  <span class="block truncate font-medium">{{ link.title }}</span>
                  <time class="meta" :datetime="link.createdAt">{{ formatRelativeTime(link.createdAt) }}</time>
                </span>
                <span class="meta"><UIcon :name="link.isPublic ? 'i-lucide-globe' : 'i-lucide-lock-keyhole'" class="size-3.5" />{{ link.isPublic ? '公开' : '私密' }}</span>
              </a>
            </li>
          </ul>
        </section>
        <section class="admin-group popular">
          <h2>常用链接<span class="ml-auto text-xs font-normal text-[var(--ll-muted)]">按点击量排序</span></h2>
          <ol class="admin-panel">
            <li v-for="(link, index) in popularLinks" :key="link.id">
              <a :href="link.url" target="_blank" rel="noopener noreferrer" :title="link.title" class="entry">
                <span class="w-4 shrink-0 text-center text-xs tabular-nums text-[var(--ll-muted)]">{{ index + 1 }}</span>
                <span class="min-w-0 flex-1">
                  <span class="block truncate font-medium">{{ link.title }}</span>
                  <span class="meta"><span class="truncate">{{ link.category || '未分类' }}</span></span>
                </span>
                <span class="meta tabular-nums">{{ link.clicks.toLocaleString('zh-CN') }} 次点击</span>
              </a>
            </li>
          </ol>
        </section>
      </div>
    </template>
    <nav class="mt-8 flex flex-wrap gap-2 border-t border-[var(--ll-line)] pt-4" aria-label="工作台快捷操作">
      <UButton to="/admin/profile" color="neutral" variant="ghost" icon="i-lucide-user-round-pen">编辑资料</UButton>
      <UButton to="/admin/blocked-keywords" color="neutral" variant="ghost" icon="i-lucide-list-filter">管理屏蔽词</UButton>
      <UButton to="/admin/settings" color="neutral" variant="ghost" icon="i-lucide-settings-2">工作台设置</UButton>
    </nav>
  </div>
</template>

<style scoped>
.overview { container-type: inline-size; }
.stats { display: flex; flex-wrap: wrap; gap: 14px 30px; margin-bottom: 32px; padding-bottom: 22px; border-bottom: 1px solid var(--ll-line); font-size: 13px; }
.stats div, .stats dt, .meta { display: flex; align-items: center; gap: 7px; color: var(--ll-muted); }
.stats dd { color: var(--ll-text); font-size: 15px; font-weight: 600; font-variant-numeric: tabular-nums; }
.streams { display: grid; grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr); gap: 24px; }
.streams .admin-group.popular { margin-top: 0; }
.streams h2 { min-height: 26px; }
.entry { display: flex; align-items: center; gap: 13px; height: 72px; padding-inline: 20px; font-size: 14px; transition: background-color 180ms ease-out; }
.entry:hover, .entry:focus-visible { background: var(--ll-subtle); color: var(--ll-accent); }
.entry:focus-visible { outline-offset: -3px; }
li + li { border-top: 1px solid var(--ll-line); }
.meta { gap: 5px; margin-top: 3px; font-size: 12px; }
@container (max-width: 730px) {
  .streams { grid-template-columns: minmax(0, 1fr); }
  .stats { column-gap: 20px; }
  .entry { padding-inline: 16px; height: 66px; }
}
</style>
