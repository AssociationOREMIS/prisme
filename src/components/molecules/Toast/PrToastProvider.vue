<script setup lang="ts">
import { onBeforeUnmount, provide, toRef } from 'vue'
import { ToastProvider } from 'reka-ui'
import { prToastDurationKey, prToastProviderKey } from './context'
import PrToastTimerVisibility from './PrToastTimerVisibility.vue'
import PrToastContent from './PrToastContent.vue'
import PrToastViewport from './PrToastViewport.vue'
import { claimToastQueue, dismissToast, releaseToastQueue, toastQueue } from './queue'
import { usePrMessages } from '../../../i18n/context'

export interface PrToastProviderProps {
  /** Milliseconds before a toast without a duration of its own closes (5000). A `danger` toast stays until dismissed. */
  duration?: number
  /** Name for screen readers (the element shows no text of its own). */
  ariaLabel?: string
  swipeDirection?: 'right' | 'left' | 'up' | 'down'
  swipeThreshold?: number
  /**
   * Corner of a wide screen. `top-right` when the bottom right one is in use (the send button of a chat):
   * under the navbar, on a phone too, or at the distance given by `--pr-toast-offset-top`.
   */
  position?: 'bottom-right' | 'top-right'
}

const props = withDefaults(defineProps<PrToastProviderProps>(), {
  duration: 5000,
  ariaLabel: undefined,
  swipeDirection: 'right',
  swipeThreshold: 50,
  position: 'bottom-right',
})

const messages = usePrMessages()

provide(prToastProviderKey, true)
provide(prToastDurationKey, toRef(props, 'duration'))

// Toasts sent with usePrToast() show here, in the first provider of the page. When it goes, the next one takes over.
const owner = Symbol('pr-toast-provider')
const showsQueue = claimToastQueue(owner)
onBeforeUnmount(() => releaseToastQueue(owner))
</script>

<template>
  <ToastProvider
    :duration="duration"
    :label="ariaLabel ?? messages.toast.label"
    :swipe-direction="swipeDirection"
    :swipe-threshold="swipeThreshold"
  >
    <PrToastTimerVisibility />
    <slot />
    <template v-if="showsQueue">
      <PrToastContent
        v-for="toast in toastQueue"
        :key="toast.id"
        :open="toast.open"
        :title="toast.title"
        :description="toast.description"
        :variant="toast.variant"
        :duration="toast.duration"
        :action-label="toast.actionLabel"
        @update:open="(open) => open || dismissToast(toast.id)"
        @action="toast.onAction?.()"
      />
    </template>
    <PrToastViewport :position="position" />
  </ToastProvider>
</template>
