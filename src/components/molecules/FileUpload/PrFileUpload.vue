<script setup lang="ts">
import { CircleX, FileUp } from '@lucide/vue'
import { computed, nextTick, onBeforeUnmount, reactive, ref, shallowReactive, useId, watch } from 'vue'
import { PrLabel } from '../../atoms/Label'
import { PrSortableList } from '../SortableList'
import { useErrorText, type PrFieldError } from '../../fieldError'
import { usePrMessages } from '../../../i18n/context'
import { useLiveAnnouncer } from '../../liveAnnouncer'
import { warnWithoutName } from '../../accessibleName'
import { fieldLabelSizeClass, type PrFieldSize } from '../../fieldSize'
import { acceptLabel } from './acceptLabel'
import { isPreviewable } from './fileKind'
import FileUploadEntry from './FileUploadEntry.vue'

export interface PrRejectedFile {
  file: File
  reason: string
}

export type PrFileUploadStatus = 'idle' | 'uploading' | 'success' | 'error'

export interface PrFileUploadFileState {
  status: PrFileUploadStatus
  progress: number
  error?: PrFieldError
}

export interface PrFileUploadProps {
  modelValue?: File[]
  defaultValue?: File[]
  multiple?: boolean
  accept?: string
  maxSize?: number
  maxFiles?: number
  disabled?: boolean
  required?: boolean
  label?: string
  hint?: string
  error?: PrFieldError
  name?: string
  id?: string
  /**
   * When provided, each accepted file is uploaded through this function as soon
   * as it's added (call `onProgress` with 0-100 as the transfer advances). Per-file
   * status/progress/error then render inline in the file list. Without it,
   * PrFileUpload only ever collects File[] for a native/manual form submission.
   *
   * `signal` is aborted when the person removes or replaces the file before the end: give it to
   * `fetch` to stop the transfer. It is not when the component goes: the transfer may go on.
   */
  upload?: (file: File, onProgress: (percent: number) => void, signal: AbortSignal) => Promise<void>
  /**
   * Hides the list of refused files (too large, wrong type, too many) shown under the drop zone,
   * for an app that shows them itself from the `reject` event.
   */
  hideRejected?: boolean
  /**
   * A thumbnail before each image (made in the browser, nothing is sent), an icon of its type
   * before any other file (PDF, video...).
   */
  previews?: boolean
  /**
   * The files can be put in another order: with a grip (keyboard, mouse, touch) and « Monter » /
   * « Descendre » buttons, as PrSortableList. The v-model, and the files a form posts, follow it.
   */
  sortable?: boolean
  /** `lg`: a 16 px label and instructions, the drop zone of a public site's form. */
  size?: PrFieldSize
}

/** What the `file` slot receives, to add the app's own fields under each file. */
export interface PrFileUploadFileSlotProps {
  file: File
  /** Position of the file in the list, from 0: the index of its fields in a form (`images[0][alt]`). */
  index: number
  /** Stays the same when the file moves: for an id or a `key`. */
  fileKey: string
  /** Id of the file's name, which already names the group of fields (`aria-labelledby`). */
  nameId: string
}

const props = withDefaults(defineProps<PrFileUploadProps>(), {
  modelValue: undefined,
  defaultValue: () => [],
  multiple: false,
  accept: undefined,
  maxSize: undefined,
  maxFiles: undefined,
  disabled: false,
  required: false,
  label: undefined,
  hint: undefined,
  error: undefined,
  name: undefined,
  id: undefined,
  upload: undefined,
  hideRejected: false,
  previews: false,
  sortable: false,
  size: 'md',
})

const slots = defineSlots<{
  /** Rendered under each file, in a group named by the file's name: the app's own fields. */
  file?: (props: PrFileUploadFileSlotProps) => unknown
}>()

warnWithoutName('PrFileUpload', props.label)

const messages = usePrMessages()
const { message: liveMessage, announce } = useLiveAnnouncer()
const rootRef = ref<HTMLElement | null>(null)
const dropzoneRef = ref<HTMLElement | null>(null)
// The files refused at the last pick or drop, shown under the drop zone: refusing them silently
// left the person wondering why nothing happened (RGAA 11.10).
const rejectedFiles = ref<PrRejectedFile[]>([])

// One message, or the first of Laravel's array of messages.
const errorText = useErrorText(() => props.error)

const emit = defineEmits<{
  'update:modelValue': [files: File[]]
  'reject': [rejected: PrRejectedFile[]]
  'uploaded': [file: File]
  'upload-error': [payload: { file: File, error: string }]
}>()

