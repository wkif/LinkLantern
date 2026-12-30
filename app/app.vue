<script setup lang="ts">
useHead({
  title: 'LinkLantern · 个人起始页',
  htmlAttrs: { lang: 'zh-CN' },
  link: [{ rel: 'icon', type: 'image/svg+xml', href: '/lantern.svg' }],
})
</script>

<template>
  <div class="min-h-screen bg-[var(--ll-bg)] text-[var(--ll-text)]">
    <NuxtLayout>
      <UApp>
        <NuxtPage />
      </UApp>
    </NuxtLayout>
  </div>
</template>
