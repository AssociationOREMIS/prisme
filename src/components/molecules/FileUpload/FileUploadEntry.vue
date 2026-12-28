<script setup lang="ts">
// One file of PrFileUpload's list: its thumbnail or type icon, name, size, upload state and
// buttons. Not exported: rendered as a fragment, so the list item keeps the markup it always had.
import { CircleCheck, CircleX, RotateCw, X } from '@lucide/vue'
import { computed, nextTick, ref, watch } from 'vue'
import { PrProgress } from '../../atoms/Progress'
import { usePrMessages } from '../../../i18n/context'
import type { PrFileUploadFileState } from './PrFileUpload.vue'
import { fileKindIcon } from './fileKind'

const props = defineProps<{
  file: File
  /** The size, already formatted ("1,0 Ko"). */
  size: string
  state: PrFileUploadFileState
  /** An `upload` function is given: the state, progress and retry button are shown. */
  uploading: boolean
  /** Shows a thumbnail box before the name (the image, or an icon of the file's type). */
  preview: boolean
  previewUrl?: string
  /** 44px buttons (WCAG 2.5.5), in the gallery layout. Elsewhere, on touch screens only. */
  large: boolean
  /** Id of the name, which names the group of the app's fields for this file. */
  nameId?: string
}>()

const emit = defineEmits<{
  'retry': []
  'remove': []
  'preview-error': []
}>()

const messages = usePrMessages()
const kindIcon = computed(() => fileKindIcon(props.file))
// The thumbnail is decorative (alt=""): the file's name is written right next to it, and what the
// image shows is not known yet (it is what the app's alternative text field is for). An alt
// repeating the name would be read twice, an alt that guesses would be wrong (RGAA 1.2, 1.3).
// The name's box starts from no width: a long name, kept on one line, widened the whole field and
// pushed the remove button off a phone screen.
// The name's focus outline is tight and the size, just below, leaves it 2 px: it covered the size; the inline padding
// (taken back by the margin) keeps it off the first letter.
// No comment in the template: it would add a node to the list item in development.
const buttonSize = computed(() => (props.large ? 'pr:size-11' : 'pr:size-6 pr:pointer-coarse:size-11'))

const retryButton = ref<HTMLButtonElement | null>(null)
const nameElement = ref<HTMLElement | null>(null)
// « Réessayer » stays in place, unavailable, during the new attempt: removed, it dropped the focus on
// <body>. After a success, the focus goes to the file's name rather than to the remove button, where a
// second press of Enter would take the file away. Without a scroll: the person may have gone on to the
// rest of the form, the button keeping the focus of a mouse click.
const retried = ref(false)
const isRetrying = computed(() => retried.value && props.state.status === 'uploading')

function retry() {
  if (isRetrying.value) return
  retried.value = true
  emit('retry')
}

watch(() => props.state.status, (status) => {
  if (status === 'uploading' || status === 'error') return
  if (retryButton.value?.matches(':focus')) void nextTick(() => nameElement.value?.focus({ preventScroll: true }))
})
</script>

<template>
  <span
    v-if="preview"
    class="pr-file-upload__preview pr:inline-grid pr:size-16 pr:shrink-0 pr:place-items-center pr:overflow-hidden pr:rounded-[var(--pr-radius-md)] pr:border pr:border-[var(--pr-color-border)] pr:bg-[var(--pr-color-surface-subtle)] pr:text-[color:var(--pr-color-text-muted)]"
  >
    <img
      v-if="previewUrl"
      :src="previewUrl"
      alt=""
      class="pr-file-upload__thumbnail pr:block pr:size-full pr:object-cover"
      @error="emit('preview-error')"
    >
    <component :is="kindIcon" v-else class="pr-file-upload__type-icon" :size="28" aria-hidden="true" />
  </span>
  <div class="pr:w-0 pr:min-w-0 pr:grow">
    <p :id="nameId" ref="nameElement" :tabindex="retried ? -1 : undefined" class="pr:m-0 pr:-mx-[var(--pr-space-1)] pr:truncate pr:rounded-[var(--pr-radius-sm)] pr:px-[var(--pr-space-1)] pr:text-[length:var(--pr-font-size-sm)] pr:font-semibold pr:leading-[var(--pr-line-height-tight)] pr:text-[color:var(--pr-color-text)] pr:focus-visible:outline-2 pr:focus-visible:outline-offset-0 pr:focus-visible:outline-[var(--pr-color-focus)]">
      {{ file.name }}
    </p>
    <p class="pr:m-0 pr:mt-[0.125rem] pr:text-[length:var(--pr-font-size-xs)] pr:leading-[var(--pr-line-height-tight)] pr:text-[color:var(--pr-color-text-muted)]">
      {{ size }}
    </p>
    <PrProgress
      v-if="uploading && state.status === 'uploading'"
      :aria-label="messages.fileUpload.uploading(file.name)"
      class="pr-file-upload__progress pr:mt-[var(--pr-space-1)]"
      :model-value="state.progress"
    />
    <p v-else-if="uploading && state.status === 'error'" class="pr-file-upload__item-error pr:m-0 pr:mt-[var(--pr-space-1)] pr:flex pr:items-center pr:gap-[var(--pr-space-1)] pr:text-[length:var(--pr-font-size-xs)] pr:text-[color:var(--pr-color-danger)]">
      <CircleX :size="12" aria-hidden="true" />
      {{ state.error }}
    </p>
  </div>
  <template v-if="uploading && state.status === 'success'">
    <CircleCheck
      class="pr:shrink-0 pr:text-[color:var(--pr-color-success)]"
      :size="16"
      aria-hidden="true"
    />
    <span class="pr:sr-only">{{ messages.fileUpload.uploaded }}</span>
  </template>
  <button
    v-if="uploading && (state.status === 'error' || isRetrying)"
    ref="retryButton"
    type="button"
    :class="buttonSize"
    class="pr:inline-grid pr:shrink-0 pr:place-items-center pr:rounded-[var(--pr-radius-sm)] pr:text-[color:var(--pr-color-text-muted)] pr:transition-colors pr:duration-[var(--pr-duration-fast)] pr:hover:text-[color:var(--pr-color-text)] pr:focus-visible:outline-2 pr:focus-visible:outline-offset-2 pr:focus-visible:outline-[var(--pr-color-focus)] pr:aria-disabled:pointer-events-none pr:aria-disabled:opacity-[0.58]"
    :aria-label="messages.fileUpload.retry(file.name)"
    :aria-disabled="isRetrying ? 'true' : undefined"
    @click="retry"
  >
    <RotateCw :size="16" aria-hidden="true" />
  </button>
  <button
    type="button"
    :class="buttonSize"
    class="pr-file-upload__remove pr:inline-grid pr:shrink-0 pr:place-items-center pr:rounded-[var(--pr-radius-sm)] pr:text-[color:var(--pr-color-text-muted)] pr:transition-colors pr:duration-[var(--pr-duration-fast)] pr:hover:text-[color:var(--pr-color-text)] pr:focus-visible:outline-2 pr:focus-visible:outline-offset-2 pr:focus-visible:outline-[var(--pr-color-focus)]"
    :aria-label="messages.fileUpload.remove(file.name)"
    @click="emit('remove')"
  >
    <X :size="16" aria-hidden="true" />
  </button>
</template>
