<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { ChevronLeft, ChevronRight } from '@lucide/vue'
import { buildPageHref, buildPaginationItems } from './utils'
import { usePrMessages } from '../../../i18n/context'

export interface PrPaginationProps {
  page?: number
  pageCount?: number
  /** Alternative to `pageCount`: total row count, combined with `pageSize` to compute it — mirrors `PrDataTable`'s server-side pagination so a consumer using `fromLaravelPaginator` doesn't have to compute `pageCount` by hand. Ignored when `pageCount` is set. */
  totalRows?: number
  /** Row count per page, used with `totalRows` to compute `pageCount`. */
  pageSize?: number
  disabled?: boolean
  /** Renders real links instead of buttons, for a list paginated by the server (Blade): the name of the query parameter holding the page (`$paginator->getPageName()`, usually `page`). Each link is the current address with only that parameter changed, so filters and the page of another list are kept. */
  pageParam?: string
  /** With `pageParam`: anchor added to the links (the id of the list or its title), so the next page opens on the list instead of the top of the page. */
  fragment?: string
}

const props = withDefaults(defineProps<PrPaginationProps>(), {
  page: undefined,
  pageCount: undefined,
  totalRows: undefined,
  pageSize: 10,
  disabled: false,
  pageParam: undefined,
  fragment: undefined,
})

const messages = usePrMessages()

const emit = defineEmits<{
  'update:page': [value: number]
}>()

// Without v-model:page the buttons must still move the current page: keep it locally,
// while a real v-model still takes priority (as the form fields do).
const internalPage = ref(props.page ?? 1)
watch(() => props.page, (value) => {
  if (value !== undefined) internalPage.value = value
})
const currentPage = computed(() => props.page ?? internalPage.value)
const currentPageCount = computed(() => {
  if (props.pageCount !== undefined) return props.pageCount
  if (props.totalRows !== undefined) return Math.max(1, Math.ceil(props.totalRows / props.pageSize))
  return 1
})
const isDisabled = computed(() => props.disabled ?? false)

// Beyond a handful of pages, listing one button per page would be both
// unusable and unbounded (e.g. a server-paginated table with a large total).
// Show first/last plus a window around the current page, with ellipses.
const pages = computed(() => buildPaginationItems(currentPageCount.value, currentPage.value))
// On a phone, five pages or more could go over two lines and « Page suivante » moved with the page
// number: there, only « Page 10 sur 24 » between the two arrows. Up to four pages, the buttons fit.
// The number of pages, not of items shown, which changes with the current page. A media query: a
// container query would need a full-width box, which moves a pagination the app centers.
const isLong = computed(() => currentPageCount.value > 4)
const position = computed(() => messages.dataTable.pageOf(currentPage.value, currentPageCount.value))
// Room for the longest text, so that « Page suivante » stays under the finger from page 9 to page 10.
const positionWidth = computed(() => `${messages.dataTable.pageOf(currentPageCount.value, currentPageCount.value).length}ch`)
// A disabled link has no `disabled` state: `aria-disabled` carries the same look.
const paginationButtonClass = 'pr-pagination__button pr:inline-grid pr:min-h-[2.375rem] pr:min-w-[2.375rem] pr:cursor-pointer pr:place-items-center pr:rounded-[var(--pr-radius-md)] pr:border pr:px-[var(--pr-space-3)] pr:font-[650] pr:no-underline pr:transition-[background-color,border-color,color] pr:duration-[var(--pr-duration-fast)] pr:ease-[var(--pr-ease-standard)] pr:focus-visible:outline-2 pr:focus-visible:outline-offset-2 pr:focus-visible:outline-[var(--pr-color-focus)] pr:aria-disabled:cursor-not-allowed pr:aria-disabled:opacity-[0.58]'
// The colors are one set or the other, never both: the order of the CSS would decide, and the current
// page kept the white background of the others.
const paginationIdleClass = 'pr:border-[var(--pr-color-border)] pr:bg-[var(--pr-color-surface)] pr:text-[color:var(--pr-color-text)] pr:hover:not-aria-disabled:bg-[var(--pr-color-surface-subtle)]'
const paginationActiveClass = 'pr-pagination__button--active pr:border-[var(--pr-color-primary)] pr:bg-[var(--pr-color-primary)] pr:text-[color:var(--pr-color-primary-contrast)] pr:hover:not-aria-disabled:border-[var(--pr-color-primary-hover)] pr:hover:not-aria-disabled:bg-[var(--pr-color-primary-hover)]'

const asLinks = computed(() => props.pageParam !== undefined && props.pageParam !== '')

const controlTag = computed(() => (asLinks.value ? 'a' : 'button'))

/**
 * Attributes of the control leading to `target`: a button, or with
 * `pageParam` a link the browser (or Prisme's navigation) follows.
 */
function control(target: number, unavailable: boolean): Record<string, string | boolean | undefined> {
  // aria-disabled rather than disabled: « Page suivante » pressed on the second to last page must
  // keep the focus once it reaches the last one (a disabled button drops it on <body>). `go()`
  // ignores the press.
  if (!asLinks.value) {
    return { type: 'button', 'aria-disabled': unavailable ? 'true' : undefined }
  }

  if (unavailable || typeof window === 'undefined') {
    return { role: 'link', 'aria-disabled': 'true' }
  }

  return { href: buildPageHref(window.location.href, props.pageParam!, target, props.fragment) }
}

function go(nextPage: number) {
  if (!isDisabled.value && nextPage >= 1 && nextPage <= currentPageCount.value) {
    internalPage.value = nextPage
    emit('update:page', nextPage)
  }
}
</script>

<template>
  <nav class="pr-pagination pr:inline-flex pr:flex-wrap pr:items-center pr:gap-(--pr-space-2)" :aria-label="messages.pagination.label">
    <component :is="controlTag" v-bind="control(currentPage - 1, isDisabled || currentPage <= 1)" class="pr-pagination__prev" :class="[paginationButtonClass, paginationIdleClass]" :aria-label="messages.pagination.previous" @click="go(currentPage - 1)">
      <ChevronLeft :size="16" aria-hidden="true" />
    </component>
    <span v-if="isLong" class="pr-pagination__position pr:hidden pr:text-center pr:tabular-nums pr:text-[color:var(--pr-color-text)] pr:max-[35rem]:inline-block" :style="{ minWidth: positionWidth }">{{ position }}</span>
    <template v-for="(item, index) in pages" :key="`${item}-${index}`">
      <span v-if="item === 'ellipsis'" class="pr-pagination__ellipsis pr:inline-grid pr:min-h-[2.375rem] pr:min-w-[2.375rem] pr:place-items-center pr:text-[color:var(--pr-color-text-muted)] pr:max-[35rem]:hidden" aria-hidden="true">&hellip;</span>
      <component
        :is="controlTag"
        v-else
        v-bind="control(item, isDisabled)"
        :class="[paginationButtonClass, item === currentPage ? paginationActiveClass : paginationIdleClass, isLong && 'pr:max-[35rem]:hidden']"
        :aria-current="item === currentPage ? 'page' : undefined"
        :aria-label="messages.pagination.page(item)"
        @click="go(item)"
      >
        {{ item }}
      </component>
    </template>
    <component :is="controlTag" v-bind="control(currentPage + 1, isDisabled || currentPage >= currentPageCount)" class="pr-pagination__next" :class="[paginationButtonClass, paginationIdleClass]" :aria-label="messages.pagination.next" @click="go(currentPage + 1)">
      <ChevronRight :size="16" aria-hidden="true" />
    </component>
  </nav>
</template>
