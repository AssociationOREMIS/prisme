<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { ArrowDown, Check } from '@lucide/vue'
import { usePrMessages } from '../../../i18n/context'
import { PrButton } from '../../atoms/Button'
import { PrInput } from '../../atoms/Input'
import { PrProgress } from '../../atoms/Progress'
import { useLiveAnnouncer } from '../../liveAnnouncer'
import { PrDialog } from '../Dialog'
import { normalizePdfFields, PR_PDF_AUTOMATIC_TYPES, sortPdfFields, type PrPdfField, type PrPdfFieldType, type PrPdfRecipient } from '../PdfFieldEditor/fields'
import { pdfFieldIcons } from '../PdfFieldEditor/icons'
import { PrPdfViewer, type PrPdfPageInfo, type PrPdfSource } from '../PdfViewer'
import { PrSignaturePad, type PrSignatureMode } from '../SignaturePad'

/** By id of field: a PNG data URI for a signature or initials, a text, `true` for a ticked box. */
export type PrPdfFieldValues = Record<string, string | boolean>

export interface PrPdfFieldFillerProps {
  /** The PDF: its address, a `File` picked by the user, or its bytes. */
  src?: PrPdfSource | null
  /** Name of the document, for screen readers. */
  label?: string
  /** The fields placed with `PrPdfFieldEditor`. */
  fields?: PrPdfField[]
  /** Who is signing: `recipient` of their fields. Without it, every field is theirs. */
  recipient?: string
  /** The names of the others, shown on their fields. */
  recipients?: PrPdfRecipient[]
  /** What was filled in. With `v-model`, the component follows it. */
  modelValue?: PrPdfFieldValues
  defaultValue?: PrPdfFieldValues
  /** What is written in the automatic fields: `{ date: '24/12/2026', name: 'Camille MARTIN', email: '...' }`. */
  automatic?: Partial<Record<PrPdfFieldType, string>>
  /** Signature the person already has (a PNG data URI): offered on their first signature field, which they may change. */
  savedSignature?: string | null
  /** Ways of signing offered. */
  signatureModes?: PrSignatureMode[]
  /** Posts what was filled in as JSON in a hidden field of this name, for a Blade form. */
  name?: string
  /** Height of the area the pages scroll in (a CSS length). */
  height?: string
}

const props = withDefaults(defineProps<PrPdfFieldFillerProps>(), {
  src: null,
  label: undefined,
  fields: () => [],
  recipient: undefined,
  recipients: () => [],
  modelValue: undefined,
  defaultValue: undefined,
  automatic: () => ({}),
  savedSignature: null,
  signatureModes: () => ['draw', 'type', 'upload'],
  name: undefined,
  height: '75vh',
})

const emit = defineEmits<{
  'update:modelValue': [values: PrPdfFieldValues]
  /** Whether every required field is filled in, at first and each time it changes. */
  'complete': [complete: boolean]
  'load': [pages: PrPdfPageInfo[]]
  'error': [reason: 'password' | 'invalid', error: unknown]
}>()

defineSlots<{
  /** At the end of the bar: the button that signs. */
  actions?: (props: { complete: boolean, remaining: number }) => unknown
}>()

const messages = usePrMessages()
const t = computed(() => messages.pdfFieldFiller)
const types = computed(() => messages.pdfFieldEditor.types)
const { message: announcement, announce } = useLiveAnnouncer()

const all = computed(() => sortPdfFields(normalizePdfFields(props.fields)))
const isAutomatic = (field: PrPdfField) => PR_PDF_AUTOMATIC_TYPES.includes(field.type)
const isMine = (field: PrPdfField) => props.recipient === undefined || field.recipient === props.recipient
const toFill = computed(() => all.value.filter(field => isMine(field) && !isAutomatic(field)))

const values = ref<PrPdfFieldValues>({ ...(props.modelValue ?? props.defaultValue) })
watch(() => props.modelValue, (value) => {
  if (value !== undefined) values.value = { ...value }
})
function commit(next: PrPdfFieldValues): void {
  values.value = next
  emit('update:modelValue', { ...next })
}
const isFilled = (field: PrPdfField) => Boolean(values.value[field.id])
const required = computed(() => toFill.value.filter(field => field.required !== false))
const missing = computed(() => required.value.filter(field => !isFilled(field)))
const complete = computed(() => missing.value.length === 0)
watch(complete, value => emit('complete', value), { immediate: true })
/** Only what this person fills in: a stale or foreign id is never posted. */
const serialized = computed(() => JSON.stringify(Object.fromEntries(toFill.value.filter(isFilled).map(field => [field.id, values.value[field.id]]))))

