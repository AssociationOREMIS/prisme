<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, useId, watch, type ComponentPublicInstance } from 'vue'
import { ChevronLeft, ChevronRight, Maximize, ZoomIn, ZoomOut } from '@lucide/vue'
import { usePrMessages } from '../../../i18n/context'
import { PrDialog } from '../Dialog'
import { clampZoom, nextZoomStep, PR_IMAGE_VIEWER_MAX_ZOOM, PR_IMAGE_VIEWER_MIN_ZOOM } from './zoom'

export interface PrImageViewerImage {
  src: string
  /** Text alternative, required: what the image shows, for those who cannot see it. Also shown: under the image, or as the title without a `caption`. */
  alt: string
  /** Shown under the image and as the viewer's title (the text alternative otherwise). */
  caption?: string
  /** A smaller file for the gallery. `src` otherwise. */
  thumbnailSrc?: string
  /** Size of the image in pixels: the browser keeps its room before it loads. */
  width?: number
  height?: number
}

export interface PrImageViewerProps {
  images?: PrImageViewerImage[]
  /** Index of the image open in the viewer, `null` when closed. With `v-model`, the viewer follows it. */
  modelValue?: number | null
  /** Image open at first in a viewer not bound by `v-model`. Closed by default. */
  defaultValue?: number | null
  /** Name of the gallery, « Galerie d'images » by default: « Documents du dossier ». */
  ariaLabel?: string
  /** Shows the grid of thumbnails (by default). Without it, the app opens the viewer through `v-model`. */
  thumbnails?: boolean
}

const props = withDefaults(defineProps<PrImageViewerProps>(), {
  images: () => [],
  modelValue: undefined,
  defaultValue: null,
  ariaLabel: undefined,
  thumbnails: true,
})

const emit = defineEmits<{
  'update:modelValue': [index: number | null]
}>()

const messages = usePrMessages()
const hintId = `pr-image-viewer-${useId()}-hint`

watch(() => props.images, (images) => {
  images.forEach((image, index) => {
    if (!image.alt?.trim()) {
      console.warn(`[prisme] PrImageViewer: image ${index + 1} (${image.src}) has no \`alt\`: describe what it shows, for those who cannot see it.`)
    }
  })
}, { immediate: true })

// Open image: the prop when bound, our own state otherwise.
const internal = ref<number | null>(props.modelValue ?? props.defaultValue)
watch(() => props.modelValue, (value) => {
  if (value !== undefined) internal.value = value
})

const current = computed(() => {
  const index = internal.value
  return index !== null && index >= 0 && index < props.images.length ? index : null
})
const isOpen = computed(() => current.value !== null)
// The last image shown: it stays in the viewer while the viewer closes.
const shown = ref(current.value ?? 0)
const image = computed<PrImageViewerImage | undefined>(() => props.images[shown.value])

function setIndex(index: number | null): void {
  internal.value = index
  emit('update:modelValue', index)
}

const positionText = computed(() => messages.imageViewer.position(shown.value + 1, props.images.length))
const altOf = (item: PrImageViewerImage, index: number) => item.alt?.trim() || messages.imageViewer.position(index + 1, props.images.length)
const title = computed(() => {
  if (!image.value) return messages.imageViewer.gallery
  return image.value.caption?.trim() || altOf(image.value, shown.value)
})
// The text alternative under the image, unless the title already says it.
const description = computed(() => {
  const alt = image.value?.alt?.trim()
  return alt && alt !== title.value ? alt : undefined
})
const atStart = computed(() => shown.value <= 0)
const atEnd = computed(() => shown.value >= props.images.length - 1)

// One live region, for what changes on a button or a key: the image and the zoom level. Nothing is
// said while the wheel or the fingers zoom, which would read every step.
const announcement = ref('')

// Zoom and position of the image: `zoom` 1 is the whole image in its frame (« 100 % »), `pan` moves
// its centre from the centre of the frame, in pixels.
const zoom = ref(1)
const pan = ref({ x: 0, y: 0 })
const zoomed = computed(() => zoom.value > 1.001)
const zoomPercent = computed(() => Math.round(zoom.value * 100))

