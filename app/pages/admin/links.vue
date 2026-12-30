<script setup lang="ts">
import type { Link } from '~/composables/useLinks'

definePageMeta({ middleware: 'auth', layout: 'admin' })

const { links, categories, error, fetchLinks, createLink, updateLink, deleteLink } = useLinks()
const route = useRoute()
const router = useRouter()
const toast = useToast()
const loading = ref(true)
const currentPage = ref(1)
const pageSize = 10
const searchQuery = ref('')
const selectedCategory = ref<string>()
type SortField = 'createdAt' | 'clicks' | 'title'
const sortOptions: { label: string; value: SortField }[] = [
  { label: '创建时间', value: 'createdAt' },
  { label: '点击量', value: 'clicks' },
  { label: '标题', value: 'title' },
]
const sortBy = ref<SortField>('createdAt')
const ascending = ref(false)
const titleOrder = new Intl.Collator('zh-CN', { numeric: true, sensitivity: 'base' })
const dateFormat = new Intl.DateTimeFormat('zh-CN', { year: 'numeric', month: '2-digit', day: '2-digit' })

// 一份全量收藏同时用于分类选择和本地检索，切换筛选时不重复请求。
const loadLinks = async () => {
  loading.value = true
  await fetchLinks({ all: true })
  loading.value = false
  if (error.value) return
  if (selectedCategory.value && !categories.value.includes(selectedCategory.value)) selectedCategory.value = undefined
  currentPage.value = Math.min(currentPage.value, Math.ceil(results.value.length / pageSize) || 1)
}
const sortedLinks = computed(() => {
  const field = sortBy.value
  const direction = ascending.value ? 1 : -1
  if (field === 'createdAt') return ascending.value ? [...links.value].reverse() : links.value
  return [...links.value].sort((a, b) => direction * (field === 'clicks' ? a.clicks - b.clicks : titleOrder.compare(a.title, b.title)))
})
const hasFilters = computed(() => !!(searchQuery.value.trim() || selectedCategory.value))
const results = computed(() => {
  if (!hasFilters.value) return sortedLinks.value
  const term = searchQuery.value.trim().toLowerCase()
  const category = selectedCategory.value
  return sortedLinks.value.filter(link => (!category || link.category === category) && (
    !term || link.title.toLowerCase().includes(term) || link.url.toLowerCase().includes(term) || link.description?.toLowerCase().includes(term)
  ))
})
const pageLinks = computed(() => results.value.slice((currentPage.value - 1) * pageSize, currentPage.value * pageSize))
const clearFilters = () => {
  searchQuery.value = ''
  selectedCategory.value = undefined
}
watch([searchQuery, selectedCategory, sortBy, ascending], () => { currentPage.value = 1 })

const editorOpen = ref(false)
const editing = ref<Link | null>(null)
const saving = ref(false)
const customCategory = ref(false)
const blankLink = () => ({ url: '', title: '', description: '', icon: '', category: '', isPublic: false })
const form = ref(blankLink())
const openEditor = (link?: Link) => {
  editing.value = link || null
  form.value = link
    ? { url: link.url, title: link.title, description: link.description || '', icon: link.icon || '', category: link.category || '', isPublic: link.isPublic }
    : blankLink()
  customCategory.value = false
  editorOpen.value = true
}

onMounted(loadLinks)
watch(() => route.query.action, (action) => {
  if (import.meta.client && action === 'add') {
    openEditor()
    router.replace({ query: { ...route.query, action: undefined } })
  }
}, { immediate: true })

const fetchingIcon = ref(false)
const fetchIconFromUrl = () => {
  const source = form.value
  const originalUrl = source.url
  let url: URL
  try {
    url = new URL(originalUrl)
  } catch {
    toast.add({ title: '请先填写有效的网址', color: 'warning' })
    return
  }
  const icon = new Image()
  fetchingIcon.value = true
  const finish = (loaded: boolean) => {
    fetchingIcon.value = false
    if (!editorOpen.value || form.value !== source || source.url !== originalUrl) return
    source.icon = loaded ? icon.src : `${url.origin}/favicon.ico`
    toast.add({ title: loaded ? '已获取网站图标' : '已使用网站默认图标路径，请检查预览', color: loaded ? 'success' : 'warning' })
  }
  icon.onload = () => finish(true)
  icon.onerror = () => finish(false)
  icon.src = `https://www.google.com/s2/favicons?domain=${url.hostname}&sz=128`
}
const saveLink = async () => {
  if (saving.value) return
  if (!form.value.title.trim()) {
    toast.add({ title: '请输入链接标题', color: 'warning' })
    return
  }
  saving.value = true
  const data = { ...form.value, title: form.value.title.trim(), category: form.value.category.trim() }
  const result = editing.value ? await updateLink(editing.value.id, data) : await createLink(data)
  saving.value = false
  if (!result?.success) {
    toast.add({ title: result?.message || '链接保存失败', color: 'error' })
    return
  }
  editorOpen.value = false
  if (!editing.value) currentPage.value = 1
  toast.add({ title: editing.value ? '链接已更新' : '链接已添加', color: 'success' })
  await loadLinks()
}