// Keyed by File identity (each selected File is a distinct object, even for
// same-name re-selections) rather than by index, so state survives list
// mutations (e.g. removing an earlier file) without shifting to the wrong item.
const uploadStates = reactive(new Map<File, PrFileUploadFileState>())

function extractUploadErrorMessage(err: unknown): string {
  if (err && typeof err === 'object') {
    const response = (err as { response?: { data?: { message?: string, errors?: Record<string, string[]> } } }).response
    const firstFieldError = response?.data?.errors && Object.values(response.data.errors)[0]?.[0]
    if (firstFieldError) return firstFieldError
    if (response?.data?.message) return response.data.message
  }
  if (err instanceof Error) return err.message
  return messages.fileUpload.uploadFailed
}

// The uploads under way, to stop the one of a file the person takes back.
const uploadControllers = new Map<File, AbortController>()

/**
 * Only for a file removed or replaced by the person. One the app takes out of the v-model itself
 * (stored, and shown elsewhere) still ends normally: its upload is announced and emitted.
 */
function withdraw(file: File) {
  uploadControllers.get(file)?.abort()
  uploadControllers.delete(file)
  uploadStates.delete(file)
}

async function startUpload(file: File, afterReplacement = false) {
  if (!props.upload) return
  const controller = new AbortController()
  const { signal } = controller
  uploadControllers.set(file, controller)
  uploadStates.set(file, { status: 'uploading', progress: 0 })
  // The app first learns that the replaced file is gone (a watcher on its v-model): one that
  // counts its files would refuse the new one otherwise.
  if (afterReplacement) await nextTick()
  if (signal.aborted) return
  try {
    await props.upload(file, (percent) => {
      const current = uploadStates.get(file)
      if (current && !signal.aborted) current.progress = Math.min(Math.max(percent, 0), 100)
    }, signal)
    // Taken back meanwhile: neither sent nor failed for the person, nothing to say about it.
    if (signal.aborted) return
    uploadStates.set(file, { status: 'success', progress: 100 })
    announce(messages.fileUpload.uploadedFile(file.name))
    emit('uploaded', file)
  }
  catch (err) {
    if (signal.aborted) return
    const message = extractUploadErrorMessage(err)
    uploadStates.set(file, { status: 'error', progress: 0, error: message })
    announce(messages.fileUpload.rejected(file.name, message))
    emit('upload-error', { file, error: message })
  }
  finally {
    if (uploadControllers.get(file) === controller) uploadControllers.delete(file)
  }
}

function stateFor(file: File): PrFileUploadFileState {
  return uploadStates.get(file) ?? { status: 'idle', progress: 0 }
}

const generatedId = useId()
const fieldId = computed(() => props.id ?? `pr-file-upload-${generatedId}`)
const labelId = computed(() => `${fieldId.value}-label`)
const instructionsId = computed(() => `${fieldId.value}-instructions`)
const requiredId = computed(() => `${fieldId.value}-required`)
const hintId = computed(() => `${fieldId.value}-hint`)
const constraintsId = computed(() => `${fieldId.value}-constraints`)
const errorId = computed(() => `${fieldId.value}-error`)
// Everything written inside the dropzone is in its name, the accepted types and size included,
// so a voice command that says what is shown reaches it (WCAG 2.5.3).
// "JPG, PNG" rather than "image/jpeg,image/png": what people know of a file is its extension.
const acceptText = computed(() => props.accept
  ? acceptLabel(props.accept, { image: messages.fileUpload.anyImage, video: messages.fileUpload.anyVideo, audio: messages.fileUpload.anyAudio })
  : '')

const constraintsText = computed(() => [acceptText.value, props.maxSize ? messages.fileUpload.maxSize(formatSize(props.maxSize)) : '']
  .filter(Boolean)
  .join(' · '))

// The name of the drop zone is its visible text, in order (« Déposez vos fichiers ici ou
// parcourez », then the types and size): a voice user says what they see (WCAG 2.5.3). The field's
// label comes first in the description, then the error, then the hint: the hint stays shown with
// the error, the format it gives is what fixing the error needs (RGAA 11.10).
const labelledBy = computed(() => [instructionsId.value, ...(props.accept || props.maxSize ? [constraintsId.value] : [])].join(' '))
const describedBy = computed(() => [
  props.label ? labelId.value : undefined,
  props.required ? requiredId.value : undefined,
  errorText.value ? errorId.value : undefined,
  props.hint ? hintId.value : undefined,
].filter(Boolean).join(' ') || undefined)