const root = ref<HTMLElement | null>(null)
const viewer = ref<InstanceType<typeof PrPdfViewer> | null>(null)
const ready = ref(false)
function onLoad(pages: PrPdfPageInfo[]): void {
  ready.value = true
  emit('load', pages)
}

const fieldElement = (id: string) => [...(root.value?.querySelectorAll<HTMLElement>('[data-pdf-field]') ?? [])].find(element => element.dataset.pdfField === id) ?? null
function goToField(field: PrPdfField): void {
  viewer.value?.goToPage(field.page)
  void nextTick(() => {
    const element = fieldElement(field.id)
    element?.scrollIntoView?.({ block: 'center', inline: 'nearest' })
    element?.focus({ preventScroll: true })
  })
}

/** The first required field left after the one that has the focus, then from the top again. */
function goToNext(): void {
  const focused = toFill.value.findIndex(field => field.id === lastFocused.value)
  const next = missing.value.find(field => toFill.value.indexOf(field) > focused) ?? missing.value[0]
  if (next) goToField(next)
}
const lastFocused = ref<string | null>(null)

const fieldText = (field: PrPdfField) => field.label || types.value[field.type]
const ownerOf = (field: PrPdfField) => props.recipients.find(recipient => recipient.value === field.recipient)?.label
const fieldName = (field: PrPdfField) => t.value.field(
  fieldText(field),
  isFilled(field),
  field.required !== false,
  field.type === 'text' && isFilled(field) ? String(values.value[field.id]) : undefined,
)
const imageOf = (field: PrPdfField) => {
  const value = values.value[field.id]
  // Only an image made by the pad: an address set by the page would be fetched.
  return (field.type === 'signature' || field.type === 'initials') && typeof value === 'string' && value.startsWith('data:image/png;base64,') ? value : undefined
}

// One signature for the document: made once, then laid on each field with a click, never without one.
const signature = ref<string | null>(props.savedSignature)
watch(() => props.savedSignature, (value) => {
  signature.value ??= value
})
const initials = ref<string | null>(null)
const draftImage = ref<string | null>(null)
const draftText = ref('')
const editing = ref<PrPdfField | null>(null)
const dialogOpen = ref(false)
const dialogTitle = computed(() => (editing.value ? fieldText(editing.value) : ''))
const signaturePad = ref<InstanceType<typeof PrSignaturePad> | null>(null)
/** A signature is made in the window, or its image is on its way (a name just typed). */
const hasDraftSignature = computed(() => draftImage.value !== null || signaturePad.value?.pending === true)
const canApply = computed(() => (editing.value?.type === 'text' ? editing.value.required === false || draftText.value.trim() !== '' : hasDraftSignature.value))
/** Changes with each window and each validation: one that waited for its image must still be the last. */
let attempt = 0

function fill(field: PrPdfField, value: string | boolean | undefined): void {
  const next = { ...values.value }
  if (value === undefined || value === '' || value === false) delete next[field.id]
  else next[field.id] = value
  commit(next)
  announce(complete.value ? t.value.allDone : t.value.progress(required.value.length - missing.value.length, required.value.length))
}

function onFieldClick(field: PrPdfField): void {
  if (field.type === 'checkbox') {
    fill(field, !values.value[field.id])
    return
  }
  const known = field.type === 'signature' ? signature.value : field.type === 'initials' ? initials.value : null
  if (known && !isFilled(field)) {
    fill(field, known)
    return
  }
  attempt += 1
  editing.value = field
  draftImage.value = null
  draftText.value = String(values.value[field.id] ?? '')
  dialogOpen.value = true
}

