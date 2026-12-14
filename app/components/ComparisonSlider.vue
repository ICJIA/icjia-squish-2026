<template>
  <div class="space-y-3">
    <!-- Zoom and Quality Controls -->
    <div class="space-y-3 rounded-lg border border-border bg-card px-4 py-3">
      <!-- Zoom Controls Row (wraps on narrow screens rather than widening the page) -->
      <div class="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <div class="flex flex-wrap items-center gap-x-3 gap-y-2">
          <span class="text-sm font-medium text-muted-foreground">Zoom:</span>
          <div class="flex items-center gap-2">
            <button
              class="rounded-md bg-primary/10 px-3 py-1 text-sm font-medium text-primary transition-colors hover:bg-primary/20 disabled:opacity-50"
              :disabled="zoom === 100"
              aria-label="Reset zoom to 100%"
              @click="resetZoom"
            >
              Reset
            </button>
            <button
              class="flex h-8 w-8 items-center justify-center rounded-md bg-primary/10 text-primary transition-colors hover:bg-primary/20 disabled:opacity-50"
              :disabled="zoom >= 800"
              aria-label="Zoom in"
              @click="zoomIn"
            >
              <UIcon
                name="i-lucide-zoom-in"
                class="h-4 w-4"
                aria-hidden="true"
              />
            </button>
            <span class="min-w-[3.5rem] text-center text-sm font-bold text-primary tabular-nums">{{ zoom }}%</span>
            <button
              class="flex h-8 w-8 items-center justify-center rounded-md bg-primary/10 text-primary transition-colors hover:bg-primary/20 disabled:opacity-50"
              :disabled="zoom <= 100"
              aria-label="Zoom out"
              @click="zoomOut"
            >
              <UIcon
                name="i-lucide-zoom-out"
                class="h-4 w-4"
                aria-hidden="true"
              />
            </button>
          </div>
        </div>
        <div class="text-xs text-muted-foreground">
          <span v-if="zoom > 100">Drag to pan · </span>Ctrl or ⌘ + scroll to zoom · Arrow keys move the divider
        </div>
      </div>

      <!-- Quality Slider Row (the slider wraps to its own line rather than shrinking below 10rem) -->
      <div class="flex flex-wrap items-center gap-x-4 gap-y-2">
        <div class="flex items-center gap-3">
          <span
            id="preview-quality-label"
            class="text-sm font-medium text-muted-foreground"
          >Quality:</span>
          <span class="min-w-[3.5rem] text-center text-sm font-bold text-primary tabular-nums">{{ localQuality }}%</span>
        </div>
        <div
          ref="previewQualitySliderContainer"
          class="min-w-40 flex-1"
        >
          <USlider
            v-model="localQuality"
            :min="QUALITY_MIN"
            :max="QUALITY_MAX"
            :step="QUALITY_STEP"
            color="primary"
            size="md"
            class="w-full"
          />
        </div>
        <div class="flex gap-2 text-[10px] text-muted-foreground">
          <span>Smaller</span>
          <span>•</span>
          <span>Better</span>
        </div>
      </div>
    </div>

    <!-- Comparison Container: always 3:2 and as wide as its column, but never taller
         than 80% of the viewport or 900px. No minimum size: a 700px minimum height
         forced a 1,050px-wide box and made the whole page scroll sideways. -->
    <div
      ref="containerRef"
      class="relative mx-auto w-full select-none overflow-hidden rounded-lg bg-muted"
      :class="zoom > 100 ? 'cursor-grab active:cursor-grabbing' : 'cursor-ew-resize'"
      style="aspect-ratio: 3 / 2; max-width: calc(min(900px, 80svh) * 3 / 2);"
      :style="{ touchAction: zoom > 100 ? 'none' : 'auto' }"
      @mousedown="handleMouseDown"
      @wheel="handleWheel"
      @touchstart="handleTouchStart"
      @touchmove="handleTouchMove"
      @touchend="handleTouchEnd"
    >
      <!-- Original Image (full, underneath) -->
      <div class="absolute inset-0 overflow-hidden">
        <img
          :src="originalUrl || '/placeholder.svg'"
          alt="Original"
          class="h-full w-full object-contain"
          :style="imageTransformStyle"
          draggable="false"
        >
      </div>

      <!-- Compressed Image (clipped at container level, on top) -->
      <div
        class="absolute inset-0 overflow-hidden"
        :style="{ clipPath: `inset(0 ${100 - position}% 0 0)` }"
      >
        <img
          :src="compressedUrl || '/placeholder.svg'"
          alt="Compressed"
          class="h-full w-full object-contain"
          :style="imageTransformStyle"
          draggable="false"
        >
      </div>

      <!-- Divider Line -->
      <div
        class="comparison-divider absolute top-0 bottom-0 w-0.5 bg-primary shadow-lg"
        :style="{ left: `${position}%`, transform: 'translateX(-50%)', cursor: 'ew-resize', touchAction: 'none' }"
        role="slider"
        tabindex="0"
        aria-label="Comparison divider"
        aria-orientation="horizontal"
        aria-valuemin="0"
        aria-valuemax="100"
        :aria-valuenow="Math.round(position)"
        :aria-valuetext="`Compressed picture shown across ${Math.round(position)}% of the preview`"
        @mousedown.stop="handleSliderMouseDown"
        @touchstart.stop="handleSliderTouchStart"
        @keydown="handleDividerKey"
      >
        <!-- Handle -->
        <div class="comparison-handle absolute top-1/2 left-1/2 flex h-10 w-10 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-primary bg-background shadow-lg">
          <UIcon
            name="i-lucide-chevron-left"
            class="h-4 w-4 -mr-1 text-primary"
          />
          <UIcon
            name="i-lucide-chevron-right"
            class="h-4 w-4 -ml-1 text-primary"
          />
        </div>
      </div>

      <!-- Labels -->
      <div class="absolute top-3 left-3 rounded bg-primary px-2 py-1 text-xs font-medium text-primary-foreground">
        Compressed: {{ formatSize(compressedSize) }}
      </div>
      <div class="absolute top-3 right-3 rounded border border-border bg-background/90 px-2 py-1 text-xs font-medium text-foreground backdrop-blur-sm">
        Original: {{ formatSize(originalSize) }}
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { QUALITY_MIN, QUALITY_MAX, QUALITY_STEP } from '~/utils/constants'

