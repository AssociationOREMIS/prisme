<script setup lang="ts">
import { computed, ref } from 'vue'
import { useScrollHint } from '../../scrollHint'

export interface PrTableProps {
  /** Title of the table, read with it by screen readers. Without it (nor `ariaLabel`), a warning in the console. */
  caption?: string
  /** Keeps the `caption` for screen readers only, when a visible title already sits above the table. */
  captionHidden?: boolean
  /** Name of the table when it has no `caption` (prefer `caption`). */
  ariaLabel?: string
  /** `borderless`: no frame and no header band, a light line between rows, the hovered row highlighted (dashboard lists). */
  variant?: 'default' | 'borderless'
  /**
   * In a narrow column (under 48rem, a phone), a card per row instead of a table to scroll sideways.
   * Give a `data-label` to the cells that need the name of their column. No link nor button in the header.
   */
  stacked?: boolean
  /**
   * Width under which the table scrolls sideways in its frame instead of squeezing its columns
   * (`36rem`). For a `table-layout: fixed` table, whose columns shrink without limit on a phone.
   */
  minWidth?: string
}

const props = withDefaults(defineProps<PrTableProps>(), {
  caption: undefined,
  captionHidden: false,
  ariaLabel: undefined,
  variant: 'default',
  stacked: false,
  minWidth: undefined,
})

if (!props.caption && !props.ariaLabel) {
  console.warn('[prisme] PrTable: give the table a `caption` (or an `ariaLabel`), its name for screen readers.')
}

const borderless = computed(() => props.variant === 'borderless')

const wrap = ref<HTMLElement | null>(null)
const { scrollAttrs } = useScrollHint(wrap, () => props.caption ?? props.ariaLabel)
</script>

<template>
  <!-- The cards follow the width of a container, which cannot style itself: one more box around the table. -->
  <div v-if="stacked" class="pr-table-wrap--stacked pr:w-full">
    <PrTable v-bind="props" :stacked="false">
      <slot />
    </PrTable>
  </div>
  <!-- relative: an absolutely positioned child (a visually hidden caption or cell text) stays inside the scroll container, instead of widening the page. -->
  <div
    v-else
    ref="wrap"
    v-bind="scrollAttrs"
    class="pr-table-wrap pr:relative pr:w-full pr:overflow-x-auto"
    :class="borderless
      ? 'pr-table-wrap--borderless'
      : 'pr:rounded-[var(--pr-radius-lg)] pr:border pr:border-[var(--pr-color-border)] pr:bg-[var(--pr-color-surface)]'"
  >
    <table
      :aria-label="caption ? undefined : ariaLabel"
      class="pr-table pr:w-full pr:border-collapse pr:text-[length:var(--pr-font-size-sm)] pr:text-[color:var(--pr-color-text)] pr:[&_td]:border-b pr:[&_td]:border-[var(--pr-color-border)] pr:[&_th]:border-b pr:[&_th]:border-[var(--pr-color-border)]"
      :class="borderless
        ? 'pr:[&_th]:font-bold pr:[&_th]:text-[color:var(--pr-color-text-muted)] pr:[&_td]:align-middle pr:[&_tbody_tr:last-child_td]:border-b-0 pr:[&_tbody_tr:hover_td]:bg-[var(--pr-color-surface-subtle)]'
        : 'pr:[&_th]:bg-[var(--pr-color-surface-subtle)] pr:[&_th]:font-[750]'"
      :style="{ minWidth }"
    >
      <caption v-if="caption" class="pr-table__caption pr:text-left pr:text-[color:var(--pr-color-text-muted)]" :class="captionHidden ? 'pr:sr-only' : 'pr:p-[var(--pr-space-3)]'">{{ caption }}</caption>
      <slot />
    </table>
  </div>
</template>