const deleteOpen = ref(false)
const deleting = ref(false)
const pendingDelete = ref<Link | null>(null)
const confirmDelete = async () => {
  if (!pendingDelete.value || deleting.value) return
  deleting.value = true
  const result = await deleteLink(pendingDelete.value.id)
  deleting.value = false
  if (!result?.success) {
    toast.add({ title: result?.message || '链接删除失败', color: 'error' })
    return
  }
  deleteOpen.value = false
  toast.add({ title: '链接已删除', color: 'success' })
  await loadLinks()
}
</script>

<template>
  <div class="admin-page library">
    <header class="admin-page-header">
      <div class="flex items-baseline gap-3">
        <h1>链接管理</h1>
        <span v-if="!loading && !error" class="admin-description tabular-nums" aria-live="polite">{{ hasFilters ? `匹配 ${results.length} 条` : `共 ${links.length} 条` }}</span>
      </div>
      <div class="flex items-center gap-2">
        <ImportBookmarks @success="loadLinks" />
        <UButton icon="i-lucide-plus" @click="openEditor()">添加链接</UButton>
      </div>
    </header>

    <section class="toolbar" aria-label="搜索与筛选链接">
      <UInput v-model="searchQuery" icon="i-lucide-search" aria-label="搜索链接" placeholder="搜索标题、网址或描述" class="search-field" :ui="{ trailing: 'pointer-events-auto' }">
        <template v-if="searchQuery" #trailing>
          <UButton color="neutral" variant="ghost" size="xs" icon="i-lucide-x" aria-label="清空搜索" @click="searchQuery = ''" />
        </template>
      </UInput>
      <USelectMenu v-model="selectedCategory" :items="categories" clear aria-label="按分类筛选" placeholder="全部分类" icon="i-lucide-folder" class="min-w-0" :search-input="{ placeholder: '查找分类' }" />
      <USelect v-model="sortBy" :items="sortOptions" aria-label="排序字段" class="min-w-0" />
      <UButton color="neutral" variant="outline" :icon="ascending ? 'i-lucide-arrow-up-narrow-wide' : 'i-lucide-arrow-down-wide-narrow'" :aria-label="ascending ? '当前升序，切换到降序' : '当前降序，切换到升序'" :title="ascending ? '升序' : '降序'" @click="ascending = !ascending" />
    </section>

    <div v-if="loading" class="admin-panel divide-y divide-[var(--ll-line)]" role="status" aria-label="正在加载链接">
      <div v-for="n in 5" :key="n" class="flex items-center gap-3 px-5 py-4">
        <USkeleton class="size-8 rounded-lg" /><div class="flex-1 space-y-2"><USkeleton class="h-3 w-1/4" /><USkeleton class="h-2 w-1/2" /></div>
      </div>
    </div>
    <div v-else-if="error" class="admin-panel admin-empty" role="alert">
      <UIcon name="i-lucide-cloud-off" /><h2 class="font-medium">{{ error }}</h2>
      <UButton color="neutral" variant="outline" @click="loadLinks">重新加载</UButton>
    </div>
    <div v-else-if="!results.length" class="admin-panel admin-empty">
      <UIcon :name="hasFilters ? 'i-lucide-search-x' : 'i-lucide-bookmark-plus'" />
      <h2 class="font-semibold">{{ hasFilters ? '没有匹配的链接' : '收藏第一个网站' }}</h2>
      <p class="admin-description">{{ hasFilters ? '换个关键词，或查看其他分类。' : '添加常用网址，或从浏览器导入已有书签。' }}</p>
      <UButton v-if="hasFilters" color="neutral" variant="outline" @click="clearFilters">清除筛选</UButton>
      <UButton v-else icon="i-lucide-plus" variant="soft" @click="openEditor()">添加链接</UButton>
    </div>
    <template v-else>
      <div class="admin-panel">
        <table class="link-table">
          <caption class="sr-only">收藏链接、分类、点击量、可见性与创建时间</caption>
          <thead><tr>
            <th scope="col">链接</th><th scope="col">分类</th><th scope="col">点击量</th>
            <th scope="col">可见性</th><th scope="col">创建时间</th><th scope="col" class="text-right">操作</th>
          </tr></thead>
          <tbody>
            <tr v-for="link in pageLinks" :key="link.id">
              <td class="site">
                <a :href="link.url" target="_blank" rel="noopener noreferrer" class="flex min-w-0 items-center gap-3" :title="link.title">
                  <UAvatar :src="link.icon || undefined" icon="i-lucide-globe" size="md" class="rounded-lg bg-[var(--ll-subtle)]" :ui="{ image: 'rounded-lg object-contain p-1.5' }" />
                  <span class="min-w-0">
                    <span class="block truncate text-sm font-medium">{{ link.title }}</span>
                    <span class="link-details"><span class="truncate">{{ link.url }}</span><span v-if="link.description" class="truncate" :title="link.description">{{ link.description }}</span></span>
                  </span>
                </a>
              </td>
              <td class="category"><span class="block truncate" :title="link.category">{{ link.category || '未分类' }}</span></td>
              <td class="clicks tabular-nums"><span>{{ link.clicks }}</span><span class="mobile-unit"> 次点击</span></td>
              <td class="visibility"><span class="inline-flex items-center gap-1.5 align-middle"><UIcon :name="link.isPublic ? 'i-lucide-globe' : 'i-lucide-lock-keyhole'" class="size-3.5" />{{ link.isPublic ? '公开' : '私密' }}</span></td>
              <td class="created"><time :datetime="link.createdAt">{{ dateFormat.format(new Date(link.createdAt)) }}</time></td>
              <td class="actions">
                <div class="flex justify-end gap-1">
                  <UButton color="neutral" variant="ghost" icon="i-lucide-pencil" title="编辑链接" :aria-label="`编辑链接：${link.title}`" @click="openEditor(link)" />
                  <UButton color="neutral" variant="ghost" class="hover:text-error" icon="i-lucide-trash-2" title="删除链接" :aria-label="`删除链接：${link.title}`" @click="pendingDelete = link; deleteOpen = true" />
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <div class="mt-5 flex flex-wrap items-center justify-between gap-3">
        <span class="admin-description tabular-nums">每页 {{ pageSize }} 条，共 {{ results.length }} 条</span>
        <UPagination v-if="results.length > pageSize" v-model:page="currentPage" :total="results.length" :items-per-page="pageSize" :sibling-count="1" :show-edges="false" size="sm" />
      </div>
    </template>

    <USlideover v-model:open="editorOpen" :title="editing ? '编辑链接' : '添加链接'" description="填写网址和标题，选择分类与可见范围。" :dismissible="!saving" :close="!saving" :ui="{ content: 'max-w-lg' }">
      <template #body>
        <form id="link-editor" class="space-y-5" @submit.prevent="saveLink">
          <UFormField label="网址" name="url" required>
            <UInput v-model="form.url" autofocus type="url" icon="i-lucide-link-2" placeholder="https://example.com" required class="w-full" />
          </UFormField>
          <UFormField label="标题" name="title" required>
            <UInput v-model="form.title" placeholder="网站或页面名称" required class="w-full" />
          </UFormField>
          <UFormField label="分类" name="category">
            <template v-if="categories.length" #hint>
              <UButton color="neutral" variant="link" size="xs" class="p-0" @click="customCategory = !customCategory; form.category = ''">{{ customCategory ? '选择已有分类' : '新建分类' }}</UButton>
            </template>
            <div class="flex items-center gap-2">
              <USelectMenu v-if="!customCategory && categories.length" v-model="form.category" :items="categories" placeholder="选择已有分类" :search-input="{ placeholder: '查找分类' }" class="min-w-0 flex-1" />
              <UInput v-else v-model="form.category" placeholder="输入新分类名称，可留空" class="min-w-0 flex-1" />
              <UButton v-if="form.category" color="neutral" variant="ghost" icon="i-lucide-x" aria-label="清除分类" @click="form.category = ''" />
            </div>
          </UFormField>
          <UFormField label="描述" name="description">
            <UTextarea v-model="form.description" placeholder="记下收藏原因，方便日后查找" :rows="3" class="w-full" />
          </UFormField>
          <UFormField label="网站图标" name="icon">
            <div class="flex items-center gap-2">
              <UAvatar v-if="form.icon" :src="form.icon" icon="i-lucide-globe" class="rounded-lg" aria-label="图标预览" />
              <UInput v-model="form.icon" placeholder="图片网址" class="min-w-0 flex-1" />
              <UButton color="neutral" variant="outline" :loading="fetchingIcon" :disabled="!form.url" @click="fetchIconFromUrl">自动获取</UButton>
            </div>
          </UFormField>
          <div class="border-t border-[var(--ll-line)] pt-5">
            <USwitch v-model="form.isPublic" label="公开链接" description="开启后，其他用户可以在发现页看到这条链接。" />
          </div>
        </form>
      </template>
      <template #footer>
        <div class="flex w-full justify-end gap-2">
          <UButton color="neutral" variant="ghost" :disabled="saving" @click="editorOpen = false">取消</UButton>
          <UButton type="submit" form="link-editor" :loading="saving">{{ editing ? '保存更改' : '添加链接' }}</UButton>
        </div>
      </template>
    </USlideover>

    <UModal v-model:open="deleteOpen" title="删除这个链接？" description="删除后无法恢复。" :close="!deleting" :dismissible="!deleting">
      <template #body>
        <p class="break-all font-medium">{{ pendingDelete?.title }}</p>
        <p class="mt-1 break-all text-sm text-muted">{{ pendingDelete?.url }}</p>
      </template>
      <template #footer>
        <div class="flex w-full justify-end gap-2">
          <UButton color="neutral" variant="ghost" :disabled="deleting" @click="deleteOpen = false">取消</UButton>
          <UButton color="error" :loading="deleting" @click="confirmDelete">删除链接</UButton>
        </div>
      </template>
    </UModal>
  </div>
