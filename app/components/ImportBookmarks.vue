<script setup lang="ts">
interface Bookmark {
  url: string
  title: string
  category?: string
  icon?: string
}
interface FirefoxNode {
  type?: string
  title?: string
  root?: string
  uri?: string
  iconUri?: string
  children?: FirefoxNode[]
}
interface ImportResult {
  imported: number
  skipped: number
  total: number
}

const emit = defineEmits<{ success: [] }>()
const toast = useToast()
const { accessToken } = useAuth()
const showModal = ref(false)
const fileInput = ref<HTMLInputElement | null>(null)
const parsing = ref(false)
const importing = ref(false)
const mode = ref<'append' | 'replace'>('append')
const bookmarks = shallowRef<Bookmark[]>([])
const result = ref<ImportResult | null>(null)
const preview = computed(() => bookmarks.value.slice(0, 20))
const summary = computed(() => {
  let icons = 0
  const categories = new Set<string>()
  for (const bookmark of bookmarks.value) {
    if (bookmark.icon) icons++
    if (bookmark.category) categories.add(bookmark.category)
  }
  return { icons, categories: categories.size }
})
const resetImport = () => {
  mode.value = 'append'
  bookmarks.value = []
  result.value = null
}
const openFilePicker = () => {
  resetImport()
  showModal.value = true
}
defineExpose({ openFilePicker })

const parseFirefoxJson = (root: FirefoxNode) => {
  const items: Bookmark[] = []
  const visit = (node: FirefoxNode, category?: string) => {
    if (node.type === 'text/x-moz-place-container') {
      const folder = !node.root && node.title && !['menu', 'toolbar', 'unfiled', 'mobile'].includes(node.title) ? node.title : category
      node.children?.forEach(child => visit(child, folder))
    } else if (node.type === 'text/x-moz-place' && node.uri && /^https?:\/\//i.test(node.uri)) {
      items.push({ url: node.uri, title: node.title || node.uri, category, icon: node.iconUri })
    }
  }
  root.children?.forEach(child => visit(child))
  return items
}