const stage = ref<HTMLElement | null>(null)
const picture = ref<HTMLImageElement | null>(null)

function resetView(): void {
  zoom.value = 1
  pan.value = { x: 0, y: 0 }
}

watch(current, (index, previous) => {
  if (index === null) {
    announcement.value = ''
    return
  }
  shown.value = index
  resetView()
  // The title says it when the viewer opens; afterwards, the live region says which image came.
  if (previous !== null) {
    announcement.value = `${messages.imageViewer.position(index + 1, props.images.length)}, ${title.value}`
  }
})

/** Keeps the zoomed image over its frame: it can move until its edge meets the frame's, no further. */
function clampPan(x: number, y: number, level = zoom.value): { x: number, y: number } {
  if (!stage.value || !picture.value) return { x: 0, y: 0 }
  const maxX = Math.max(0, (picture.value.offsetWidth * level - stage.value.clientWidth) / 2)
  const maxY = Math.max(0, (picture.value.offsetHeight * level - stage.value.clientHeight) / 2)
  return { x: Math.min(maxX, Math.max(-maxX, x)), y: Math.min(maxY, Math.max(-maxY, y)) }
}

/** A point of the screen, from the centre of the frame. */
function stagePoint(clientX: number, clientY: number): { x: number, y: number } {
  const rect = stage.value?.getBoundingClientRect()
  return rect ? { x: clientX - rect.left - rect.width / 2, y: clientY - rect.top - rect.height / 2 } : { x: 0, y: 0 }
}

/** Zooms to `level`, the `point` of the image (the centre by default) staying under the pointer. */
function zoomTo(level: number, point = { x: 0, y: 0 }, announce = false): void {
  const next = clampZoom(level)
  const ratio = next / zoom.value
  pan.value = clampPan(point.x - (point.x - pan.value.x) * ratio, point.y - (point.y - pan.value.y) * ratio, next)
  zoom.value = next
  if (announce) announcement.value = messages.imageViewer.zoomLevel(zoomPercent.value)
}

function zoomStep(direction: -1 | 1): void {
  if (direction > 0 ? zoom.value >= PR_IMAGE_VIEWER_MAX_ZOOM : zoom.value <= PR_IMAGE_VIEWER_MIN_ZOOM) return
  zoomTo(nextZoomStep(zoom.value, direction), undefined, true)
}

function fit(): void {
  resetView()
  announcement.value = messages.imageViewer.zoomLevel(100)
}

function go(delta: number): void {
  // `current`, not `shown`: two quick clicks both count before the viewer redraws.
  if (current.value === null) return
  const next = current.value + delta
  if (next < 0 || next >= props.images.length) return
  setIndex(next)
}

function isRtl(): boolean {
  return Boolean(stage.value && getComputedStyle(stage.value).direction === 'rtl')
}

// Keyboard, anywhere in the viewer: the arrows change the image, or move it while it is larger
// than its frame (zoom over 100 %). + and - zoom, 0 fits it back, which frees the arrows again.
function onKeydown(event: KeyboardEvent): void {
  if (event.altKey || event.ctrlKey || event.metaKey || current.value === null) return
  const step = Math.max(40, (stage.value?.clientWidth ?? 0) / 10)
  const forward = (key: string) => (key === 'ArrowRight') !== isRtl() ? 1 : -1
  switch (event.key) {
    case 'ArrowLeft':
    case 'ArrowRight':
      if (zoomed.value) {
        // The image moves the other way: the arrow shows what lies in that direction.
        pan.value = clampPan(pan.value.x + (event.key === 'ArrowRight' ? -step : step), pan.value.y)
      } else {
        go(forward(event.key))
      }
      break
    case 'ArrowUp':
    case 'ArrowDown':
      if (!zoomed.value) return
      pan.value = clampPan(pan.value.x, pan.value.y + (event.key === 'ArrowDown' ? -step : step))
      break
    case 'Home':
    case 'End':
      if (zoomed.value) return
      setIndex(event.key === 'Home' ? 0 : props.images.length - 1)
      break
    case '+':
    case '=':
      zoomStep(1)
      break
    case '-':
    case '_':
      zoomStep(-1)
      break
    case '0':
      fit()
      break
    default:
      return
  }
  event.preventDefault()
}

