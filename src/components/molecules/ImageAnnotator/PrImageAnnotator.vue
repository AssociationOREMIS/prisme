<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, useId, watch } from 'vue'
import { Maximize, Pencil, Plus, SquareDashed, Trash2 } from '@lucide/vue'
import { PopoverAnchor, PopoverClose, PopoverContent, PopoverPortal, PopoverRoot } from 'reka-ui'
import { usePrMessages } from '../../../i18n/context'
import { usePendingDraft } from '../../pendingDraft'
import { PrButton } from '../../atoms/Button'
import { PrTextarea } from '../../atoms/Textarea'
import { PrDialog } from '../Dialog'
import {
  centeredRect,
  dragCorner,
  moveRect,
  newZoneId,
  normalizeZones,
  PR_IMAGE_ANNOTATOR_MIN_SIZE,
  rectFromPoints,
  resizeRect,
  type PrImageAnnotatorCorner,
  type PrImageAnnotatorRect,
  type PrImageAnnotatorZone,
} from './geometry'
import { cornerHandles, handleClass, handleDotClass, handleMiddleClass } from './handles'

export interface PrImageAnnotatorTag {
  value: string
  label: string
  /** Border of the zones with this tag (any CSS color). The number and the tag's name say it too: never the color alone. */
  color?: string
}

export interface PrImageAnnotatorProps {
  src: string
  /** Text alternative of the image, required: what it shows, for those who cannot see it. */
  alt: string
  /** The zones, in percent of the image (0 to 100). With `v-model`, the component follows it. */
  modelValue?: PrImageAnnotatorZone[]
  /** Starting zones of a component not bound by `v-model` (a Blade form). */
  defaultValue?: PrImageAnnotatorZone[]
  /** Tags to choose from for each zone. Without them, a zone only has a comment. */
  tags?: PrImageAnnotatorTag[]
  /** Shows the zones without changing them: the examiner's view. */
  readonly?: boolean
  /** Most zones allowed. No limit by default. */
  maxZones?: number
  /** Smallest side of a zone, in percent of the image (2 by default). A smaller drag draws nothing. */
  minSize?: number
  /** Posts the zones as JSON in a hidden field of this name, for a Blade form. */
  name?: string
  /** Visible name of the image and its zones: « Repérez les messages de harcèlement ». */
  label?: string
  /** Size of the image in pixels: the browser keeps its room before it loads. */
  width?: number
  height?: number
  /** Highest the image may be shown (a CSS length: `60vh`), its width following. The whole width otherwise. */
  imageMaxHeight?: string
  /** « Agrandir » button: the image and its zones full screen, in a `PrDialog`. On by default. */
  expandable?: boolean
  /**
   * Keeps the tag and comment being written when the component goes away (a change of step), and
   * posts them with `name`. Off by default: only what was saved is kept. « Annuler » still discards.
   */
  keepDraft?: boolean
}

const props = withDefaults(defineProps<PrImageAnnotatorProps>(), {
  modelValue: undefined,
  defaultValue: undefined,
  tags: () => [],
  readonly: false,
  maxZones: undefined,
  minSize: PR_IMAGE_ANNOTATOR_MIN_SIZE,
  name: undefined,
  label: undefined,
  width: undefined,
  height: undefined,
  imageMaxHeight: undefined,
  expandable: true,
  keepDraft: false,
})

const emit = defineEmits<{
  'update:modelValue': [zones: PrImageAnnotatorZone[]]
  /** The zones as they would be with the comment being written, as it is typed; `null` once saved or cancelled. */
  'draft': [zones: PrImageAnnotatorZone[] | null]
}>()

const messages = usePrMessages()
const t = computed(() => messages.imageAnnotator)
const uid = useId()
const labelId = `pr-image-annotator-${uid}-label`
const hintId = `pr-image-annotator-${uid}-hint`
const tagGroupName = `pr-image-annotator-${uid}-tag`

if (!props.alt?.trim()) {
  console.warn(`[prisme] PrImageAnnotator: the image (${props.src}) has no \`alt\`: describe what it shows, for those who cannot see it.`)
}

// Zones: the prop when bound, our own state otherwise. Always checked and kept inside the image.
const zones = ref<PrImageAnnotatorZone[]>(normalizeZones(props.modelValue ?? props.defaultValue, props.minSize))
watch(() => props.modelValue, (value) => {
  if (value !== undefined) zones.value = normalizeZones(value, props.minSize)
})

function commit(next: PrImageAnnotatorZone[]): void {
  zones.value = next
  emit('update:modelValue', next.map(zone => ({ ...zone })))
}