async function apply(): Promise<void> {
  const field = editing.value
  if (!field || !canApply.value) return
  // Enter right after the last letter: the image is still the one of the name before it.
  if (field.type !== 'text' && signaturePad.value?.pending) {
    const mine = ++attempt
    await signaturePad.value.ready()
    // The v-model is up to date, but the window may have been closed, or opened again, meanwhile.
    // Without an image (a name erased, a photo that cannot be read), it stays with the pad's message.
    if (mine !== attempt || !dialogOpen.value || !draftImage.value) return
  }
  if (field.type === 'text') {
    fill(field, draftText.value.trim())
  } else if (draftImage.value) {
    const image = draftImage.value
    if (field.type === 'signature') signature.value = image
    else initials.value = image
    // A changed signature replaces the ones already laid: a document never carries two of one person.
    const next = { ...values.value }
    for (const other of toFill.value) {
      if (other.type === field.type && (other.id === field.id || isFilled(other))) next[other.id] = image
    }
    commit(next)
    announce(complete.value ? t.value.allDone : t.value.progress(required.value.length - missing.value.length, required.value.length))
  }
  dialogOpen.value = false
}
function clearField(): void {
  if (editing.value) fill(editing.value, undefined)
  dialogOpen.value = false
}
/**
 * A finger beside the window must not lose what the person just made: the cross, « Annuler » and
 * Escape close it. With nothing to lose (a drawing erased, the name proposed), it closes: listening
 * to `interact-outside` takes the place of PrDialog's own guard, which would keep it open.
 */
function onInteractOutside(event: Event): void {
  const field = editing.value
  if (!field) return
  const changed = field.type === 'text' ? draftText.value !== String(values.value[field.id] ?? '') : signaturePad.value?.made
  if (changed) event.preventDefault()
}
/** A signature starts with the ways of signing, not the cross. A text field is left to PrDialog. */
function onDialogOpenAutoFocus(event: Event): void {
  if (editing.value?.type === 'text') return
  const tab = (event.target as HTMLElement).querySelector<HTMLElement>('[role="tab"][aria-selected="true"]')
  if (!tab) return
  event.preventDefault()
  tab.focus({ preventScroll: true })
}
function onDialogCloseAutoFocus(event: Event): void {
  event.preventDefault()
  if (editing.value) fieldElement(editing.value.id)?.focus({ preventScroll: true })
}

defineExpose({ goToNext, goToPage: (page: number) => viewer.value?.goToPage(page) })

const fieldStyle = (field: PrPdfField) => ({ left: `${field.x}%`, top: `${field.y}%`, width: `${field.width}%`, height: `${field.height}%` })
</script>