const parseBookmarksHtml = (content: string) => {
  const items: Bookmark[] = []
  // 在未挂载的模板里读取浏览器导出的目录，不把上传的 HTML 插入页面。
  const template = document.createElement('template')
  template.innerHTML = content
  for (const anchor of template.content.querySelectorAll('a[href]')) {
    const url = anchor.getAttribute('href')?.trim()
    if (!url || !/^https?:\/\//i.test(url)) continue
    const list = anchor.closest('dl')
    const heading = list?.parentElement?.querySelector(':scope > h3') || list?.previousElementSibling?.querySelector('h3')
    items.push({
      url,
      title: anchor.textContent?.trim() || url,
      icon: anchor.getAttribute('icon') || undefined,
      category: heading?.textContent?.trim() || undefined,
    })
  }
  return items
}

const readBookmarks = async (event: Event) => {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  input.value = ''
  if (!/\.(html?|json)$/i.test(file.name)) {
    toast.add({ title: '请选择 HTML 或 Firefox JSON 书签文件', color: 'error' })
    return
  }
  parsing.value = true
  try {
    const text = await file.text()
    const items = text.trimStart().startsWith('{') ? parseFirefoxJson(JSON.parse(text)) : parseBookmarksHtml(text)
    if (!items.length) {
      toast.add({ title: '文件中没有可导入的书签', description: '请检查文件格式及网址是否以 http 或 https 开头。', color: 'error' })
      return
    }
    bookmarks.value = items
  } catch {
    toast.add({ title: '无法解析书签', description: '请重新从浏览器导出 HTML 或 Firefox JSON 文件。', color: 'error' })
  } finally {
    parsing.value = false
  }
}
const confirmImport = async () => {
  importing.value = true
  try {
    const response = await $fetch<{ data: ImportResult }>('/api/links/import-bookmarks', {
      method: 'POST',
      headers: { Authorization: `Bearer ${accessToken.value}` },
      body: { bookmarks: bookmarks.value, mode: mode.value },
    })
    result.value = response.data
    bookmarks.value = []
    emit('success')
  } catch (error: any) {
    toast.add({ title: '导入失败', description: error.data?.statusMessage || '请稍后重试', color: 'error' })
  } finally {
    importing.value = false
  }
}
</script>

<template>
  <div>
    <UButton color="neutral" variant="outline" icon="i-lucide-import" @click="openFilePicker">导入书签</UButton>
    <UModal
      v-model:open="showModal" :close="!importing && !parsing" :dismissible="!importing && !parsing"
      :title="result ? '导入完成' : bookmarks.length ? '确认导入书签' : '从浏览器导入书签'"
      :description="result ? `共处理 ${result.total} 个书签` : '支持 Chrome、Edge 和 Firefox 导出的 HTML 文件，以及 Firefox 的 JSON 备份。'"
      @after:leave="resetImport"
    >
      <template #body>
        <div v-if="result" class="flex items-center gap-3" role="status">
          <UIcon name="i-lucide-circle-check" class="size-6 shrink-0 text-[var(--ll-accent)]" />
          <p>已导入 {{ result.imported }} 个书签，跳过 {{ result.skipped }} 个。</p>
        </div>
        <div v-else class="import-body">
          <template v-if="bookmarks.length">
            <dl class="summary">
              <div><dt>书签</dt><dd>{{ bookmarks.length }}</dd></div>
              <div><dt>分类</dt><dd>{{ summary.categories }}</dd></div>
              <div><dt>含图标</dt><dd>{{ summary.icons }}</dd></div>
            </dl>
            <div>
              <div class="mb-2 flex items-center justify-between gap-3">
                <h3 class="font-medium">书签预览</h3>
                <span v-if="bookmarks.length > preview.length" class="text-xs text-muted">显示前 20 条</span>
              </div>
              <ul tabindex="0" aria-label="待导入书签" class="preview-list">
                <li v-for="(bookmark, index) in preview" :key="index">
                  <UAvatar :src="bookmark.icon?.startsWith('i-') ? undefined : bookmark.icon" icon="i-lucide-globe" class="rounded-lg" :ui="{ image: 'rounded-lg object-contain p-1.5' }" />
                  <div class="min-w-0 flex-1">
                    <p class="truncate font-medium">{{ bookmark.title }}</p>
                    <p class="truncate text-xs text-muted">{{ bookmark.url }}</p>
                  </div>
                  <span v-if="bookmark.category" class="max-w-24 truncate text-xs text-muted">{{ bookmark.category }}</span>
                </li>
              </ul>
            </div>
          </template>
          <template v-else>
            <input ref="fileInput" type="file" accept=".html,.htm,.json" class="hidden" aria-label="选择书签文件" @change="readBookmarks" />
            <button class="picker" type="button" :disabled="parsing" @click="fileInput?.click()">
              <UIcon name="i-lucide-file-up" class="mb-2 size-6 text-[var(--ll-muted)]" />
              <span class="font-medium">{{ parsing ? '正在读取书签…' : '选择书签文件' }}</span>
              <small>选择后可预览，不会立即导入。</small>
            </button>
            <details>
              <summary>如何从浏览器导出书签？</summary>
              <ul class="mt-3 space-y-1 text-[13px] leading-relaxed text-muted">
                <li>Chrome：书签管理器 → 更多 → 导出书签（HTML）</li>
                <li>Edge：收藏夹 → 管理收藏夹 → 导出收藏（HTML）</li>
                <li>Firefox：管理书签 → 导入和备份 → 导出书签（HTML）或备份（JSON）</li>
              </ul>
            </details>
            <details>
              <summary>查看 HTML 书签格式示例</summary>
              <pre class="mt-2 overflow-auto rounded-lg bg-[var(--ll-subtle)] p-3 text-xs"><code>&lt;!DOCTYPE NETSCAPE-Bookmark-file-1&gt;
&lt;DL&gt;&lt;p&gt;
  &lt;DT&gt;&lt;H3&gt;工作&lt;/H3&gt;
  &lt;DL&gt;&lt;p&gt;
    &lt;DT&gt;&lt;A HREF="https://github.com"&gt;GitHub&lt;/A&gt;
    &lt;DT&gt;&lt;A HREF="https://vuejs.org"&gt;Vue.js&lt;/A&gt;
  &lt;/DL&gt;&lt;p&gt;
&lt;/DL&gt;&lt;p&gt;</code></pre>
            </details>
          </template>
          <fieldset :disabled="importing">
            <legend class="mb-2 font-medium">导入方式</legend>
            <div class="modes">
              <label>
                <input v-model="mode" type="radio" name="bookmark-import-mode" value="append" />
                <span>追加到现有收藏<small>保留已有链接，跳过重复网址。</small></span>
              </label>
              <label>
                <input v-model="mode" type="radio" name="bookmark-import-mode" value="replace" />
                <span>替换全部收藏<small>清空现有链接后导入新书签。</small></span>
              </label>
            </div>
            <p v-if="mode === 'replace'" role="alert" class="mt-3 text-sm text-error">所有现有链接都将被删除，无法撤销。请先备份。</p>
          </fieldset>
        </div>
      </template>
      <template #footer>
        <div class="flex w-full flex-wrap justify-end gap-2">
          <template v-if="result">
            <UButton color="neutral" variant="outline" @click="resetImport">继续导入</UButton>
            <UButton @click="showModal = false">完成</UButton>
          </template>
          <template v-else-if="bookmarks.length">
            <UButton color="neutral" variant="ghost" :disabled="importing" @click="bookmarks = []">重新选择</UButton>
            <UButton :color="mode === 'replace' ? 'error' : 'primary'" :loading="importing" @click="confirmImport">{{ mode === 'replace' ? '替换并导入' : '确认导入' }} {{ bookmarks.length }} 个书签</UButton>
          </template>
          <UButton v-else color="neutral" variant="ghost" :disabled="parsing" @click="showModal = false">取消</UButton>
        </div>
      </template>
    </UModal>
  </div>
</template>

<style scoped>
.import-body { display: flex; flex-direction: column; gap: 20px; font-size: 14px; color: var(--ll-text); }
.picker { display: flex; flex-direction: column; align-items: center; padding: 28px 12px; border: 1px dashed var(--ll-border); border-radius: 12px; background: var(--ll-subtle); cursor: pointer; transition: border-color 180ms ease-out; }
.picker:hover { border-color: var(--ll-accent); }
summary { cursor: pointer; color: var(--ll-muted); font-size: 13px; }
summary:hover { color: var(--ll-text); }
small { display: block; color: var(--ll-muted); font-size: 12px; line-height: 1.6; margin-top: 4px; }
.modes, .preview-list { border: 1px solid var(--ll-border); border-radius: 12px; }
.preview-list { overflow-y: auto; max-height: min(26dvh, 240px); }
.preview-list li, .modes label { display: flex; align-items: center; gap: 12px; padding: 11px 14px; }
.preview-list li + li, .modes label + label { border-top: 1px solid var(--ll-line); }
.modes label { cursor: pointer; }
.modes input { width: 16px; height: 16px; accent-color: var(--ll-accent); }
.summary { display: flex; flex-wrap: wrap; gap: 12px 24px; }
.summary div { display: flex; gap: 6px; align-items: baseline; }
.summary dt { color: var(--ll-muted); font-size: 13px; }
.summary dd { font-weight: 600; font-variant-numeric: tabular-nums; }
</style>
