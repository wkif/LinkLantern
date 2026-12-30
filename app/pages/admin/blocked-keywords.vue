<script setup lang="ts">
definePageMeta({ middleware: 'auth', layout: 'admin' })

const toast = useToast()
const { blockedKeywords, fetchBlockedKeywords, saveBlockedKeywords } = useHotboard()
const maxLength = 50
const newKeyword = ref('')
const editing = ref<string | null>(null)
const editedValue = ref('')
const loading = ref(true)
const saving = ref(false)

onMounted(async () => {
  await fetchBlockedKeywords()
  loading.value = false
})

const save = async (keywords: string[], message: string) => {
  saving.value = true
  try {
    const result = await saveBlockedKeywords(keywords)
    if (!result.success) {
      toast.add({ title: '屏蔽词保存失败', description: result.message, color: 'error' })
      return false
    }
    toast.add({ title: message, color: 'success' })
    return true
  } finally {
    saving.value = false
  }
}
const submitKeyword = async (original?: string) => {
  if (saving.value || loading.value) return
  const keyword = (original ? editedValue.value : newKeyword.value).trim()
  if (!keyword) return
  if (keyword === original) {
    editing.value = null
    return
  }
  if (blockedKeywords.value.includes(keyword)) {
    toast.add({ title: `「${keyword}」已在屏蔽列表中`, color: 'warning' })
    return
  }
  if (original) {
    const keywords = blockedKeywords.value.map(value => value === original ? keyword : value)
    if (await save(keywords, '屏蔽词已更新')) editing.value = null
  } else if (await save([...blockedKeywords.value, keyword], `已屏蔽「${keyword}」`)) {
    newKeyword.value = ''
  }
}
const removeKeyword = (keyword: string) => save(blockedKeywords.value.filter(value => value !== keyword), `已取消屏蔽「${keyword}」`)
</script>

<template>
  <div class="admin-page narrow">
    <header class="admin-page-header">
      <div>
        <h1>关键词屏蔽</h1>
        <p>热点标题包含屏蔽词时，首页热榜将显示「已屏蔽相关信息」。</p>
      </div>
    </header>
    <form class="mb-8" @submit.prevent="submitKeyword()">
      <div class="flex gap-2">
        <UInput v-model="newKeyword" icon="i-lucide-list-filter" aria-label="添加屏蔽关键词" placeholder="输入不想看到的关键词" :maxlength="maxLength" :disabled="loading || saving" class="min-w-0 flex-1" />
        <UButton type="submit" icon="i-lucide-plus" :disabled="!newKeyword.trim() || loading || saving">添加关键词</UButton>
      </div>
      <p class="admin-description mt-2">每个关键词最多 {{ maxLength }} 个字符，保存后立即生效。</p>
    </form>
    <section class="admin-group">
      <h2>已屏蔽的关键词<span v-if="!loading" class="text-sm font-normal tabular-nums text-[var(--ll-muted)]">{{ blockedKeywords.length }}</span></h2>
      <div v-if="loading" class="space-y-3" role="status" aria-label="加载屏蔽词">
        <USkeleton v-for="n in 3" :key="n" class="h-12 rounded-lg" />
      </div>
      <div v-else-if="!blockedKeywords.length" class="admin-panel admin-empty">
        <UIcon name="i-lucide-eye" /><h3 class="font-medium">目前显示所有热点标题</h3>
        <p class="admin-description">在上方添加关键词，随时可以修改或移除。</p>
      </div>
      <ul v-else class="admin-panel">
        <li v-for="keyword in blockedKeywords" :key="keyword" class="admin-row">
          <form v-if="editing === keyword" class="flex w-full items-center gap-2" @submit.prevent="submitKeyword(keyword)" @keydown.esc="editing = null">
            <UInput v-model="editedValue" autofocus :maxlength="maxLength" :disabled="saving" aria-label="编辑屏蔽关键词" class="min-w-0 flex-1" />
            <UButton type="submit" icon="i-lucide-check" :disabled="!editedValue.trim() || saving" aria-label="保存关键词" />
            <UButton color="neutral" variant="ghost" icon="i-lucide-x" aria-label="取消编辑" :disabled="saving" @click="editing = null" />
          </form>
          <template v-else>
            <span class="min-w-0 flex-1 break-all">{{ keyword }}</span>
            <div class="flex gap-1">
              <UButton color="neutral" variant="ghost" icon="i-lucide-pencil" :disabled="saving" :aria-label="`编辑关键词：${keyword}`" title="编辑" @click="editing = keyword; editedValue = keyword" />
              <UButton color="neutral" variant="ghost" icon="i-lucide-trash-2" class="hover:text-error" :disabled="saving" :aria-label="`删除关键词：${keyword}`" title="移除" @click="removeKeyword(keyword)" />
            </div>
          </template>
        </li>
      </ul>
    </section>
  </div>
</template>
