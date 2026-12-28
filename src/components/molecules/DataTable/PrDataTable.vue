<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { MoreHorizontal } from '@lucide/vue'
import { PrButton } from '../../atoms/Button'
import { PrCheckbox } from '../../atoms/Checkbox'
import { PrInput } from '../../atoms/Input'
import { PrSkeleton } from '../../atoms/Skeleton'
import { PrDropdownMenu } from '../DropdownMenu'
import PrDataTableColumnHeader from './PrDataTableColumnHeader.vue'
import PrDataTablePagination from './PrDataTablePagination.vue'
import PrDataTableViewOptions from './PrDataTableViewOptions.vue'
import type { PrDataTableColumn, PrDataTableProps, PrDataTableRowAction, PrDataTableSort } from './types'
import { showTop } from './showTop'
import { compareDataTableValues } from './utils'
import { usePrMessages } from '../../../i18n/context'
import { useLiveAnnouncer } from '../../liveAnnouncer'
import { rootOf } from '../../rootNode'
import { useScrollHint } from '../../scrollHint'

const props = withDefaults(defineProps<PrDataTableProps>(), {
  caption: undefined,
  captionHidden: false,
  ariaLabel: undefined,
  rowHeaderKey: undefined,
  actionsLabel: undefined,
  columns: () => [],
  rows: () => [],
  rowKey: 'id',
  loading: false,
  emptyText: undefined,
  noResultsMessage: undefined,
  pageSize: 10,
  pageSizeOptions: () => [10, 20, 30, 40, 50],
  selectable: false,
  hidePagination: false,
  hideViewOptions: false,
  keepScrollPosition: false,
  showSelectedRowsCount: false,
  filterKey: undefined,
  filterPlaceholder: undefined,
  filterLabel: undefined,
  rowActions: () => [],
  serverSide: false,
  totalRows: 0,
  page: undefined,
  sort: undefined,
  filter: undefined,
})

const messages = usePrMessages()

if (!props.caption && !props.ariaLabel) {
  console.warn('[prisme] PrDataTable: give the table a `caption` (or an `ariaLabel`), its name for screen readers.')
}

// Screen readers hear what changed in the table: loading, the number of rows a filter leaves,
// the page reached (WCAG 4.1.3). Only after an action of the user, never on the first display.
const { message: liveMessage, announce } = useLiveAnnouncer()

const root = ref<HTMLElement | null>(null)
const shell = ref<HTMLElement | null>(null)
const scroller = ref<HTMLElement | null>(null)
const { scrollAttrs } = useScrollHint(scroller, () => props.caption ?? props.ariaLabel)

const emit = defineEmits<{
  'update:selectedRows': [rows: Record<string, unknown>[]]
  rowAction: [action: PrDataTableRowAction, row: Record<string, unknown>]
  'update:page': [value: number]
  'update:pageSize': [value: number]
  'update:sort': [value: PrDataTableSort | null]
  'update:filter': [value: string]
}>()

const page = ref(props.serverSide ? (props.page ?? 1) : 1)
const activePageSize = ref(props.pageSize)
const sortKey = ref(props.serverSide ? (props.sort?.key ?? '') : '')
const sortDirection = ref<'asc' | 'desc'>(props.serverSide ? (props.sort?.direction ?? 'asc') : 'asc')
const filterValue = ref(props.serverSide ? (props.filter ?? '') : '')
const selectedKeys = ref(new Set<string>())
const hiddenColumnKeys = ref(new Set<string>())
let filterDebounceTimer: ReturnType<typeof setTimeout> | undefined
// Server side, the filter the app already has: the one it gave, or the last one sent.
let knownFilter = filterValue.value

const slots = defineSlots<{
  toolbar?: (props: { filterValue: string }) => unknown
  [key: `cell-${string}`]: (props: { value: unknown, row: Record<string, unknown>, column: PrDataTableColumn }) => unknown
  'row-actions'?: (props: { row: Record<string, unknown> }) => unknown
}>()

const isLoading = computed(() => props.loading)
const columns = computed(() => props.columns)
const sourceRows = computed(() => props.rows)
const displayPagination = computed(() => !props.hidePagination)
const displayViewOptions = computed(() => !props.hideViewOptions)
const isFiltering = computed(() => filterValue.value.trim() !== '')
// No row at all, or a search that matches none: two different messages.
const emptyMessage = computed(() => isFiltering.value
  ? (props.noResultsMessage ?? messages.common.noResults)
  : (props.emptyText ?? messages.dataTable.empty))
