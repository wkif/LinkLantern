<script setup lang="ts">
const toast = useToast()
const { updateHomeBackground, deleteHomeBackground, toggleBingWallpaper, updateBackgroundConfig, user } = useAuth()
const backgroundInput = ref<HTMLInputElement | null>(null)
const scene = useLocalStorage('lantern:scene', 'personal')
const changing = ref<'upload' | 'delete' | 'bing' | null>(null)
const bing = computed(() => user.value?.useBingWallpaper ?? false)
const background = computed(() => bing.value ? 'https://uapis.cn/api/v1/image/bing-daily' : user.value?.homeBackground)
const previewFailed = ref(false)
watch(background, () => { previewFailed.value = false })

const presets = [
  { label: '清晰', opacity: 70, blur: 4 },
  { label: '标准', opacity: 80, blur: 8 },
  { label: '朦胧', opacity: 90, blur: 12 },
  { label: '极简', opacity: 95, blur: 16 },
]
const opacity = ref(80)
const blur = ref(8)
const saving = ref(false)
const syncConfig = () => {
  opacity.value = user.value?.backgroundOpacity ?? 80
  blur.value = user.value?.backgroundBlur ?? 8
}
watch(user, () => { if (!saving.value) syncConfig() }, { immediate: true })

// 拖动时只更新本地预览，松开后再保存；同时发生的修改按顺序提交。
let queued = false
const saveConfig = async () => {
  if (saving.value) {
    queued = true
    return
  }
  saving.value = true
  do {
    queued = false
    const result = await updateBackgroundConfig({ opacity: opacity.value, blur: blur.value })
    if (!result?.success && !queued) {
      syncConfig()
      toast.add({ title: '背景效果保存失败', description: result?.message, color: 'error' })
    }
  } while (queued)
  saving.value = false
}
const applyPreset = (preset: typeof presets[number]) => {
  if (opacity.value === preset.opacity && blur.value === preset.blur) return
  opacity.value = preset.opacity
  blur.value = preset.blur
  saveConfig()
}

const setBing = async (enabled: boolean) => {
  changing.value = 'bing'
  const result = await toggleBingWallpaper(enabled)
  changing.value = null
  if (result?.success) {
    if (enabled) scene.value = 'personal'
    toast.add({ title: enabled ? '已启用必应每日壁纸' : '已关闭必应每日壁纸', color: 'success' })
  } else toast.add({ title: '必应壁纸设置失败', description: result?.message, color: 'error' })
}
const uploadBackground = async (event: Event) => {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  input.value = ''
  if (!file.type.startsWith('image/') || file.size > 4 * 1024 * 1024) {
    toast.add({ title: '请选择不超过 4 MB 的图片', color: 'error' })
    return
  }
  changing.value = 'upload'
  try {
    const data = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve(reader.result as string)
      reader.onerror = () => reject(reader.error)
      reader.readAsDataURL(file)
    })
    const result = await updateHomeBackground(data)
    if (result?.success) {
      scene.value = 'personal'
      toast.add({ title: '背景图片已更新', color: 'success' })
    } else toast.add({ title: '上传失败', description: result?.message, color: 'error' })
  } catch {
    toast.add({ title: '无法读取图片文件', color: 'error' })
  } finally {
    changing.value = null
  }
}
const removeBackground = async () => {
  changing.value = 'delete'
  const result = await deleteHomeBackground()
  changing.value = null
  if (result?.success) toast.add({ title: '背景图片已删除', color: 'success' })
  else toast.add({ title: '删除失败', description: result?.message, color: 'error' })
}
</script>

