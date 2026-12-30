<script setup lang="ts">
definePageMeta({ layout: false })

const { login, loading } = useAuth()
const toast = useToast()
const form = reactive({ email: '', password: '' })
const errors = reactive({ email: '', password: '' })
const authError = ref('')
const showPassword = ref(false)

async function handleLogin(redirect: string) {
  const email = form.email.trim()
  errors.email = !email ? '请输入邮箱地址' : /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? '' : '邮箱地址格式不正确'
  errors.password = !form.password ? '请输入密码' : form.password.length < 6 ? '密码至少需要 6 个字符' : ''
  if (errors.email || errors.password) return

  const result = await login({ email, password: form.password })
  if (!result?.success) {
    authError.value = result?.message || '登录失败，请检查邮箱和密码。'
    return
  }
  toast.add({ title: '登录成功', color: 'success' })
  await navigateTo(redirect, { replace: true })
}
</script>

<template>
  <AccountShell v-model:error="authError" mode="login" :loading="loading" @submit="handleLogin">
    <UFormField name="email" label="邮箱地址" :error="errors.email || undefined" required>
      <UInput
        v-model="form.email"
        name="email"
        type="email"
        autocomplete="email"
        placeholder="you@example.com"
        size="xl"
        class="w-full"
        required
        :disabled="loading"
        :aria-invalid="Boolean(errors.email)"
        @input="errors.email = ''"
      />
    </UFormField>

    <UFormField name="password" label="密码" :error="errors.password || undefined" required>
      <UInput
        v-model="form.password"
        name="password"
        :type="showPassword ? 'text' : 'password'"
        autocomplete="current-password"
        placeholder="输入密码"
        size="xl"
        class="w-full"
        required
        :disabled="loading"
        :aria-invalid="Boolean(errors.password)"
        @input="errors.password = ''"
      >
        <template #trailing>
          <UButton
            type="button"
            color="neutral"
            variant="ghost"
            size="sm"
            :icon="showPassword ? 'i-lucide-eye-off' : 'i-lucide-eye'"
            :aria-label="showPassword ? '隐藏密码' : '显示密码'"
            :disabled="loading"
            @click="showPassword = !showPassword"
          />
        </template>
      </UInput>
    </UFormField>
  </AccountShell>
</template>