function replaceZone(id: string, patch: Partial<PrImageAnnotatorZone>): PrImageAnnotatorZone[] {
  return zones.value.map(zone => (zone.id === id ? { ...zone, ...patch } : zone))
}

const indexOf = (id: string) => zones.value.findIndex(zone => zone.id === id)
const tagOf = (zone: PrImageAnnotatorZone) => props.tags.find(tag => tag.value === zone.tag)
const zoneName = (zone: PrImageAnnotatorZone, index: number) => t.value.zone(index + 1, tagOf(zone)?.label)
const canAdd = computed(() => !props.readonly && (props.maxZones === undefined || zones.value.length < props.maxZones))
const countText = computed(() => t.value.count(zones.value.length, props.maxZones))

// One polite live region: what was added, moved, resized, saved or deleted, once the change is over.
const announcement = ref('')
function announce(text: string): void {
  announcement.value = ''
  void nextTick(() => {
    announcement.value = text
  })
}

const pct = (value: number) => Math.round(value)
function announceRect(id: string, kind: 'moved' | 'resized'): void {
  const index = indexOf(id)
  const zone = zones.value[index]
  if (!zone) return
  announce(kind === 'moved'
    ? t.value.moved(index + 1, pct(zone.x), pct(zone.y))
    : t.value.resized(index + 1, pct(zone.width), pct(zone.height)))
}

// Zones in the page, to give them the focus.
const layer = ref<HTMLElement | null>(null)
const addButton = ref<HTMLElement | null>(null)
const zoneElement = (id: string) => [...(layer.value?.querySelectorAll<HTMLElement>('[data-zone-id]') ?? [])].find(element => element.dataset.zoneId === id) ?? null
function focusZone(id: string): void {
  void nextTick(() => zoneElement(id)?.focus({ preventScroll: true }))
}

const selectedId = ref<string | null>(null)
const drawMode = ref(false)
watch(canAdd, (value) => {
  if (!value) drawMode.value = false
})

function toggleDraw(): void {
  if (!canAdd.value && !drawMode.value) {
    announce(t.value.maxReached(props.maxZones ?? 0))
    return
  }
  drawMode.value = !drawMode.value
}

function addZone(rect: PrImageAnnotatorRect): string | null {
  if (!canAdd.value) {
    announce(t.value.maxReached(props.maxZones ?? 0))
    return null
  }
  const zone: PrImageAnnotatorZone = { id: newZoneId(), ...rect }
  commit([...zones.value, zone])
  selectedId.value = zone.id
  announce(t.value.added(zones.value.length))
  return zone.id
}

/** The keyboard way in: a zone in the middle of the image, focused to move it with the arrows. */
function addCentered(): void {
  const id = addZone(centeredRect(zones.value.length, Math.max(20, props.minSize)))
  if (id) focusZone(id)
}

function removeZone(id: string): void {
  const index = indexOf(id)
  if (index < 0) return
  commit(zones.value.filter(zone => zone.id !== id))
  if (selectedId.value === id) selectedId.value = null
  announce(t.value.removed(index + 1))
  // The focus goes to the zone that took its place, the one before, or the add button.
  const next = zones.value[index] ?? zones.value[index - 1]
  if (next) focusZone(next.id)
  else void nextTick(() => addButton.value?.focus())
}

// Keyboard on a zone: the arrows move it by 1 % of the image, Shift + arrows resize it (right and
// bottom edges), Ctrl or Cmd makes the step 10 %. Delete removes it; Enter or Space (the button's
// click) opens its tag and comment. Each key saves at once; the position is announced once the keys
// stop, not at every step.
let announceTimer: ReturnType<typeof setTimeout> | undefined
function onZoneKeydown(event: KeyboardEvent, zone: PrImageAnnotatorZone): void {
  if (props.readonly || event.altKey) return
  const arrows: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }
  const arrow = arrows[event.key]
  if (arrow) {
    event.preventDefault()
    const step = event.ctrlKey || event.metaKey ? 10 : 1
    const rtl = getComputedStyle(event.currentTarget as HTMLElement).direction === 'rtl' && !event.shiftKey
    const [dx, dy] = [arrow[0] * step * (rtl ? -1 : 1), arrow[1] * step]
    const rect = event.shiftKey ? resizeRect(zone, dx, dy, props.minSize) : moveRect(zone, dx, dy)
    commit(replaceZone(zone.id, rect))
    clearTimeout(announceTimer)
    announceTimer = setTimeout(() => announceRect(zone.id, event.shiftKey ? 'resized' : 'moved'), 500)
    return
  }
  if (event.key === 'Delete' || event.key === 'Backspace') {
    event.preventDefault()
    removeZone(zone.id)
  }
}

