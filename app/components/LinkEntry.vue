<script setup lang="ts">
import type { Link, PublicLink } from '~/composables/useLinks'

const props = defineProps<{ link: Link | PublicLink; shared?: boolean }>()
const emit = defineEmits<{ open: [link: Link | PublicLink] }>()
const iconFailed = ref(false)
watch(() => props.link.icon, () => { iconFailed.value = false })

const destination = computed(() => {
  try {
    const url = new URL(props.link.url)
    if (url.protocol === 'http:' || url.protocol === 'https:') return url
    if (!props.shared && !['javascript:', 'data:', 'vbscript:'].includes(url.protocol)) return url
  } catch {
    // Imported bookmarks may contain invalid addresses.
    return undefined
  }
})
const domain = computed(() => destination.value?.hostname.replace(/^www\./, '') || props.link.url)
const sharedBy = computed(() => 'sharedBy' in props.link ? props.link.sharedBy.name : '')
</script>

<template>
  <a
    :href="destination?.href"
    target="_blank"
    rel="noopener noreferrer"
    class="link-entry"
    :aria-disabled="!destination || undefined"
    @click="destination && emit('open', link)"
  >
    <span class="site-icon" aria-hidden="true">
      <UIcon v-if="link.icon?.startsWith('i-')" :name="link.icon" class="size-5" />
      <img v-else-if="link.icon && !iconFailed" :src="link.icon" alt="" loading="lazy" referrerpolicy="no-referrer" @error="iconFailed = true" />
      <span v-else>{{ domain.charAt(0).toUpperCase() }}</span>
    </span>
    <span class="min-w-0 flex-1">
      <span class="site-heading">
        <span class="site-title">{{ link.title }}</span>
        <span class="site-domain">{{ destination ? domain : '网址不可用' }}</span>
      </span>
      <span v-if="link.description" class="mt-1.5 line-clamp-2 max-w-[70ch] text-sm leading-6 wrap-anywhere">{{ link.description }}</span>
      <span class="site-meta">
        <template v-if="shared">
          <span class="truncate">{{ sharedBy }} 分享</span>
          <time :datetime="link.createdAt" class="shrink-0 tabular-nums">{{ link.createdAt.slice(0, 10) }}</time>
        </template>
        <template v-else>
          <span v-if="link.category" class="truncate">{{ link.category }}</span>
          <span class="inline-flex shrink-0 items-center gap-1">
            <UIcon :name="link.isPublic ? 'i-lucide-globe' : 'i-lucide-lock'" />{{ link.isPublic ? '公开' : '私密' }}
          </span>
        </template>
        <span class="inline-flex shrink-0 items-center gap-1 tabular-nums">
          <UIcon name="i-lucide-mouse-pointer-click" class="size-3.5" />{{ link.clicks }} 次访问
        </span>
      </span>
    </span>
    <UIcon v-if="destination" name="i-lucide-arrow-up-right" class="outbound mt-1 size-4 shrink-0" />
  </a>
</template>

<style scoped>
.link-entry {
  display: flex;
  align-items: flex-start;
  gap: 16px;
  min-width: 0;
  padding: 22px 4px;
  border-bottom: 1px solid var(--ll-line);
  color: var(--ll-muted);
  text-decoration: none;
  transition: background-color 180ms ease-out;
}
.link-entry[href]:is(:hover, :focus-visible) { background-color: var(--ll-subtle); }
.link-entry[href]:is(:hover, :focus-visible) :is(.site-title, .outbound) { color: var(--ll-accent); }
.site-icon {
  display: grid;
  place-items: center;
  flex-shrink: 0;
  width: 42px;
  height: 42px;
  border: 1px solid var(--ll-border);
  border-radius: 12px;
  background: var(--ll-surface);
  color: var(--ll-text);
  font-size: 1.125rem;
  font-weight: 600;
}
.site-icon img { width: 24px; height: 24px; object-fit: contain; border-radius: 4px; }
.site-heading { display: flex; align-items: baseline; flex-wrap: wrap; gap: 2px 12px; }
.site-title {
  font-size: 1rem;
  line-height: 1.5;
  font-weight: 600;
  color: var(--ll-text);
  overflow-wrap: anywhere;
  transition: color 180ms ease-out;
}
.site-domain { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 0.8125rem; }
.site-meta { display: flex; align-items: center; gap: 6px 16px; margin-top: 8px; font-size: 0.75rem; }
.outbound { transition: color 180ms ease-out, transform 180ms ease-out; }
@media (prefers-reduced-motion: no-preference) {
  .link-entry[href]:hover .outbound { transform: translate(2px, -2px); }
}
@media (max-width: 640px) {
  .link-entry { gap: 12px; padding: 18px 0; }
  .site-heading { display: grid; grid-template-columns: minmax(0, 1fr); }
  .site-icon { width: 36px; height: 36px; border-radius: 10px; }
  .site-icon img { width: 21px; height: 21px; }
  .site-meta { flex-wrap: wrap; column-gap: 12px; }
  .site-meta time { display: none; }
}
</style>
