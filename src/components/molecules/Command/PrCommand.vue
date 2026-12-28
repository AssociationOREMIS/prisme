<script setup lang="ts">
import { computed, nextTick, ref, useId, watch } from 'vue'
import { Search } from '@lucide/vue'
import { usePrMessages } from '../../../i18n/context'

export interface PrCommandItem {
  label: string
  value: string
  description?: string
  disabled?: boolean
}

export interface PrCommandProps {
  items?: PrCommandItem[]
  placeholder?: string
  emptyText?: string
}

const props = withDefaults(defineProps<PrCommandProps>(), {
  items: () => [],
  placeholder: undefined,
  emptyText: undefined,
})

const messages = usePrMessages()

const emit = defineEmits<{
  select: [item: PrCommandItem]
}>()

/** Without case nor accents: « benevole » finds « Bénévoles ». */
function searchable(text: string) {
  return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
}

const query = ref('')
const filteredItems = computed(() => {
  const value = searchable(query.value.trim())
  if (!value) return props.items
  return props.items.filter((item) =>
    searchable(`${item.label} ${item.description ?? ''}`).includes(value),
  )
})

const generatedId = useId()
const listId = computed(() => `pr-command-${generatedId}-list`)
function itemId(item: PrCommandItem) {
  return `pr-command-${generatedId}-option-${item.value}`
}

const highlightedIndex = ref(-1)
const activeDescendant = computed(() => {
  const item = filteredItems.value[highlightedIndex.value]
  return item ? itemId(item) : undefined
})

function enabledIndices() {
  const indices: number[] = []
  filteredItems.value.forEach((item, index) => { if (!item.disabled) indices.push(index) })
  return indices
}

function highlightFirst() {
  highlightedIndex.value = enabledIndices()[0] ?? -1
}

function highlightLast() {
  const indices = enabledIndices()
  highlightedIndex.value = indices[indices.length - 1] ?? -1
}

function highlightStep(step: 1 | -1) {
  const indices = enabledIndices()
  if (indices.length === 0) {
    highlightedIndex.value = -1
    return
  }
  const currentPos = indices.indexOf(highlightedIndex.value)
  const nextPos = currentPos === -1
    ? (step === 1 ? 0 : indices.length - 1)
    : (currentPos + step + indices.length) % indices.length
  highlightedIndex.value = indices[nextPos]
}

// Re-highlight the first result whenever the filtered list changes (typing,
// or the `items` prop itself), so keyboard users always have a sane default.
watch(filteredItems, highlightFirst, { immediate: true })

// The focus stays in the field, so the browser does not scroll the list by itself. Only for the keyboard:
// under the mouse, the list must not move. The options listen to mousemove, not mouseenter: an option
// that scrolls under a still mouse must not take the highlight back.
const list = ref<HTMLElement>()
async function revealHighlighted() {
  await nextTick()
  list.value?.querySelector('.pr-command__item--highlighted')?.scrollIntoView({ block: 'nearest' })
}
watch(query, revealHighlighted)

function selectHighlighted() {
  const item = filteredItems.value[highlightedIndex.value]
  if (item && !item.disabled) emit('select', item)
}

function onKeydown(event: KeyboardEvent) {
  switch (event.key) {
    case 'ArrowDown':
      event.preventDefault()
      highlightStep(1)
      void revealHighlighted()
      break
    case 'ArrowUp':
      event.preventDefault()
      highlightStep(-1)
      void revealHighlighted()
      break
    case 'Home':
      event.preventDefault()
      highlightFirst()
      void revealHighlighted()
      break
    case 'End':
      event.preventDefault()
      highlightLast()
      void revealHighlighted()
      break
    case 'Enter':
      event.preventDefault()
      selectHighlighted()
      break
  }
}
</script>