const props = defineProps<{
  originalUrl: string
  compressedUrl: string
  originalSize: number
  compressedSize: number
  quality: number
  defaultZoom?: number
}>()

const emit = defineEmits<{
  'update:quality': [value: number]
}>()

const { formatSize } = useImageCompression()

// Slider state
const position = ref(50)
const containerRef = ref<HTMLDivElement | null>(null)
const isDraggingSlider = ref(false)
const previewQualitySliderContainer = ref<HTMLElement | null>(null)

// Quality state (local copy synced with parent)
const localQuality = ref(props.quality)

// Zoom and pan state
const zoom = ref(props.defaultZoom ?? 100)
const panX = ref(0)
const panY = ref(0)
const isPanning = ref(false)
const lastPanPosition = ref({ x: 0, y: 0 })

// Computed styles
const imageTransformStyle = computed(() => ({
  transform: `scale(${zoom.value / 100}) translate(${panX.value}px, ${panY.value}px)`,
  transformOrigin: 'center center',
  willChange: 'transform',
}))

const ensurePreviewSliderThumbHasName = () => {
  const container = previewQualitySliderContainer.value
  if (!container) return
  const thumb = container.querySelector('[role="slider"]')
  if (thumb) {
    thumb.setAttribute('aria-label', 'Image compression quality')
  }
}

// Zoom controls
const zoomIn = () => {
  zoom.value = Math.min(800, zoom.value + 50)
}

const zoomOut = () => {
  if (zoom.value <= 100) {
    resetZoom()
  }
  else {
    zoom.value = Math.max(100, zoom.value - 50)
  }
}

const resetZoom = () => {
  zoom.value = 100
  panX.value = 0
  panY.value = 0
}

// A plain scroll over the preview scrolls the page, so the page is never
// trapped. Ctrl or Command with scroll zooms, and so does a trackpad pinch,
// which browsers report as a wheel event with ctrlKey set.
const handleWheel = (e: WheelEvent) => {
  if (!e.ctrlKey && !e.metaKey) return
  e.preventDefault()
  const delta = e.deltaY < 0 ? 50 : -50
  const newZoom = Math.max(100, Math.min(800, zoom.value + delta))
  if (newZoom === 100) {
    panX.value = 0
    panY.value = 0
  }
  zoom.value = newZoom
}

