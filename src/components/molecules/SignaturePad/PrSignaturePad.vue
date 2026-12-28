<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, useId, watch } from 'vue'
import { Eraser, Undo2 } from '@lucide/vue'
import { usePrMessages } from '../../../i18n/context'
import { PrButton } from '../../atoms/Button'
import { PrInput } from '../../atoms/Input'
import { useErrorText, type PrFieldError } from '../../fieldError'
import { useLiveAnnouncer } from '../../liveAnnouncer'
import { PrFileUpload } from '../FileUpload'
import { PrTabs } from '../Tabs'
import { PR_SIGNATURE_HEIGHT, PR_SIGNATURE_INK, PR_SIGNATURE_WIDTH, signatureFromFile, signatureFromText, signaturePng } from './image'

export type PrSignatureMode = 'draw' | 'type' | 'upload'

export interface PrSignaturePadProps {
  /** The signature: a PNG data URI on a transparent background, cut to the ink, 900 x 300 at most. `null` without one. */
  modelValue?: string | null
  /** Starting signature of a component not bound by `v-model` (a Blade form). */
  defaultValue?: string | null
  /** Visible name, « Signature » by default. */
  label?: string
  /** Ways offered, in order. Keep `type` when `draw` is there: not everyone can draw. */
  modes?: PrSignatureMode[]
  /** Name written at first in « Écrire » : the signatory's. */
  defaultName?: string
  /** Posts the signature in a hidden field of this name, for a Blade form. */
  name?: string
  hint?: string
  error?: PrFieldError
  /** Handwriting font of the typed name. `@oremis/prisme/fonts.css` brings Allura, the default. */
  fontFamily?: string
}

const props = withDefaults(defineProps<PrSignaturePadProps>(), {
  modelValue: undefined,
  defaultValue: null,
  label: undefined,
  modes: () => ['draw', 'type', 'upload'],
  defaultName: '',
  name: undefined,
  hint: undefined,
  error: undefined,
  fontFamily: '"Allura", "Segoe Script", "Snell Roundhand", cursive',
})

const emit = defineEmits<{
  'update:modelValue': [signature: string | null]
  /** How the signature was made, with it. */
  'change': [signature: string | null, mode: PrSignatureMode]
}>()

const messages = usePrMessages()
const t = computed(() => messages.signaturePad)
const uid = useId()
const errorText = useErrorText(() => props.error)
const { message: announcement, announce } = useLiveAnnouncer()

const signature = ref<string | null>(props.modelValue ?? props.defaultValue)
/** What this component gave last: the same value coming back through `v-model` must not clear the drawing. */
let given = signature.value
watch(() => props.modelValue, (value) => {
  if (value === undefined || value === given) return
  given = value
  signature.value = value
  starting = value
  startingMode = mode.value
  strokes.value = []
  redraw()
})

const mode = ref<PrSignatureMode>(props.modes[0] ?? 'draw')
/**
 * The signature given from outside, and the way that was open with it. Looking at the other ways
 * must not lose it: it stays until the person draws, writes or picks another one.
 */
let starting = signature.value
let startingMode = mode.value
const tabs = computed(() => props.modes.map(value => ({ value, label: t.value.modes[value] })))

function give(value: string | null): void {
  if (value === signature.value) return
  given = value
  signature.value = value
  emit('update:modelValue', value)
  emit('change', value, mode.value)
}

// Drawing: strokes kept as points, so that the last one can be undone.
type Point = { x: number, y: number }
const pad = ref<HTMLCanvasElement[] | HTMLCanvasElement | null>(null)
const strokes = ref<Point[][]>([])
let activePointer: number | null = null
const canvasElement = () => (Array.isArray(pad.value) ? pad.value[0] : pad.value) ?? null

function pointOf(event: PointerEvent): Point {
  const box = canvasElement()!.getBoundingClientRect()
  return {
    x: ((event.clientX - box.left) * PR_SIGNATURE_WIDTH) / (box.width || 1),
    y: ((event.clientY - box.top) * PR_SIGNATURE_HEIGHT) / (box.height || 1),
  }
}