// Pointer (mouse, finger, pen). In the drawing mode, a drag on the image draws a zone; touch-action
// is off on the image in that mode only, so that a finger scrolls the page otherwise. A zone is
// selected when pressed; the selected one (touch-action off too) moves with a drag and resizes by
// its corners. Escape or a cancelled pointer puts it back.
type Gesture =
  | { kind: 'draw', pointerId: number, start: { x: number, y: number } }
  | { kind: 'move', pointerId: number, id: string, start: { x: number, y: number }, rect: PrImageAnnotatorRect, changed: boolean }
  | { kind: 'resize', pointerId: number, id: string, corner: PrImageAnnotatorCorner, grab: { x: number, y: number }, rect: PrImageAnnotatorRect, changed: boolean }

let gesture: Gesture | null = null
const draft = ref<PrImageAnnotatorRect | null>(null)
const moving = ref(false)

/** A point of the screen, in percent of the image, past its edges too: the geometry keeps the zones inside. */
function pointOf(event: PointerEvent): { x: number, y: number } {
  const rect = layer.value?.getBoundingClientRect()
  if (!rect || !rect.width || !rect.height) return { x: 0, y: 0 }
  return {
    x: ((event.clientX - rect.left) / rect.width) * 100,
    y: ((event.clientY - rect.top) / rect.height) * 100,
  }
}

function rectOf(zone: PrImageAnnotatorZone): PrImageAnnotatorRect {
  return { x: zone.x, y: zone.y, width: zone.width, height: zone.height }
}

function onPointerDown(event: PointerEvent): void {
  if (props.readonly || gesture || (event.pointerType === 'mouse' && event.button !== 0)) return
  const target = event.target as Element
  const zoneEl = target.closest<HTMLElement>('[data-zone-id]')
  const zone = zoneEl ? zones.value.find(item => item.id === zoneEl.dataset.zoneId) : undefined
  const corner = target.closest<HTMLElement>('[data-corner]')?.dataset.corner as PrImageAnnotatorCorner | undefined

  if (zone) {
    const wasSelected = selectedId.value === zone.id
    selectedId.value = zone.id
    zoneEl?.focus({ preventScroll: true })
    // A finger on a zone not yet selected only selects it: the page may still scroll from there.
    if (event.pointerType === 'touch' && !wasSelected && !drawMode.value) return
    const start = pointOf(event)
    // Where the handle is taken, from the corner itself: the corner must not jump under the pointer.
    const grab = {
      x: start.x - zone.x - (corner?.endsWith('e') ? zone.width : 0),
      y: start.y - zone.y - (corner?.startsWith('s') ? zone.height : 0),
    }
    gesture = corner && wasSelected
      ? { kind: 'resize', pointerId: event.pointerId, id: zone.id, corner, grab, rect: rectOf(zone), changed: false }
      : { kind: 'move', pointerId: event.pointerId, id: zone.id, start, rect: rectOf(zone), changed: false }
  } else if (drawMode.value && canAdd.value) {
    gesture = { kind: 'draw', pointerId: event.pointerId, start: pointOf(event) }
    draft.value = rectFromPoints(gesture.start, gesture.start)
  } else {
    selectedId.value = null
    return
  }
  // The layer keeps the pointer when it leaves the image. A synthetic event has no pointer to capture.
  try {
    layer.value?.setPointerCapture?.(event.pointerId)
  } catch {
    // Nothing to capture: the gesture still works while the pointer stays over the image.
  }
}

function onPointerMove(event: PointerEvent): void {
  if (!gesture || event.pointerId !== gesture.pointerId) return
  const point = pointOf(event)
  if (gesture.kind === 'draw') {
    draft.value = rectFromPoints(gesture.start, point)
    return
  }
  let rect: PrImageAnnotatorRect
  if (gesture.kind === 'move') {
    rect = moveRect(gesture.rect, point.x - gesture.start.x, point.y - gesture.start.y)
  } else {
    rect = dragCorner(gesture.rect, gesture.corner, { x: point.x - gesture.grab.x, y: point.y - gesture.grab.y }, props.minSize)
  }
  if (!gesture.changed && (rect.x !== gesture.rect.x || rect.y !== gesture.rect.y || rect.width !== gesture.rect.width || rect.height !== gesture.rect.height)) {
    gesture.changed = true
    moving.value = true
  }
  // Drawn as it goes, saved (and emitted) once the pointer is up.
  zones.value = replaceZone(gesture.id, rect)
}

