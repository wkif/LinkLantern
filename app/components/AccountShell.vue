<script setup lang="ts">
const props = defineProps<{ mode: 'login' | 'register'; loading: boolean }>()
const emit = defineEmits<{ submit: [redirect: string] }>()
const error = defineModel<string>('error', { required: true })
const route = useRoute()
const router = useRouter()
const form = ref<HTMLFormElement>()
const signingIn = computed(() => props.mode === 'login')
const title = computed(() => signingIn.value ? '登录' : '创建账户')
useHead({ title: () => `${title.value} · LinkLantern` })

// Only return to a known app page, never a protocol-relative URL or another auth form.
const redirect = computed(() => {
  const target = route.query.redirect
  if (typeof target !== 'string' || !/^\/(?!\/)/.test(target) || /[\\\u0000-\u001f]/.test(target)) return '/'
  const { name, matched } = router.resolve(target)
  return matched.length && name !== 'login' && name !== 'register' ? target : '/'
})

async function submit() {
  if (props.loading) return
  error.value = ''
  emit('submit', redirect.value)
  await nextTick()
  form.value?.querySelector<HTMLElement>('input[aria-invalid="true"], button[aria-invalid="true"]')?.focus()
}
</script>

<template>
  <div class="account-page">
    <header class="flex items-center justify-between gap-4 px-5 py-4 sm:px-9 sm:py-5">
      <NuxtLink to="/" class="quiet-link">
        <UIcon name="i-lucide-arrow-left" class="size-4" />返回首页
      </NuxtLink>
      <nav aria-label="快捷导航" class="flex items-center gap-5">
        <NuxtLink to="/discover" class="quiet-link">
          <UIcon name="i-lucide-compass" class="size-4" />发现
        </NuxtLink>
        <ColorModeToggle />
      </nav>
    </header>

    <main class="flex flex-1 items-center justify-center px-4 pt-3 pb-14 sm:pb-20">
      <div class="w-full max-w-[27rem] min-w-0">
        <section aria-labelledby="account-title" class="account-panel">
          <NuxtLink to="/" class="mx-auto flex w-fit items-center gap-2 rounded-lg text-lg font-semibold tracking-tight" aria-label="LinkLantern 首页">
            <LanternMark class="size-8" /> LinkLantern
          </NuxtLink>
          <h1 id="account-title" class="mt-5 mb-7 text-center text-2xl font-semibold">{{ title }}</h1>
          <form ref="form" class="flex flex-col gap-5" novalidate @submit.prevent="submit" @input="error = ''">
            <slot />
            <p v-if="error" role="alert" class="rounded-lg bg-error/10 px-3 py-2.5 text-sm wrap-anywhere text-error">{{ error }}</p>
            <UButton type="submit" size="xl" block :loading="loading" :disabled="loading" class="h-11 rounded-lg font-medium">
              {{ loading ? (signingIn ? '登录中…' : '注册中…') : title }}
            </UButton>
          </form>
          <p class="mt-6 text-center text-sm text-[var(--ll-muted)]">
            {{ signingIn ? '还没有账户？' : '已有账户？' }}
            <NuxtLink
              :to="{ path: signingIn ? '/register' : '/login', query: redirect === '/' ? {} : { redirect } }"
              class="ml-1 rounded font-medium text-[var(--ll-accent)] underline-offset-4 hover:underline"
            >{{ signingIn ? '创建账户' : '登录' }}</NuxtLink>
          </p>
        </section>
        <div class="mt-5 text-center">
          <a href="/extensions/linklantern-bookmark.zip" download="linklantern-bookmark.zip" class="quiet-link">
            <UIcon name="i-lucide-puzzle" class="size-4" />下载快捷收藏扩展
            <span class="text-xs">ZIP</span><UIcon name="i-lucide-download" class="size-3.5" />
          </a>
        </div>
      </div>
    </main>
  </div>
</template>

<style scoped>
.account-page {
  display: flex;
  flex-direction: column;
  min-height: 100dvh;
  background: radial-gradient(ellipse at 50% 20%, var(--ll-accent-soft), transparent 68%), var(--ll-bg);
  color: var(--ll-text);
}
.account-panel {
  padding: 36px 38px 30px;
  border: 1px solid var(--ll-border);
  border-radius: 16px;
  background: var(--ll-surface);
  box-shadow: 0 16px 48px color-mix(in oklch, var(--ll-text) 5%, transparent);
}
.account-panel :deep(input:not([type='checkbox'])) {
  height: 44px;
  border-radius: 8px;
}
.quiet-link {
  display: inline-flex;
  align-items: center;
  min-height: 40px;
  gap: 8px;
  color: var(--ll-muted);
  font-size: 0.875rem;
  border-radius: 8px;
  transition: color 180ms ease-out;
}
.quiet-link:hover, .quiet-link:focus-visible { color: var(--ll-accent); }
@media (max-width: 480px) {
  .account-panel { padding: 28px 22px 24px; }
  .account-panel :deep(input) { font-size: 1rem; }
}
</style>