const inputRef = ref<HTMLInputElement | null>(null)
const isDraggingOver = ref(false)

// The file list, kept locally so it works without a v-model (a real v-model still wins).
const internalFiles = ref<File[]>([...(props.modelValue ?? props.defaultValue)])
const currentFiles = computed(() => props.modelValue ?? internalFiles.value)

// A native form only posts what the <input type="file"> holds: mirror the list into it, so
// dropped files and files added over several picks are submitted (and `required` is met).
function syncInput(files: File[]) {
  if (!inputRef.value || typeof DataTransfer === 'undefined') return
  const transfer = new DataTransfer()
  for (const file of files) transfer.items.add(file)
  try {
    inputRef.value.files = transfer.files
  }
  catch {
    // `files` is read-only in some test environments; the v-model still holds the list.
  }
}

function setFiles(files: File[]) {
  internalFiles.value = files
  syncInput(files)
  emit('update:modelValue', files)
}

watch(() => props.modelValue, (files) => {
  if (files === undefined) return
  internalFiles.value = [...files]
  syncInput(files)
})

function openFilePicker() {
  if (!props.disabled) inputRef.value?.click()
}

const sizeFormatter = new Intl.NumberFormat(messages.locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 })

function formatSize(bytes: number): string {
  const { bytes: b, kilobytes, megabytes } = messages.fileUpload
  if (bytes < 1024) return `${bytes} ${b}`
  if (bytes < 1024 * 1024) return `${sizeFormatter.format(bytes / 1024)} ${kilobytes}`
  return `${sizeFormatter.format(bytes / (1024 * 1024))} ${megabytes}`
}

function validateFiles(files: File[]): { accepted: File[]; rejected: PrRejectedFile[] } {
  const accepted: File[] = []
  const rejected: PrRejectedFile[] = []
  // A single file is replaced by the new one: the file already there takes no room.
  const currentCount = props.multiple ? currentFiles.value.length : 0
  const maxFiles = props.multiple ? props.maxFiles : 1

  for (const file of files) {
    if (props.maxSize && file.size > props.maxSize) {
      rejected.push({ file, reason: messages.fileUpload.tooLarge(formatSize(props.maxSize)) })
      continue
    }
    if (props.accept) {
      const acceptedTypes = props.accept.split(',').map(t => t.trim())
      const matches = acceptedTypes.some((type) => {
        if (type.startsWith('.')) return file.name.toLowerCase().endsWith(type.toLowerCase())
        if (type.endsWith('/*')) return file.type.startsWith(type.slice(0, -2))
        return file.type === type
      })
      if (!matches) {
        rejected.push({ file, reason: messages.fileUpload.typeNotAccepted })
        continue
      }
    }
    accepted.push(file)
  }

  if (maxFiles) {
    const available = Math.max(maxFiles - currentCount, 0)
    const overflow = accepted.splice(available)
    for (const file of overflow) {
      rejected.push({ file, reason: messages.fileUpload.tooMany(maxFiles) })
    }
  }

  return { accepted, rejected }
}

function processFiles(rawFiles: FileList | null) {
  if (!rawFiles || props.disabled) return
  const { accepted, rejected } = validateFiles(Array.from(rawFiles))
  const replaced = props.multiple || !accepted.length ? [] : currentFiles.value.filter(file => !accepted.includes(file))
  rejectedFiles.value = rejected
  // In one message, a second one would take its place: a file replaced has left the list too.
  const news = [
    ...replaced.map(file => messages.fileUpload.removed(file.name)),
    ...rejected.map(({ file, reason }) => messages.fileUpload.rejected(file.name, reason)),
  ]
  if (news.length) announce(news.join('. '))
  if (rejected.length) emit('reject', rejected)
  if (accepted.length) {
    for (const file of replaced) withdraw(file)
    setFiles(props.multiple ? [...currentFiles.value, ...accepted] : accepted)
    for (const file of accepted) void startUpload(file, replaced.length > 0)
  }
}

function onInputChange(event: Event) {
  processFiles((event.target as HTMLInputElement).files)
  // The picker replaced the input's files with the new pick only: put the whole list back.
  syncInput(currentFiles.value)
}

function onDragEnter(event: DragEvent) {
  event.preventDefault()
  if (!props.disabled) isDraggingOver.value = true
}

