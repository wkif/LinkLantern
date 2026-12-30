<script setup lang="ts">
const { user, logout } = useAuth()
const route = useRoute()
const toast = useToast()
const collapsed = useCookie<boolean>('ll-admin-compact', { default: () => false, maxAge: 31536000, sameSite: 'lax' })
const navItems = [
  { path: '/admin', icon: 'i-lucide-layout-dashboard', label: '工作台', short: '概览', group: '我的空间' },
  { path: '/admin/links', icon: 'i-lucide-bookmark', label: '链接管理', short: '链接' },
  { path: '/admin/blocked-keywords', icon: 'i-lucide-list-filter', label: '关键词屏蔽', short: '屏蔽词' },
  { path: '/admin/profile', icon: 'i-lucide-circle-user-round', label: '个人信息', short: '账户', group: '偏好与账户' },
  { path: '/admin/settings', icon: 'i-lucide-settings-2', label: '设置', short: '设置' },
]
const currentSection = computed(() => navItems.find(item => item.path === route.path.replace(/\/$/, ''))?.label || '工作台')
useHead({ title: currentSection })
const handleLogout = () => {
  logout()
  toast.add({ title: '已退出登录', color: 'info' })
  return navigateTo('/login')
}
const userMenuItems = computed(() => [
  [{ label: user.value?.email || '我的账户', type: 'label' as const }],
  [
    { label: '个人信息', icon: 'i-lucide-circle-user-round', to: '/admin/profile' },
    { label: '设置', icon: 'i-lucide-settings-2', to: '/admin/settings' },
    { label: '退出登录', icon: 'i-lucide-log-out', onSelect: handleLogout },
  ],
])
</script>

<template>
  <div class="workspace" :class="{ compact: collapsed }">
    <aside id="workspace-sidebar" class="sidebar">
      <NuxtLink to="/" class="brand" aria-label="LinkLantern 首页" title="返回首页">
        <LanternMark class="size-7 shrink-0" />
        <span>LinkLantern</span>
      </NuxtLink>
      <nav class="navigation" aria-label="工作台导航">
        <template v-for="item in navItems" :key="item.path">
          <p v-if="item.group" class="group-title">{{ item.group }}</p>
          <NuxtLink :to="item.path" class="nav-link" :aria-label="item.label" :title="collapsed ? item.label : undefined">
            <UIcon :name="item.icon" class="nav-icon" />
            <span class="full-label">{{ item.label }}</span>
            <span class="short-label">{{ item.short }}</span>
          </NuxtLink>
        </template>
      </nav>
      <NuxtLink to="/" class="nav-link return-link" aria-label="返回首页" title="返回首页">
        <UIcon name="i-lucide-arrow-left" class="nav-icon" />
        <span class="full-label">返回首页</span>
      </NuxtLink>
    </aside>
    <div class="min-w-0">
      <header class="topbar">
        <div class="flex min-w-0 items-center gap-2 text-sm">
          <UButton
            class="hidden md:inline-flex"
            color="neutral" variant="ghost"
            :icon="collapsed ? 'i-lucide-panel-left-open' : 'i-lucide-panel-left-close'"
            :aria-label="collapsed ? '展开侧栏' : '收起侧栏'"
            :title="collapsed ? '展开侧栏' : '收起侧栏'"
            :aria-expanded="!collapsed" aria-controls="workspace-sidebar"
            @click="collapsed = !collapsed"
          />
          <NuxtLink to="/" class="md:hidden" aria-label="返回首页"><LanternMark class="size-7" /></NuxtLink>
          <span class="hidden text-[var(--ll-muted)] md:inline">个人空间</span>
          <UIcon name="i-lucide-chevron-right" class="hidden size-3.5 text-[var(--ll-muted)] md:block" />
          <span class="truncate font-medium">{{ currentSection }}</span>
        </div>
        <div class="flex shrink-0 items-center gap-1 sm:gap-2">
          <SearchLauncher />
          <ColorModeToggle />
          <span class="mx-1 h-5 w-px bg-[var(--ll-border)]" aria-hidden="true" />
          <UDropdownMenu :items="userMenuItems" :content="{ align: 'end' }">
            <UButton color="neutral" variant="ghost" aria-label="打开账户菜单" class="p-1">
              <UAvatar :src="user?.avatar" :alt="user?.name || user?.email || '我的账户'" size="sm" />
              <UIcon name="i-lucide-chevron-down" class="hidden size-3.5 text-[var(--ll-muted)] sm:block" />
            </UButton>
          </UDropdownMenu>
        </div>
      </header>
      <main id="admin-main" class="admin-main"><slot /></main>
    </div>
  </div>
</template>