// Pointer (mouse, touch, pen) on the image: one finger or the mouse moves a zoomed image, or
// swipes to the previous or next one; two fingers pinch to zoom; a double tap (or double click)
// zooms in on a point, or fits the image back.
type Gesture =
  | { kind: 'pan', startX: number, startY: number, startPan: { x: number, y: number } }
  | { kind: 'swipe', startX: number, startY: number }
  | { kind: 'pinch', startDistance: number, startZoom: number, startPan: { x: number, y: number }, startCenter: { x: number, y: number } }

const pointers = new Map<number, { x: number, y: number }>()
const gesture = ref<Gesture | null>(null)
const moving = computed(() => gesture.value !== null && gesture.value.kind !== 'swipe')
let lastTap: { time: number, x: number, y: number } | null = null
let lastPointerType = 'mouse'
const SWIPE_DISTANCE = 50
const DOUBLE_TAP_DELAY = 300

function pinchState(): { distance: number, center: { x: number, y: number } } {
  const [a, b] = [...pointers.values()]
  return {
    distance: Math.hypot(b.x - a.x, b.y - a.y) || 1,
    center: stagePoint((a.x + b.x) / 2, (a.y + b.y) / 2),
  }
}

function startGesture(): void {
  if (pointers.size >= 2) {
    const { distance, center } = pinchState()
    gesture.value = { kind: 'pinch', startDistance: distance, startZoom: zoom.value, startPan: { ...pan.value }, startCenter: center }
    return
  }
  const [point] = [...pointers.values()]
  gesture.value = zoomed.value
    ? { kind: 'pan', startX: point.x, startY: point.y, startPan: { ...pan.value } }
    : { kind: 'swipe', startX: point.x, startY: point.y }
}

function onPointerDown(event: PointerEvent): void {
  if (event.pointerType === 'mouse' && event.button !== 0) return
  lastPointerType = event.pointerType
  pointers.set(event.pointerId, { x: event.clientX, y: event.clientY })
  // The image keeps the pointer when it leaves the frame. A synthetic event has no pointer to capture.
  try {
    stage.value?.setPointerCapture?.(event.pointerId)
  } catch {
    // Nothing to capture: the gesture still works while the pointer stays over the image.
  }
  if (pointers.size <= 2) startGesture()
}

function onPointerMove(event: PointerEvent): void {
  if (!pointers.has(event.pointerId)) return
  pointers.set(event.pointerId, { x: event.clientX, y: event.clientY })
  const state = gesture.value
  if (state?.kind === 'pan') {
    pan.value = clampPan(state.startPan.x + event.clientX - state.startX, state.startPan.y + event.clientY - state.startY)
  } else if (state?.kind === 'pinch' && pointers.size >= 2) {
    const { distance, center } = pinchState()
    const level = clampZoom(state.startZoom * distance / state.startDistance)
    const ratio = level / state.startZoom
    // The point under the fingers stays under them, which also follows a two-finger move.
    pan.value = clampPan(center.x - (state.startCenter.x - state.startPan.x) * ratio, center.y - (state.startCenter.y - state.startPan.y) * ratio, level)
    zoom.value = level
  }
}

