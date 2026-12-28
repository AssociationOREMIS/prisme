<script setup lang="ts">
import { X } from '@lucide/vue'
import { computed, mergeProps, useAttrs, watch } from 'vue'
import {
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogOverlay,
  DialogPortal,
  DialogRoot,
  DialogTitle,
  DialogTrigger,
} from 'reka-ui'
import { usePrMessages } from '../../../i18n/context'
import { useEditedFields } from './editedFields'
import { focusField } from './initialFocus'

export interface PrDialogProps {
  open?: boolean
  defaultOpen?: boolean
  title?: string
  /** Accessible name when there is no visible `title`: screen readers announce the dialog by it. */
  ariaLabel?: string
  description?: string
  closeLabel?: string
  /**
   * Width: `sm` 24rem, `md` 34rem (default), `lg` 48rem for a form with a sample or a table, `xl` 64rem
   * for an image or a preview. Always within the screen. `full` takes the whole screen of a phone, upright
   * or sideways (no margin, no rounded corners), and nearly all of a wider one (a `--pr-space-4` margin), with a fixed
   * height: a document or an image to look at closely (`PrImageViewer`). The body still scrolls.
   */
  size?: 'sm' | 'md' | 'lg' | 'xl' | 'full'
}

// Attributes and listeners (`class`, `@keydown`, `@close-auto-focus`...) go to the dialog itself:
// the root is reka-ui's DialogRoot, which renders no element of its own.
defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<PrDialogProps>(), {
  open: undefined,
  defaultOpen: false,
  title: undefined,
  ariaLabel: undefined,
  description: undefined,
  closeLabel: undefined,
  size: 'md',
})

// Literal classes, so that Tailwind finds them when it scans the component.
// dvh where supported: 100vh is the tallest viewport of mobile browsers, so the bottom of a long dialog went under their toolbar.
const boxedClass = 'pr:max-h-[calc(100vh-var(--pr-space-8))] pr:supports-[height:100dvh]:max-h-[calc(100dvh-var(--pr-space-8))] pr:rounded-[var(--pr-radius-lg)] pr:border'
const dialogSizeClass = computed(() => ({
  sm: `pr:w-[min(24rem,calc(100vw-var(--pr-space-6)))] ${boxedClass}`,
  md: `pr:w-[min(34rem,calc(100vw-var(--pr-space-6)))] ${boxedClass}`,
  lg: `pr:w-[min(48rem,calc(100vw-var(--pr-space-6)))] ${boxedClass}`,
  xl: `pr:w-[min(64rem,calc(100vw-var(--pr-space-6)))] ${boxedClass}`,
  // `w-full` rather than 100vw: a fixed element is sized on the viewport without its scrollbar.
  // Its margin needs height too: on a phone held sideways, wider than 640 px, it was lost to the document.
  full: 'pr-dialog--full pr:w-full pr:h-screen pr:supports-[height:100dvh]:h-[100dvh] pr:rounded-none pr:border-0 pr:[@media(min-width:640px)_and_(min-height:501px)]:w-[calc(100%-2*var(--pr-space-4))] pr:[@media(min-width:640px)_and_(min-height:501px)]:h-[calc(100vh-2*var(--pr-space-4))] pr:[@media(min-width:640px)_and_(min-height:501px)]:supports-[height:100dvh]:h-[calc(100dvh-2*var(--pr-space-4))] pr:[@media(min-width:640px)_and_(min-height:501px)]:rounded-[var(--pr-radius-lg)] pr:[@media(min-width:640px)_and_(min-height:501px)]:border',
})[props.size])

// The body takes the room left and scrolls, the header and the footer stay in place. When a large text
// leaves it less than 8rem, the whole dialog scrolls instead: the body had no height left, and the buttons
// were cut off. `basis-content` with a height: as tall as the content, and never squeezed below that height
// or the content's own, whichever is smaller, so a short dialog stays short.
const isFull = computed(() => props.size === 'full')
const bodyRowClass = 'pr:grid pr:h-[8rem] pr:flex-[1_1_content] pr:grid-cols-[minmax(0,1fr)] pr:grid-rows-[minmax(0,1fr)]'

const messages = usePrMessages()

if (!props.title && !props.ariaLabel) {
  console.warn('[prisme] PrDialog: without `title`, give it an `aria-label`, its name for screen readers.')
}

const emit = defineEmits<{
  'update:open': [value: boolean]
}>()

// A click or a tap beside the dialog no longer closes it once the person changed a field: what they
// wrote was lost. The cross and Escape still close it, and so does a click beside an untouched dialog.
const attrs = useAttrs()
const editedFields = useEditedFields()

function onOpenChange(open: boolean) {
  if (open) editedFields.reset()
  emit('update:open', open)
}
// Not on a mere request to close: the app may refuse it, and the text is then still there.
watch(() => props.open, editedFields.reset)

function contentAttrs() {
  // Merged after the app's own `@open-auto-focus`, which decides when it prevents the event.
  const withFocus = mergeProps(attrs, { onOpenAutoFocus: focusField })
  // An app that listens to `@interact-outside` decides by itself.
  if (attrs.onInteractOutside) return withFocus
  return mergeProps(withFocus, editedFields.listeners, {
    onInteractOutside: (event: Event) => {
      if (editedFields.isEdited()) event.preventDefault()
    },
  })
}
</script>

