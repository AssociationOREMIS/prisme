<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, useId, watch } from 'vue'
import { Copy, Pencil, Trash2 } from '@lucide/vue'
import { PopoverAnchor, PopoverClose, PopoverContent, PopoverPortal, PopoverRoot } from 'reka-ui'
import { usePrMessages } from '../../../i18n/context'
import { PrAlert } from '../../atoms/Alert'
import { PrButton } from '../../atoms/Button'
import { PrCheckbox } from '../../atoms/Checkbox'
import { PrInput } from '../../atoms/Input'
import { PrNumberInput } from '../../atoms/NumberInput'
import { useLiveAnnouncer } from '../../liveAnnouncer'
import { dragCorner, clampRect, moveRect, newZoneId, resizeRect, type PrImageAnnotatorCorner, type PrImageAnnotatorRect } from '../ImageAnnotator/geometry'
import { cornerHandles, handleClass, handleDotClass, handleMiddleClass } from '../ImageAnnotator/handles'
import { PrPdfViewer, type PrPdfPageInfo, type PrPdfSource } from '../PdfViewer'
import { PrSelect } from '../Select'
import {
  defaultFieldSize,
  normalizePdfFields,
  PR_PDF_AUTOMATIC_TYPES,
  PR_PDF_FIELD_MIN_SIZE,
  PR_PDF_FIELD_TYPES,
  recipientColor,
  recipientsWithoutSignature,
  sortPdfFields,
  type PrPdfField,
  type PrPdfFieldType,
  type PrPdfRecipient,
} from './fields'
import { pdfFieldIcons } from './icons'

export interface PrPdfFieldEditorProps {
  /** The PDF: its address, a `File` picked by the user, or its bytes. */
  src?: PrPdfSource | null
  /** Name of the document, for screen readers. */
  label?: string
  /** The fields, in percent of the page as shown. With `v-model`, the component follows it. */
  modelValue?: PrPdfField[]
  /** Starting fields of a component not bound by `v-model` (a Blade form). */
  defaultValue?: PrPdfField[]
  /** Who fills in the fields. A new field goes to the one chosen above the types. */
  recipients?: PrPdfRecipient[]
  /** Types offered, all by default. */
  types?: PrPdfFieldType[]
  /** Shows the fields without changing them. */
  readonly?: boolean
  /** Posts the fields as JSON in a hidden field of this name, for a Blade form. */
  name?: string
  /** Height of the area the pages scroll in (a CSS length). */
  height?: string
}

const props = withDefaults(defineProps<PrPdfFieldEditorProps>(), {
  src: null,
  label: undefined,
  modelValue: undefined,
  defaultValue: undefined,
  recipients: () => [],
  types: () => [...PR_PDF_FIELD_TYPES],
  readonly: false,
  name: undefined,
  height: '75vh',
})

const emit = defineEmits<{
  'update:modelValue': [fields: PrPdfField[]]
  'load': [pages: PrPdfPageInfo[]]
  'error': [reason: 'password' | 'invalid', error: unknown]
}>()

const messages = usePrMessages()
const t = computed(() => messages.pdfFieldEditor)
const uid = useId()
const hintId = `pr-pdf-field-editor-${uid}-hint`

const fields = ref<PrPdfField[]>(normalizePdfFields(props.modelValue ?? props.defaultValue))
watch(() => props.modelValue, (value) => {
  if (value !== undefined) fields.value = normalizePdfFields(value)
})
function commit(next: PrPdfField[]): void {
  fields.value = next
  emit('update:modelValue', next.map(field => ({ ...field })))
}
const patched = (id: string, patch: Partial<PrPdfField>) => fields.value.map(field => (field.id === id ? { ...field, ...patch } : field))
const sorted = computed(() => sortPdfFields(fields.value))
const serialized = computed(() => JSON.stringify(sorted.value))
const onPage = (page: number) => sorted.value.filter(field => field.page === page)
const byId = (id: string) => fields.value.find(field => field.id === id)

const chosenRecipient = ref(props.recipients[0]?.value ?? '')
watch(() => props.recipients, (recipients) => {
  if (!recipients.some(recipient => recipient.value === chosenRecipient.value)) chosenRecipient.value = recipients[0]?.value ?? ''
})
const recipientOptions = computed(() => props.recipients.map(({ value, label }) => ({ value, label })))
const recipientLabel = (field: PrPdfField) => props.recipients.find(recipient => recipient.value === field.recipient)?.label
const colorOf = (value: string | undefined) => recipientColor(props.recipients, value)
const unsigned = computed(() => (props.readonly ? [] : recipientsWithoutSignature(fields.value, props.recipients)))

