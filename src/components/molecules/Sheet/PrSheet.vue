<script setup lang="ts">
import { computed } from 'vue'
import { X } from '@lucide/vue'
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

export interface PrSheetProps {
  open?: boolean
  defaultOpen?: boolean
  side?: 'left' | 'right' | 'top' | 'bottom'
  title?: string
  /** Accessible name when there is no visible `title`: screen readers announce the dialog by it. */
  ariaLabel?: string
  description?: string
  closeLabel?: string
  /**
   * Width of a side sheet: `sm` 20rem, `md` 26rem (default), `lg` 36rem for a form with a rich text editor,
   * `xl` 48rem. Height of a top or bottom one: 20, 28 (default), 36 or 48rem. Always within the screen.
   */
  size?: 'sm' | 'md' | 'lg' | 'xl'
}

// Attributes and listeners (`class`, `@interact-outside`, `@close-auto-focus`...) go to the sheet itself,
// as in PrDialog: the root is reka-ui's DialogRoot, which renders no element of its own.
defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<PrSheetProps>(), {
  open: undefined,
  defaultOpen: false,
  side: 'right',
  title: undefined,
  ariaLabel: undefined,
  description: undefined,
  closeLabel: undefined,
  size: 'md',
})

const messages = usePrMessages()

if (!props.title && !props.ariaLabel) {
  console.warn('[prisme] PrSheet: without `title`, give it an `aria-label`, its name for screen readers.')
}

const emit = defineEmits<{
  'update:open': [value: boolean]
}>()

const sheetSideClass = computed(() => ({
  right: 'pr:right-0 pr:top-0 pr:bottom-0 pr:data-[state=open]:animate-[pr-sheet-in-right_500ms_var(--pr-ease-standard)] pr:data-[state=closed]:animate-[pr-sheet-out-right_300ms_var(--pr-ease-standard)]',
  left: 'pr:left-0 pr:top-0 pr:bottom-0 pr:data-[state=open]:animate-[pr-sheet-in-left_500ms_var(--pr-ease-standard)] pr:data-[state=closed]:animate-[pr-sheet-out-left_300ms_var(--pr-ease-standard)]',
  top: 'pr:left-0 pr:right-0 pr:top-0 pr:data-[state=open]:animate-[pr-sheet-in-top_500ms_var(--pr-ease-standard)] pr:data-[state=closed]:animate-[pr-sheet-out-top_300ms_var(--pr-ease-standard)]',
  bottom: 'pr:left-0 pr:right-0 pr:bottom-0 pr:data-[state=open]:animate-[pr-sheet-in-bottom_500ms_var(--pr-ease-standard)] pr:data-[state=closed]:animate-[pr-sheet-out-bottom_300ms_var(--pr-ease-standard)]',
})[props.side])

// Literal classes, so that Tailwind finds them when it scans the component. A side sheet sets its width,
// a top or bottom one its height (28rem by default, as before).
const sheetSizeClass = computed(() => {
  const vertical = props.side === 'top' || props.side === 'bottom'

  return vertical
    ? {
        sm: 'pr:max-h-[min(20rem,100vh)] pr:supports-[height:100dvh]:max-h-[min(20rem,100dvh)]',
        md: 'pr:max-h-[min(28rem,100vh)] pr:supports-[height:100dvh]:max-h-[min(28rem,100dvh)]',
        lg: 'pr:max-h-[min(36rem,100vh)] pr:supports-[height:100dvh]:max-h-[min(36rem,100dvh)]',
        xl: 'pr:max-h-[min(48rem,100vh)] pr:supports-[height:100dvh]:max-h-[min(48rem,100dvh)]',
      }[props.size]
    : {
        sm: 'pr:w-[min(20rem,100vw)]',
        md: 'pr:w-[min(26rem,100vw)]',
        lg: 'pr:w-[min(36rem,100vw)]',
        xl: 'pr:w-[min(48rem,100vw)]',
      }[props.size]
})
</script>

