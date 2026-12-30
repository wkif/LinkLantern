<script setup lang="ts">
import type { Link } from '~/composables/useLinks'

const props = defineProps<{ library?: readonly Link[] }>()
const panel = ref<{ focus: () => void }>()
const open = ref(false)
function showSearch() {
  if (props.library) panel.value?.focus()
  else open.value = true
}
onKeyStroke('k', event => {
  if (!(event.metaKey || event.ctrlKey) || document.querySelector('[role="dialog"]')) return
  event.preventDefault()
  showSearch()
})
</script>

<template>
  <SearchBox v-if="library" ref="panel" :library="library" />
  <UModal v-else v-model:open="open" title="全局搜索" description="搜索网页和收藏，或选择快捷操作。" :ui="{ content: 'sm:max-w-2xl rounded-2xl overflow-visible' }">
    <button class="inline-flex size-10 items-center justify-center rounded-full hover:bg-[var(--ll-subtle)]" type="button" aria-label="全局搜索" title="全局搜索 (Ctrl / ⌘ K)">
      <UIcon name="i-lucide-search" class="size-5" />
    </button>
    <template #content>
      <SearchBox @close="open = false" />
    </template>
  </UModal>
</template>