<style scoped>
.workspace {
  --header-height: 60px;
  --gutter: clamp(24px, 4vw, 64px);
  display: grid;
  grid-template-columns: 224px minmax(0, 1fr);
  min-height: 100dvh;
  background: var(--ll-bg);
  color: var(--ll-text);
}
.sidebar {
  position: sticky;
  top: 0;
  display: flex;
  flex-direction: column;
  height: 100dvh;
  overflow-y: auto;
  padding: 0 12px 16px;
  background: var(--ll-rail);
  border-right: 1px solid var(--ll-border);
}
.brand { display: flex; align-items: center; gap: 10px; padding-inline: 11px; min-height: var(--header-height); font-weight: 650; letter-spacing: -0.035em; }
.navigation { display: flex; flex-direction: column; gap: 3px; padding: 26px 0; }
.group-title { padding: 0 12px 7px; font-size: 12px; font-weight: 500; color: var(--ll-muted); }
.group-title:not(:first-child) { margin-top: 28px; }
.nav-link {
  display: flex;
  align-items: center;
  gap: 11px;
  min-height: 39px;
  padding: 8px 12px;
  border-radius: 8px;
  color: var(--ll-muted);
  font-size: 14px;
  font-weight: 500;
  transition: color 180ms ease-out, background-color 180ms ease-out;
}
.nav-link:hover { color: var(--ll-text); background: var(--ll-subtle); }
.nav-link[aria-current="page"] { color: var(--ll-accent); background: var(--ll-accent-soft); font-weight: 600; }
.nav-icon { width: 18px; height: 18px; flex: none; }
.return-link { margin-top: auto; }
.short-label { display: none; }
.topbar {
  position: sticky;
  top: 0;
  z-index: 10;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  min-height: var(--header-height);
  padding: 8px 24px;
  background: var(--ll-bg);
  border-bottom: 1px solid var(--ll-line);
}
.admin-main { padding: 40px var(--gutter) 72px; }
.admin-main :deep(.admin-page) { max-width: 1120px; margin-inline: auto; }
.admin-main :deep(.admin-page.narrow) { max-width: 780px; }
.admin-main :deep(.admin-page-header) { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 18px; margin-bottom: 28px; }
.admin-main :deep(.admin-page-header h1) { font-size: 26px; font-weight: 650; letter-spacing: -0.025em; line-height: 1.35; }
.admin-main :deep(.admin-page-header p) { margin-top: 7px; font-size: 14px; line-height: 1.65; color: var(--ll-muted); }
.admin-main :deep(.admin-description) { color: var(--ll-muted); line-height: 1.65; font-size: 13px; }
.admin-main :deep(.admin-group + .admin-group) { margin-top: 32px; }
.admin-main :deep(.admin-group > h2) { display: flex; align-items: center; gap: 8px; margin: 0 2px 11px; font-size: 15px; font-weight: 600; }
.admin-main :deep(.admin-panel) { background: var(--ll-surface); border: 1px solid var(--ll-border); border-radius: 16px; overflow: hidden; }
.admin-main :deep(.admin-row) { display: flex; align-items: center; justify-content: space-between; gap: 16px; margin-inline: 22px; padding-block: 18px; font-size: 14px; }
.admin-main :deep(.admin-row + .admin-row) { border-top: 1px solid var(--ll-line); }
.admin-main :deep(.admin-row h3) { font-weight: 500; }
.admin-main :deep(.admin-row .admin-description) { margin-top: 4px; }
.admin-main :deep(.admin-row > button), .admin-main :deep(.admin-row > a) { flex-shrink: 0; }
.admin-main :deep(.admin-empty) { display: flex; flex-direction: column; align-items: center; text-align: center; padding: 56px 20px; gap: 8px; }
.admin-main :deep(.admin-empty > .iconify) { width: 28px; height: 28px; margin-bottom: 8px; color: var(--ll-muted); }
.admin-main :deep(.admin-empty > :is(a, button)) { margin-top: 12px; }
@media (min-width: 768px) {
  .workspace.compact { grid-template-columns: 68px minmax(0, 1fr); }
  .compact .brand span, .compact .full-label, .compact .group-title:first-child { display: none; }
  .compact .brand, .compact .nav-link { justify-content: center; padding-inline: 0; }
  .compact .group-title { height: 1px; background: var(--ll-border); margin: 12px 6px; font-size: 0; padding: 0; }
}
@media (max-width: 767px) {
  .workspace { --header-height: 56px; --gutter: 18px; grid-template-columns: minmax(0, 1fr); }
  .topbar { padding-inline: 16px; }
  .sidebar { position: fixed; inset: auto 0 0; z-index: 20; height: auto; padding: 5px 6px calc(5px + env(safe-area-inset-bottom)); border: 0; border-top: 1px solid var(--ll-border); background: var(--ll-surface); }
  .brand, .return-link, .group-title, .full-label { display: none; }
  .short-label { display: inline; }
  .navigation { flex-direction: row; padding: 0; }
  .nav-link { flex: 1; flex-direction: column; justify-content: center; gap: 4px; min-height: 52px; font-size: 11px; padding: 4px 0; }
  .nav-icon { width: 20px; height: 20px; }
  .nav-link[aria-current="page"] { background: none; }
  .admin-main { padding-block: 26px calc(100px + env(safe-area-inset-bottom)); }
  .admin-main :deep(.admin-page-header) { margin-bottom: 22px; gap: 14px; }
  .admin-main :deep(.admin-page-header h1) { font-size: 23px; }
  .admin-main :deep(.admin-row) { margin-inline: 16px; gap: 12px; padding-block: 16px; }
  .admin-main :deep(.admin-row.stack) { flex-direction: column; align-items: stretch; }
  .admin-main :deep(.admin-row.stack > :is(button, a)) { align-self: flex-start; }
}
</style>