function onDragOver(event: DragEvent) {
  event.preventDefault()
}

function onDragLeave(event: DragEvent) {
  if (!(event.currentTarget as Element).contains(event.relatedTarget as Node)) {
    isDraggingOver.value = false
  }
}

function onDrop(event: DragEvent) {
  event.preventDefault()
  isDraggingOver.value = false
  processFiles(event.dataTransfer?.files ?? null)
}

function removeFile(index: number) {
  const updated = [...currentFiles.value]
  const [removed] = updated.splice(index, 1)
  if (removed) {
    withdraw(removed)
    announce(messages.fileUpload.removed(removed.name))
  }
  setFiles(updated)
  // The pressed button left with its file: the next file's button takes the focus, or the
  // previous one, or the drop zone (the focus fell on <body> otherwise).
  void nextTick(() => {
    const buttons = Array.from(rootRef.value?.querySelectorAll<HTMLElement>('.pr-file-upload__remove') ?? [])
    const target = buttons[index] ?? buttons[index - 1] ?? dropzoneRef.value
    target?.focus()
  })
}

const hasFiles = computed(() => currentFiles.value.length > 0)

// A key per File object, kept when the file moves in the list (PrSortableList and the slot's ids).
let nextFileKey = 0
const fileKeys = new WeakMap<File, string>()
function fileKey(file: File): string {
  let key = fileKeys.get(file)
  if (key === undefined) {
    key = `f${nextFileKey++}`
    fileKeys.set(file, key)
  }
  return key
}
const fileName = (file: File) => file.name
const nameIdOf = (file: File) => `${fieldId.value}-file-${fileKey(file)}`

// The gallery layout (thumbnails, new order, or the app's fields): 44px buttons (WCAG 2.5.5).
const isGallery = () => props.previews || props.sortable || Boolean(slots.file)

function onReorder(files: File[]) {
  setFiles(files)
}

// Thumbnails: an object URL per image, freed as soon as its file leaves the list (or previews are
// turned off), and all of them when the component goes, so the browser lets go of the files.
const previewUrls = shallowReactive(new Map<File, string>())
// Images the browser could not read (a HEIC, a damaged file): they get the type icon instead.
const unreadableImages = new WeakSet<File>()

function canMakeObjectUrl(): boolean {
  return typeof window !== 'undefined' && typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function'
}

function freePreview(file: File) {
  const url = previewUrls.get(file)
  if (url === undefined) return
  URL.revokeObjectURL(url)
  previewUrls.delete(file)
}

function syncPreviews(files: File[]) {
  const kept = new Set(files)
  for (const file of [...previewUrls.keys()]) {
    if (!kept.has(file)) freePreview(file)
  }
  if (!canMakeObjectUrl()) return
  for (const file of files) {
    if (!previewUrls.has(file) && isPreviewable(file) && !unreadableImages.has(file)) {
      previewUrls.set(file, URL.createObjectURL(file))
    }
  }
}

watch(() => (props.previews ? [...currentFiles.value] : []), syncPreviews, { immediate: true })

function onPreviewError(file: File) {
  unreadableImages.add(file)
  freePreview(file)
}

onBeforeUnmount(() => {
  for (const file of [...previewUrls.keys()]) freePreview(file)
})

// The rows of the sortable list, styled from here: a card around each file, 44px grip and move
// buttons, and below 28rem the file and its fields on their own line under the buttons, so
// nothing is squeezed at 320px.
const sortableClass = [
  'pr-file-upload__list pr:@container',
  'pr:[&_[data-pr-sortable-key]]:flex-wrap pr:[&_[data-pr-sortable-key]]:items-start pr:[&_[data-pr-sortable-key]]:border pr:[&_[data-pr-sortable-key]]:border-[var(--pr-color-border)] pr:[&_[data-pr-sortable-key]]:p-[var(--pr-space-2)]',
  'pr:[&_[data-pr-sortable-key]>button]:size-11',
  'pr:[&_[data-pr-sortable-key]>div]:order-last pr:[&_[data-pr-sortable-key]>div]:basis-full pr:[&_[data-pr-sortable-key]>button:nth-of-type(2)]:ms-auto',
  'pr:@md:[&_[data-pr-sortable-key]]:flex-nowrap pr:@md:[&_[data-pr-sortable-key]>div]:order-none pr:@md:[&_[data-pr-sortable-key]>div]:basis-auto pr:@md:[&_[data-pr-sortable-key]>button:nth-of-type(2)]:ms-0',
].join(' ')
</script>

