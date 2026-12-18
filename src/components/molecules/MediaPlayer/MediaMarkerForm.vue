<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { Check } from '@lucide/vue'
import { PrButton } from '../../atoms/Button'
import { PrInput } from '../../atoms/Input'
import { PrTextarea } from '../../atoms/Textarea'
import { usePrMessages } from '../../../i18n/context'

// The fields of a marker being written or edited, inside PrMediaPlayer. Not a <form>: the player
// often sits in the app's own form, and forms cannot be nested. Enter in the title saves the marker
// instead of sending that form; Escape cancels.
const props = defineProps<{
  /** « Nouveau repère à 1 minute 24 secondes ». */
  title: string
  idPrefix: string
  label: string
  comment: string
}>()

const emit = defineEmits<{
  'update:label': [value: string]
  'update:comment': [value: string]
  save: []
  cancel: []
}>()

const messages = usePrMessages()
const root = ref<HTMLElement | null>(null)

function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape') {
    event.preventDefault()
    event.stopPropagation()
    emit('cancel')
  }
  else if (event.key === 'Enter' && (event.target as HTMLElement).tagName === 'INPUT') {
    event.preventDefault()
    emit('save')
  }
}

onMounted(() => {
  root.value?.querySelector<HTMLInputElement>(`#${props.idPrefix}-label`)?.focus()
})
</script>

<template>
  <!-- eslint-disable-next-line vuejs-accessibility/no-static-element-interactions -- Enter and Escape of the fields inside, caught as they bubble -->
  <div
    ref="root"
    class="pr-media-player__marker-form pr:grid pr:min-w-0 pr:gap-[var(--pr-space-3)] pr:rounded-[var(--pr-radius-md)] pr:border pr:border-[var(--pr-color-primary)] pr:bg-[var(--pr-color-surface)] pr:p-[var(--pr-space-3)]"
    role="group"
    :aria-labelledby="`${idPrefix}-title`"
    @keydown="onKeydown"
  >
    <p :id="`${idPrefix}-title`" class="pr:m-0 pr:font-semibold">{{ title }}</p>
    <PrInput
      :id="`${idPrefix}-label`"
      :model-value="label"
      :label="messages.mediaPlayer.markerLabel"
      :hint="messages.mediaPlayer.markerLabelHint"
      autocomplete="off"
      @update:model-value="emit('update:label', String($event ?? ''))"
    />
    <PrTextarea
      :id="`${idPrefix}-comment`"
      :model-value="comment"
      :label="messages.mediaPlayer.markerComment"
      :rows="3"
      @update:model-value="emit('update:comment', $event ?? '')"
    />
    <div class="pr:flex pr:flex-wrap pr:gap-[var(--pr-space-2)]">
      <PrButton size="lg" :icon="Check" @click="emit('save')">{{ messages.mediaPlayer.saveMarker }}</PrButton>
      <PrButton size="lg" variant="ghost" @click="emit('cancel')">{{ messages.mediaPlayer.cancel }}</PrButton>
    </div>
  </div>
</template>