function endGesture(): void {
  gesture = null
  draft.value = null
  moving.value = false
}

function onPointerUp(event: PointerEvent): void {
  if (!gesture || event.pointerId !== gesture.pointerId) return
  const state = gesture
  const rect = draft.value
  endGesture()
  if (state.kind === 'draw') {
    if (rect && rect.width >= props.minSize && rect.height >= props.minSize) {
      const id = addZone(rect)
      if (id) focusZone(id)
    }
  } else if (state.changed) {
    commit([...zones.value])
    announceRect(state.id, state.kind === 'move' ? 'moved' : 'resized')
  }
}

function cancelGesture(): void {
  if (!gesture) return
  if (gesture.kind !== 'draw') zones.value = replaceZone(gesture.id, gesture.rect)
  endGesture()
}

function onRootKeydown(event: KeyboardEvent): void {
  if (event.key === 'Escape' && gesture) {
    event.preventDefault()
    event.stopPropagation()
    cancelGesture()
  }
}

// Tag and comment of a zone, in a popover next to the zone (or the list's button) that opened it.
const editing = ref<{ id: string, anchor: HTMLElement } | null>(null)
const editTag = ref('')
const editComment = ref('')
const editingIndex = computed(() => (editing.value ? indexOf(editing.value.id) : -1))
const editingZone = computed(() => zones.value[editingIndex.value])

function openEditor(zone: PrImageAnnotatorZone, anchor: HTMLElement): void {
  if (gesture) return
  selectedId.value = zone.id
  editTag.value = zone.tag ?? ''
  editComment.value = zone.comment ?? ''
  editing.value = { id: zone.id, anchor }
}

function onZoneClick(event: MouseEvent, zone: PrImageAnnotatorZone): void {
  // Enter or Space (a click without a pointer: `detail` 0) opens it; a mouse click only selects,
  // and a double click opens it. Read only, any click opens it.
  if (props.readonly || event.detail === 0) openEditor(zone, event.currentTarget as HTMLElement)
}

function onEditClick(event: Event, zone: PrImageAnnotatorZone): void {
  openEditor(zone, event.currentTarget as HTMLElement)
}

function onZoneDoubleClick(event: MouseEvent, zone: PrImageAnnotatorZone): void {
  if (!props.readonly) openEditor(zone, event.currentTarget as HTMLElement)
}

/** The zones with the tag and comment of the editor, or `null` when they are those already saved. */
function editedZones(): PrImageAnnotatorZone[] | null {
  const current = editingZone.value
  if (!current || props.readonly) return null
  const comment = editComment.value.trim()
  if (editTag.value === (current.tag ?? '') && comment === (current.comment ?? '').trim()) return null
  return zones.value.map((zone) => {
    if (zone.id !== current.id) return { ...zone }
    // Without a tag or a comment, the key is left out rather than posted empty.
    const updated: PrImageAnnotatorZone = { id: zone.id, ...rectOf(zone) }
    if (editTag.value) updated.tag = editTag.value
    if (comment) updated.comment = comment
    return updated
  })
}

// The full screen view has its own editor: what is written there is pending here too.
const expandedDraft = ref<PrImageAnnotatorZone[] | null>(null)
const pendingZones = usePendingDraft(() => editedZones() ?? expandedDraft.value, {
  notify: value => emit('draft', value),
  keep: () => props.keepDraft,
  save: commit,
})
const serialized = computed(() => JSON.stringify((props.keepDraft && pendingZones.value) || zones.value))

function saveEditor(): void {
  if (!editing.value) return
  const next = editedZones()
  if (next) commit(next)
  announce(t.value.updated(editingIndex.value + 1))
  editing.value = null
}

function cancelEditor(): void {
  editing.value = null
}

// Closed by a tap outside (often only to put the phone's keyboard away) or Escape: what was written
// is saved. « Annuler » is the way to discard it, and does not go through here.
function onEditorOpenChange(open: boolean): void {
  if (open) return
  if (editedZones()) saveEditor()
  else editing.value = null
}

function onEditorCloseAutoFocus(event: Event, anchor: HTMLElement | undefined, id: string | undefined): void {
  event.preventDefault()
  if (anchor?.isConnected) anchor.focus({ preventScroll: true })
  else if (id) zoneElement(id)?.focus({ preventScroll: true })
}
// The anchor is kept after closing, to give it the focus back once the popover is gone.
let lastEditor: { id: string, anchor: HTMLElement } | null = null
watch(editing, (value) => {
  if (value) lastEditor = value
})
// The zone being edited was removed (by the app, or in the full screen view): nothing left to edit.
watch(editingIndex, (index) => {
  if (index < 0 && editing.value) editing.value = null
})

