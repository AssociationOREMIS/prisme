<script setup lang="ts">
import { AlarmClock, Clock, Hourglass, Pause, TimerOff } from '@lucide/vue'
import { computed, onBeforeUnmount, onMounted, ref, useId, watch } from 'vue'
import { usePrMessages } from '../../../i18n/context'
import { useLiveAnnouncer } from '../../liveAnnouncer'

export interface PrCountdownProps {
  /** Seconds left, given by the server (it knows when the attempt started). A new value sets the timer again. */
  remainingSeconds: number
  /** Below this many seconds, the timer shows its warning state. Default 10 minutes. */
  warningAt?: number
  /** Below this many seconds, the timer shows its danger state. Default 1 minute. */
  dangerAt?: number
  /** Seconds left read out to screen readers, calmly, once each. Default 10, 5 and 1 minute. */
  reminders?: number[]
  /** Visible name of the timer. Default « Temps restant ». */
  label?: string
  /** Stops the countdown where it is; it starts again from there. */
  paused?: boolean
  /** Id of a form sent when the time is over (Blade), with what was filled in. */
  form?: string
}

export type PrCountdownTone = 'normal' | 'warning' | 'danger' | 'expired'

const props = withDefaults(defineProps<PrCountdownProps>(), {
  warningAt: 10 * 60,
  dangerAt: 60,
  reminders: () => [10 * 60, 5 * 60, 60],
  label: undefined,
  paused: false,
  form: undefined,
})

const emit = defineEmits<{
  /** The time is over. Emitted once. */
  expire: []
  /** Each second that passes, with the seconds left. */
  tick: [remaining: number]
}>()

const messages = usePrMessages()
const { message: liveMessage, announce } = useLiveAnnouncer()
const labelId = `pr-countdown-${useId()}-label`

const remaining = ref(clamp(props.remainingSeconds))
const finished = ref(false)

// The end is a moment, not a number of ticks: a tab in the background (throttled timers) or a
// sleeping laptop still ends on time, and the display is set again from the clock at each tick.
let deadline = 0
let timer: ReturnType<typeof setTimeout> | undefined
const announced = new Set<number>()

function clamp(seconds: number): number {
  return Number.isFinite(seconds) ? Math.max(0, Math.ceil(seconds)) : 0
}

function split(seconds: number) {
  return { hours: Math.floor(seconds / 3600), minutes: Math.floor((seconds % 3600) / 60), seconds: seconds % 60 }
}

function spokenDuration(total: number): string {
  const { hours, minutes, seconds } = split(total)

  return messages.countdown.duration(hours, minutes, seconds)
}

const clock = computed(() => {
  const { hours, minutes, seconds } = split(remaining.value)
  const mm = String(minutes).padStart(2, '0')
  const ss = String(seconds).padStart(2, '0')

  return hours > 0 ? `${hours}:${mm}:${ss}` : `${mm}:${ss}`
})

const spoken = computed(() => spokenDuration(remaining.value))

const tone = computed<PrCountdownTone>(() => {
  if (finished.value || remaining.value <= 0) return 'expired'
  if (remaining.value <= props.dangerAt) return 'danger'
  if (remaining.value <= props.warningAt) return 'warning'

  return 'normal'
})

// The state is said in words and by the icon, never by the colour alone (RGAA 3.1).
const stateText = computed(() => {
  if (tone.value === 'expired') return messages.countdown.expired
  if (props.paused) return messages.countdown.paused
  if (tone.value === 'danger') return messages.countdown.lessThan(spokenDuration(props.dangerAt))
  if (tone.value === 'warning') return messages.countdown.lessThan(spokenDuration(props.warningAt))

  return ''
})

const icon = computed(() => {
  if (tone.value === 'expired') return TimerOff
  if (props.paused) return Pause

  return { normal: Clock, warning: Hourglass, danger: AlarmClock }[tone.value]
})

const toneClass: Record<PrCountdownTone, string> = {
  normal: 'pr:border-[var(--pr-color-border)] pr:bg-[var(--pr-color-surface-subtle)]',
  warning: 'pr:border-[var(--pr-color-warning-border)] pr:bg-[var(--pr-color-warning-soft)]',
  danger: 'pr:border-[var(--pr-color-danger-border)] pr:bg-[var(--pr-color-danger-soft)]',
  expired: 'pr:border-[var(--pr-color-danger-border)] pr:bg-[var(--pr-color-danger-soft)]',
}

const iconToneClass: Record<PrCountdownTone, string> = {
  normal: 'pr:text-[color:var(--pr-color-primary)]',
  warning: 'pr:text-[color:var(--pr-color-warning)]',
  danger: 'pr:text-[color:var(--pr-color-danger)]',
  expired: 'pr:text-[color:var(--pr-color-danger)]',
}

/** Reminders still to come: those already past when the timer starts are not read out. */
function pendingReminders(): number[] {
  return [...props.reminders].filter((seconds) => seconds > 0 && seconds < remaining.value && !announced.has(seconds)).sort((a, b) => b - a)
}

let upcoming: number[] = []

