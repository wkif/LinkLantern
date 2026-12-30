<script setup lang="ts">
definePageMeta({ middleware: 'auth', layout: 'admin' })

const toast = useToast()
const { exportLinks, importLinks } = useLinks()
const { accessToken } = useAuth()
const tokenStatus = ref<'loading' | 'configured' | 'empty' | 'error'>('loading')
const bookmarkLoading = ref(false)
const bookmarkToken = ref('')
const showToken = ref(false)
const confirmRotation = ref(false)

const loadTokenStatus = async () => {
  if (!accessToken.value) return
  tokenStatus.value = 'loading'
  try {
    const response = await $fetch<{ data: { hasToken: boolean } }>('/api/auth/bookmark-token', {
      headers: { Authorization: `Bearer ${accessToken.value}` },
    })
    tokenStatus.value = response.data.hasToken ? 'configured' : 'empty'
  } catch {
    tokenStatus.value = 'error'
  }
}
watch(accessToken, loadTokenStatus, { immediate: true })

const generateToken = async () => {
  bookmarkLoading.value = true
  try {
    const response = await $fetch<{ data: { token: string } }>('/api/auth/bookmark-token', {
      method: 'POST',
      headers: { Authorization: `Bearer ${accessToken.value}` },
      body: { rotate: tokenStatus.value === 'configured' },
    })
    bookmarkToken.value = response.data.token
    tokenStatus.value = 'configured'
    confirmRotation.value = false
    showToken.value = true
  } catch (error: any) {
    toast.add({ title: '无法生成令牌', description: error.data?.statusMessage || '请稍后重试', color: 'error' })
  } finally {
    bookmarkLoading.value = false
  }
}
const copyBookmarkToken = async () => {
  try {
    await navigator.clipboard.writeText(bookmarkToken.value)
    toast.add({ title: '已复制到剪贴板', color: 'success' })
  } catch {
    toast.add({ title: '请选中令牌并手动复制', color: 'warning' })
  }
}