<template>
  <DialogRoot :open="open" :default-open="defaultOpen" @update:open="onOpenChange">
    <DialogTrigger as-child>
      <slot name="trigger" />
    </DialogTrigger>
    <DialogPortal>
      <DialogOverlay class="pr-dialog__overlay pr:fixed pr:inset-0 pr:z-[var(--pr-z-dialog-overlay)] pr:bg-[var(--pr-color-overlay)] pr:data-[state=open]:animate-[pr-fade-in_150ms_var(--pr-ease-standard)] pr:data-[state=closed]:animate-[pr-fade-out_150ms_var(--pr-ease-standard)]" />
      <!-- Without a description, no aria-describedby pointing to a missing element (reka-ui warned in the console). -->
      <!-- `full`: explicit rows, as in PrSheet. With implicit ones the body row grew with its content, the max-height cut the
           dialog off and the body never scrolled (a long form lost its submit button). The body takes the rest and scrolls. -->
      <DialogContent
        class="pr-dialog pr:fixed pr:left-1/2 pr:top-1/2 pr:z-[var(--pr-z-dialog)] pr:-translate-x-1/2 pr:-translate-y-1/2 pr:border-[var(--pr-color-border)] pr:bg-[var(--pr-color-surface)] pr:text-[color:var(--pr-color-text)] pr:shadow-[var(--pr-shadow-md)] pr:data-[state=open]:animate-[pr-dialog-in_200ms_var(--pr-ease-standard)] pr:data-[state=closed]:animate-[pr-dialog-out_200ms_var(--pr-ease-standard)]"
        :class="[dialogSizeClass, isFull ? ['pr:grid pr:overflow-hidden', $slots.footer ? 'pr:grid-rows-[auto_minmax(0,1fr)_auto]' : 'pr:grid-rows-[auto_minmax(0,1fr)]'] : 'pr:flex pr:flex-col pr:overflow-y-auto']"
        v-bind="{ ...(description ? {} : { 'aria-describedby': undefined }), ...contentAttrs() }"
      >
        <div class="pr-dialog__header pr:flex pr:items-start pr:justify-between pr:gap-[var(--pr-space-4)] pr:border-b pr:border-[var(--pr-color-border)] pr:p-[var(--pr-space-5)]" :class="isFull && 'pr:[@media(max-height:500px)]:py-[var(--pr-space-2)]'">
          <!-- min-w-0: a long title wraps instead of pushing the close button out. -->
          <div class="pr:min-w-0 pr:[overflow-wrap:anywhere]">
            <DialogTitle v-if="title" class="pr-dialog__title pr:font-[family-name:var(--pr-font-heading)] pr:m-0 pr:text-[length:var(--pr-font-size-xl)] pr:font-[750] pr:leading-[var(--pr-line-height-tight)]">{{ title }}</DialogTitle>
            <DialogTitle v-else-if="ariaLabel" class="pr:sr-only">{{ ariaLabel }}</DialogTitle>
            <DialogDescription v-if="description" class="pr-dialog__description pr:mt-[var(--pr-space-2)] pr:mb-0 pr:text-[length:var(--pr-font-size-sm)] pr:leading-[var(--pr-line-height-normal)] pr:text-[color:var(--pr-color-text-muted)]">
              {{ description }}
            </DialogDescription>
          </div>
          <!-- On a touch screen, an invisible 44 px target around the 32 px button. -->
          <DialogClose class="pr-dialog__close pr:relative pr:pointer-coarse:after:absolute pr:pointer-coarse:after:-inset-1.5 pr:pointer-coarse:after:content-[''] pr:inline-grid pr:size-8 pr:shrink-0 pr:cursor-pointer pr:place-items-center pr:rounded-[var(--pr-radius-md)] pr:border-0 pr:bg-transparent pr:text-[color:var(--pr-color-text-muted)] pr:hover:bg-[var(--pr-color-surface-subtle)] pr:hover:text-[color:var(--pr-color-text)] pr:focus-visible:outline-2 pr:focus-visible:outline-offset-2 pr:focus-visible:outline-[var(--pr-color-focus)]" :aria-label="closeLabel ?? messages.common.close">
            <X :size="18" aria-hidden="true" />
          </DialogClose>
        </div>
        <div :class="isFull ? 'pr:contents' : bodyRowClass">
          <!-- relative: a visually hidden element of the content scrolls with it, not beyond it in the dialog. -->
          <div class="pr-dialog__body pr:relative pr:min-h-0 pr:overflow-y-auto pr:p-[var(--pr-space-5)]" :class="isFull && 'pr:[@media(max-height:500px)]:py-[var(--pr-space-3)]'">
            <slot />
          </div>
        </div>
        <div v-if="$slots.footer" class="pr-dialog__footer pr:flex pr:flex-wrap pr:justify-end pr:gap-[var(--pr-space-3)] pr:border-t pr:border-[var(--pr-color-border)] pr:p-[var(--pr-space-5)]">
          <slot name="footer" />
        </div>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>
</template>