</template>

<style scoped>
.library { container-type: inline-size; }
.toolbar { display: grid; grid-template-columns: minmax(0, 1fr) 160px 114px auto; gap: 8px; margin-bottom: 16px; }
.search-field { width: 100%; max-width: 380px; min-width: 0; }
.link-table { display: block; width: 100%; text-align: left; font-size: 13px; color: var(--ll-muted); }
.link-table thead, .link-table tbody { display: block; }
.link-table tr { display: grid; grid-template-columns: minmax(0, 1fr) minmax(80px, 14%) 70px 72px 98px 76px; gap: 14px; align-items: center; padding: 14px 18px; }
.link-table th { font-weight: 500; }
.link-table thead tr { background: var(--ll-subtle); font-size: 12px; padding-block: 11px; }
.link-table tbody tr { border-top: 1px solid var(--ll-line); transition: background-color 180ms ease-out; }
.link-table tbody tr:hover, .link-table tbody tr:focus-within { background: var(--ll-subtle); }
.link-table td { min-width: 0; }
.site a { color: var(--ll-text); }
.site a:hover { color: var(--ll-accent); }
.link-details { display: flex; margin-top: 3px; font-size: 12px; color: var(--ll-muted); }
.link-details > span + span::before { content: '·'; margin-inline: 7px; }
.clicks { color: var(--ll-text); }
.mobile-unit { display: none; }
@container (max-width: 765px) {
  .link-table thead { position: absolute; clip-path: inset(50%); height: 1px; width: 1px; overflow: hidden; }
  .link-table tr { grid-template-columns: minmax(0, 1fr) auto auto auto; grid-template-areas: 'site site site actions' 'category clicks visibility created'; gap: 12px; padding: 15px 16px; font-size: 12px; }
  .link-table tbody tr:first-child { border-top: 0; }
  .site { grid-area: site; }
  .actions { grid-area: actions; }
  .category { grid-area: category; padding-left: 44px; }
  .clicks { grid-area: clicks; color: inherit; }
  .mobile-unit { display: inline; }
  .visibility { grid-area: visibility; }
  .created { grid-area: created; text-align: right; }
}
@container (max-width: 610px) {
  .toolbar { grid-template-columns: minmax(0, 1fr) 112px auto; }
  .search-field { grid-column: 1 / -1; max-width: none; }
  .category { padding-left: 0; }
}
@container (max-width: 380px) {
  .link-table tr { gap: 10px 7px; padding-inline: 12px; font-size: 11px; }
  .link-details { flex-direction: column; }
  .link-details > span + span::before { content: none; }
}
</style>