function redraw(): void {
  const context = canvasElement()?.getContext('2d', { willReadFrequently: true })
  if (!context) return
  context.clearRect(0, 0, PR_SIGNATURE_WIDTH, PR_SIGNATURE_HEIGHT)
  context.strokeStyle = PR_SIGNATURE_INK
  context.lineWidth = 5
  context.lineCap = 'round'
  context.lineJoin = 'round'
  for (const stroke of strokes.value) {
    context.beginPath()
    context.moveTo(stroke[0].x, stroke[0].y)
    // A dot (the one of an « i »).
    if (stroke.length === 1) context.lineTo(stroke[0].x + 0.1, stroke[0].y)
    // Through the middle of each pair of points: a smooth line, not segments.
    for (let index = 1; index < stroke.length; index++) {
      const before = stroke[index - 1]
      const point = stroke[index]
      context.quadraticCurveTo(before.x, before.y, (before.x + point.x) / 2, (before.y + point.y) / 2)
    }
    context.stroke()
  }
}

function onPointerDown(event: PointerEvent): void {
  if (activePointer !== null || (event.pointerType === 'mouse' && event.button !== 0)) return
  event.preventDefault()
  activePointer = event.pointerId
  starting = null
  try {
    canvasElement()?.setPointerCapture(event.pointerId)
  } catch {
    // A synthetic event has no pointer to capture.
  }
  strokes.value.push([pointOf(event)])
  redraw()
}
function onPointerMove(event: PointerEvent): void {
  if (event.pointerId !== activePointer) return
  // Every point the pen went through, not only one per frame: a fast curve stays round.
  const events = event.getCoalescedEvents?.() ?? []
  strokes.value.at(-1)?.push(...(events.length ? events : [event]).map(pointOf))
  redraw()
}
function onPointerEnd(event: PointerEvent): void {
  if (event.pointerId !== activePointer) return
  activePointer = null
  finishDrawing()
}
function finishDrawing(): void {
  const canvas = canvasElement()
  give(strokes.value.length && canvas ? signaturePng(canvas) : starting)
}
function undo(): void {
  if (!strokes.value.length) return
  strokes.value.pop()
  redraw()
  finishDrawing()
  announce(strokes.value.length ? t.value.undone : t.value.cleared)
}
function clear(): void {
  starting = null
  strokes.value = []
  redraw()
  give(null)
  announce(t.value.cleared)
}

// The image of a typed name or of a photo comes a little after it: until then, `signature` is the
// previous one. `pending` is true from the change to its image, `job` makes it.
const pending = ref(false)
let typeTimer: ReturnType<typeof setTimeout> | undefined
let work = 0
let job: Promise<void> = Promise.resolve()
/** What was being made is out of date, and nothing takes its place yet. */
function dropWork(): void {
  work += 1
  pending.value = false
  clearTimeout(typeTimer)
  typeTimer = undefined
}
function startWork(make: (isCurrent: () => boolean) => Promise<void>): void {
  dropWork()
  const mine = work
  pending.value = true
  job = make(() => mine === work).finally(() => {
    if (mine === work) pending.value = false
  })
}
/** Waits for the image of what was just typed or picked, then returns the signature up to date. */
async function ready(): Promise<string | null> {
  while (pending.value) {
    // No need to wait for the end of a pause in the typing.
    if (typeTimer !== undefined) writeName()
    await job
  }
  return signature.value
}

// Typing.
const typed = ref(props.defaultName)
function writeName(): void {
  startWork(async (isCurrent) => {
    const png = await signatureFromText(typed.value, props.fontFamily).catch(() => null)
    if (isCurrent()) give(png ?? starting)
  })
}
watch(typed, () => {
  dropWork()
  starting = null
  pending.value = true
  typeTimer = setTimeout(writeName, 200)
})

// A photo or a scan.
const files = ref<File[]>([])
const fileError = ref('')
watch(files, ([file]) => {
  fileError.value = ''
  if (!file) {
    dropWork()
    if (mode.value === 'upload') give(starting)
    return
  }
  starting = null
  startWork(async (isCurrent) => {
    const png = await signatureFromFile(file).catch(() => null)
    if (!isCurrent()) return
    give(png)
    if (!png) fileError.value = t.value.unreadable
  })
})

// Each way keeps what was made with it: going back to it gives it again.
watch(mode, (value) => {
  dropWork()
  if (starting !== null && value === startingMode) give(starting)
  else if (value === 'type') writeName()
  else if (value === 'upload') files.value = [...files.value]
  else {
    const mine = work
    // Once the canvas is back in the page, unless another way was opened meanwhile.
    setTimeout(() => {
      if (mine !== work) return
      redraw()
      finishDrawing()
    })
  }
})