function submitForm(): void {
  if (!props.form || typeof document === 'undefined') return
  const form = document.getElementById(props.form)
  if (!(form instanceof HTMLFormElement)) return

  // The time is up: the copy goes as it is. Without noValidate, an empty required field stopped
  // the browser on its validation bubble and nothing was ever sent. requestSubmit still fires the
  // submit event, so the app's own handler runs, like a click on its button.
  form.noValidate = true
  if (typeof form.requestSubmit === 'function') {
    form.requestSubmit()
  } else {
    form.submit()
  }
}

function expire(): void {
  if (finished.value) return
  finished.value = true
  stop()
  announce(props.form ? messages.countdown.expiredSubmitting : `${messages.countdown.expired}.`)
  emit('expire')
  submitForm()
}

function stop(): void {
  clearTimeout(timer)
  timer = undefined
}

function update(): void {
  const next = clamp((deadline - Date.now()) / 1000)
  if (next !== remaining.value) {
    remaining.value = next
    emit('tick', next)
  }

  // After a long sleep several reminders may have passed: only the last one is read.
  let reminder: number | undefined
  while (upcoming.length > 0 && remaining.value <= upcoming[0] && remaining.value > 0) {
    reminder = upcoming.shift()
    if (reminder !== undefined) announced.add(reminder)
  }
  if (reminder !== undefined) announce(messages.countdown.reminder(spokenDuration(reminder)))

  if (remaining.value <= 0) expire()
}

function loop(): void {
  update()
  if (finished.value || props.paused) return

  // Wakes up on the next whole second, so the display never skips nor repeats one. A timer that
  // fires a little early only wakes up again a few milliseconds later.
  const untilNextSecond = ((deadline - Date.now()) % 1000 + 1000) % 1000
  timer = setTimeout(loop, untilNextSecond || 1000)
}

function start(): void {
  stop()
  if (finished.value) return
  deadline = Date.now() + remaining.value * 1000
  upcoming = pendingReminders()
  if (props.paused) {
    if (remaining.value <= 0) expire()

    return
  }
  loop()
}

function onVisibilityChange(): void {
  if (document.visibilityState === 'visible' && timer !== undefined) {
    stop()
    loop()
  }
}

// The server can give a new time (time added, page synced again): the timer starts from it.
watch(() => props.remainingSeconds, (seconds) => {
  remaining.value = clamp(seconds)
  // Time added after the end (extra time granted late): the timer runs again, and can expire again.
  if (remaining.value > 0) finished.value = false
  start()
})

watch(() => props.paused, (paused) => {
  if (paused) {
    update()
    stop()
  } else {
    start()
  }
})

onMounted(() => {
  start()
  document.addEventListener('visibilitychange', onVisibilityChange)
})

onBeforeUnmount(() => {
  stop()
  document.removeEventListener('visibilitychange', onVisibilityChange)
})
</script>

<template>
  <div
    class="pr-countdown pr:inline-flex pr:items-center pr:gap-[var(--pr-space-3)] pr:rounded-[var(--pr-radius-lg)] pr:border pr:px-[var(--pr-space-4)] pr:py-[var(--pr-space-3)] pr:text-[color:var(--pr-color-text)] pr:transition-colors pr:duration-[var(--pr-duration-fast)] pr:motion-reduce:transition-none"
    :class="toneClass[tone]"
    :data-tone="tone"
    :data-paused="paused || undefined"
  >
    <component
      :is="icon"
      class="pr-countdown__icon pr:shrink-0"
      :class="[iconToneClass[tone], tone === 'danger' && !paused ? 'pr:animate-pulse pr:motion-reduce:animate-none' : '']"
      :size="24"
      aria-hidden="true"
    />
    <div class="pr-countdown__body pr:flex pr:min-w-0 pr:flex-col">
      <span :id="labelId" class="pr-countdown__label pr:text-[length:var(--pr-font-size-sm)] pr:leading-[var(--pr-line-height-tight)] pr:text-[color:var(--pr-color-text-muted)]">{{ label ?? messages.countdown.label }}</span>
      <!-- role="timer" is not read out on its own (aria-live off): the reminders below are. -->
      <div role="timer" :aria-labelledby="labelId" class="pr-countdown__time pr:text-[length:var(--pr-font-size-xl)] pr:font-[750] pr:leading-[var(--pr-line-height-tight)] pr:tabular-nums">
        <span aria-hidden="true">{{ clock }}</span>
        <span class="pr:sr-only">{{ spoken }}</span>
      </div>
      <span v-if="stateText" class="pr-countdown__state pr:text-[length:var(--pr-font-size-sm)] pr:font-[650] pr:leading-[var(--pr-line-height-tight)]">{{ stateText }}</span>
      <span v-if="$slots.hint" class="pr-countdown__hint pr:text-[length:var(--pr-font-size-sm)] pr:leading-[var(--pr-line-height-normal)]">
        <slot name="hint" :tone="tone" :remaining="remaining" />
      </span>
    </div>
    <p class="pr:sr-only" role="status">{{ liveMessage }}</p>
  </div>
</template>