<template>
  <div class="pr-command pr:grid pr:w-[min(26rem,100%)] pr:overflow-hidden pr:rounded-[var(--pr-radius-lg)] pr:border pr:border-[var(--pr-color-border)] pr:bg-[var(--pr-color-surface)] pr:text-[color:var(--pr-color-text)]">
    <!-- The frame clips its content: the focus outline is inside, around the whole search row. -->
    <label class="pr-command__search pr:flex pr:rounded-t-[calc(var(--pr-radius-lg)-1px)] pr:items-center pr:gap-[var(--pr-space-2)] pr:border-b pr:border-[var(--pr-color-border)] pr:px-[var(--pr-space-3)] pr:text-[color:var(--pr-color-text-muted)] pr:focus-within:outline-2 pr:focus-within:-outline-offset-2 pr:focus-within:outline-[var(--pr-color-focus)]">
      <Search :size="16" aria-hidden="true" />
      <input
        v-model="query"
        class="pr-command__input pr:min-h-11 pr:flex-auto pr:border-0 pr:bg-transparent pr:font-[inherit] pr:text-[length:var(--pr-font-size-sm)] pr:pointer-coarse:text-[length:var(--pr-font-size-field)] pr:text-[color:var(--pr-color-text)] pr:placeholder:text-[color:var(--pr-color-text-subtle)] pr:outline-none"
        :placeholder="placeholder ?? messages.command.placeholder"
        :aria-label="placeholder ?? messages.command.placeholder"
        role="combobox"
        aria-autocomplete="list"
        :aria-expanded="true"
        :aria-controls="listId"
        :aria-activedescendant="activeDescendant"
        @keydown="onKeydown"
      >
    </label>
    <!-- A listbox must hold options: with no result, the container is a plain region announcing the empty text. -->
    <div :id="listId" ref="list" class="pr-command__list pr:grid pr:max-h-72 pr:overflow-y-auto pr:p-[var(--pr-space-2)]" :role="filteredItems.length > 0 ? 'listbox' : undefined">
      <button
        v-for="(item, index) in filteredItems"
        :id="itemId(item)"
        :key="item.value"
        class="pr-command__item pr:grid pr:cursor-pointer pr:gap-[var(--pr-space-1)] pr:rounded-[var(--pr-radius-md)] pr:border-0 pr:p-[var(--pr-space-3)] pr:text-left pr:text-[color:var(--pr-color-text)] pr:hover:not-disabled:bg-[var(--pr-color-surface-subtle)] pr:focus-visible:outline-2 pr:focus-visible:outline-offset-2 pr:focus-visible:outline-[var(--pr-color-focus)] pr:disabled:cursor-not-allowed pr:disabled:opacity-[0.58]"
        :class="index === highlightedIndex ? 'pr-command__item--highlighted pr:bg-[var(--pr-color-surface-subtle)] pr:outline-solid pr:outline-2 pr:-outline-offset-2 pr:outline-[var(--pr-color-focus)]' : 'pr:bg-transparent'"
        type="button"
        role="option"
        :aria-selected="index === highlightedIndex ? 'true' : undefined"
        :disabled="item.disabled"
        @mousemove="!item.disabled && (highlightedIndex = index)"
        @focus="!item.disabled && (highlightedIndex = index)"
        @click="emit('select', item)"
      >
        <span class="pr-command__item-label pr:text-[length:var(--pr-font-size-sm)] pr:font-bold pr:leading-[var(--pr-line-height-tight)]">{{ item.label }}</span>
        <span v-if="item.description" class="pr-command__item-description pr:text-[length:var(--pr-font-size-sm)] pr:leading-[var(--pr-line-height-normal)] pr:text-[color:var(--pr-color-text-muted)]">{{ item.description }}</span>
      </button>
      <p v-if="filteredItems.length === 0" role="status" class="pr-command__empty pr:m-0 pr:p-[var(--pr-space-4)] pr:text-center pr:text-[length:var(--pr-font-size-sm)] pr:leading-[var(--pr-line-height-tight)] pr:text-[color:var(--pr-color-text-muted)]">{{ emptyText ?? messages.common.noResults }}</p>
    </div>
  </div>
</template>
