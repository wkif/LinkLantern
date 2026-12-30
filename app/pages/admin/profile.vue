<script setup lang="ts">
definePageMeta({ middleware: 'auth', layout: 'admin' })

const { user, accessToken, updateProfile } = useAuth()
const toast = useToast()
const name = ref('')
const avatar = ref('')
const savingProfile = ref(false)
const savingPassword = ref(false)
const currentPassword = ref('')
const newPassword = ref('')
const confirmation = ref('')
const profileChanged = computed(() => name.value !== (user.value?.name || '') || avatar.value !== (user.value?.avatar || ''))
const resetProfile = () => {
  name.value = user.value?.name || ''
  avatar.value = user.value?.avatar || ''
}
watch(user, resetProfile, { immediate: true })

const saveProfile = async () => {
  if (savingProfile.value || !profileChanged.value) return
  savingProfile.value = true
  const result = await updateProfile({ name: name.value.trim(), avatar: avatar.value.trim() })
  savingProfile.value = false
  if (result?.success) toast.add({ title: '个人信息已更新', color: 'success' })
  else toast.add({ title: '资料保存失败', description: result?.message, color: 'error' })
}

const changePassword = async () => {
  if (savingPassword.value) return
  if (confirmation.value !== newPassword.value) {
    toast.add({ title: '两次输入的新密码不一致', color: 'warning' })
    return
  }
  savingPassword.value = true
  try {
    await $fetch('/api/auth/password', {
      method: 'PUT',
      headers: { Authorization: `Bearer ${accessToken.value}` },
      body: { currentPassword: currentPassword.value, newPassword: newPassword.value },
    })
    currentPassword.value = ''
    newPassword.value = ''
    confirmation.value = ''
    toast.add({ title: '密码已更新', color: 'success' })
  } catch (error: any) {
    toast.add({ title: '密码修改失败', description: error.data?.statusMessage || '请检查当前密码是否正确', color: 'error' })
  } finally {
    savingPassword.value = false
  }
}
const formatDate = (date?: string) => date
  ? new Date(date).toLocaleString('zh-CN', { dateStyle: 'long', timeStyle: 'short' })
  : '暂无记录'
const updatedAt = computed(() => {
  const account = user.value
  return account && 'updatedAt' in account && typeof account.updatedAt === 'string' ? account.updatedAt : undefined
})
</script>

<template>
  <div class="admin-page narrow">
    <header class="admin-page-header">
      <div class="flex min-w-0 items-center gap-4">
        <UAvatar :src="avatar" :alt="name || user?.email || '我的账户'" size="2xl" />
        <div class="min-w-0">
          <h1 class="truncate">{{ name || '个人信息' }}</h1>
          <p class="truncate">{{ user?.email }}</p>
        </div>
      </div>
    </header>

    <section class="admin-group">
      <h2><UIcon name="i-lucide-user-round" class="size-4" />基本信息</h2>
      <form class="admin-panel" @submit.prevent="saveProfile">
        <div class="admin-row stack">
          <label for="profile-name">用户名</label>
          <UInput id="profile-name" v-model="name" autocomplete="nickname" placeholder="输入常用的称呼，可留空" class="profile-input" />
        </div>
        <div class="admin-row stack">
          <div><label for="profile-email">邮箱地址</label><p class="admin-description">用于登录，无法更改。</p></div>
          <UInput id="profile-email" :model-value="user?.email" type="email" icon="i-lucide-lock-keyhole" disabled class="profile-input" />
        </div>
        <div class="admin-row stack">
          <div><label for="profile-avatar">头像网址</label><p class="admin-description">填写可公开访问的图片链接。</p></div>
          <UInput id="profile-avatar" v-model="avatar" placeholder="https://example.com/avatar.jpg" class="profile-input" />
        </div>
        <div class="admin-row">
          <div class="ml-auto flex gap-2">
            <UButton type="button" color="neutral" variant="ghost" :disabled="!profileChanged || savingProfile" @click="resetProfile">取消更改</UButton>
            <UButton type="submit" :loading="savingProfile" :disabled="!profileChanged">保存资料</UButton>
          </div>
        </div>
      </form>
    </section>

    <section class="admin-group">
      <h2><UIcon name="i-lucide-key-round" class="size-4" />修改密码</h2>
      <form class="admin-panel" @submit.prevent="changePassword">
        <div class="admin-row stack">
          <label for="profile-password">当前密码</label>
          <UInput id="profile-password" v-model="currentPassword" type="password" autocomplete="current-password" required class="profile-input" />
        </div>
        <div class="admin-row stack">
          <div><label for="profile-new-password">新密码</label><p class="admin-description">至少 8 个字符，避免与其他网站共用。</p></div>
          <UInput id="profile-new-password" v-model="newPassword" type="password" autocomplete="new-password" :minlength="8" required class="profile-input" />
        </div>
        <div class="admin-row stack">
          <label for="profile-confirmation">确认新密码</label>
          <UInput id="profile-confirmation" v-model="confirmation" type="password" autocomplete="new-password" :minlength="8" required class="profile-input" />
        </div>
        <div class="admin-row">
          <UButton type="submit" :loading="savingPassword" class="ml-auto">更新密码</UButton>
        </div>
      </form>
    </section>

    <section class="admin-group">
      <h2><UIcon name="i-lucide-history" class="size-4" />账户记录</h2>
      <dl class="admin-panel">
        <div class="admin-row"><dt>账户 ID</dt><dd class="font-mono">{{ user?.id }}</dd></div>
        <div class="admin-row"><dt>注册时间</dt><dd>{{ formatDate(user?.createdAt) }}</dd></div>
        <div class="admin-row"><dt>更新时间</dt><dd>{{ formatDate(updatedAt) }}</dd></div>
      </dl>
    </section>
  </div>
</template>

<style scoped>
label { font-weight: 500; }
dd { text-align: right; color: var(--ll-muted); font-variant-numeric: tabular-nums; }
@media (min-width: 768px) { .profile-input { width: 52%; } }
</style>
