<script setup lang="ts">
import { shortcutBrand, type Shortcut } from '~/utils/startSpaces'
const props = defineProps<{ item: Shortcut }>()
const failed = ref(false)
const brand = computed(() => props.item.icon && !failed.value ? props.item : shortcutBrand(props.item.url))
watch(() => props.item.icon, () => { failed.value = false })
</script>

<template>
  <svg v-if="brand?.icon === 'i-simple-icons-figma'" width="35" height="35" viewBox="0 0 32 48" aria-hidden="true">
    <path fill="#f24e1e" d="M8 0h8v16H8A8 8 0 0 1 8 0Z" />
    <path fill="#ff7262" d="M16 0h8a8 8 0 0 1 0 16h-8Z" />
    <path fill="#a259ff" d="M8 16h8v16H8a8 8 0 0 1 0-16Z" />
    <circle cx="24" cy="24" r="8" fill="#1abcfe" />
    <path fill="#0acf83" d="M8 32h8v8a8 8 0 1 1-8-8Z" />
  </svg>
  <UIcon v-else-if="brand?.icon?.startsWith('i-')" :name="brand.icon" :style="{ color: brand.color }" />
  <img v-else-if="item.icon && !failed" :src="item.icon" alt="" referrerpolicy="no-referrer" class="size-8 rounded-lg object-contain" @error="failed = true" />
  <span v-else class="text-2xl font-semibold" aria-hidden="true">{{ item.title.slice(0, 1).toUpperCase() }}</span>
</template>
