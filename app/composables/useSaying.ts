import { sayingSources } from '#shared/saying'

export const useSaying = () => {
  const preferred = useLocalStorage<string>('lantern:saying-source', sayingSources[0].id, { initOnMounted: true })
  const source = computed(() => sayingSources.find(item => item.id === preferred.value) ?? sayingSources[0])
  const toast = useToast()
  const quote = useState<{ text: string; author: string | null; work: string; source: string }>('saying')
  const saying = computed(() => quote.value?.source === source.value.id ? quote.value : undefined)
  const loading = ref(false)
  let request: AbortController | undefined

  async function fetchSaying() {
    request?.abort()
    request = new AbortController()
    const { signal } = request
    loading.value = true
    try {
      const { data } = await $fetch('/api/saying', { query: { source: source.value.id }, signal, retry: 0 })
      if (signal.aborted) return
      if (saying.value?.text === data.text) {
        toast.add({ title: '这次抽到了同一句，再试一次吧', color: 'neutral' })
      }
      quote.value = data
    } catch {
      if (!signal.aborted && saying.value) toast.add({ title: '刷新失败，已保留原句', color: 'warning' })
    } finally {
      if (!signal.aborted) loading.value = false
    }
  }

  onMounted(() => {
    if (!saying.value) fetchSaying()
    watch(source, fetchSaying)
  })
  onUnmounted(() => request?.abort())

  return { saying, loading, fetchSaying, source, preferred }
}