<template>
  <DialogRoot :open="open" :default-open="defaultOpen" @update:open="emit('update:open', $event)">
    <DialogTrigger as-child>
      <slot name="trigger" />
    </DialogTrigger>
    <DialogPortal>
      <DialogOverlay class="pr-sheet__overlay pr:fixed pr:inset-0 pr:z-[var(--pr-z-sheet-overlay)] pr:bg-[var(--pr-color-overlay)] pr:data-[state=open]:animate-[pr-fade-in_150ms_var(--pr-ease-standard)] pr:data-[state=closed]:animate-[pr-fade-out_150ms_var(--pr-ease-standard)]" />
      <!-- Explicit rows: without them a sheet as tall as the screen shared its height between the
           header and the body, leaving a gap under the title. The body takes the rest and scrolls.
           100dvh where supported (100vh otherwise): on a phone, 100vh runs under the address bar. -->
      <!-- Without a description, no aria-describedby pointing to a missing element (reka-ui warned in the console). -->
      <DialogContent
        class="pr-sheet pr:fixed pr:z-[var(--pr-z-sheet)] pr:grid pr:max-h-screen pr:supports-[height:100dvh]:max-h-dvh pr:max-w-screen pr:overflow-hidden pr:border pr:border-[var(--pr-color-border)] pr:bg-[var(--pr-color-surface)] pr:text-[color:var(--pr-color-text)] pr:shadow-[var(--pr-shadow-md)]"
        :class="[sheetSideClass, sheetSizeClass, $slots.footer ? 'pr:grid-rows-[auto_minmax(0,1fr)_auto]' : 'pr:grid-rows-[auto_minmax(0,1fr)]']"
        v-bind="{ ...(description ? {} : { 'aria-describedby': undefined }), ...$attrs }"
      >
        <div class="pr-sheet__header pr:flex pr:items-start pr:justify-between pr:gap-[var(--pr-space-4)] pr:border-b pr:border-[var(--pr-color-border)] pr:p-[var(--pr-space-5)]">
          <!-- min-w-0: a long title wraps instead of pushing the close button out. -->
          <div class="pr:min-w-0 pr:[overflow-wrap:anywhere]">
            <DialogTitle v-if="title" class="pr-sheet__title pr:font-[family-name:var(--pr-font-heading)] pr:m-0 pr:text-[length:var(--pr-font-size-xl)] pr:font-[750] pr:leading-[var(--pr-line-height-tight)]">{{ title }}</DialogTitle>
            <DialogTitle v-else-if="ariaLabel" class="pr:sr-only">{{ ariaLabel }}</DialogTitle>
            <DialogDescription v-if="description" class="pr-sheet__description pr:mt-[var(--pr-space-2)] pr:mb-0 pr:text-[length:var(--pr-font-size-sm)] pr:leading-[var(--pr-line-height-normal)] pr:text-[color:var(--pr-color-text-muted)]">
              {{ description }}
            </DialogDescription>
          </div>
          <DialogClose class="pr-sheet__close pr:relative pr:pointer-coarse:after:absolute pr:pointer-coarse:after:-inset-1.5 pr:pointer-coarse:after:content-[''] pr:inline-grid pr:size-8 pr:shrink-0 pr:cursor-pointer pr:place-items-center pr:rounded-[var(--pr-radius-md)] pr:border-0 pr:bg-transparent pr:text-[color:var(--pr-color-text-muted)] pr:hover:bg-[var(--pr-color-surface-subtle)] pr:hover:text-[color:var(--pr-color-text)] pr:focus-visible:outline-2 pr:focus-visible:outline-offset-2 pr:focus-visible:outline-[var(--pr-color-focus)]" :aria-label="closeLabel ?? messages.common.close">
            <X :size="18" aria-hidden="true" />
          </DialogClose>
        </div>
        <div class="pr-sheet__body pr:min-h-0 pr:overflow-y-auto pr:p-[var(--pr-space-5)]">
          <slot />
        </div>
        <div v-if="$slots.footer" class="pr-sheet__footer pr:flex pr:flex-wrap pr:justify-end pr:gap-[var(--pr-space-3)] pr:border-t pr:border-[var(--pr-color-border)] pr:p-[var(--pr-space-5)]">
          <slot name="footer" />
        </div>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>
</template>