const filterColumnKey = computed(() => props.filterKey ?? columns.value.find((column) => column.filterable !== false)?.key ?? '')
const filterPlaceholderText = computed(() => props.filterPlaceholder
  ?? messages.dataTable.filter(columns.value.find((column) => column.key === filterColumnKey.value)?.label))
// The page size in use is always offered, so the select never falls back to its placeholder.
const pageSizeOptions = computed(() => props.pageSizeOptions.includes(activePageSize.value)
  ? props.pageSizeOptions
  : [...props.pageSizeOptions, activePageSize.value].sort((a, b) => a - b))
const hasRowActions = computed(() => Boolean(props.rowActions.length || 'row-actions' in slots))
const hideSelectedRowsCount = computed(() => !props.showSelectedRowsCount)

const visibleColumns = computed(() =>
  columns.value.filter((column) => !hiddenColumnKeys.value.has(column.key)),
)

const filteredRows = computed(() => {
  if (props.serverSide) return sourceRows.value

  const query = filterValue.value.trim().toLocaleLowerCase()
  if (!query || !filterColumnKey.value) return sourceRows.value

  return sourceRows.value.filter((row) => {
    const value = row[filterColumnKey.value]
    return String(value ?? '').toLocaleLowerCase().includes(query)
  })
})

const sortedRows = computed(() => {
  if (props.serverSide || !sortKey.value) return filteredRows.value

  return [...filteredRows.value].sort((a, b) =>
    compareDataTableValues(a[sortKey.value], b[sortKey.value], sortDirection.value))
})

const pageCount = computed(() => {
  if (props.serverSide) return Math.max(1, Math.ceil((props.totalRows ?? 0) / activePageSize.value))
  return Math.max(1, Math.ceil(sortedRows.value.length / activePageSize.value))
})
const visibleRows = computed(() => {
  if (props.serverSide) return sourceRows.value
  if (!displayPagination.value) return sortedRows.value
  const start = (page.value - 1) * activePageSize.value
  return sortedRows.value.slice(start, start + activePageSize.value)
})
const filteredRowsCount = computed(() => (props.serverSide ? (props.totalRows ?? 0) : filteredRows.value.length))

const selectedRows = computed(() => sourceRows.value.filter((row) => selectedKeys.value.has(rowId(row))))
const allPageRowsSelected = computed(() => visibleRows.value.length > 0 && visibleRows.value.every((row) => selectedKeys.value.has(rowId(row))))
const somePageRowsSelected = computed(() => visibleRows.value.some((row) => selectedKeys.value.has(rowId(row))) && !allPageRowsSelected.value)
const selectAllState = computed(() => allPageRowsSelected.value ? true : somePageRowsSelected.value ? 'indeterminate' : false)
const totalColumnCount = computed(() => visibleColumns.value.length + (props.selectable ? 1 : 0) + (hasRowActions.value ? 1 : 0))
const skeletonRows = computed(() => Array.from({ length: Math.min(activePageSize.value, 5) }, (_, index) => index))

watch(() => props.pageSize, (value) => {
  activePageSize.value = value
  // Server side, the app gives the size together with the page (a link to page 3): it stays there.
  if (!props.serverSide) backToFirstPage()
})

// Only when the page really changes: server side, each event may be a request.
function backToFirstPage() {
  if (page.value === 1) return
  page.value = 1
  if (props.serverSide) emit('update:page', 1)
}

watch(pageCount, (count) => {
  if (page.value > count) {
    page.value = count
    if (props.serverSide) emit('update:page', count)
  }
})

watch(() => props.page, (value) => {
  if (props.serverSide && value !== undefined) page.value = value
})

watch(() => props.sort, (value) => {
  if (!props.serverSide) return
  sortKey.value = value?.key ?? ''
  sortDirection.value = value?.direction ?? 'asc'
})

watch(() => props.filter, (value) => {
  if (!props.serverSide) return
  knownFilter = value ?? ''
  filterValue.value = knownFilter
})

watch(filterValue, (value) => {
  if (!props.serverSide) return backToFirstPage()
  if (filterDebounceTimer) clearTimeout(filterDebounceTimer)
  // Given by the app (a saved view, the browser's Back), which also chose the page.
  if (value === knownFilter) return
  // The page goes with the filter: before, the server would send page 1 of the previous filter.
  filterDebounceTimer = setTimeout(() => {
    knownFilter = value
    backToFirstPage()
    emit('update:filter', value)
  }, 300)
})

watch(sourceRows, () => {
  const availableKeys = new Set(sourceRows.value.map(rowId))
  selectedKeys.value = new Set([...selectedKeys.value].filter((key) => availableKeys.has(key)))
  syncSelection()
})

