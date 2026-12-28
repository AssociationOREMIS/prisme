<script setup lang="ts">
import { inject } from 'vue'
import { usePrMessages } from '../../../i18n/context'
import { ToastProvider } from 'reka-ui'
import { prToastProviderKey } from './context'
import PrToastTimerVisibility from './PrToastTimerVisibility.vue'
import PrToastContent from './PrToastContent.vue'
import PrToastViewport from './PrToastViewport.vue'

export interface PrToastProps {
  open?: boolean
  defaultOpen?: boolean
  title?: string
  description?: string
  /** Milliseconds before closing. Default: the provider's (5000), except `danger`: stays until dismissed. `Infinity` never closes. */
  duration?: number
  variant?: 'neutral' | 'info' | 'success' | 'warning' | 'danger'
  actionLabel?: string
  closeLabel?: string
}

withDefaults(defineProps<PrToastProps>(), {
  open: undefined,
  defaultOpen: false,
  title: undefined,
  description: undefined,
  duration: undefined,
  variant: 'neutral',
  actionLabel: undefined,
  closeLabel: undefined,
})

const emit = defineEmits<{
  'update:open': [value: boolean]
  action: []
}>()

const isInToastProvider = inject(prToastProviderKey, false)
const messages = usePrMessages()
</script>

<template>
  <PrToastContent
    v-if="isInToastProvider"
    :open="open"
    :default-open="defaultOpen"
    :duration="duration"
    :variant="variant"
    :title="title"
    :description="description"
    :action-label="actionLabel"
    :close-label="closeLabel"
    @update:open="emit('update:open', $event)"
    @action="emit('action')"
  >
    <slot />
  </PrToastContent>

  <ToastProvider v-else :label="messages.toast.label">
    <PrToastTimerVisibility />
    <PrToastContent
      :open="open"
      :default-open="defaultOpen"
      :duration="duration"
      :variant="variant"
      :title="title"
      :description="description"
      :action-label="actionLabel"
      :close-label="closeLabel"
      @update:open="emit('update:open', $event)"
      @action="emit('action')"
    >
      <slot />
    </PrToastContent>
    <PrToastViewport />
  </ToastProvider>
</template>