<template>
  <div ref="rootRef" class="pr-file-upload pr:grid pr:content-start pr:gap-[var(--pr-space-2)] pr:text-[color:var(--pr-color-text)]">
    <PrLabel v-if="label" :id="labelId" :for="fieldId" :required="required" :disabled="disabled" :size="size">{{ label }}</PrLabel>
    <!-- `aria-required` is not allowed on a button: the word is in the description of the drop zone. -->
    <span v-if="required" :id="requiredId" hidden>{{ messages.fileUpload.required }}</span>
    <!-- Outside the dropzone (a role="button" cannot hold another control) and out of the tab
         order: the dropzone is the keyboard target, this input only opens the picker and posts.
         Hidden from screen readers too, which otherwise met a second button with the same name.
         The scroll margin keeps the label in view when the browser refuses the empty field. -->
    <input
      :id="fieldId"
      ref="inputRef"
      type="file"
      class="pr:sr-only pr:scroll-mt-14"
      tabindex="-1"
      aria-hidden="true"
      :multiple="multiple"
      :accept="accept"
      :disabled="disabled"
      :required="required"
      :name="name"
      @change="onInputChange"
    >
    <div
      ref="dropzoneRef"
      class="pr-file-upload__dropzone pr:flex pr:focus-visible:outline-2 pr:focus-visible:outline-offset-2 pr:focus-visible:outline-[var(--pr-color-focus)] pr:flex-col pr:items-center pr:justify-center pr:gap-[var(--pr-space-3)] pr:rounded-[var(--pr-radius-lg)] pr:border-2 pr:border-dashed pr:px-[var(--pr-space-6)] pr:py-[var(--pr-space-8)] pr:text-center pr:transition-colors pr:duration-[var(--pr-duration-fast)] pr:ease-[var(--pr-ease-standard)]"
      :class="{
        'pr:border-[var(--pr-color-primary)] pr:bg-[var(--pr-color-surface-subtle)]': isDraggingOver,
        'pr:bg-[var(--pr-color-surface)]': !isDraggingOver,
        'pr:cursor-not-allowed pr:opacity-60': disabled,
        'pr:border-[var(--pr-color-danger)]': Boolean(errorText) && !isDraggingOver,
        'pr:border-[var(--pr-color-border-strong)]': !errorText && !isDraggingOver,
        'pr:cursor-pointer pr:hover:border-[var(--pr-color-primary)] pr:hover:bg-[var(--pr-color-surface-subtle)]': !disabled,
      }"
      :aria-disabled="disabled"
      :aria-invalid="errorText ? 'true' : undefined"
      :aria-labelledby="labelledBy"
      :aria-describedby="describedBy"
      tabindex="0"
      role="button"
      @click="openFilePicker"
      @keydown.enter.prevent="openFilePicker"
      @keydown.space.prevent="openFilePicker"
      @dragenter="onDragEnter"
      @dragover="onDragOver"
      @dragleave="onDragLeave"
      @drop="onDrop"
    >
      <FileUp
        class="pr:text-[color:var(--pr-color-text-muted)]"
        :size="32"
        aria-hidden="true"
      />
      <div>
        <p :id="instructionsId" class="pr:m-0 pr:font-semibold pr:text-[color:var(--pr-color-text)]" :class="fieldLabelSizeClass[size]">
          {{ messages.fileUpload.drop }} <span class="pr:text-[color:var(--pr-color-primary)]">{{ messages.fileUpload.choose }}</span>
        </p>
        <p v-if="accept || maxSize" :id="constraintsId" class="pr:m-0 pr:mt-[var(--pr-space-1)] pr:text-[length:var(--pr-font-size-xs)] pr:text-[color:var(--pr-color-text-muted)]">
          <!-- One text node: axe takes a short line in capitals alone (« PDF, DOCX ») for an icon
               font's ligature, leaves it out of the visible text, then finds the name longer than it. -->
          {{ constraintsText }}
        </p>
      </div>
    </div>
    <PrSortableList
      v-if="hasFiles && sortable"
      :class="sortableClass"
      :model-value="currentFiles"
      :item-key="fileKey"
      :item-label="fileName"
      :aria-label="messages.fileUpload.fileList(label)"
      :disabled="disabled"
      @update:model-value="onReorder"
    >
      <template #default="{ item: file, index }">
        <div class="pr-file-upload__item pr:grid pr:grid-cols-[minmax(0,1fr)] pr:gap-[var(--pr-space-3)]">
          <div class="pr-file-upload__row pr:flex pr:items-center pr:gap-[var(--pr-space-3)]">
            <FileUploadEntry
              :file="file"
              :size="formatSize(file.size)"
              :state="stateFor(file)"
              :uploading="Boolean(upload)"
              :preview="previews"
              :preview-url="previewUrls.get(file)"
              large
              :name-id="nameIdOf(file)"
              @retry="startUpload(file)"
              @remove="removeFile(index)"
              @preview-error="onPreviewError(file)"
            />
          </div>
          <div v-if="$slots.file" class="pr-file-upload__fields pr:grid pr:grid-cols-[minmax(0,1fr)] pr:gap-[var(--pr-space-3)]" role="group" :aria-labelledby="nameIdOf(file)">
            <slot name="file" :file="file" :index="index" :file-key="fileKey(file)" :name-id="nameIdOf(file)" />
          </div>
        </div>
      </template>
    </PrSortableList>
    <ul v-else-if="hasFiles" class="pr-file-upload__list pr:m-0 pr:grid pr:gap-[var(--pr-space-2)] pr:p-0 pr:list-none">
      <li
        v-for="(file, index) in currentFiles"
        :key="fileKey(file)"
        class="pr-file-upload__item pr:gap-[var(--pr-space-3)] pr:rounded-[var(--pr-radius-md)] pr:border pr:border-[var(--pr-color-border)] pr:bg-[var(--pr-color-surface)] pr:px-[var(--pr-space-3)] pr:py-[var(--pr-space-2)]"
        :class="$slots.file ? 'pr:grid pr:grid-cols-[minmax(0,1fr)]' : 'pr:flex pr:items-center'"
      >
        <template v-if="$slots.file">
          <div class="pr-file-upload__row pr:flex pr:items-center pr:gap-[var(--pr-space-3)]">
            <FileUploadEntry
              :file="file"
              :size="formatSize(file.size)"
              :state="stateFor(file)"
              :uploading="Boolean(upload)"
              :preview="previews"
              :preview-url="previewUrls.get(file)"
              large
              :name-id="nameIdOf(file)"
              @retry="startUpload(file)"
              @remove="removeFile(index)"
              @preview-error="onPreviewError(file)"
            />
          </div>
          <div class="pr-file-upload__fields pr:grid pr:grid-cols-[minmax(0,1fr)] pr:gap-[var(--pr-space-3)]" role="group" :aria-labelledby="nameIdOf(file)">
            <slot name="file" :file="file" :index="index" :file-key="fileKey(file)" :name-id="nameIdOf(file)" />
          </div>
        </template>
        <FileUploadEntry
          v-else
          :file="file"
          :size="formatSize(file.size)"
          :state="stateFor(file)"
          :uploading="Boolean(upload)"
          :preview="previews"
          :preview-url="previewUrls.get(file)"
          :large="isGallery()"
          @retry="startUpload(file)"
          @remove="removeFile(index)"
          @preview-error="onPreviewError(file)"
        />
      </li>
    </ul>
    <ul v-if="rejectedFiles.length && !hideRejected" class="pr-file-upload__rejected pr:m-0 pr:grid pr:list-none pr:gap-[var(--pr-space-1)] pr:p-0">
      <li
        v-for="({ file, reason }, index) in rejectedFiles"
        :key="`${file.name}-${index}`"
        class="pr:flex pr:items-center pr:gap-[var(--pr-space-1)] pr:text-[length:var(--pr-font-size-sm)] pr:leading-[var(--pr-line-height-normal)] pr:text-[color:var(--pr-color-danger)]"
      >
        <CircleX class="pr:shrink-0" :size="14" aria-hidden="true" />
        {{ messages.fileUpload.rejected(file.name, reason) }}
      </li>
    </ul>
    <p class="pr:sr-only" role="status">{{ liveMessage }}</p>
    <p v-if="hint" :id="hintId" class="pr-field-message pr:m-0 pr:text-[length:var(--pr-font-size-sm)] pr:leading-[var(--pr-line-height-normal)] pr:text-[color:var(--pr-color-text-muted)]">{{ hint }}</p>
    <p v-if="errorText" :id="errorId" class="pr-field-message pr-field-message--error pr:m-0 pr:text-[length:var(--pr-font-size-sm)] pr:leading-[var(--pr-line-height-normal)] pr:text-[color:var(--pr-color-danger)]">{{ errorText }}</p>
  </div>
</template>
