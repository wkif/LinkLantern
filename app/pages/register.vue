<script setup lang="ts">
definePageMeta({ layout: false })

const { register, loading } = useAuth()
const toast = useToast()
const form = reactive({ email: '', name: '', password: '', confirmPassword: '', terms: false })
const errors = reactive({ email: '', name: '', password: '', confirmPassword: '', terms: '' })
const authError = ref('')
const showPassword = ref(false)
const passwordsMatch = computed(() => form.confirmPassword && form.password === form.confirmPassword)

const suggestions = computed(() => [
  { label: '至少 8 位', met: form.password.length >= 8 },
  { label: '包含数字', met: /\d/.test(form.password) },
  { label: '包含大写字母', met: /[A-Z]/.test(form.password) },
])
const passwordStrength = computed(() => {
  const score = suggestions.value.filter(item => item.met).length
    + Number(form.password.length >= 12)
    + Number(/[a-z]/.test(form.password))
    + Number(/[^a-zA-Z0-9]/.test(form.password))
  if (score <= 2) return { level: 1, text: '弱' }
  if (score <= 4) return { level: 2, text: '中等' }
  return { level: 3, text: '强' }
})

async function handleRegister(redirect: string) {
  const email = form.email.trim()
  const name = form.name.trim()
  errors.email = !email ? '请输入邮箱地址' : /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? '' : '邮箱地址格式不正确'
  errors.name = name.length > 50 ? '用户名不能超过 50 个字符' : ''
  errors.password = form.password.length < 6 || form.password.length > 100 ? '请输入 6 至 100 个字符的密码' : ''
  errors.confirmPassword = !form.confirmPassword ? '请再次输入密码' : passwordsMatch.value ? '' : '两次输入的密码不一致'
  errors.terms = form.terms ? '' : '请先同意服务条款和隐私政策'
  if (Object.values(errors).some(Boolean)) return

  const result = await register({ email, password: form.password, name: name || undefined })
  if (!result?.success) {
    authError.value = result?.message || '注册失败，请检查填写的信息。'
    return
  }
  toast.add({ title: '账户已创建', color: 'success' })
  await navigateTo(redirect, { replace: true })
}
</script>

<template>
  <AccountShell v-model:error="authError" mode="register" :loading="loading" @submit="handleRegister">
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

    <UFormField name="name" label="用户名" hint="选填" :error="errors.name || undefined">
      <UInput
        v-model="form.name"
        name="name"
        autocomplete="nickname"
        placeholder="公开分享时显示的名字"
        size="xl"
        class="w-full"
        :disabled="loading"
        :aria-invalid="Boolean(errors.name)"
        @input="errors.name = ''"
      />
    </UFormField>

    <UFormField name="password" label="密码" :error="errors.password || undefined" required>
      <UInput
        v-model="form.password"
        name="password"
        :type="showPassword ? 'text' : 'password'"
        autocomplete="new-password"
        placeholder="6 至 100 个字符"
        size="xl"
        class="w-full"
        required
        :disabled="loading"
        :aria-invalid="Boolean(errors.password)"
        @input="errors.password = errors.confirmPassword = ''"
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
      <div v-if="form.password" class="mt-2.5 space-y-1.5 text-xs text-[var(--ll-muted)]">
        <div class="flex items-center gap-3">
          <div
            role="meter"
            aria-label="密码强度"
            aria-valuemin="0"
            aria-valuemax="3"
            :aria-valuenow="passwordStrength.level"
            :aria-valuetext="passwordStrength.text"
            class="flex flex-1 gap-1.5"
          >
            <span
              v-for="level in 3"
              :key="level"
              class="h-1 flex-1 rounded-full"
              :class="level <= passwordStrength.level ? 'bg-[var(--ll-accent)]' : 'bg-[var(--ll-border)]'"
            />
          </div>
          <span>强度：{{ passwordStrength.text }}</span>
        </div>
        <ul class="flex flex-wrap gap-x-3 gap-y-1 leading-5" aria-label="密码强度建议">
          <li v-for="item in suggestions" :key="item.label" class="inline-flex items-center gap-1" :class="{ 'text-[var(--ll-accent)]': item.met }">
            <UIcon :name="item.met ? 'i-lucide-circle-check' : 'i-lucide-circle'" class="size-3.5" />
            <span class="sr-only">{{ item.met ? '已满足' : '建议' }}</span>{{ item.label }}
          </li>
        </ul>
      </div>
    </UFormField>

    <UFormField name="confirmPassword" label="确认密码" :error="errors.confirmPassword || undefined" required>
      <UInput
        v-model="form.confirmPassword"
        name="confirmPassword"
        type="password"
        autocomplete="new-password"
        placeholder="再次输入密码"
        size="xl"
        class="w-full"
        required
        :disabled="loading"
        :aria-invalid="Boolean(errors.confirmPassword)"
        @input="errors.confirmPassword = ''"
      >
        <template v-if="passwordsMatch" #trailing>
          <UIcon name="i-lucide-circle-check" class="size-5 text-[var(--ll-accent)]" />
          <span class="sr-only">两次输入的密码一致</span>
        </template>
      </UInput>
    </UFormField>

    <UFormField name="terms" :error="errors.terms || undefined">
      <UCheckbox
        v-model="form.terms"
        name="terms"
        label="我同意服务条款和隐私政策"
        required
        :disabled="loading"
        :aria-invalid="Boolean(errors.terms)"
        @change="errors.terms = ''"
      />
    </UFormField>
  </AccountShell>
</template>