// Slider movement
const handleSliderMove = (clientX: number) => {
  if (!containerRef.value) return
  const rect = containerRef.value.getBoundingClientRect()
  const x = clientX - rect.left
  const percentage = Math.max(0, Math.min(100, (x / rect.width) * 100))
  position.value = percentage
}

// Keyboard: the divider is a slider, so the arrow keys, Home and End move it.
const handleDividerKey = (e: KeyboardEvent) => {
  const step = e.shiftKey ? 10 : 2
  let next = position.value
  if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') next -= step
  else if (e.key === 'ArrowRight' || e.key === 'ArrowUp') next += step
  else if (e.key === 'PageDown') next -= 10
  else if (e.key === 'PageUp') next += 10
  else if (e.key === 'Home') next = 0
  else if (e.key === 'End') next = 100
  else return
  e.preventDefault()
  position.value = Math.max(0, Math.min(100, next))
}

// Window-level move/up handlers so dragging works even when cursor leaves the container
const onWindowMouseMove = (e: MouseEvent) => {
  if (isDraggingSlider.value) {
    handleSliderMove(e.clientX)
  }
  else if (isPanning.value) {
    const deltaX = e.clientX - lastPanPosition.value.x
    const deltaY = e.clientY - lastPanPosition.value.y
    const scaleFactor = zoom.value / 100
    panX.value += deltaX / scaleFactor
    panY.value += deltaY / scaleFactor
    lastPanPosition.value = { x: e.clientX, y: e.clientY }
  }
}

const onWindowMouseUp = () => {
  isDraggingSlider.value = false
  isPanning.value = false
  window.removeEventListener('mousemove', onWindowMouseMove)
  window.removeEventListener('mouseup', onWindowMouseUp)
}

const startWindowListeners = () => {
  window.addEventListener('mousemove', onWindowMouseMove)
  window.addEventListener('mouseup', onWindowMouseUp)
}

const handleSliderMouseDown = () => {
  isDraggingSlider.value = true
  startWindowListeners()
}

const handleSliderTouchStart = () => {
  isDraggingSlider.value = true
}

// Unified mouse handler for container mousedown
const handleMouseDown = (e: MouseEvent) => {
  if (zoom.value > 100) {
    isPanning.value = true
    lastPanPosition.value = { x: e.clientX, y: e.clientY }
    startWindowListeners()
  }
}

// Touch handlers
const handleTouchStart = (e: TouchEvent) => {
  if (e.touches[0] && zoom.value > 100) {
    isPanning.value = true
    lastPanPosition.value = { x: e.touches[0].clientX, y: e.touches[0].clientY }
  }
}

const handleTouchMove = (e: TouchEvent) => {
  if (!e.touches[0]) return

  if (isDraggingSlider.value) {
    handleSliderMove(e.touches[0].clientX)
  }
  else if (isPanning.value) {
    const deltaX = e.touches[0].clientX - lastPanPosition.value.x
    const deltaY = e.touches[0].clientY - lastPanPosition.value.y
    const scaleFactor = zoom.value / 100
    panX.value += deltaX / scaleFactor
    panY.value += deltaY / scaleFactor
    lastPanPosition.value = { x: e.touches[0].clientX, y: e.touches[0].clientY }
  }
}

const handleTouchEnd = () => {
  isDraggingSlider.value = false
  isPanning.value = false
}

// Reset pan when zoom is reset
watch(zoom, (newZoom) => {
  if (newZoom === 100) {
    panX.value = 0
    panY.value = 0
  }
})

// Sync quality with parent
watch(() => props.quality, (newQuality) => {
  localQuality.value = newQuality
})

// Emit quality changes to parent
watch(localQuality, (newQuality) => {
  emit('update:quality', newQuality)
})

onMounted(async () => {
  await nextTick()
  ensurePreviewSliderThumbHasName()
})

watch(localQuality, async () => {
  await nextTick()
  ensurePreviewSliderThumbHasName()
})

onUnmounted(() => {
  window.removeEventListener('mousemove', onWindowMouseMove)
  window.removeEventListener('mouseup', onWindowMouseUp)
})
</script>

<style scoped>
.comparison-divider:focus {
  outline: none;
}

.comparison-divider:focus-visible .comparison-handle {
  outline: 3px solid var(--color-foreground);
  outline-offset: 3px;
}
</style>