// Full screen: the same zones in a `PrDialog`, through a second annotator bound to these ones.
const expanded = ref(false)
const expandButton = ref<HTMLElement | null>(null)
function onExpandedCloseAutoFocus(event: Event): void {
  // The dialog has no trigger of its own: the focus goes back to « Agrandir ».
  if (!expandButton.value) return
  event.preventDefault()
  expandButton.value.focus()
}
const expandTitle = computed(() => props.label || props.alt)

onBeforeUnmount(() => clearTimeout(announceTimer))

defineExpose({ addZone: addCentered, removeZone })

const zoneStyle = (zone: PrImageAnnotatorZone) => ({
  left: `${zone.x}%`,
  top: `${zone.y}%`,
  width: `${zone.width}%`,
  height: `${zone.height}%`,
  '--pr-image-annotator-color': tagOf(zone)?.color ?? 'var(--pr-color-primary)',
})

const toolButtonClass = 'pr-image-annotator__tool pr:inline-flex pr:min-h-11 pr:cursor-pointer pr:items-center pr:justify-center pr:gap-[var(--pr-space-2)] pr:rounded-[var(--pr-radius-md)] pr:border pr:border-[var(--pr-color-border-strong)] pr:bg-[var(--pr-color-surface)] pr:px-[var(--pr-space-3)] pr:text-[length:var(--pr-font-size-sm)] pr:font-semibold pr:text-[color:var(--pr-color-text)] pr:hover:not-aria-disabled:bg-[var(--pr-color-surface-subtle)] pr:aria-pressed:border-[var(--pr-color-primary)] pr:aria-pressed:bg-[var(--pr-color-primary-soft)] pr:aria-pressed:text-[color:var(--pr-color-primary)] pr:focus-visible:outline-2 pr:focus-visible:outline-offset-2 pr:focus-visible:outline-[var(--pr-color-focus)] pr:aria-disabled:cursor-not-allowed pr:aria-disabled:opacity-50'
</script>

