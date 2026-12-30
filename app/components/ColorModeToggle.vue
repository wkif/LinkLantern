<script setup lang="ts">
const mode = useColorMode()
const choices = [
  { value: 'light', label: '浅色', icon: 'i-lucide-sun' },
  { value: 'dark', label: '深色', icon: 'i-lucide-moon' },
  { value: 'system', label: '跟随系统', icon: 'i-lucide-monitor' },
]
const items = computed(() => choices.map(choice => ({
  ...choice, type: 'checkbox' as const, checked: mode.preference === choice.value,
  onSelect: () => { mode.preference = choice.value },
})))
</script>

<template>
  <UDropdownMenu :items="items" :content="{ align: 'end' }">
    <button type="button" class="appearance" title="外观模式" aria-label="外观模式">
      <UIcon name="i-lucide-sun" class="size-5 dark:hidden" />
      <UIcon name="i-lucide-moon" class="hidden size-5 dark:inline-block" />
    </button>
  </UDropdownMenu>
</template>

<style scoped>
.appearance { display: grid; place-items: center; width: 38px; height: 38px; border-radius: 50%; transition: background var(--ll-ease); }
.appearance:hover { background: color-mix(in oklch, currentColor 9%, transparent); }
</style>
