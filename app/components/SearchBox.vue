<script setup lang="ts">
import type { Link } from '~/composables/useLinks'
import type { SearchSuggestion } from '~/composables/useSearch'

const props = defineProps<{ library?: readonly Link[] }>()
const emit = defineEmits<{ close: [] }>()
const { isLoggedIn } = useAuth()
const { links, fetchLinks, recordClick } = useLinks()
const { searchHistory, addToHistory, clearHistory, removeFromHistory, fetchEngineSuggestions, getSuggestions } = useSearch()
const engines = [
  { value: 'google', label: 'Google', icon: 'i-simple-icons-google', url: 'https://www.google.com/search?q=' },
  { value: 'bing', label: 'Bing', icon: 'i-mdi-microsoft-bing', url: 'https://www.bing.com/search?q=' },
  { value: 'baidu', label: '百度', icon: 'i-simple-icons-baidu', url: 'https://www.baidu.com/s?wd=' },
  { value: 'github', label: 'GitHub', icon: 'i-simple-icons-github', url: 'https://github.com/search?q=' },
] as const
const engineKey = useLocalStorage('lantern:engine', 'google', { initOnMounted: true })
const engine = computed(() => engines.find(item => item.value === engineKey.value) ?? engines[0])
const query = ref('')
const input = ref<HTMLInputElement>()
const box = ref<HTMLElement>()
const expanded = ref(!props.library)
const selected = ref(-1)
const remote = ref<string[]>([])
const library = computed(() => isLoggedIn.value ? (props.library ?? links.value) : [])
const results = computed(() => getSuggestions(query.value, library.value, engine.value.value, remote.value))
const commands = computed(() => [
  { title: '发现网站', icon: 'i-lucide-compass', to: '/discover' },
  { title: '管理收藏', icon: 'i-lucide-bookmark', to: '/admin/links' },
  { title: '添加收藏', icon: 'i-lucide-plus', to: '/admin/links?action=add' },
].filter(item => isLoggedIn.value || item.to === '/discover'))
const showResults = computed(() => expanded.value && (results.value.length > 0 || !query.value.trim()))
const focus = () => { input.value?.focus(); expanded.value = true }
defineExpose({ focus })
function close() {
  expanded.value = false
  selected.value = -1
  input.value?.blur()
  emit('close')
}
onMounted(() => {
  if (!props.library) {
    focus()
    if (isLoggedIn.value) fetchLinks({ all: true })
  }
})
onClickOutside(box, () => { if (props.library) close() })
watch([query, engine], ([text, provider], _, onCleanup) => {
  selected.value = -1
  remote.value = []
  if (!text.trim()) return
  let current = true
  const timer = setTimeout(async () => {
    const suggestions = await fetchEngineSuggestions(text, provider.value)
    if (current) remote.value = suggestions
  }, 300)
  onCleanup(() => { clearTimeout(timer); current = false })
})
function run(option?: SearchSuggestion) {
  if (option?.type === 'link' && option.url) {
    const link = library.value.find(item => item.url === option.url)
    if (!link) return
    window.open(link.url, '_blank', 'noopener,noreferrer')
    recordClick(link.id)
  } else {
    const text = (option?.text ?? query.value).trim()
    if (!text) return focus()
    addToHistory(text)
    window.open(engine.value.url + encodeURIComponent(text), '_blank', 'noopener,noreferrer')
  }
  query.value = ''
  close()
}
function move(direction: number) {
  expanded.value = true
  const total = results.value.length || commands.value.length
  selected.value = Math.max(-1, Math.min(total - 1, selected.value + direction))
  nextTick(() => document.getElementById(`suggestion-${selected.value}`)?.scrollIntoView({ block: 'nearest' }))
}
function submit() {
  const action = commands.value[selected.value]
  if (!results.value.length && action) {
    close()
    return navigateTo(action.to)
  }
  run(results.value[selected.value])
}
</script>