const fieldText = (field: PrPdfField) => field.label || t.value.types[field.type]
const fieldName = (field: PrPdfField) => [
  field.label ? `${t.value.types[field.type]} « ${field.label} »` : t.value.types[field.type],
  recipientLabel(field) ?? (props.recipients.length ? t.value.nobody : undefined),
  t.value.onPage(field.page),
  field.required === false ? t.value.optional : undefined,
].filter(Boolean).join(', ')

const { message: announcement, announce } = useLiveAnnouncer()

const root = ref<HTMLElement | null>(null)
const viewer = ref<InstanceType<typeof PrPdfViewer> | null>(null)
const pages = ref<PrPdfPageInfo[]>([])
const currentPage = ref(1)
const selectedId = ref<string | null>(null)
const pageInfo = (page: number) => pages.value.find(info => info.page === page)

function onLoad(loaded: PrPdfPageInfo[]): void {
  pages.value = loaded
  emit('load', loaded)
}

const fieldElement = (id: string) => [...(root.value?.querySelectorAll<HTMLElement>('[data-pdf-field]') ?? [])].find(element => element.dataset.pdfField === id) ?? null
function focusField(id: string): void {
  void nextTick(() => {
    const element = fieldElement(id)
    element?.focus({ preventScroll: true })
    element?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' })
  })
}

function addField(type: PrPdfFieldType, page: number, rect: PrImageAnnotatorRect): void {
  const field: PrPdfField = { id: newZoneId(), type, page, ...clampRect(rect, PR_PDF_FIELD_MIN_SIZE), required: true }
  if (chosenRecipient.value) field.recipient = chosenRecipient.value
  commit([...fields.value, field])
  selectedId.value = field.id
  announce(t.value.added(t.value.types[type], page))
  focusField(field.id)
}

/** Without dragging (a click, the keyboard, a screen reader): in the middle of what is seen of the page. */
function addInView(type: PrPdfFieldType): void {
  if (!pages.value.length) return
  const page = currentPage.value
  const size = defaultFieldSize(type, pageInfo(page))
  const box = viewer.value?.scrollElement()?.getBoundingClientRect()
  const sheet = viewer.value?.pageElement(page)?.getBoundingClientRect()
  let centre = 50
  if (box && sheet?.height) {
    const top = Math.max(box.top, sheet.top)
    const bottom = Math.min(box.bottom, sheet.bottom)
    if (bottom > top) centre = (((top + bottom) / 2 - sheet.top) / sheet.height) * 100
  }
  // Each new one a little lower, not on top of the last.
  const shift = (onPage(page).length % 5) * (size.height + 1)
  addField(type, page, { x: 50 - size.width / 2, y: centre - size.height / 2 + shift, ...size })
}

function duplicate(field: PrPdfField): void {
  const copy = { ...field, id: newZoneId(), ...moveRect(rectOf(field), 0, field.height + 1) }
  commit([...fields.value, copy])
  selectedId.value = copy.id
  announce(t.value.added(t.value.types[field.type], field.page))
  editing.value = null
  focusField(copy.id)
}

function removeField(id: string): void {
  const index = sorted.value.findIndex(field => field.id === id)
  const field = sorted.value[index]
  if (!field) return
  const next = sorted.value[index + 1] ?? sorted.value[index - 1]
  commit(fields.value.filter(item => item.id !== id))
  if (editing.value?.id === id) editing.value = null
  selectedId.value = null
  announce(t.value.removed(t.value.types[field.type]))
  if (next) focusField(next.id)
  else void nextTick(() => root.value?.querySelector<HTMLElement>('[data-pdf-type]')?.focus())
}

const rectOf = ({ x, y, width, height }: PrImageAnnotatorRect): PrImageAnnotatorRect => ({ x, y, width, height })