watch(() => props.columns, (columns) => {
  hiddenColumnKeys.value = new Set(columns.filter((column) => column.hidden).map((column) => column.key))
}, { immediate: true })

function rowId(row: Record<string, unknown>) {
  return String(row[props.rowKey])
}

// What the row checkbox announces: the first visible column (a name, a title), not the row's
// technical key, which read as "Sélectionner 42".
function rowLabel(row: Record<string, unknown>): string {
  const first = visibleColumns.value[0]
  const value = first ? row[first.key] : undefined
  return value === undefined || value === null || value === '' ? rowId(row) : String(value)
}

function columnStyle(column: PrDataTableColumn) {
  return {
    width: column.width,
    textAlign: column.align,
  }
}

function cellValue(row: Record<string, unknown>, column: PrDataTableColumn) {
  const value = row[column.key]
  return column.formatter ? column.formatter(value, row, column) : value
}

function setSort(column: PrDataTableColumn, direction?: 'asc' | 'desc') {
  if (!column.sortable) return
  sortKey.value = column.key
  sortDirection.value = direction ?? (sortKey.value === column.key && sortDirection.value === 'asc' ? 'desc' : 'asc')
  backToFirstPage()
  if (props.serverSide) emit('update:sort', { key: sortKey.value, direction: sortDirection.value })
}

async function hideColumn(column: PrDataTableColumn) {
  if (column.hideable === false) return
  const index = visibleColumns.value.indexOf(column) + (props.selectable ? 1 : 0)
  toggleColumn(column, false)
  announce(messages.dataTable.columnHidden(column.label))
  // The menu gives the focus back to its button, gone with the column: it goes to the button that
  // shows the column again, or to the nearest header.
  await nextTick()
  const headers = Array.from(root.value?.querySelectorAll('thead th') ?? [])
  const target = root.value?.querySelector<HTMLElement>('.pr-data-table__view-button')
    ?? [...headers.slice(index), ...headers.slice(0, index).reverse()]
      .map(header => header.querySelector('button')).find(button => button !== null)
  target?.focus()
}

function toggleColumn(column: PrDataTableColumn, checked: boolean) {
  if (column.hideable === false) return
  const next = new Set(hiddenColumnKeys.value)
  if (checked) next.delete(column.key)
  else next.add(column.key)
  hiddenColumnKeys.value = next
}

function syncSelection() {
  emit('update:selectedRows', selectedRows.value)
}

function toggleRow(row: Record<string, unknown>, checked: boolean) {
  const next = new Set(selectedKeys.value)
  if (checked) next.add(rowId(row))
  else next.delete(rowId(row))
  selectedKeys.value = next
  syncSelection()
}

function togglePageRows(checked: boolean) {
  const next = new Set(selectedKeys.value)
  visibleRows.value.forEach((row) => {
    if (checked) next.add(rowId(row))
    else next.delete(rowId(row))
  })
  selectedKeys.value = next
  syncSelection()
}

function setPageSize(value: number) {
  activePageSize.value = value
  backToFirstPage()
  if (props.serverSide) emit('update:pageSize', value)
}

function actionsLabelFor(row: Record<string, unknown>): string {
  return props.actionsLabel?.(row) ?? messages.dataTable.rowActions(rowLabel(row))
}

function isRowHeader(column: PrDataTableColumn): boolean {
  return column.key === props.rowHeaderKey
}

watch(isLoading, (loading) => {
  if (loading) announce(messages.common.loading)
  else announce(`${messages.dataTable.results(filteredRowsCount.value)}. ${messages.dataTable.pageOf(page.value, pageCount.value)}`)
})

// A filter also brings back the first page: one message for both. Server side, the count comes
// with the new rows (the loading watcher above).
watch([filterValue, page], ([filter, currentPage], [previousFilter, previousPage]) => {
  if (isLoading.value) return
  if (filter !== previousFilter) {
    if (!props.serverSide) {
      announce(`${messages.dataTable.results(filteredRowsCount.value)}. ${messages.dataTable.pageOf(currentPage, pageCount.value)}`, 600)
    }
  }
  else if (currentPage !== previousPage) {
    announce(messages.dataTable.pageOf(currentPage, pageCount.value))
  }
})

async function goToPage(nextPage: number) {
  const clamped = Math.min(Math.max(nextPage, 1), pageCount.value)
  page.value = clamped
  if (props.serverSide) emit('update:page', clamped)
  // With the keyboard, the button that has the focus stays in sight.
  if (props.keepScrollPosition || rootOf(shell.value).activeElement?.matches(':focus-visible')) return
  await nextTick()
  if (shell.value) showTop(shell.value)
}