<template>
  <div ref="box" class="command" :class="{ floating: library, expanded }" @keydown.esc="close">
    <form role="search" class="search-field" @submit.prevent="submit">
      <UDropdownMenu :items="engines.map(e => ({ label: e.label, icon: e.icon, onSelect: () => { engineKey = e.value } }))" :content="{ align: 'start' }">
        <button type="button" class="engine" :aria-label="`切换搜索引擎，当前为 ${engine.label}`" :title="engine.label">
          <svg v-if="engine.value === 'google'" viewBox="0 0 24 24" width="23" height="23" aria-hidden="true">
            <path fill="#4285f4" d="M23.5 12.27c0-.79-.07-1.55-.2-2.27H12v4.51h6.45a5.52 5.52 0 0 1-2.39 3.59v2.99h3.87c2.26-2.09 3.57-5.17 3.57-8.82Z"/>
            <path fill="#34a853" d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.87-2.99c-1.07.72-2.44 1.15-4.06 1.15a7.25 7.25 0 0 1-6.8-5H1.18v3.09A12 12 0 0 0 12 24Z"/>
            <path fill="#fbbc05" d="M5.2 14.25a7.15 7.15 0 0 1 0-4.5V6.66H1.18a12 12 0 0 0 0 10.68Z"/>
            <path fill="#ea4335" d="M12 4.75c1.76 0 3.35.61 4.6 1.8l3.45-3.44A11.56 11.56 0 0 0 12 0 12 12 0 0 0 1.18 6.66L5.2 9.75a7.25 7.25 0 0 1 6.8-5Z"/>
          </svg>
          <UIcon v-else :name="engine.icon" class="size-6" />
          <UIcon name="i-lucide-chevron-down" class="size-3.5 text-muted" />
        </button>
      </UDropdownMenu>
      <input ref="input" v-model="query" aria-label="搜索网页或收藏" placeholder="搜索网页或收藏…" autocomplete="off" enterkeyhint="search" role="combobox" aria-autocomplete="list" aria-controls="command-results" :aria-expanded="showResults" :aria-activedescendant="selected < 0 ? undefined : `suggestion-${selected}`" @focus="expanded = true" @input="expanded = true" @keydown.down.prevent="move(1)" @keydown.up.prevent="move(-1)" />
      <kbd v-if="!expanded && !query">⌘ K</kbd>
      <button type="submit" class="submit" aria-label="搜索"><UIcon name="i-lucide-search" class="size-5" /></button>
    </form>
    <div v-if="showResults" id="command-results" class="results" role="listbox" aria-label="搜索建议">
      <div v-if="!query.trim()" class="result-heading">
        {{ searchHistory.length ? '搜索历史' : '快捷操作' }}
        <button v-if="searchHistory.length" @click="clearHistory(); selected = -1">清空历史</button>
      </div>
      <div v-for="(option, i) in results" :key="`${option.type}:${i}`" class="result" :class="{ chosen: selected === i }">
        <button :id="`suggestion-${i}`" role="option" :aria-selected="selected === i" @click="run(option)">
          <UIcon :name="option.type === 'link' ? 'i-lucide-bookmark' : option.type === 'history' ? 'i-lucide-history' : 'i-lucide-search'" />
          <span class="truncate">{{ option.text }}</span>
          <small v-if="option.type !== 'history'">{{ option.type === 'link' ? '收藏' : engine.label }}</small>
        </button>
        <button v-if="option.type === 'history'" class="remove" :aria-label="`删除历史：${option.text}`" @click="removeFromHistory(option.text); selected = -1"><UIcon name="i-lucide-x" /></button>
      </div>
      <template v-if="!results.length">
        <div v-for="(item, i) in commands" :key="item.to" class="result" :class="{ chosen: selected === i }">
          <NuxtLink :id="`suggestion-${i}`" :to="item.to" role="option" :aria-selected="selected === i" @click="close"><UIcon :name="item.icon" />{{ item.title }}<small>↵</small></NuxtLink>
        </div>
      </template>
    </div>
  </div>
</template>

<style scoped>
.command { position: relative; width: 100%; color: var(--ll-text); background: var(--ll-surface); border-radius: 18px; }
.floating { z-index: 3; max-width: 660px; border-radius: 22px; box-shadow: 0 12px 35px oklch(0.22 0.04 185 / .12), 0 2px 6px oklch(0.2 0.04 185 / .06); background: color-mix(in oklch, var(--ll-surface) 97%, transparent); transition: box-shadow var(--ll-ease); }
.floating:focus-within { box-shadow: 0 0 0 3px color-mix(in oklch, var(--ll-accent) 45%, transparent), var(--ll-shadow); }
.search-field, .engine, .submit, .result, .result > *, .result-heading { display: flex; align-items: center; }
.search-field { height: 62px; padding: 0 14px 0 20px; gap: 12px; }
.engine { gap: 8px; padding-right: 14px; border-right: 1px solid var(--ll-border); height: 26px; }
input { min-width: 0; flex: 1; height: 100%; outline: none; font-size: 16px; padding-left: 4px; }
input::placeholder { color: var(--ll-muted); }
kbd { border: 1px solid var(--ll-border); border-radius: 6px; color: var(--ll-muted); font: 500 12px 'Inter Variable', sans-serif; padding: 2px 6px; }
.submit { justify-content: center; width: 38px; height: 38px; border-radius: 12px; }
.submit:hover, .result:hover, .chosen { background: var(--ll-subtle); color: var(--ll-accent); }
.results { padding: 8px; max-height: min(42dvh, 340px); overflow: auto; background: var(--ll-surface); border-radius: 16px; }
.floating .results { position: absolute; inset: calc(100% + 10px) 0 auto; box-shadow: 0 15px 45px oklch(0.2 0.04 185 / .2); }
.result-heading { justify-content: space-between; font-size: 12px; padding: 6px 12px; color: var(--ll-muted); }
.result { border-radius: 10px; font-size: 14px; }
.result > * { min-width: 0; gap: 12px; padding: 12px; flex: 1; text-align: left; }
.result .remove { flex: none; }
.result :deep(.iconify) { font-size: 17px; flex-shrink: 0; }
.result small { margin-left: auto; color: var(--ll-muted); white-space: nowrap; }
@media (max-width: 600px) {
  .search-field { height: 54px; gap: 7px; padding: 0 8px 0 16px; }
  .engine { gap: 5px; padding-right: 9px; }
  kbd { display: none; }
  .floating { border-radius: 18px; }
}
</style>