// Keyboard on a field: arrows move it, Shift + arrows resize it, Ctrl or Cmd goes faster, Page up and
// Page down change its page, Delete removes it, Enter opens its settings (the button's click).
function onFieldKeydown(event: KeyboardEvent, field: PrPdfField): void {
  if (props.readonly || event.altKey) return
  const arrow = ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] } as Record<string, [number, number]>)[event.key]
  if (arrow) {
    event.preventDefault()
    const step = event.ctrlKey || event.metaKey ? 5 : 0.5
    const rect = event.shiftKey
      ? resizeRect(rectOf(field), arrow[0] * step, arrow[1] * step, PR_PDF_FIELD_MIN_SIZE)
      : moveRect(rectOf(field), arrow[0] * step, arrow[1] * step)
    commit(patched(field.id, rect))
    announcePlace(field.id, 500)
    fieldElement(field.id)?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' })
  } else if (event.key === 'PageUp' || event.key === 'PageDown') {
    event.preventDefault()
    changePage(field.id, field.page + (event.key === 'PageDown' ? 1 : -1))
    focusField(field.id)
  } else if (event.key === 'Delete' || event.key === 'Backspace') {
    event.preventDefault()
    removeField(field.id)
  }
}

function announcePlace(id: string, delay?: number): void {
  const field = byId(id)
  if (field) announce(t.value.placed(field.page, Math.round(field.x), Math.round(field.y), Math.round(field.width), Math.round(field.height)), delay)
}

function changePage(id: string, page: number): void {
  if (!pageInfo(page) || byId(id)?.page === page) return
  commit(patched(id, { page }))
  announcePlace(id)
}

// Pointer. A type dragged onto a page drops a field there; a field drags anywhere, to another page too,
// and resizes by its corners. The root keeps the pointer: a field that changes page is drawn again
// under its new page, and an element taken out of the page would lose the gesture.
type Gesture = { pointerId: number, startX: number, startY: number, active: boolean, clientX: number, clientY: number } & (
  | { kind: 'new', type: PrPdfFieldType }
  | { kind: 'move', id: string, before: PrPdfField, grabX: number, grabY: number }
  | { kind: 'resize', id: string, before: PrPdfField, corner: PrImageAnnotatorCorner, grabX: number, grabY: number }
)
let gesture: Gesture | null = null
let scrollFrame = 0
/** The pointer's click follows its drag: that one must not add a second field nor open the settings. */
let dragged = false
const dragging = ref(false)
const ghost = ref<{ type: PrPdfFieldType, x: number, y: number, width: number, height: number, allowed: boolean } | null>(null)
const DRAG_THRESHOLD = 4

function sheetUnder(clientX: number, clientY: number): { page: number, rect: DOMRect } | null {
  const box = viewer.value?.scrollElement()?.getBoundingClientRect()
  if (!box || clientX < box.left || clientX > box.right || clientY < box.top || clientY > box.bottom) return null
  for (const info of pages.value) {
    const rect = viewer.value?.pageElement(info.page)?.getBoundingClientRect()
    if (rect && clientY >= rect.top && clientY <= rect.bottom && clientX >= rect.left && clientX <= rect.right) return { page: info.page, rect }
  }
  return null
}

function begin(event: PointerEvent, state: Gesture): void {
  gesture = state
  dragged = false
  try {
    root.value?.setPointerCapture?.(event.pointerId)
  } catch {
    // A synthetic event has no pointer to capture.
  }
}
const pointerState = (event: PointerEvent) => ({ pointerId: event.pointerId, startX: event.clientX, startY: event.clientY, clientX: event.clientX, clientY: event.clientY, active: false })
const ignored = (event: PointerEvent) => props.readonly || gesture !== null || (event.pointerType === 'mouse' && event.button !== 0)

function onTypePointerDown(event: PointerEvent, type: PrPdfFieldType): void {
  // A finger only taps a type: dragging from these buttons, above the pages, scrolls the page.
  if (event.pointerType === 'touch' || ignored(event) || !pages.value.length) return
  begin(event, { ...pointerState(event), kind: 'new', type })
}

/** A pen does drag a type: without this, the page would scroll under it and cancel the gesture. */
function onTypeTouchMove(event: TouchEvent): void {
  if (gesture) event.preventDefault()
}

function onFieldPointerDown(event: PointerEvent, field: PrPdfField): void {
  if (ignored(event)) return
  const element = event.currentTarget as HTMLElement
  const wasSelected = selectedId.value === field.id
  selectedId.value = field.id
  element.focus({ preventScroll: true })
  // A finger on a field not selected yet only selects it: the pages still scroll from there.
  if (event.pointerType === 'touch' && !wasSelected) return
  const corner = (event.target as Element).closest<HTMLElement>('[data-corner]')?.dataset.corner as PrImageAnnotatorCorner | undefined
  const box = element.getBoundingClientRect()
  begin(event, corner && wasSelected
    ? { ...pointerState(event), kind: 'resize', id: field.id, before: { ...field }, corner, grabX: event.clientX - (corner.endsWith('e') ? box.right : box.left), grabY: event.clientY - (corner.startsWith('s') ? box.bottom : box.top) }
    : { ...pointerState(event), kind: 'move', id: field.id, before: { ...field }, grabX: event.clientX - box.left, grabY: event.clientY - box.top })
}