function onPointerUp(event: PointerEvent): void {
  const start = pointers.get(event.pointerId)
  if (!start) return
  pointers.delete(event.pointerId)
  const state = gesture.value
  if (state?.kind === 'swipe' && event.type === 'pointerup') {
    const dx = event.clientX - state.startX
    const dy = event.clientY - state.startY
    if (Math.abs(dx) > SWIPE_DISTANCE && Math.abs(dx) > Math.abs(dy) * 1.5) {
      go((dx < 0) !== isRtl() ? 1 : -1)
    } else if (event.pointerType !== 'mouse' && Math.hypot(dx, dy) < 10) {
      onTap(event)
    }
  } else if (state?.kind === 'pan' && event.pointerType !== 'mouse' && Math.hypot(event.clientX - state.startX, event.clientY - state.startY) < 10) {
    onTap(event)
  }
  // Lifting one finger of two goes on moving the image with the other.
  if (pointers.size > 0) startGesture()
  else gesture.value = null
}

function onTap(event: PointerEvent): void {
  const now = event.timeStamp || Date.now()
  if (lastTap && now - lastTap.time < DOUBLE_TAP_DELAY && Math.hypot(event.clientX - lastTap.x, event.clientY - lastTap.y) < 30) {
    lastTap = null
    toggleZoom(stagePoint(event.clientX, event.clientY))
  } else {
    lastTap = { time: now, x: event.clientX, y: event.clientY }
  }
}

function onDoubleClick(event: MouseEvent): void {
  // Touch screens get their own double tap, above.
  if (lastPointerType !== 'mouse' && lastPointerType !== 'pen') return
  toggleZoom(stagePoint(event.clientX, event.clientY))
}

function toggleZoom(point: { x: number, y: number }): void {
  if (zoomed.value) fit()
  else zoomTo(2, point, true)
}

// Ctrl + wheel zooms, as in the browser (a trackpad pinch sends it too). The wheel alone is left to the page.
function onWheel(event: WheelEvent): void {
  if (!event.ctrlKey) return
  event.preventDefault()
  zoomTo(zoom.value * Math.exp(-event.deltaY * 0.002), stagePoint(event.clientX, event.clientY))
}

function onResize(): void {
  pan.value = clampPan(pan.value.x, pan.value.y)
}
onMounted(() => window.addEventListener('resize', onResize))
onBeforeUnmount(() => window.removeEventListener('resize', onResize))

const imageStyle = computed(() => ({ transform: `translate(${pan.value.x}px, ${pan.value.y}px) scale(${zoom.value})` }))

// Thumbnails: the focus comes back to the one of the image last seen, not of the first one opened.
const thumbButtons: (HTMLElement | null)[] = []
function thumbRef(index: number) {
  return (element: Element | ComponentPublicInstance | null) => {
    thumbButtons[index] = element instanceof HTMLElement ? element : null
  }
}

function onOpenChange(value: boolean): void {
  if (!value) setIndex(null)
}

function onCloseAutoFocus(event: Event): void {
  const thumb = props.thumbnails ? thumbButtons[shown.value] : null
  if (!thumb) return
  event.preventDefault()
  thumb.focus()
}

function show(index: number): void {
  setIndex(index)
}

function close(): void {
  setIndex(null)
}

defineExpose({ show, close })

const buttonClass = 'pr-image-viewer__button pr:inline-flex pr:min-h-11 pr:min-w-11 pr:shrink-0 pr:cursor-pointer pr:items-center pr:justify-center pr:gap-[var(--pr-space-2)] pr:rounded-[var(--pr-radius-md)] pr:border pr:border-[var(--pr-color-border-strong)] pr:bg-[var(--pr-color-surface)] pr:px-[var(--pr-space-3)] pr:text-[length:var(--pr-font-size-sm)] pr:font-semibold pr:text-[color:var(--pr-color-text)] pr:hover:not-aria-disabled:bg-[var(--pr-color-surface-subtle)] pr:focus-visible:outline-2 pr:focus-visible:outline-offset-2 pr:focus-visible:outline-[var(--pr-color-focus)] pr:aria-disabled:cursor-not-allowed pr:aria-disabled:opacity-50'
</script>

