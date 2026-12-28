<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import {
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogOverlay,
  AlertDialogPortal,
  AlertDialogRoot,
  AlertDialogTitle,
  AlertDialogTrigger,
} from 'reka-ui'
import { PrButton } from '../../atoms/Button'
import { usePrMessages } from '../../../i18n/context'

export interface PrAlertDialogProps {
  open?: boolean
  defaultOpen?: boolean
  title?: string
  description?: string
  confirmText?: string
  cancelText?: string
  variant?: 'primary' | 'danger'
  /**
   * `@confirm` handler. When it returns a promise (a request), the dialog stays open with the
   * confirm button loading, closes once it resolves, and stays open if it fails (the app shows
   * its error). Otherwise it closes at once.
   */
  onConfirm?: () => unknown
}

// Attributes and listeners (`class`, `@escape-key-down`...) go to the dialog itself, as in PrDialog:
// the root is reka-ui's AlertDialogRoot, which renders no element of its own.
defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<PrAlertDialogProps>(), {
  open: undefined,
  defaultOpen: false,
  title: undefined,
  description: undefined,
  confirmText: undefined,
  cancelText: undefined,
  variant: 'primary',
  onConfirm: undefined,
})

const messages = usePrMessages()

const emit = defineEmits<{
  'update:open': [value: boolean]
  cancel: []
}>()

// Open state kept here too: the dialog closes itself once an async confirm resolves.
const localOpen = ref(props.open ?? props.defaultOpen)
watch(() => props.open, (value) => {
  if (value !== undefined) localOpen.value = value
})
const isOpen = computed(() => props.open ?? localOpen.value)

function setOpen(value: boolean) {
  if (!value && pending.value) return
  localOpen.value = value
  emit('update:open', value)
}

const pending = ref(false)

async function confirm() {
  const result = props.onConfirm?.()
  if (!(result instanceof Promise)) {
    setOpen(false)
    return
  }
  pending.value = true
  try {
    await result
    pending.value = false
    setOpen(false)
  }
  catch {
    // Stays open: the app shows what went wrong (a toast, an error in the dialog).
    pending.value = false
  }
}
</script>

<template>
  <AlertDialogRoot :open="isOpen" @update:open="setOpen">
    <AlertDialogTrigger as-child>
      <slot name="trigger" />
    </AlertDialogTrigger>
    <AlertDialogPortal>
      <AlertDialogOverlay class="pr-alert-dialog__overlay pr:fixed pr:inset-0 pr:z-[var(--pr-z-alert-dialog-overlay)] pr:bg-[var(--pr-color-overlay)] pr:data-[state=open]:animate-[pr-fade-in_150ms_var(--pr-ease-standard)] pr:data-[state=closed]:animate-[pr-fade-out_150ms_var(--pr-ease-standard)]" />
      <!-- dvh where supported: 100vh is the tallest viewport of mobile browsers, so the bottom of a long dialog went under their toolbar. -->
      <!-- Without a description, no aria-describedby pointing to a missing element (reka-ui warned in the console). -->
      <!-- minmax(0,1fr) and break-word: a word too long for the dialog in a large text breaks, instead of pushing the buttons past the edge. -->
      <AlertDialogContent class="pr-alert-dialog pr:fixed pr:left-1/2 pr:top-1/2 pr:z-[var(--pr-z-alert-dialog)] pr:grid pr:grid-cols-[minmax(0,1fr)] pr:[overflow-wrap:break-word] pr:max-h-[calc(100vh-var(--pr-space-8))] pr:supports-[height:100dvh]:max-h-[calc(100dvh-var(--pr-space-8))] pr:w-[min(28rem,calc(100vw-var(--pr-space-6)))] pr:-translate-x-1/2 pr:-translate-y-1/2 pr:overflow-y-auto pr:rounded-[var(--pr-radius-lg)] pr:border pr:border-[var(--pr-color-border)] pr:bg-[var(--pr-color-surface)] pr:text-[color:var(--pr-color-text)] pr:shadow-[var(--pr-shadow-md)] pr:focus-visible:outline-2 pr:focus-visible:outline-offset-2 pr:focus-visible:outline-[var(--pr-color-focus)] pr:data-[state=open]:animate-[pr-dialog-in_200ms_var(--pr-ease-standard)] pr:data-[state=closed]:animate-[pr-dialog-out_200ms_var(--pr-ease-standard)]" v-bind="{ ...(description ? {} : { 'aria-describedby': undefined }), ...$attrs }">
        <div class="pr-alert-dialog__header pr:grid pr:grid-cols-[minmax(0,1fr)] pr:gap-[var(--pr-space-2)] pr:p-[var(--pr-space-5)] pr:pb-[var(--pr-space-3)]">
          <AlertDialogTitle class="pr-alert-dialog__title pr:font-[family-name:var(--pr-font-heading)] pr:m-0 pr:text-[length:var(--pr-font-size-xl)] pr:font-[750] pr:leading-[var(--pr-line-height-tight)]">{{ title ?? messages.alertDialog.title }}</AlertDialogTitle>
          <AlertDialogDescription v-if="description" class="pr-alert-dialog__description pr:m-0 pr:text-[length:var(--pr-font-size-sm)] pr:leading-[var(--pr-line-height-normal)] pr:text-[color:var(--pr-color-text-muted)]">
            {{ description }}
          </AlertDialogDescription>
        </div>
        <div v-if="$slots.default" class="pr-alert-dialog__body pr:p-[var(--pr-space-5)] pr:pt-0 pr:text-[length:var(--pr-font-size-sm)] pr:leading-[var(--pr-line-height-normal)] pr:text-[color:var(--pr-color-text)]">
          <slot />
        </div>
        <div class="pr-alert-dialog__footer pr:flex pr:flex-wrap pr:justify-end pr:gap-[var(--pr-space-3)] pr:border-t pr:border-[var(--pr-color-border)] pr:p-[var(--pr-space-5)]">
          <AlertDialogCancel as-child @click="emit('cancel')">
            <PrButton variant="secondary" :disabled="pending">{{ cancelText ?? messages.alertDialog.cancel }}</PrButton>
          </AlertDialogCancel>
          <!-- Not reka's AlertDialogAction, which closes on click: an async confirm keeps the dialog open. -->
          <PrButton :variant="variant === 'danger' ? 'danger' : 'primary'" :loading="pending" @click="confirm">
            {{ confirmText ?? messages.alertDialog.confirm }}
          </PrButton>
        </div>
      </AlertDialogContent>
    </AlertDialogPortal>
  </AlertDialogRoot>
</template>