<template>
  <div ref="root" class="pr-pdf-field-filler pr:grid pr:min-w-0 pr:grid-cols-[minmax(0,1fr)] pr:gap-[var(--pr-space-3)] pr:text-[color:var(--pr-color-text)]">
    <PrPdfViewer ref="viewer" :src="src" :label="label" :height="height" @load="onLoad" @error="(reason, error) => emit('error', reason, error)">
      <template #page="{ page }">
        <template v-for="field in all" :key="field.id">
          <template v-if="field.page === page">
            <button
              v-if="isMine(field) && !isAutomatic(field)"
              type="button"
              :data-pdf-field="field.id"
              :role="field.type === 'checkbox' ? 'checkbox' : undefined"
              :aria-checked="field.type === 'checkbox' ? (isFilled(field) ? 'true' : 'false') : undefined"
              :aria-label="field.type === 'checkbox' ? t.checkbox(fieldText(field), field.required !== false) : fieldName(field)"
              :aria-haspopup="field.type === 'checkbox' ? undefined : 'dialog'"
              class="pr-pdf-field-filler__field pr:absolute pr:z-[2] pr:m-0 pr:box-border pr:flex pr:[container-type:size] pr:cursor-pointer pr:items-center pr:justify-center pr:gap-1 pr:overflow-visible pr:rounded-[2px] pr:border-2 pr:p-0 pr:text-[#1b1c3a] pr:after:absolute pr:after:-inset-2 pr:after:content-[''] pr:focus-visible:outline-3 pr:focus-visible:outline-offset-2 pr:focus-visible:outline-[#0b5cad]"
              :class="isFilled(field) ? 'pr-pdf-field-filler__field--filled pr:border-[#106b50] pr:bg-[#106b50]/5' : (field.required === false ? 'pr:border-dashed pr:border-[#0b5cad] pr:bg-[#e8f1fb]' : 'pr:border-[#b45309] pr:bg-[#fff4d6]')"
              :style="fieldStyle(field)"
              @focus="lastFocused = field.id"
              @click="onFieldClick(field)"
            >
              <img v-if="imageOf(field)" :src="imageOf(field)" alt="" class="pr:size-full pr:object-contain">
              <template v-else-if="field.type === 'checkbox'">
                <Check v-if="isFilled(field)" class="pr:size-full" :stroke-width="3" aria-hidden="true" />
              </template>
              <span v-else class="pr:flex pr:size-full pr:items-center pr:justify-center pr:gap-1 pr:overflow-hidden pr:px-0.5 pr:text-[length:min(14px,75cqh)] pr:font-semibold pr:leading-none" aria-hidden="true">
                <component :is="pdfFieldIcons[field.type]" v-if="!isFilled(field)" class="pr:size-[min(12px,80cqh)] pr:shrink-0" />
                <span class="pr:truncate">{{ isFilled(field) ? values[field.id] : fieldText(field) }}</span>
              </span>
            </button>
            <span
              v-else
              class="pr-pdf-field-filler__other pr:absolute pr:z-[1] pr:box-border pr:flex pr:items-center pr:justify-center pr:overflow-hidden pr:rounded-[2px] pr:border pr:border-dashed pr:border-[#6b7280] pr:bg-[#f3f4f6] pr:[container-type:size] pr:px-0.5 pr:leading-none pr:text-[#374151]"
              :style="fieldStyle(field)"
            >
              <span class="pr:truncate pr:text-[length:min(12px,75cqh)]">
                <template v-if="isMine(field)"><span class="pr:sr-only">{{ `${types[field.type]} : ` }}</span>{{ automatic[field.type] ?? types[field.type] }}</template>
                <template v-else>{{ t.other(fieldText(field), ownerOf(field)) }}</template>
              </span>
            </span>
          </template>
        </template>
      </template>
    </PrPdfViewer>

    <div class="pr-pdf-field-filler__bar pr:sticky pr:bottom-0 pr:z-[5] pr:flex pr:flex-wrap pr:items-center pr:gap-[var(--pr-space-3)] pr:rounded-[var(--pr-radius-lg)] pr:border pr:border-[var(--pr-color-border)] pr:bg-[var(--pr-color-surface)] pr:p-[var(--pr-space-3)]">
      <div v-if="required.length" class="pr:grid pr:min-w-0 pr:flex-1 pr:basis-48 pr:gap-[var(--pr-space-1)] pr:text-[length:var(--pr-font-size-sm)]">
        <span class="pr-pdf-field-filler__progress pr:font-semibold">{{ complete ? t.allDone : t.progress(required.length - missing.length, required.length) }}</span>
        <PrProgress :model-value="required.length - missing.length" :max="required.length" :aria-label="t.progressLabel" />
      </div>
      <PrButton v-if="missing.length" variant="secondary" :icon="ArrowDown" :disabled="!ready" @click="goToNext">{{ t.next }}</PrButton>
      <slot name="actions" :complete="complete" :remaining="missing.length" />
    </div>

    <input v-if="name" type="hidden" :name="name" :value="serialized">
    <p class="pr:sr-only" role="status">{{ announcement }}</p>

    <PrDialog v-model:open="dialogOpen" :title="dialogTitle || t.yourSignature" @interact-outside="onInteractOutside" @open-auto-focus="onDialogOpenAutoFocus" @close-auto-focus="onDialogCloseAutoFocus">
      <form v-if="editing" class="pr:grid pr:gap-[var(--pr-space-4)]" @submit.prevent.stop="apply">
        <PrInput v-if="editing.type === 'text'" v-model="draftText" :label="fieldText(editing)" :required="editing.required !== false" />
        <template v-else>
          <PrSignaturePad ref="signaturePad" v-model="draftImage" :label="editing.type === 'initials' ? t.yourInitials : t.yourSignature" :modes="signatureModes" :default-name="editing.type === 'signature' ? automatic.name : undefined" />
          <p v-if="editing.type === 'signature'" class="pr:m-0 pr:text-[length:var(--pr-font-size-sm)] pr:text-[color:var(--pr-color-text-muted)]">{{ t.reused }}</p>
        </template>
        <div class="pr:flex pr:flex-wrap pr:justify-end pr:gap-[var(--pr-space-2)]">
          <PrButton v-if="isFilled(editing)" variant="ghost" tone="danger" class="pr:me-auto" @click="clearField">{{ t.clear }}</PrButton>
          <PrButton variant="secondary" @click="dialogOpen = false">{{ t.cancel }}</PrButton>
          <PrButton type="submit" :disabled="!canApply">{{ t.apply }}</PrButton>
        </div>
      </form>
    </PrDialog>
  </div>
</template>