const exporting = ref(false)
const importing = ref(false)
const importMode = ref<'append' | 'replace'>('append')
const fileInput = ref<HTMLInputElement | null>(null)
const exportBackup = async () => {
  exporting.value = true
  try {
    const result = await exportLinks()
    if (!result.success || !result.data) {
      toast.add({ title: '导出失败', description: result.message, color: 'error' })
      return
    }
    const blob = new Blob([JSON.stringify(result.data, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const download = document.createElement('a')
    download.href = url
    download.download = `linklantern-export-${new Date().toISOString().split('T')[0]}.json`
    download.click()
    URL.revokeObjectURL(url)
    toast.add({ title: `已导出 ${result.data.totalLinks} 个链接`, color: 'success' })
  } finally {
    exporting.value = false
  }
}
const importBackup = async (event: Event) => {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  input.value = ''
  if (!/\.json$/i.test(file.name)) {
    toast.add({ title: '请选择 JSON 格式的备份', color: 'error' })
    return
  }
  importing.value = true
  try {
    const data = JSON.parse(await file.text())
    if (!Array.isArray(data?.links)) {
      toast.add({ title: '备份文件不包含链接列表', color: 'error' })
      return
    }
    const result = await importLinks({ links: data.links, mode: importMode.value })
    if (result.success) {
      importMode.value = 'append'
      toast.add({ title: '导入成功', description: result.message, color: 'success' })
    } else {
      toast.add({ title: '导入失败', description: result.message, color: 'error' })
    }
  } catch {
    toast.add({ title: '无法读取备份', description: '请选择由 LinkLantern 导出的 JSON 文件。', color: 'error' })
  } finally {
    importing.value = false
  }
}
</script>

<template>
  <div class="admin-page narrow">
    <header class="admin-page-header"><h1>设置</h1></header>
    <BackgroundSettings />

    <section class="admin-group">
      <h2><UIcon name="i-lucide-puzzle" class="size-4" />浏览器快捷收藏</h2>
      <div class="admin-panel">
        <div class="admin-row stack">
          <div>
            <h3>Chrome 与 Edge 扩展</h3>
            <p class="admin-description">在任意网页使用快捷键，保存当前页面到收藏库。</p>
            <details class="admin-description mt-2">
              <summary class="cursor-pointer hover:text-[var(--ll-text)]">如何安装？</summary>
              <p>解压 ZIP 文件，在浏览器扩展管理页开启开发者模式，选择「加载已解压的扩展程序」。也可以直接加载项目中的 <code class="break-all">extensions/linklantern-bookmark</code>。</p>
            </details>
          </div>
          <UButton to="/extensions/linklantern-bookmark.zip" external download="linklantern-bookmark.zip" color="neutral" variant="outline" icon="i-lucide-download">下载扩展 ZIP</UButton>
        </div>
        <div class="admin-row stack">
          <div><h3>收藏快捷键</h3><p class="admin-description">可在浏览器的扩展快捷键设置中修改。</p></div>
          <div class="flex shrink-0 gap-1" aria-label="Alt + Shift + Y"><kbd>Alt</kbd><kbd>Shift</kbd><kbd>Y</kbd></div>
        </div>
        <div class="admin-row stack">
          <div>
            <h3>扩展令牌</h3>
            <p v-if="tokenStatus === 'error'" class="admin-description">无法读取令牌状态。</p>
            <p v-else-if="tokenStatus === 'configured'" class="admin-description">已生成。重新生成会立即停用旧令牌，请同步更新扩展选项。</p>
            <p v-else class="admin-description">将令牌粘贴到扩展选项中完成连接。请勿分享给他人。</p>
          </div>
          <USkeleton v-if="tokenStatus === 'loading'" class="h-8 w-24 rounded-lg" aria-label="正在检查令牌" />
          <UButton v-else-if="tokenStatus === 'error'" color="neutral" variant="outline" @click="loadTokenStatus">重试</UButton>
          <UButton v-else-if="tokenStatus === 'empty'" icon="i-lucide-key-round" :loading="bookmarkLoading" @click="generateToken">生成令牌</UButton>
          <UButton v-else-if="!confirmRotation" color="neutral" variant="outline" icon="i-lucide-refresh-cw" @click="confirmRotation = true">重新生成</UButton>
          <div v-else class="flex shrink-0 gap-2">
            <UButton color="neutral" variant="ghost" :disabled="bookmarkLoading" @click="confirmRotation = false">取消</UButton>
            <UButton color="error" :loading="bookmarkLoading" @click="generateToken">确认重新生成</UButton>
          </div>
        </div>
      </div>
    </section>

    <section class="admin-group">
      <h2><UIcon name="i-lucide-database" class="size-4" />数据备份与迁移</h2>
      <div class="admin-panel">
        <div class="admin-row stack">
          <div><h3>导出链接数据</h3><p class="admin-description">将所有链接、分类和公开状态保存为 JSON 文件。</p></div>
          <UButton color="neutral" variant="outline" icon="i-lucide-download" :loading="exporting" :disabled="importing" @click="exportBackup">导出 JSON</UButton>
        </div>
        <div class="admin-row stack">
          <div>
            <h3>导入链接数据</h3>
            <p class="admin-description">选择 LinkLantern 备份文件后立即导入。</p>
            <fieldset class="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-[13px]" :disabled="importing">
              <legend class="sr-only">导入方式</legend>
              <label><input v-model="importMode" type="radio" name="import-mode" value="append" />追加到现有链接</label>
              <label><input v-model="importMode" type="radio" name="import-mode" value="replace" />替换全部链接</label>
            </fieldset>
            <p v-if="importMode === 'replace'" role="alert" class="mt-3 text-sm text-error">替换会删除所有现有链接，无法撤销。建议先导出备份。</p>
          </div>
          <UButton :color="importMode === 'replace' ? 'error' : 'neutral'" :variant="importMode === 'replace' ? 'solid' : 'outline'" icon="i-lucide-upload" :loading="importing" :disabled="exporting" @click="fileInput?.click()">{{ importMode === 'replace' ? '选择文件并替换' : '导入 JSON' }}</UButton>
          <input ref="fileInput" type="file" accept=".json" class="hidden" aria-label="选择链接备份文件" @change="importBackup" />
        </div>
      </div>
    </section>

    <section class="admin-group">
      <h2>关于 LinkLantern</h2>
      <div class="admin-panel">
        <div class="admin-row">
          <LanternMark class="size-9 shrink-0" />
          <div class="min-w-0 flex-1"><h3>LinkLantern</h3><p class="admin-description">个人起始页、链接收藏与分享</p></div>
          <span class="text-xs text-[var(--ll-muted)]">v1.0.0</span>
        </div>
        <div class="admin-row">
          <div class="admin-description">
            <p>支持收藏分类、多搜索引擎、热点聚合、公开分享、数据迁移和自定义背景。</p>
            <p>Nuxt 4 · Vue 3 · TypeScript · Tailwind CSS · Prisma · MySQL</p>
            <p class="mt-2">© 2026 LinkLantern Team</p>
          </div>
        </div>
      </div>
    </section>

    <UModal v-model:open="showToken" title="保存扩展令牌" description="请将令牌复制到扩展选项页的「扩展令牌」字段。关闭后无法再次查看。" @after:leave="bookmarkToken = ''">
      <template #body><pre class="select-all whitespace-pre-wrap break-all rounded-lg border border-default bg-muted p-4 text-xs">{{ bookmarkToken }}</pre></template>
      <template #footer>
        <div class="flex w-full justify-end gap-2">
          <UButton color="neutral" variant="ghost" @click="showToken = false">关闭</UButton>
          <UButton icon="i-lucide-copy" @click="copyBookmarkToken">复制令牌</UButton>
        </div>
      </template>
    </UModal>
  </div>
</template>

<style scoped>
kbd { min-width: 28px; padding: 3px 7px; text-align: center; font: inherit; font-size: 12px; border: 1px solid var(--ll-border); border-bottom-width: 2px; border-radius: 6px; background: var(--ll-subtle); }
label { display: inline-flex; align-items: center; gap: 7px; cursor: pointer; }
input[type='radio'] { width: 16px; height: 16px; accent-color: var(--ll-accent); }
</style>