<template>
  <!-- eslint-disable-next-line vuejs-accessibility/no-static-element-interactions -- Escape cancels a pointer drag; every action has a button or a key -->
  <div class="pr-image-annotator pr:grid pr:min-w-0 pr:gap-[var(--pr-space-3)]" @keydown="onRootKeydown">
    <p v-if="label" :id="labelId" class="pr-image-annotator__label pr:m-0 pr:font-semibold pr:text-[color:var(--pr-color-text)]">
      {{ label }}
    </p>

    <div class="pr-image-annotator__toolbar pr:flex pr:flex-wrap pr:items-center pr:gap-[var(--pr-space-2)]">
      <template v-if="!readonly">
        <button
          type="button"
          :class="toolButtonClass"
          :aria-pressed="drawMode ? 'true' : 'false'"
          :aria-disabled="!canAdd && !drawMode ? 'true' : undefined"
          @click="toggleDraw"
        >
          <SquareDashed :size="18" aria-hidden="true" />{{ t.draw }}
        </button>
        <button
          ref="addButton"
          type="button"
          :class="toolButtonClass"
          :aria-disabled="canAdd ? undefined : 'true'"
          @click="addCentered"
        >
          <Plus :size="18" aria-hidden="true" />{{ t.add }}
        </button>
      </template>
      <button v-if="expandable" ref="expandButton" type="button" :class="toolButtonClass" aria-haspopup="dialog" @click="expanded = true">
        <Maximize :size="16" aria-hidden="true" />{{ t.expand }}
      </button>
      <span class="pr-image-annotator__count pr:ms-auto pr:text-[length:var(--pr-font-size-sm)] pr:text-[color:var(--pr-color-text-muted)] pr:tabular-nums">{{ countText }}</span>
    </div>

    <p v-if="!readonly && maxZones !== undefined && !canAdd" class="pr-image-annotator__max pr:m-0 pr:text-[length:var(--pr-font-size-sm)] pr:text-[color:var(--pr-color-text-muted)]">
      {{ t.maxReached(maxZones) }}
    </p>

    <!-- The padding leaves room for the corners of a zone on the edge of the image, without a page scrolling sideways. -->
    <div class="pr-image-annotator__frame pr:flex pr:min-w-0 pr:justify-center pr:overflow-hidden pr:rounded-[var(--pr-radius-md)] pr:bg-[var(--pr-color-surface-subtle)] pr:p-[var(--pr-space-3)]">
      <div class="pr-image-annotator__canvas pr:relative pr:inline-block pr:max-w-full pr:align-top">
        <img
          :src="src"
          :alt="alt"
          :width="width"
          :height="height"
          draggable="false"
          decoding="async"
          class="pr-image-annotator__image pr:block pr:h-auto pr:w-auto pr:max-w-full pr:select-none"
          :style="imageMaxHeight ? { maxHeight: imageMaxHeight } : undefined"
        >
        <!-- Zones as positioned HTML buttons, in percent: they follow the image at any size, take the
             focus and a name like any button, and their corners are plain elements to grab. -->
        <!-- eslint-disable-next-line vuejs-accessibility/no-static-element-interactions -- pointer drawing; the add button and the keys do the same -->
        <div
          ref="layer"
          role="group"
          class="pr-image-annotator__layer pr:absolute pr:inset-0 pr:select-none"
          :class="drawMode ? 'pr-image-annotator__layer--drawing pr:cursor-crosshair pr:touch-none' : ''"
          :aria-label="label ? undefined : t.zones"
          :aria-labelledby="label ? labelId : undefined"
          @pointerdown="onPointerDown"
          @pointermove="onPointerMove"
          @pointerup="onPointerUp"
          @pointercancel="cancelGesture"
        >
          <button
            v-for="(zone, index) in zones"
            :key="zone.id"
            type="button"
            :data-zone-id="zone.id"
            class="pr-image-annotator__zone pr:[--pr-handle:1.5rem] pr:pointer-coarse:[--pr-handle:2.75rem] pr:[container-type:size] pr:absolute pr:m-0 pr:box-border pr:block pr:rounded-[2px] pr:border-2 pr:border-solid pr:border-[var(--pr-image-annotator-color)] pr:bg-[color-mix(in_srgb,var(--pr-image-annotator-color)_14%,transparent)] pr:p-0 pr:shadow-[0_0_0_1px_var(--pr-color-surface)] pr:focus-visible:outline-3 pr:focus-visible:outline-offset-2 pr:focus-visible:outline-[var(--pr-color-focus)]"
            :class="[
              selectedId === zone.id && !readonly ? 'pr-image-annotator__zone--selected pr:z-[1] pr:touch-none pr:border-[3px] pr:shadow-[0_0_0_1px_var(--pr-color-surface),0_0_0_4px_color-mix(in_srgb,var(--pr-image-annotator-color)_35%,transparent)]' : '',
              // While drawing, the next zone may start right beside this one: its handles must not catch it.
              drawMode ? 'pr:[--pr-handle-spread:0]' : '',
              readonly ? 'pr:cursor-pointer' : (drawMode && selectedId !== zone.id ? 'pr:cursor-crosshair' : (moving && selectedId === zone.id ? 'pr:cursor-grabbing' : 'pr:cursor-move')),
            ]"
            :style="zoneStyle(zone)"
            :aria-label="zoneName(zone, index)"
            :aria-describedby="hintId"
            aria-haspopup="dialog"
            @focus="selectedId = zone.id"
            @keydown="onZoneKeydown($event, zone)"
            @click="onZoneClick($event, zone)"
            @dblclick="onZoneDoubleClick($event, zone)"
          >
            <span
              class="pr-image-annotator__number pr:absolute pr:left-0 pr:top-0 pr:grid pr:h-6 pr:min-w-6 pr:place-items-center pr:rounded-br-[var(--pr-radius-sm)] pr:bg-[var(--pr-color-text)] pr:px-1 pr:text-[length:var(--pr-font-size-xs)] pr:font-bold pr:leading-none pr:text-[color:var(--pr-color-surface)] pr:tabular-nums"
              aria-hidden="true"
            >{{ index + 1 }}</span>
            <template v-if="selectedId === zone.id && !readonly">
              <!-- 24 px to grab with a mouse, 44 px on a touch screen; the dot inside shows where. -->
              <span :class="handleMiddleClass" aria-hidden="true" />
              <span
                v-for="handle in cornerHandles"
                :key="handle.corner"
                :data-corner="handle.corner"
                class="pr-image-annotator__handle"
                :class="[handleClass, handle.class]"
                aria-hidden="true"
              >
                <span class="pr:[--pr-handle-dot:0.75rem] pr:border-[var(--pr-image-annotator-color)] pr:bg-[var(--pr-color-surface)]" :class="handleDotClass" />
              </span>
            </template>
          </button>
          <span
            v-if="draft"
            class="pr-image-annotator__draft pr:pointer-events-none pr:absolute pr:box-border pr:border-2 pr:border-dashed pr:border-[var(--pr-color-primary)] pr:bg-[color-mix(in_srgb,var(--pr-color-primary)_14%,transparent)]"
            :style="{ left: `${draft.x}%`, top: `${draft.y}%`, width: `${draft.width}%`, height: `${draft.height}%` }"
            aria-hidden="true"
          />
        </div>
      </div>
    </div>

    <p :id="hintId" class="pr-image-annotator__hint pr:m-0 pr:text-[length:var(--pr-font-size-sm)] pr:text-[color:var(--pr-color-text-muted)]">
      <template v-if="readonly">{{ t.readonlyHint }}</template>
      <template v-else>
        <span class="pr:pointer-coarse:hidden">{{ t.keyboardHint }}</span>
        <span class="pr:hidden pr:pointer-coarse:inline">{{ t.touchHint }}</span>
      </template>
    </p>

    <!-- The zones in words: the way to read them without seeing the image, and to change them one by one. -->
    <ol v-if="zones.length" class="pr-image-annotator__list pr:m-0 pr:grid pr:list-none pr:gap-[var(--pr-space-2)] pr:p-0" :aria-label="t.list">
      <li
        v-for="(zone, index) in zones"
        :key="zone.id"
        class="pr-image-annotator__item pr:flex pr:min-w-0 pr:flex-wrap pr:items-start pr:gap-[var(--pr-space-3)] pr:rounded-[var(--pr-radius-md)] pr:border pr:border-s-4 pr:border-[var(--pr-color-border)] pr:border-s-[var(--pr-image-annotator-color)] pr:bg-[var(--pr-color-surface)] pr:p-[var(--pr-space-3)]"
        :style="{ '--pr-image-annotator-color': tagOf(zone)?.color ?? 'var(--pr-color-primary)' }"
      >
        <span class="pr:grid pr:h-6 pr:min-w-6 pr:shrink-0 pr:place-items-center pr:rounded-[var(--pr-radius-sm)] pr:bg-[var(--pr-color-text)] pr:px-1 pr:text-[length:var(--pr-font-size-xs)] pr:font-bold pr:text-[color:var(--pr-color-surface)] pr:tabular-nums" aria-hidden="true">{{ index + 1 }}</span>
        <div class="pr:grid pr:min-w-0 pr:flex-1 pr:basis-40 pr:gap-[var(--pr-space-1)] pr:text-[length:var(--pr-font-size-sm)] pr:[overflow-wrap:anywhere]">
          <span class="pr-image-annotator__item-title pr:font-semibold">
            <span class="pr:sr-only">{{ `${t.zone(index + 1)} : ` }}</span>{{ tagOf(zone)?.label ?? t.noTag }}
          </span>
          <span class="pr-image-annotator__item-comment pr:whitespace-pre-line" :class="zone.comment ? '' : 'pr:text-[color:var(--pr-color-text-muted)]'">{{ zone.comment || t.noComment }}</span>
        </div>
        <div v-if="!readonly" class="pr:flex pr:shrink-0 pr:gap-[var(--pr-space-1)]">
          <PrButton variant="ghost" size="sm" :icon="Pencil" :label="t.edit(index + 1)" aria-haspopup="dialog" class="pr:min-h-11 pr:min-w-11" @click="onEditClick($event, zone)" />
          <PrButton variant="ghost" size="sm" :icon="Trash2" tone="danger" :label="t.remove(index + 1)" class="pr:min-h-11 pr:min-w-11" @click="removeZone(zone.id)" />
        </div>
      </li>
    </ol>
    <p v-else class="pr-image-annotator__empty pr:m-0 pr:text-[length:var(--pr-font-size-sm)] pr:text-[color:var(--pr-color-text-muted)]">{{ t.empty }}</p>

    <input v-if="name" type="hidden" :name="name" :value="serialized">
    <p class="pr:sr-only" aria-live="polite" aria-atomic="true">{{ announcement }}</p>

    <PopoverRoot :open="editing !== null" modal @update:open="onEditorOpenChange">
      <PopoverAnchor v-if="editing" :reference="editing.anchor" class="pr:hidden" />
      <PopoverPortal>
        <PopoverContent
          v-if="editingZone"
          class="pr-popover pr-image-annotator__editor pr:z-[var(--pr-z-floating)] pr:max-h-[var(--reka-popover-content-available-height)] pr:w-[min(22rem,calc(100vw-var(--pr-space-6)))] pr:overflow-y-auto pr:rounded-[var(--pr-radius-lg)] pr:border pr:border-[var(--pr-color-border)] pr:bg-[var(--pr-color-surface)] pr:p-[var(--pr-space-4)] pr:text-[color:var(--pr-color-text)] pr:shadow-[var(--pr-shadow-md)] pr:data-[state=open]:animate-[pr-floating-in_var(--pr-duration-fast)_var(--pr-ease-standard)] pr:data-[state=closed]:animate-[pr-floating-out_var(--pr-duration-fast)_var(--pr-ease-standard)]"
          side="bottom"
          align="start"
          :side-offset="8"
          :collision-padding="8"
          :aria-label="t.zone(editingIndex + 1)"
          @close-auto-focus="onEditorCloseAutoFocus($event, lastEditor?.anchor, lastEditor?.id)"
        >
          <!-- Named by aria-label: reka-ui empties the aria-labelledby of a popover without a trigger. -->
          <p class="pr-image-annotator__editor-title pr:m-0 pr:mb-[var(--pr-space-3)] pr:text-[length:var(--pr-font-size-sm)] pr:font-[750]">
            {{ t.zone(editingIndex + 1) }}
          </p>
          <div v-if="readonly" class="pr:grid pr:gap-[var(--pr-space-2)] pr:text-[length:var(--pr-font-size-sm)] pr:[overflow-wrap:anywhere]">
            <p class="pr:m-0"><span class="pr:font-semibold">{{ t.tag }} : </span>{{ tagOf(editingZone)?.label ?? t.noTag }}</p>
            <p class="pr:m-0 pr:whitespace-pre-line"><span class="pr:font-semibold">{{ t.comment }} : </span>{{ editingZone.comment || t.noComment }}</p>
            <div class="pr:flex pr:justify-end">
              <PopoverClose as-child>
                <PrButton variant="secondary" size="sm">{{ messages.common.close }}</PrButton>
              </PopoverClose>
            </div>
          </div>
          <div v-else class="pr:grid pr:gap-[var(--pr-space-3)]">
            <fieldset v-if="tags.length" class="pr-image-annotator__tags pr:m-0 pr:grid pr:gap-[var(--pr-space-1)] pr:border-0 pr:p-0">
              <legend class="pr:mb-[var(--pr-space-1)] pr:p-0 pr:text-[length:var(--pr-font-size-sm)] pr:font-semibold">{{ t.tag }}</legend>
              <label
                v-for="option in [{ value: '', label: t.noTag, color: undefined }, ...tags]"
                :key="option.value"
                class="pr:flex pr:min-h-11 pr:cursor-pointer pr:items-center pr:gap-[var(--pr-space-2)] pr:rounded-[var(--pr-radius-md)] pr:px-[var(--pr-space-2)] pr:text-[length:var(--pr-font-size-sm)] pr:hover:bg-[var(--pr-color-surface-subtle)]"
              >
                <input v-model="editTag" type="radio" :name="tagGroupName" :value="option.value" class="pr:size-4 pr:accent-[var(--pr-color-primary)]">
                <span
                  v-if="option.color"
                  class="pr:inline-block pr:size-3 pr:shrink-0 pr:rounded-[2px] pr:border-2 pr:border-solid"
                  :style="{ borderColor: option.color }"
                  aria-hidden="true"
                />
                {{ option.label }}
              </label>
            </fieldset>
            <PrTextarea v-model="editComment" :label="t.comment" :rows="3" />
            <div class="pr:flex pr:flex-wrap pr:justify-end pr:gap-[var(--pr-space-2)]">
              <PrButton variant="secondary" size="sm" @click="cancelEditor">{{ t.cancel }}</PrButton>
              <PrButton size="sm" @click="saveEditor">{{ t.save }}</PrButton>
            </div>
          </div>
        </PopoverContent>
      </PopoverPortal>
    </PopoverRoot>

    <PrDialog
      v-if="expandable"
      :open="expanded"
      size="full"
      :title="expandTitle"
      class="pr-image-annotator__dialog"
      @update:open="expanded = $event"
      @close-auto-focus="onExpandedCloseAutoFocus"
    >
      <PrImageAnnotator
        :model-value="zones"
        :src="src"
        :alt="alt"
        :tags="tags"
        :readonly="readonly"
        :max-zones="maxZones"
        :min-size="minSize"
        :width="width"
        :height="height"
        image-max-height="calc(100dvh - 18rem)"
        :expandable="false"
        @update:model-value="commit"
        @draft="expandedDraft = $event"
      />
    </PrDialog>
  </div>
</template>