onBeforeUnmount(() => {
  if (filterDebounceTimer) clearTimeout(filterDebounceTimer)
})
</script>

<template>
  <!-- min-w-0: in a grid or flex parent, the table (which scrolls inside its own container) no
       longer widens the page column to the width of all its columns on a phone. -->
  <div ref="root" class="pr-data-table pr:flex pr:min-w-0 pr:flex-col pr:gap-[var(--pr-space-4)]">
    <div v-if="$slots.toolbar || filterColumnKey || displayViewOptions" class="pr-data-table__toolbar pr:flex pr:flex-wrap pr:justify-between pr:gap-[var(--pr-space-3)]" :class="filterLabel ? 'pr:items-end' : 'pr:items-center'">
      <div class="pr-data-table__toolbar-content pr:flex pr:min-w-[min(100%,14rem)] pr:flex-1 pr:items-center pr:gap-[var(--pr-space-2)]">
        <slot name="toolbar" :filter-value="filterValue">
          <PrInput
            v-if="filterColumnKey"
            v-model="filterValue"
            class="pr-data-table__filter pr:h-8 pr:w-full pr:max-w-[28rem]"
            :label="filterLabel"
            :placeholder="filterPlaceholderText"
            :aria-label="filterLabel ? undefined : filterPlaceholderText"
          />
        </slot>
      </div>

      <PrDataTableViewOptions
        v-if="displayViewOptions"
        :columns="columns"
        :hidden-column-keys="hiddenColumnKeys"
        @toggle-column="toggleColumn"
      />
    </div>

    <div ref="shell" class="pr-data-table__shell pr:overflow-hidden pr:rounded-[var(--pr-radius-md)] pr:border pr:border-[var(--pr-color-border)] pr:bg-[var(--pr-color-surface)]">
      <!--
        relative: the visually hidden texts of the table (sort state, actions header) are absolutely
        positioned. Without a positioned scroll container they escaped its clipping and widened the
        whole page on a phone (a horizontal page scroll of 700 px at 320 px wide).
      -->
      <div ref="scroller" v-bind="scrollAttrs" class="pr-data-table__scroll pr:relative pr:w-full pr:overflow-auto">
        <table
          class="pr-data-table__table pr:w-full pr:caption-bottom pr:border-collapse pr:text-[length:var(--pr-font-size-sm)] pr:text-[color:var(--pr-color-text)]"
          :aria-label="caption ? undefined : ariaLabel"
          :aria-busy="isLoading ? 'true' : undefined"
        >
          <caption
            v-if="caption"
            class="pr-data-table__caption pr:caption-top pr:px-[var(--pr-space-4)] pr:py-[var(--pr-space-3)] pr:text-left pr:text-[length:var(--pr-font-size-md)] pr:font-bold pr:text-[color:var(--pr-color-text)]"
            :class="{ 'pr:sr-only': captionHidden }"
          >
            {{ caption }}
          </caption>
          <thead class="pr-data-table__head pr:border-b pr:border-[var(--pr-color-border)] pr:bg-[var(--pr-color-surface-subtle)]">
            <tr class="pr-data-table__row pr:border-b pr:border-[var(--pr-color-border)] pr:transition-colors pr:last:border-b-0">
              <th v-if="selectable" scope="col" class="pr-data-table__header pr:h-12 pr:w-[1%] pr:px-[var(--pr-space-4)] pr:text-left pr:align-middle pr:font-bold">
                <PrCheckbox
                  :model-value="selectAllState"
                  :aria-label="messages.dataTable.selectPage"
                  @update:model-value="togglePageRows(Boolean($event))"
                />
              </th>
              <th
                v-for="column in visibleColumns"
                :key="column.key"
                scope="col"
                class="pr-data-table__header pr:h-12 pr:whitespace-nowrap pr:px-[var(--pr-space-4)] pr:text-left pr:align-middle pr:font-bold pr:text-[color:var(--pr-color-text)]"
                :class="column.headerClass"
                :style="columnStyle(column)"
                :aria-sort="sortKey === column.key ? (sortDirection === 'asc' ? 'ascending' : 'descending') : undefined"
              >
                <PrDataTableColumnHeader
                  :column="column"
                  :sort-key="sortKey"
                  :sort-direction="sortDirection"
                  @sort="setSort"
                  @hide="hideColumn"
                />
              </th>
              <th v-if="hasRowActions" scope="col" class="pr-data-table__header pr:h-12 pr:w-[1%] pr:px-[var(--pr-space-4)] pr:text-left pr:align-middle pr:font-bold">
                <span class="pr:sr-only">{{ messages.dataTable.actions }}</span>
              </th>
            </tr>
          </thead>
          <tbody class="pr-data-table__body">
            <template v-if="isLoading">
              <tr v-for="rowIndex in skeletonRows" :key="rowIndex" class="pr-data-table__row pr:border-b pr:border-[var(--pr-color-border)] pr:last:border-b-0">
                <td v-if="selectable" class="pr-data-table__cell pr:p-[var(--pr-space-4)] pr:align-middle">
                  <PrSkeleton class="pr:size-4 pr:rounded-[var(--pr-radius-sm)]" />
                </td>
                <td
                  v-for="column in visibleColumns"
                  :key="column.key"
                  class="pr-data-table__cell pr:p-[var(--pr-space-4)] pr:align-middle"
                >
                  <PrSkeleton class="pr:h-6 pr:w-full pr:rounded-[var(--pr-radius-md)]" />
                </td>
                <td v-if="hasRowActions" class="pr-data-table__cell pr:p-[var(--pr-space-4)] pr:align-middle">
                  <PrSkeleton class="pr:ml-auto pr:size-8 pr:rounded-[var(--pr-radius-md)]" />
                </td>
              </tr>
            </template>

            <tr v-else-if="visibleRows.length === 0" class="pr-data-table__row">
              <td :colspan="totalColumnCount" class="pr-data-table__cell pr:h-24 pr:p-[var(--pr-space-4)] pr:text-center pr:align-middle pr:text-[color:var(--pr-color-text-muted)]">
                {{ emptyMessage }}
              </td>
            </tr>

            <template v-else>
              <tr
                v-for="row in visibleRows"
                :key="rowId(row)"
                class="pr-data-table__row pr:border-b pr:border-[var(--pr-color-border)] pr:transition-colors pr:last:border-b-0 pr:hover:bg-[var(--pr-color-surface-subtle)] pr:data-[state=selected]:bg-[var(--pr-color-primary-soft)]"
                :data-state="selectedKeys.has(rowId(row)) ? 'selected' : undefined"
              >
                <td v-if="selectable" class="pr-data-table__cell pr:p-[var(--pr-space-4)] pr:align-middle">
                  <PrCheckbox
                    :model-value="selectedKeys.has(rowId(row))"
                    :aria-label="messages.dataTable.selectRow(rowLabel(row))"
                    @update:model-value="toggleRow(row, Boolean($event))"
                  />
                </td>
                <component
                  :is="isRowHeader(column) ? 'th' : 'td'"
                  v-for="column in visibleColumns"
                  :key="column.key"
                  :scope="isRowHeader(column) ? 'row' : undefined"
                  class="pr-data-table__cell pr:p-[var(--pr-space-4)] pr:text-left pr:align-middle"
                  :class="[column.class, { 'pr:font-semibold': isRowHeader(column) }]"
                  :style="columnStyle(column)"
                >
                  <slot :name="`cell-${column.key}`" :value="row[column.key]" :row="row" :column="column">
                    {{ cellValue(row, column) }}
                  </slot>
                </component>
                <td v-if="hasRowActions" class="pr-data-table__cell pr:p-[var(--pr-space-4)] pr:align-middle">
                  <slot name="row-actions" :row="row">
                    <PrDropdownMenu align="end" :label="messages.dataTable.actions">
                      <template #trigger>
                        <PrButton class="pr:ml-auto pr:size-8 pr:p-0" variant="ghost" size="sm" :aria-label="actionsLabelFor(row)">
                          <MoreHorizontal :size="16" aria-hidden="true" />
                        </PrButton>
                      </template>
                      <template #default="{ item, itemClass, dangerItemClass }">
                        <component
                          :is="item"
                          v-for="action in rowActions"
                          :key="action.label"
                          :class="action.tone === 'danger' ? dangerItemClass : itemClass"
                          :disabled="action.disabled"
                          @click="emit('rowAction', action, row)"
                        >
                          {{ action.label }}
                        </component>
                      </template>
                    </PrDropdownMenu>
                  </slot>
                </td>
              </tr>
            </template>
          </tbody>
        </table>
      </div>
    </div>

    <p class="pr:sr-only" role="status">{{ liveMessage }}</p>

    <PrDataTablePagination
      v-if="displayPagination"
      :page="page"
      :page-count="pageCount"
      :page-size="activePageSize"
      :page-size-options="pageSizeOptions"
      :selected-rows-count="selectedRows.length"
      :filtered-rows-count="filteredRowsCount"
      :hide-selected-rows-count="hideSelectedRowsCount"
      @update:page="goToPage"
      @update:page-size="setPageSize"
    />
  </div>
</template>