<template>
  <section class="admin-group" aria-labelledby="background-heading">
    <h2 id="background-heading"><UIcon name="i-lucide-image" class="size-4" />首页背景</h2>
    <div class="admin-panel">
      <div class="admin-row">
        <div>
          <label class="font-medium" for="bing-wallpaper">必应每日壁纸</label>
          <p class="admin-description">每天自动更新。开启后会清除自定义图片。</p>
        </div>
        <USwitch id="bing-wallpaper" :model-value="bing" :loading="changing === 'bing'" :disabled="!!changing || saving" aria-label="启用必应每日壁纸" @update:model-value="setBing" />
      </div>
      <div class="admin-row stack">
        <div>
          <h3>自定义图片</h3>
          <p class="admin-description">{{ bing ? '关闭必应每日壁纸后可上传图片。' : '支持 JPG、PNG、GIF 或 WebP，最大 4 MB。建议使用 1920 × 1080 以上的横图。' }}</p>
        </div>
        <div class="flex shrink-0 items-center gap-2">
          <input ref="backgroundInput" type="file" accept="image/*" class="hidden" aria-label="选择自定义背景图片" @change="uploadBackground" />
          <UButton color="neutral" variant="outline" icon="i-lucide-upload" :loading="changing === 'upload'" :disabled="!!changing || saving || bing" @click="backgroundInput?.click()">{{ background && !bing ? '更换图片' : '上传图片' }}</UButton>
          <UButton v-if="background && !bing" color="neutral" variant="ghost" class="hover:text-error" icon="i-lucide-trash-2" :loading="changing === 'delete'" :disabled="!!changing || saving" title="删除背景" aria-label="删除背景" @click="removeBackground" />
        </div>
      </div>
      <template v-if="background">
        <div class="preview" aria-label="背景实时预览">
          <img v-if="!previewFailed" :src="background" alt="" :style="{ filter: `blur(${blur}px)` }" @error="previewFailed = true" />
          <div class="shade" :style="{ opacity: opacity / 100 }" />
          <span v-if="previewFailed" class="sample" role="status"><UIcon name="i-lucide-image-off" />暂时无法预览这张图片</span>
          <span v-else class="sample"><UIcon name="i-lucide-search" class="size-4" />搜索网页或收藏</span>
        </div>
        <div class="admin-row stack">
          <div><h3>背景效果</h3><p class="admin-description" aria-live="polite">{{ saving ? '正在保存…' : '调整后自动保存' }}</p></div>
          <div class="presets" role="group" aria-label="背景风格预设">
            <button v-for="preset in presets" :key="preset.label" type="button" :disabled="!!changing" :aria-pressed="opacity === preset.opacity && blur === preset.blur" @click="applyPreset(preset)">{{ preset.label }}</button>
          </div>
        </div>
        <div class="admin-row stack">
          <div class="slider">
            <label for="background-opacity">遮罩不透明度<output for="background-opacity">{{ opacity }}%</output></label>
            <input id="background-opacity" v-model.number="opacity" type="range" min="0" max="100" step="5" :disabled="!!changing" @change="saveConfig" />
            <div><span>透明</span><span>不透明</span></div>
          </div>
          <div class="slider">
            <label for="background-blur">背景模糊度<output for="background-blur">{{ blur }} px</output></label>
            <input id="background-blur" v-model.number="blur" type="range" min="0" max="20" step="1" :disabled="!!changing" @change="saveConfig" />
            <div><span>清晰</span><span>模糊</span></div>
          </div>
        </div>
      </template>
    </div>
  </section>
</template>

<style scoped>
.preview { position: relative; isolation: isolate; display: grid; place-items: center; height: 190px; overflow: hidden; margin: 0 22px; background: var(--ll-subtle); border-radius: 10px; }
.preview img, .shade { position: absolute; z-index: -1; inset: 0; width: 100%; height: 100%; object-fit: cover; }
.preview img { transform: scale(1.2); }
.shade { background: var(--ll-bg); }
.sample { display: flex; align-items: center; gap: 10px; width: min(80%, 320px); padding: 12px 16px; background: var(--ll-surface); border: 1px solid var(--ll-border); border-radius: 12px; color: var(--ll-muted); font-size: 13px; }
.presets { display: flex; padding: 3px; background: var(--ll-subtle); border-radius: 10px; }
.presets button { flex: 1; padding: 6px 12px; border-radius: 8px; font-size: 13px; white-space: nowrap; cursor: pointer; color: var(--ll-muted); transition: color 180ms ease-out, background-color 180ms ease-out; }
.presets button:hover { color: var(--ll-text); }
.presets button[aria-pressed='true'] { background: var(--ll-surface); color: var(--ll-text); box-shadow: 0 0 0 1px var(--ll-border); font-weight: 500; }
.slider { flex: 1; }
.slider label, .slider > div { display: flex; justify-content: space-between; gap: 8px; }
.slider output, .slider > div { color: var(--ll-muted); font-size: 12px; font-variant-numeric: tabular-nums; }
.slider input { display: block; width: 100%; margin-block: 10px; accent-color: var(--ll-accent); }
@media (min-width: 768px) { .slider + .slider { margin-left: 24px; } }
@media (max-width: 767px) { .preview { margin-inline: 16px; } .presets button { padding-inline: 6px; } }
</style>