function onPointerMove(event: PointerEvent): void {
  if (!gesture || event.pointerId !== gesture.pointerId) return
  gesture.clientX = event.clientX
  gesture.clientY = event.clientY
  if (!gesture.active) {
    if (Math.hypot(event.clientX - gesture.startX, event.clientY - gesture.startY) < DRAG_THRESHOLD) return
    gesture.active = true
    dragging.value = true
    scrollFrame = requestAnimationFrame(autoScroll)
  }
  follow()
}

/** Puts what is dragged under the pointer. */
function follow(): void {
  if (!gesture?.active) return
  const { clientX, clientY } = gesture
  const under = sheetUnder(clientX, clientY)
  if (gesture.kind === 'new') {
    const page = under?.page ?? currentPage.value
    const sheet = under?.rect ?? viewer.value?.pageElement(page)?.getBoundingClientRect()
    const size = defaultFieldSize(gesture.type, pageInfo(page))
    ghost.value = {
      type: gesture.type,
      x: clientX,
      y: clientY,
      width: (sheet?.width ?? 0) * size.width / 100,
      height: (sheet?.height ?? 0) * size.height / 100,
      allowed: under !== null,
    }
    return
  }
  if (gesture.kind === 'move') {
    if (!under) return
    const { before } = gesture
    const rect = clampRect({
      x: ((clientX - gesture.grabX - under.rect.left) / under.rect.width) * 100,
      y: ((clientY - gesture.grabY - under.rect.top) / under.rect.height) * 100,
      width: before.width,
      height: before.height,
    }, PR_PDF_FIELD_MIN_SIZE)
    fields.value = patched(gesture.id, { ...rect, page: under.page })
    return
  }
  const sheet = viewer.value?.pageElement(gesture.before.page)?.getBoundingClientRect()
  if (!sheet?.width) return
  const point = { x: ((clientX - gesture.grabX - sheet.left) / sheet.width) * 100, y: ((clientY - gesture.grabY - sheet.top) / sheet.height) * 100 }
  fields.value = patched(gesture.id, dragCorner(rectOf(gesture.before), gesture.corner, point, PR_PDF_FIELD_MIN_SIZE))
}

/** Near the top or the bottom of the pages, they scroll under what is dragged. */
function autoScroll(): void {
  if (!gesture?.active) return
  const box = viewer.value?.scrollElement()
  if (box) {
    const rect = box.getBoundingClientRect()
    const inside = gesture.clientX >= rect.left && gesture.clientX <= rect.right
    const edge = 48
    const speed = gesture.clientY < rect.top + edge ? -1 : gesture.clientY > rect.bottom - edge ? 1 : 0
    if (inside && speed && gesture.clientY > rect.top - edge && gesture.clientY < rect.bottom + edge) {
      box.scrollTop += speed * 10
      follow()
    }
  }
  scrollFrame = requestAnimationFrame(autoScroll)
}

function endGesture(): Gesture | null {
  const state = gesture
  cancelAnimationFrame(scrollFrame)
  gesture = null
  ghost.value = null
  dragging.value = false
  return state
}

function onPointerUp(event: PointerEvent): void {
  if (!gesture || event.pointerId !== gesture.pointerId) return
  const state = endGesture()
  if (!state?.active) return
  dragged = true
  // Some browsers send no click after a drag: the next real one must count.
  setTimeout(() => {
    dragged = false
  })
  if (state.kind !== 'new') {
    commit([...fields.value])
    announcePlace(state.id)
    focusField(state.id)
    return
  }
  const under = sheetUnder(event.clientX, event.clientY)
  if (!under) return
  const size = defaultFieldSize(state.type, pageInfo(under.page))
  addField(state.type, under.page, {
    x: ((event.clientX - under.rect.left) / under.rect.width) * 100 - size.width / 2,
    y: ((event.clientY - under.rect.top) / under.rect.height) * 100 - size.height / 2,
    ...size,
  })
}

function cancelGesture(): void {
  const state = endGesture()
  if (state && state.kind !== 'new') fields.value = patched(state.id, state.before)
}

