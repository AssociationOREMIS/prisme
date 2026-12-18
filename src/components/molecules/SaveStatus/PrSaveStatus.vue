<script setup lang="ts">
import { CloudCheck, CloudOff, LoaderCircle, TriangleAlert } from '@lucide/vue'
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import type { PrAutosaveStatus } from '../../../composables/usePrAutosave'
import { usePrMessages } from '../../../i18n/context'
import { PrButton } from '../../atoms/Button'
import { useLiveAnnouncer } from '../../liveAnnouncer'

export interface PrSaveStatusProps {
  /** The `status` of `usePrAutosave`. */
  status?: PrAutosaveStatus
  /** When the last save was confirmed (`lastSavedAt` of `usePrAutosave`): « Enregistré il y a 5 s ». */
  savedAt?: Date | number | string | null
  /** Shows a « Réessayer » button after a failure, which emits `retry` (call `flush()`). */
  retryable?: boolean
}

const props = withDefaults(defineProps<PrSaveStatusProps>(), {
  status: 'idle',
  savedAt: null,
  retryable: false,
})

const emit = defineEmits<{
  /** The « Réessayer » button was pressed. */
  retry: []
}>()

/** The relative time is refreshed this often (ms). It is not read out: only the visible text changes. */
const REFRESH = 5000

const messages = usePrMessages()
const { message: liveMessage, announce } = useLiveAnnouncer()

const now = ref(Date.now())
let refresh: ReturnType<typeof setInterval> | undefined

const savedTime = computed(() => {
  if (props.savedAt === null || props.savedAt === undefined || props.savedAt === '') return null
  const time = props.savedAt instanceof Date ? props.savedAt.getTime() : typeof props.savedAt === 'number' ? props.savedAt : Date.parse(props.savedAt)

  return Number.isFinite(time) ? time : null
})

const savedText = computed(() => {
  const time = savedTime.value
  if (time === null) return props.status === 'saved' ? messages.saveStatus.savedJustNow : ''

  const seconds = Math.max(0, Math.floor((now.value - time) / 1000))
  if (seconds < 5) return messages.saveStatus.savedJustNow
  // Steps of 5 s: the text does not change every second under the eyes.
  if (seconds < 60) return messages.saveStatus.savedSecondsAgo(Math.floor(seconds / 5) * 5)
  if (seconds < 3600) return messages.saveStatus.savedMinutesAgo(Math.floor(seconds / 60))

  return messages.saveStatus.savedAt(new Intl.DateTimeFormat(messages.locale, { hour: '2-digit', minute: '2-digit' }).format(time))
})

const text = computed(() => ({
  idle: savedText.value,
  saved: savedText.value,
  saving: messages.saveStatus.saving,
  offline: messages.saveStatus.offline,
  error: messages.saveStatus.error,
})[props.status])

const icon = computed(() => ({
  idle: CloudCheck,
  saved: CloudCheck,
  saving: LoaderCircle,
  offline: CloudOff,
  error: TriangleAlert,
})[props.status])

const iconClass = computed(() => ({
  idle: 'pr:text-[color:var(--pr-color-text-muted)]',
  saved: 'pr:text-[color:var(--pr-color-success)]',
  saving: 'pr:text-[color:var(--pr-color-text-muted)] pr:animate-spin pr:motion-reduce:animate-none',
  offline: 'pr:text-[color:var(--pr-color-warning)]',
  error: 'pr:text-[color:var(--pr-color-danger)]',
})[props.status])

// The relative time only moves while it is shown.
watch(() => Boolean(savedTime.value) && (props.status === 'saved' || props.status === 'idle'), (ticking) => {
  clearInterval(refresh)
  refresh = undefined
  now.value = Date.now()
  if (ticking && typeof window !== 'undefined') refresh = setInterval(() => { now.value = Date.now() }, REFRESH)
}, { immediate: true })

watch(() => props.savedAt, () => { now.value = Date.now() })

// Screen readers hear what changes the situation (no network, a failure, back to normal), never
// each save: someone typing would be interrupted every second.
let troubled = false
watch(() => props.status, (status, previous) => {
  if (status === previous) return
  if (status === 'offline' || status === 'error') {
    troubled = true
    announce(status === 'offline' ? messages.saveStatus.offline : messages.saveStatus.error)
  } else if (status === 'saved' && troubled) {
    troubled = false
    announce(messages.saveStatus.recovered)
  }
})

onBeforeUnmount(() => clearInterval(refresh))
</script>

<template>
  <div class="pr-save-status pr:inline-flex pr:flex-wrap pr:items-center pr:gap-x-[var(--pr-space-2)] pr:gap-y-[var(--pr-space-1)] pr:text-[length:var(--pr-font-size-sm)] pr:leading-[var(--pr-line-height-tight)] pr:text-[color:var(--pr-color-text-muted)]" :data-status="status">
    <template v-if="text">
      <component :is="icon" class="pr-save-status__icon pr:shrink-0" :class="iconClass" :size="16" aria-hidden="true" />
      <span class="pr-save-status__text" :class="status === 'error' ? 'pr:text-[color:var(--pr-color-danger)] pr:font-[650]' : status === 'offline' ? 'pr:text-[color:var(--pr-color-text)]' : ''">{{ text }}</span>
    </template>
    <PrButton v-if="retryable && status === 'error'" class="pr-save-status__retry" variant="secondary" size="sm" type="button" @click="emit('retry')">
      {{ messages.saveStatus.retry }}
    </PrButton>
    <p class="pr:sr-only" role="status">{{ liveMessage }}</p>
  </div>
</template>