onMounted(() => {
  if (mode.value === 'type' && !signature.value && typed.value) writeName()
})
onBeforeUnmount(dropWork)

/**
 * The person made something that closing would lose, even in a way that is not open: a drawing, a
 * name other than the one proposed, a photo that could be read.
 */
const made = computed(() => strokes.value.length > 0
  || (typed.value.trim() !== '' && typed.value !== props.defaultName)
  || (files.value.length > 0 && !fileError.value))

defineExpose({ clear, made, pending, ready })
</script>

<template>
  <div class="pr-signature-pad pr:grid pr:min-w-0 pr:gap-[var(--pr-space-3)] pr:text-[color:var(--pr-color-text)]" role="group" :aria-labelledby="`pr-signature-pad-${uid}-label`" :aria-describedby="errorText ? `pr-signature-pad-${uid}-error` : undefined">
    <p :id="`pr-signature-pad-${uid}-label`" class="pr:m-0 pr:text-[length:var(--pr-font-size-sm)] pr:font-semibold">{{ label ?? t.label }}</p>

    <PrTabs v-model="mode" :tabs="tabs" :aria-label="t.ways" variant="pills">
      <template #draw>
        <div class="pr:grid pr:gap-[var(--pr-space-2)]">
          <!-- White in both themes: the ink is dark, as on paper. -->
          <canvas
            ref="pad"
            :width="PR_SIGNATURE_WIDTH"
            :height="PR_SIGNATURE_HEIGHT"
            role="img"
            :aria-label="strokes.length ? t.drawn : t.area"
            class="pr-signature-pad__canvas pr:block pr:aspect-[3/1] pr:w-full pr:cursor-crosshair pr:touch-none pr:rounded-[var(--pr-radius-md)] pr:border pr:border-dashed pr:border-[var(--pr-color-border-strong)] pr:bg-white"
            @pointerdown="onPointerDown"
            @pointermove="onPointerMove"
            @pointerup="onPointerEnd"
            @pointercancel="onPointerEnd"
          />
          <div class="pr:flex pr:flex-wrap pr:items-center pr:gap-[var(--pr-space-2)]">
            <PrButton variant="secondary" size="sm" :icon="Undo2" :disabled="!strokes.length" @click="undo">{{ t.undo }}</PrButton>
            <PrButton variant="secondary" size="sm" :icon="Eraser" :disabled="!strokes.length" @click="clear">{{ t.clear }}</PrButton>
          </div>
          <p class="pr:m-0 pr:text-[length:var(--pr-font-size-sm)] pr:text-[color:var(--pr-color-text-muted)]">{{ modes.includes('type') ? t.drawHint : t.drawOnlyHint }}</p>
        </div>
      </template>
      <template #type>
        <PrInput v-model="typed" :label="t.yourName" autocomplete="name" maxlength="60" />
      </template>
      <template #upload>
        <PrFileUpload v-model="files" :label="t.picture" :hint="t.pictureHint" accept="image/png,image/jpeg,image/webp" :max-size="8 * 1024 * 1024" :error="fileError || undefined" />
      </template>
    </PrTabs>

    <div v-if="signature && (mode !== 'draw' || !strokes.length)" class="pr-signature-pad__preview pr:grid pr:gap-[var(--pr-space-1)]">
      <p class="pr:m-0 pr:text-[length:var(--pr-font-size-sm)] pr:text-[color:var(--pr-color-text-muted)]">{{ t.preview }}</p>
      <div class="pr-signature-pad__paper pr:flex pr:min-h-20 pr:items-center pr:justify-center pr:rounded-[var(--pr-radius-md)] pr:border pr:border-[var(--pr-color-border)] pr:bg-white pr:p-[var(--pr-space-3)]">
        <img :src="signature" :alt="t.previewAlt" class="pr:max-h-24 pr:max-w-full">
      </div>
    </div>

    <p v-if="hint" class="pr:m-0 pr:text-[length:var(--pr-font-size-sm)] pr:text-[color:var(--pr-color-text-muted)]">{{ hint }}</p>
    <p v-if="errorText" :id="`pr-signature-pad-${uid}-error`" class="pr-signature-pad__error pr:m-0 pr:text-[length:var(--pr-font-size-sm)] pr:text-[color:var(--pr-color-danger)]" role="alert">{{ errorText }}</p>
    <input v-if="name" type="hidden" :name="name" :value="signature ?? ''">
    <p class="pr:sr-only" role="status">{{ announcement }}</p>
  </div>
</template>