function onRootKeydown(event: KeyboardEvent): void {
  if (event.key !== 'Escape' || !gesture) return
  event.preventDefault()
  event.stopPropagation()
  cancelGesture()
}

function onTypeClick(type: PrPdfFieldType): void {
  if (!dragged) addInView(type)
}

// Settings of a field, beside it or beside the button of the list that opened them. Each change is kept at once.
const editing = ref<{ id: string, anchor: HTMLElement } | null>(null)
const edited = computed(() => (editing.value ? byId(editing.value.id) : undefined))
let lastEditor: { id: string, anchor: HTMLElement } | null = null

function openEditor(field: PrPdfField, anchor: HTMLElement): void {
  if (gesture || props.readonly) return
  selectedId.value = field.id
  editing.value = { id: field.id, anchor }
  lastEditor = editing.value
}
function onFieldClick(event: MouseEvent, field: PrPdfField): void {
  // Enter or Space is a click without a pointer (`detail` 0); a mouse needs a double click, one selects.
  if (event.detail === 0 || event.detail === 2) openEditor(field, event.currentTarget as HTMLElement)
}
function onListEdit(event: Event, field: PrPdfField): void {
  viewer.value?.goToPage(field.page)
  openEditor(field, event.currentTarget as HTMLElement)
}
function onEditorCloseAutoFocus(event: Event): void {
  event.preventDefault()
  // Deleted or duplicated from its settings: the focus already went to another field.
  if (!lastEditor || !byId(lastEditor.id) || selectedId.value !== lastEditor.id) return
  if (lastEditor.anchor.isConnected) lastEditor.anchor.focus({ preventScroll: true })
  else focusField(lastEditor.id)
}
function patchEdited(patch: Partial<PrPdfField>): void {
  if (edited.value) commit(patched(edited.value.id, patch))
}
function setNumber(key: 'x' | 'y' | 'width' | 'height', value: number | null | undefined): void {
  if (!edited.value || value === null || value === undefined) return
  patchEdited(clampRect({ ...rectOf(edited.value), [key]: value }, PR_PDF_FIELD_MIN_SIZE))
}
const editedNumbers = computed(() => [
  { key: 'x' as const, label: t.value.left },
  { key: 'y' as const, label: t.value.top },
  { key: 'width' as const, label: t.value.width },
  { key: 'height' as const, label: t.value.height },
])

onBeforeUnmount(() => cancelAnimationFrame(scrollFrame))

defineExpose({ addField: addInView, removeField, goToPage: (page: number) => viewer.value?.goToPage(page) })

const fieldStyle = (field: PrPdfField) => ({
  'left': `${field.x}%`,
  'top': `${field.y}%`,
  'width': `${field.width}%`,
  'height': `${field.height}%`,
  '--pr-pdf-field-color': colorOf(field.recipient),
})
</script>

