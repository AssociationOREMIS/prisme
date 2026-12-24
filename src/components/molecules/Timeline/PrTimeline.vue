<script setup lang="ts">
import { computed, type Component } from 'vue'
import { usePrMessages } from '../../../i18n/context'

export type PrTimelineTone = 'neutral' | 'info' | 'success' | 'warning' | 'danger'

export interface PrTimelineDetail {
  label: string
  value: string
}

export interface PrTimelineItem {
  id?: string | number
  /** What happened, in words: the icon and its color only repeat it. */
  title: string
  description?: string
  /** When, as an ISO 8601 date and time with its offset (`2026-12-24T10:32:05+01:00`). */
  datetime?: string
  /** The date as written, instead of the one Prisme formats. */
  dateLabel?: string
  /** A Lucide component. A dot otherwise. */
  icon?: Component
  tone?: PrTimelineTone
  /** Small print: IP address, browser, reference. */
  details?: PrTimelineDetail[]
}

export interface PrTimelineProps {
  items?: PrTimelineItem[]
  /** Name of the list for screen readers: « Journal du document ». */
  ariaLabel?: string
  /** Time zone the dates are written in (`Europe/Paris`): the visitor's by default. */
  timeZone?: string
  /** Shows the seconds: the journal of a signature. */
  seconds?: boolean
}

const props = withDefaults(defineProps<PrTimelineProps>(), {
  items: () => [],
  ariaLabel: undefined,
  timeZone: undefined,
  seconds: false,
})

defineSlots<{
  /** Under an item: buttons, a link. */
  item?: (props: { item: PrTimelineItem, index: number }) => unknown
}>()

const messages = usePrMessages()

const formatter = computed(() => new Intl.DateTimeFormat(messages.locale, {
  dateStyle: 'long',
  timeStyle: props.seconds ? 'medium' : 'short',
  timeZone: props.timeZone,
}))
function dateOf(item: PrTimelineItem): string | undefined {
  if (item.dateLabel) return item.dateLabel
  if (!item.datetime) return undefined
  const date = new Date(item.datetime)
  return Number.isNaN(date.getTime()) ? item.datetime : formatter.value.format(date)
}

const toneClass: Record<PrTimelineTone, string> = {
  neutral: 'pr:border-[var(--pr-color-border-strong)] pr:bg-[var(--pr-color-surface)] pr:text-[color:var(--pr-color-text-muted)]',
  info: 'pr:border-[var(--pr-color-info-border)] pr:bg-[var(--pr-color-info-soft)] pr:text-[color:var(--pr-color-info)]',
  success: 'pr:border-[var(--pr-color-success-border)] pr:bg-[var(--pr-color-success-soft)] pr:text-[color:var(--pr-color-success)]',
  warning: 'pr:border-[var(--pr-color-warning-border)] pr:bg-[var(--pr-color-warning-soft)] pr:text-[color:var(--pr-color-warning)]',
  danger: 'pr:border-[var(--pr-color-danger-border)] pr:bg-[var(--pr-color-danger-soft)] pr:text-[color:var(--pr-color-danger)]',
}
</script>

<template>
  <ol class="pr-timeline pr:m-0 pr:grid pr:min-w-0 pr:list-none pr:p-0 pr:text-[color:var(--pr-color-text)]" :aria-label="ariaLabel">
    <li v-for="(item, index) in items" :key="item.id ?? index" class="pr-timeline__item pr:relative pr:flex pr:min-w-0 pr:gap-[var(--pr-space-3)] pr:pb-[var(--pr-space-5)] pr:last:pb-0">
      <span v-if="index < items.length - 1" class="pr-timeline__line pr:absolute pr:bottom-0 pr:start-4 pr:top-8 pr:w-px pr:bg-[var(--pr-color-border-strong)]" aria-hidden="true" />
      <span class="pr-timeline__marker pr:grid pr:size-8 pr:shrink-0 pr:place-items-center pr:rounded-full pr:border pr:border-solid" :class="toneClass[item.tone ?? 'neutral']" aria-hidden="true">
        <component :is="item.icon" v-if="item.icon" :size="16" />
        <span v-else class="pr:block pr:size-2 pr:rounded-full pr:bg-current" />
      </span>
      <div class="pr:grid pr:min-w-0 pr:flex-1 pr:gap-[var(--pr-space-1)] pr:pt-1 pr:[overflow-wrap:anywhere]">
        <p class="pr-timeline__title pr:m-0 pr:font-semibold">{{ item.title }}</p>
        <time v-if="dateOf(item)" class="pr-timeline__date pr:text-[length:var(--pr-font-size-sm)] pr:text-[color:var(--pr-color-text-muted)] pr:tabular-nums" :datetime="item.datetime">{{ dateOf(item) }}</time>
        <p v-if="item.description" class="pr-timeline__description pr:m-0 pr:text-[length:var(--pr-font-size-sm)]">{{ item.description }}</p>
        <dl v-if="item.details?.length" class="pr-timeline__details pr:m-0 pr:grid pr:gap-x-[var(--pr-space-4)] pr:text-[length:var(--pr-font-size-xs)] pr:text-[color:var(--pr-color-text-muted)]">
          <div v-for="detail in item.details" :key="detail.label" class="pr:flex pr:flex-wrap pr:gap-x-[var(--pr-space-1)]">
            <dt class="pr:font-semibold">{{ messages.timeline.term(detail.label) }}</dt>
            <dd class="pr:m-0">{{ detail.value }}</dd>
          </div>
        </dl>
        <slot name="item" :item="item" :index="index" />
      </div>
    </li>
  </ol>
</template>