<template>
  <div class="pr-image-viewer">
    <!-- min(9rem, 100%): one column on the narrowest screen, never wider than it. -->
    <ul
      v-if="thumbnails"
      class="pr-image-viewer__thumbnails pr:m-0 pr:grid pr:list-none pr:grid-cols-[repeat(auto-fill,minmax(min(9rem,100%),1fr))] pr:gap-[var(--pr-space-3)] pr:p-0"
      :aria-label="ariaLabel ?? messages.imageViewer.gallery"
    >
      <li v-for="(item, index) in images" :key="`${index}-${item.src}`" class="pr-image-viewer__item pr:grid pr:min-w-0 pr:content-start pr:gap-[var(--pr-space-2)]">
        <button
          :ref="thumbRef(index)"
          type="button"
          class="pr-image-viewer__thumbnail pr:block pr:aspect-[4/3] pr:min-h-11 pr:w-full pr:cursor-zoom-in pr:overflow-hidden pr:rounded-[var(--pr-radius-md)] pr:border pr:border-[var(--pr-color-border)] pr:bg-[var(--pr-color-surface-subtle)] pr:p-0 pr:transition-shadow pr:duration-[var(--pr-duration-fast)] pr:hover:shadow-[var(--pr-shadow-md)] pr:focus-visible:outline-2 pr:focus-visible:outline-offset-2 pr:focus-visible:outline-[var(--pr-color-focus)]"
          :aria-label="messages.imageViewer.enlarge(altOf(item, index))"
          aria-haspopup="dialog"
          @click="show(index)"
        >
          <img
            :src="item.thumbnailSrc ?? item.src"
            alt=""
            :width="item.width"
            :height="item.height"
            loading="lazy"
            decoding="async"
            class="pr:block pr:size-full pr:object-contain"
          >
        </button>
        <!-- Outside the button: its name starts with its visible text (WCAG 2.5.3), the caption would not. -->
        <p v-if="item.caption" class="pr-image-viewer__thumbnail-caption pr:m-0 pr:text-[length:var(--pr-font-size-sm)] pr:leading-[var(--pr-line-height-normal)] pr:[overflow-wrap:anywhere]">
          {{ item.caption }}
        </p>
      </li>
    </ul>

    <PrDialog
      :open="isOpen"
      size="full"
      :title="title"
      class="pr-image-viewer__dialog"
      :aria-describedby="hintId"
      @update:open="onOpenChange"
      @keydown="onKeydown"
      @close-auto-focus="onCloseAutoFocus"
    >
      <div class="pr-image-viewer__viewer pr:grid pr:h-full pr:min-h-0 pr:grid-rows-[minmax(12rem,1fr)_auto_auto] pr:gap-[var(--pr-space-3)]">
        <figure class="pr:m-0 pr:grid pr:min-h-0 pr:grid-rows-[minmax(0,1fr)] pr:auto-rows-auto pr:gap-[var(--pr-space-3)]">
          <!-- touch-none: the fingers zoom and move the image, not the page. -->
          <!-- eslint-disable-next-line vuejs-accessibility/no-static-element-interactions -- pointer gestures on the image; every one has a button or a key -->
          <div
            ref="stage"
            class="pr-image-viewer__stage pr:relative pr:min-h-0 pr:touch-none pr:select-none pr:overflow-hidden pr:rounded-[var(--pr-radius-md)] pr:bg-[var(--pr-color-surface-subtle)]"
            :class="zoomed ? (moving ? 'pr:cursor-grabbing' : 'pr:cursor-grab') : 'pr:cursor-zoom-in'"
            @pointerdown="onPointerDown"
            @pointermove="onPointerMove"
            @pointerup="onPointerUp"
            @pointercancel="onPointerUp"
            @dblclick="onDoubleClick"
            @wheel="onWheel"
          >
            <img
              v-if="image"
              ref="picture"
              :key="image.src"
              :src="image.src"
              :alt="image.alt"
              :width="image.width"
              :height="image.height"
              draggable="false"
              decoding="async"
              class="pr-image-viewer__image pr:absolute pr:inset-0 pr:m-auto pr:h-auto pr:max-h-full pr:w-auto pr:max-w-full pr:origin-center"
              :class="moving ? '' : 'pr:transition-transform pr:duration-[var(--pr-duration-fast)] pr:ease-[var(--pr-ease-standard)]'"
              :style="imageStyle"
            >
          </div>
          <figcaption v-if="image?.caption || description" class="pr-image-viewer__caption pr:grid pr:gap-[var(--pr-space-1)] pr:text-[length:var(--pr-font-size-sm)] pr:leading-[var(--pr-line-height-normal)] pr:[overflow-wrap:anywhere]">
            <!-- On a low screen the image needs the room, and the title already says the caption. -->
            <span v-if="image?.caption" class="pr:font-semibold pr:[@media(max-height:500px)]:hidden">{{ image.caption }}</span>
            <!-- The image's alt already says it to screen readers: shown, not read twice. -->
            <span v-if="description" class="pr-image-viewer__alt pr:text-[color:var(--pr-color-text-muted)]" aria-hidden="true">{{ messages.imageViewer.description(description) }}</span>
          </figcaption>
        </figure>

        <div class="pr-image-viewer__toolbar pr:flex pr:flex-wrap pr:items-center pr:justify-center pr:gap-x-[var(--pr-space-6)] pr:gap-y-[var(--pr-space-2)]">
          <div class="pr:flex pr:items-center pr:gap-[var(--pr-space-2)]">
            <button
              v-if="images.length > 1"
              :class="buttonClass"
              type="button"
              :aria-label="messages.imageViewer.previous"
              :aria-disabled="atStart ? 'true' : undefined"
              @click="go(-1)"
            >
              <ChevronLeft class="pr:rtl:-scale-x-100" :size="18" aria-hidden="true" />
            </button>
            <span class="pr-image-viewer__position pr:min-w-[7rem] pr:text-center pr:text-[length:var(--pr-font-size-sm)] pr:tabular-nums">{{ positionText }}</span>
            <button
              v-if="images.length > 1"
              :class="buttonClass"
              type="button"
              :aria-label="messages.imageViewer.next"
              :aria-disabled="atEnd ? 'true' : undefined"
              @click="go(1)"
            >
              <ChevronRight class="pr:rtl:-scale-x-100" :size="18" aria-hidden="true" />
            </button>
          </div>
          <div class="pr:flex pr:items-center pr:gap-[var(--pr-space-2)]">
            <button
              :class="buttonClass"
              type="button"
              :aria-label="messages.imageViewer.zoomOut"
              :aria-disabled="zoom <= PR_IMAGE_VIEWER_MIN_ZOOM ? 'true' : undefined"
              @click="zoomStep(-1)"
            >
              <ZoomOut :size="18" aria-hidden="true" />
            </button>
            <span class="pr-image-viewer__zoom pr:min-w-[3.5rem] pr:text-center pr:text-[length:var(--pr-font-size-sm)] pr:tabular-nums">
              <span class="pr:sr-only">{{ `${messages.imageViewer.zoomLabel} ` }}</span>{{ messages.imageViewer.zoomLevel(zoomPercent) }}
            </span>
            <button
              :class="buttonClass"
              type="button"
              :aria-label="messages.imageViewer.zoomIn"
              :aria-disabled="zoom >= PR_IMAGE_VIEWER_MAX_ZOOM ? 'true' : undefined"
              @click="zoomStep(1)"
            >
              <ZoomIn :size="18" aria-hidden="true" />
            </button>
            <button :class="buttonClass" type="button" @click="fit">
              <Maximize :size="16" aria-hidden="true" />{{ messages.imageViewer.fit }}
            </button>
          </div>
        </div>

        <p :id="hintId" class="pr-image-viewer__hint pr:m-0 pr:text-center pr:text-[length:var(--pr-font-size-sm)] pr:text-[color:var(--pr-color-text-muted)] pr:pointer-coarse:hidden">
          {{ messages.imageViewer.keyboardHint }}
        </p>
        <p class="pr:sr-only" aria-live="polite" aria-atomic="true">{{ announcement }}</p>
      </div>
    </PrDialog>
  </div>
</template>