<template>
  <!-- eslint-disable-next-line vuejs-accessibility/no-static-element-interactions -- follows a drag; each action also has a button or a key -->
  <div
    ref="root"
    class="pr-pdf-field-editor pr:@container pr:min-w-0"
    @keydown="onRootKeydown"
    @pointermove="onPointerMove"
    @pointerup="onPointerUp"
    @pointercancel="cancelGesture"
  >
    <div class="pr:grid pr:min-w-0 pr:grid-cols-[minmax(0,1fr)] pr:items-start pr:gap-[var(--pr-space-4)]" :class="{ 'pr:@min-[56rem]:grid-cols-[17rem_minmax(0,1fr)] pr:@min-[56rem]:grid-rows-[auto_1fr]': !readonly || fields.length }">
      <div v-if="!readonly" class="pr-pdf-field-editor__side pr:grid pr:min-w-0 pr:gap-[var(--pr-space-4)]">
        <div v-if="recipients.length" class="pr:grid pr:gap-[var(--pr-space-2)]">
          <PrSelect v-model="chosenRecipient" :label="t.fieldsFor" :options="recipientOptions" />
          <span class="pr:block pr:h-1 pr:rounded-full" :style="{ backgroundColor: colorOf(chosenRecipient) }" aria-hidden="true" />
        </div>

        <div role="group" :aria-labelledby="`pr-pdf-field-editor-${uid}-types`" class="pr:grid pr:gap-[var(--pr-space-2)]">
          <p :id="`pr-pdf-field-editor-${uid}-types`" class="pr:m-0 pr:text-[length:var(--pr-font-size-sm)] pr:font-semibold">{{ t.add }}</p>
          <div class="pr:flex pr:flex-wrap pr:gap-[var(--pr-space-2)] pr:@min-[56rem]:grid pr:@min-[56rem]:grid-cols-2">
            <button
              v-for="type in types"
              :key="type"
              type="button"
              :data-pdf-type="type"
              class="pr-pdf-field-editor__type pr:inline-flex pr:min-h-11 pr:cursor-grab pr:touch-manipulation pr:select-none pr:items-center pr:gap-[var(--pr-space-2)] pr:rounded-[var(--pr-radius-md)] pr:border pr:border-[var(--pr-color-border-strong)] pr:bg-[var(--pr-color-surface)] pr:px-[var(--pr-space-3)] pr:text-start pr:text-[length:var(--pr-font-size-sm)] pr:font-semibold pr:text-[color:var(--pr-color-text)] pr:hover:not-aria-disabled:bg-[var(--pr-color-surface-subtle)] pr:focus-visible:outline-2 pr:focus-visible:outline-offset-2 pr:focus-visible:outline-[var(--pr-color-focus)] pr:aria-disabled:cursor-not-allowed pr:aria-disabled:opacity-50"
              :aria-label="t.addType(t.types[type])"
              :aria-disabled="pages.length ? undefined : 'true'"
              @pointerdown="onTypePointerDown($event, type)"
              @touchmove="onTypeTouchMove"
              @click="onTypeClick(type)"
            >
              <component :is="pdfFieldIcons[type]" :size="18" class="pr:shrink-0" aria-hidden="true" />{{ t.types[type] }}
            </button>
          </div>
          <p :id="hintId" class="pr-pdf-field-editor__hint pr:m-0 pr:text-[length:var(--pr-font-size-xs)] pr:text-[color:var(--pr-color-text-muted)]">
            <span class="pr:pointer-coarse:hidden">{{ t.hint }}</span>
            <span class="pr:hidden pr:pointer-coarse:inline">{{ t.touchHint }}</span>
          </p>
        </div>
      </div>

      <PrPdfViewer ref="viewer" :src="src" :label="label" :height="height" :class="{ 'pr:@min-[56rem]:col-start-2 pr:@min-[56rem]:row-span-2 pr:@min-[56rem]:row-start-1': !readonly || fields.length }" @load="onLoad" @error="(reason, error) => emit('error', reason, error)" @update:page="currentPage = $event">
        <template v-if="$slots.toolbar" #toolbar><slot name="toolbar" /></template>
        <template #thumbnail="{ page }">
          <span v-if="onPage(page).length" class="pr:rounded-full pr:bg-[var(--pr-color-primary-soft)] pr:px-[var(--pr-space-2)] pr:font-semibold pr:text-[color:var(--pr-color-primary)]">{{ t.count(onPage(page).length) }}</span>
        </template>
        <template #page="{ page }">
          <button
            v-for="field in onPage(page)"
            :key="field.id"
            type="button"
            :data-pdf-field="field.id"
            class="pr-pdf-field-editor__field pr:[--pr-handle:1rem] pr:pointer-coarse:[--pr-handle:2rem] pr:absolute pr:z-[2] pr:m-0 pr:box-border pr:block pr:select-none pr:[container-type:size] pr:rounded-[2px] pr:border-2 pr:border-solid pr:border-[var(--pr-pdf-field-color)] pr:bg-[color-mix(in_srgb,var(--pr-pdf-field-color)_16%,white)] pr:p-0 pr:text-[#1b1c3a] pr:opacity-90 pr:focus-visible:outline-3 pr:focus-visible:outline-offset-2 pr:focus-visible:outline-[#0b5cad]"
            :class="[
              field.required === false ? 'pr:border-dashed' : '',
              readonly ? 'pr:cursor-default' : (selectedId === field.id ? 'pr-pdf-field-editor__field--selected pr:z-[3] pr:touch-none pr:shadow-[0_0_0_3px_color-mix(in_srgb,var(--pr-pdf-field-color)_35%,transparent)]' : ''),
              readonly ? '' : (dragging && selectedId === field.id ? 'pr:cursor-grabbing' : 'pr:cursor-move'),
            ]"
            :style="fieldStyle(field)"
            :aria-label="fieldName(field)"
            :aria-describedby="readonly ? undefined : hintId"
            :aria-haspopup="readonly ? undefined : 'dialog'"
            @focus="selectedId = field.id"
            @pointerdown="onFieldPointerDown($event, field)"
            @keydown="onFieldKeydown($event, field)"
            @click="onFieldClick($event, field)"
          >
            <span class="pr:flex pr:size-full pr:items-center pr:justify-center pr:gap-1 pr:overflow-hidden pr:px-0.5 pr:text-[length:min(12px,75cqh)] pr:font-semibold pr:leading-none" aria-hidden="true">
              <component :is="pdfFieldIcons[field.type]" class="pr:size-[min(12px,80cqh)] pr:shrink-0" />
              <span v-if="field.type !== 'checkbox'" class="pr:truncate">{{ fieldText(field) }}</span>
            </span>
            <template v-if="selectedId === field.id && !readonly">
              <span :class="handleMiddleClass" aria-hidden="true" />
              <span
                v-for="handle in cornerHandles"
                :key="handle.corner"
                :data-corner="handle.corner"
                class="pr-pdf-field-editor__handle"
                :class="[handleClass, handle.class]"
                aria-hidden="true"
              >
                <span class="pr:[--pr-handle-dot:0.625rem] pr:border-[var(--pr-pdf-field-color)] pr:bg-white" :class="handleDotClass" />
              </span>
            </template>
          </button>
        </template>
      </PrPdfViewer>

      <div v-if="!readonly || fields.length" class="pr-pdf-field-editor__summary pr:grid pr:min-w-0 pr:gap-[var(--pr-space-4)] pr:@min-[56rem]:col-start-1">
        <PrAlert v-if="pages.length && unsigned.length" variant="warning">{{ t.withoutSignature(unsigned.map(recipient => recipient.label)) }}</PrAlert>

        <div class="pr:grid pr:min-w-0 pr:gap-[var(--pr-space-2)]">
          <p :id="`pr-pdf-field-editor-${uid}-list`" class="pr:m-0 pr:text-[length:var(--pr-font-size-sm)] pr:font-semibold">{{ t.count(fields.length) }}</p>
          <ol
            v-if="fields.length"
            class="pr-pdf-field-editor__list pr:m-0 pr:grid pr:max-h-80 pr:list-none pr:gap-[var(--pr-space-1)] pr:overflow-y-auto pr:p-0"
            :aria-labelledby="`pr-pdf-field-editor-${uid}-list`"
          >
            <li
              v-for="field in sorted"
              :key="field.id"
              class="pr-pdf-field-editor__item pr:flex pr:min-w-0 pr:items-center pr:gap-[var(--pr-space-2)] pr:rounded-[var(--pr-radius-md)] pr:border pr:border-s-4 pr:border-[var(--pr-color-border)] pr:bg-[var(--pr-color-surface)] pr:ps-[var(--pr-space-2)]"
              :style="{ borderInlineStartColor: colorOf(field.recipient) }"
            >
              <span class="pr:grid pr:min-w-0 pr:flex-1 pr:py-[var(--pr-space-1)] pr:text-[length:var(--pr-font-size-xs)] pr:[overflow-wrap:anywhere]">
                <span class="pr:font-semibold">{{ fieldText(field) }}</span>
                <span class="pr:text-[color:var(--pr-color-text-muted)]">{{ [recipientLabel(field), t.onPage(field.page)].filter(Boolean).join(', ') }}</span>
              </span>
              <template v-if="!readonly">
                <PrButton variant="ghost" size="sm" :icon="Pencil" :label="t.edit(fieldName(field))" aria-haspopup="dialog" class="pr:min-h-11 pr:min-w-11" @click="onListEdit($event, field)" />
                <PrButton variant="ghost" size="sm" tone="danger" :icon="Trash2" :label="t.remove(fieldName(field))" class="pr:min-h-11 pr:min-w-11" @click="removeField(field.id)" />
              </template>
            </li>
          </ol>
          <p v-else class="pr:m-0 pr:text-[length:var(--pr-font-size-sm)] pr:text-[color:var(--pr-color-text-muted)]">{{ t.empty }}</p>
        </div>
      </div>
    </div>

    <span
      v-if="ghost"
      class="pr-pdf-field-editor__ghost pr:pointer-events-none pr:fixed pr:z-[var(--pr-z-floating)] pr:flex pr:min-h-6 pr:min-w-6 pr:-translate-x-1/2 pr:-translate-y-1/2 pr:items-center pr:justify-center pr:gap-1 pr:border-2 pr:border-dashed pr:border-[var(--pr-pdf-field-color)] pr:bg-[color-mix(in_srgb,var(--pr-pdf-field-color)_16%,white)] pr:text-[11px] pr:font-semibold pr:text-[#1b1c3a]"
      :class="ghost.allowed ? '' : 'pr:opacity-50'"
      :style="{ 'left': `${ghost.x}px`, 'top': `${ghost.y}px`, 'width': `${ghost.width}px`, 'height': `${ghost.height}px`, '--pr-pdf-field-color': colorOf(chosenRecipient) }"
      aria-hidden="true"
    >
      <component :is="pdfFieldIcons[ghost.type]" :size="12" />
    </span>

    <input v-if="name" type="hidden" :name="name" :value="serialized">
    <p class="pr:sr-only" role="status">{{ announcement }}</p>

    <PopoverRoot :open="edited !== undefined" @update:open="value => { if (!value) editing = null }">
      <PopoverAnchor v-if="editing" :reference="editing.anchor" class="pr:hidden" />
      <PopoverPortal>
        <PopoverContent
          v-if="edited"
          class="pr-popover pr-pdf-field-editor__settings pr:z-[var(--pr-z-floating)] pr:max-h-[var(--reka-popover-content-available-height)] pr:w-[min(20rem,calc(100vw-var(--pr-space-6)))] pr:overflow-y-auto pr:rounded-[var(--pr-radius-lg)] pr:border pr:border-[var(--pr-color-border)] pr:bg-[var(--pr-color-surface)] pr:p-[var(--pr-space-4)] pr:text-[color:var(--pr-color-text)] pr:shadow-[var(--pr-shadow-md)]"
          side="bottom"
          align="start"
          :side-offset="8"
          :collision-padding="8"
          :aria-label="t.settings(t.types[edited.type])"
          @close-auto-focus="onEditorCloseAutoFocus"
        >
          <div class="pr:grid pr:gap-[var(--pr-space-3)]">
            <p class="pr:m-0 pr:text-[length:var(--pr-font-size-sm)] pr:font-[750]">{{ t.settings(t.types[edited.type]) }}</p>
            <PrSelect v-if="recipients.length" :model-value="edited.recipient" :label="t.recipient" :options="recipientOptions" @update:model-value="patchEdited({ recipient: $event })" />
            <PrInput v-if="edited.type === 'text' || edited.type === 'checkbox'" :model-value="edited.label ?? ''" :label="t.fieldLabel" :hint="t.fieldLabelHint" @update:model-value="patchEdited({ label: String($event) || undefined })" />
            <PrCheckbox v-if="!PR_PDF_AUTOMATIC_TYPES.includes(edited.type)" :model-value="edited.required !== false" :label="t.required" @update:model-value="patchEdited({ required: $event === true })" />
            <p v-else class="pr:m-0 pr:text-[length:var(--pr-font-size-sm)] pr:text-[color:var(--pr-color-text-muted)]">{{ t.automatic }}</p>
            <PrNumberInput v-if="pages.length > 1" :model-value="edited.page" :label="t.page" :min="1" :max="pages.length" @update:model-value="value => edited && value && changePage(edited.id, value)" />
            <fieldset class="pr:m-0 pr:grid pr:grid-cols-2 pr:gap-[var(--pr-space-2)] pr:border-0 pr:p-0">
              <legend class="pr:mb-[var(--pr-space-1)] pr:p-0 pr:text-[length:var(--pr-font-size-sm)] pr:font-semibold">{{ t.position }}</legend>
              <PrNumberInput v-for="number in editedNumbers" :key="number.key" :model-value="edited[number.key]" :label="number.label" :min="0" :max="100" :step="0.5" @update:model-value="setNumber(number.key, $event)" />
            </fieldset>
            <div class="pr:flex pr:flex-wrap pr:justify-between pr:gap-[var(--pr-space-2)]">
              <div class="pr:flex pr:gap-[var(--pr-space-1)]">
                <PrButton variant="ghost" size="sm" :icon="Copy" :label="t.duplicate" class="pr:min-h-11 pr:min-w-11" @click="duplicate(edited)" />
                <PrButton variant="ghost" size="sm" tone="danger" :icon="Trash2" :label="t.removeThis" class="pr:min-h-11 pr:min-w-11" @click="removeField(edited.id)" />
              </div>
              <PopoverClose as-child><PrButton variant="secondary" size="sm">{{ messages.common.close }}</PrButton></PopoverClose>
            </div>
          </div>
        </PopoverContent>
      </PopoverPortal>
    </PopoverRoot>
  </div>
</template>
