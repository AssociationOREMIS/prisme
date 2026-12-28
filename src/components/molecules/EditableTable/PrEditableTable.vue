<script setup lang="ts">
import { computed, nextTick, ref, useId, watch } from 'vue'
import { Plus, Trash2, Undo2 } from '@lucide/vue'
import { PrButton } from '../../atoms/Button'
import type { PrFieldError } from '../../fieldError'
import { useFieldValue } from '../../fieldValue'
import { useLiveAnnouncer } from '../../liveAnnouncer'
import { usePrMessages } from '../../../i18n/context'
import type { PrEditableTableColumn, PrEditableTableRow, PrEditableTableValue } from './types'

export interface PrEditableTableProps {
  /** The columns, in order: what each row asks for. */
  columns?: PrEditableTableColumn[]
  /** The rows, a value per column `key`. */
  modelValue?: PrEditableTableRow[]
  /** Rows at first, in a Blade form without `v-model` (a draft, `old()` after an error). */
  defaultValue?: PrEditableTableRow[]
  /** Native form: each cell posts as `name[row index][column key]`. */
  name?: string
  /** Title of the table, read with it by screen readers. */
  caption?: string
  /** Keeps the `caption` for screen readers only, when a visible title already sits above the table. */
  captionHidden?: boolean
  /** Name of the table when it has no `caption` (prefer `caption`). */
  ariaLabel?: string
  /** Rows that cannot be removed: the table starts with as many empty rows if it has fewer. */
  minRows?: number
  /** Rows at most: past it, « Ajouter une ligne » says the limit instead of adding one. */
  maxRows?: number
  /** Shows the values as text, without fields nor buttons (a submitted answer, its correction). */
  readonly?: boolean
  /**
   * Server errors by cell: Laravel's error bag as it is (`name.0.key`, from `$errors->toArray()`),
   * or `0.key` without `name`; one message or an array of messages. `errors[name]` is shown under
   * the table (« Ajoutez au moins deux lignes »).
   */
  errors?: Record<string, PrFieldError>
  /** Text of the add button. Defaults to « Ajouter une ligne ». */
  addLabel?: string
  /** Shown when the table has no row. */
  emptyText?: string
}

const props = withDefaults(defineProps<PrEditableTableProps>(), {
  columns: () => [],
  modelValue: undefined,
  defaultValue: undefined,
  name: undefined,
  caption: undefined,
  captionHidden: false,
  ariaLabel: undefined,
  minRows: 0,
  maxRows: undefined,
  readonly: false,
  errors: () => ({}),
  addLabel: undefined,
  emptyText: undefined,
})

const emit = defineEmits<{
  'update:modelValue': [rows: PrEditableTableRow[]]
}>()

if (!props.caption && !props.ariaLabel) {
  console.warn('[prisme] PrEditableTable: give the table a `caption` (or an `ariaLabel`), its name for screen readers.')
}

const messages = usePrMessages()
const uid = useId()
const root = ref<HTMLElement | null>(null)
const { message: liveMessage, announce } = useLiveAnnouncer()

function emptyRow(): PrEditableTableRow {
  return Object.fromEntries(props.columns.map((column) => [column.key, column.type === 'number' ? null : '']))
}

// Without a v-model (a Blade form), the table keeps its rows itself.
const { value: modelState, set: setModel } = useFieldValue<PrEditableTableRow[]>(props, () => [])
const rows = computed<PrEditableTableRow[]>(() => modelState.value ?? [])

function commit(next: PrEditableTableRow[]): void {
  setModel(next)
  emit('update:modelValue', next)
}

// A stable key per row: ids, focus and errors follow a row when another one is removed above it.
let nextKey = 0
const rowKeys = ref<number[]>(rows.value.map(() => nextKey++))
watch(() => rows.value.length, (length) => {
  if (rowKeys.value.length > length) rowKeys.value = rowKeys.value.slice(0, length)
  while (rowKeys.value.length < length) rowKeys.value = [...rowKeys.value, nextKey++]
})

// Fewer rows than `minRows`: empty ones are added once, at the start.
if (!props.readonly && rows.value.length < props.minRows) {
  commit([...rows.value, ...Array.from({ length: props.minRows - rows.value.length }, emptyRow)])
}

// Errors point at rows by their index when the form was posted: kept on those rows after a removal.
const errorRowKeys = ref<number[]>([])
watch(() => props.errors, () => {
  errorRowKeys.value = [...rowKeys.value]
}, { immediate: true })

const firstMessage = (error: PrFieldError | undefined) => (Array.isArray(error) ? error[0] : error) || undefined

function cellError(rowIndex: number, column: PrEditableTableColumn): string | undefined {
  const postedIndex = errorRowKeys.value.indexOf(rowKeys.value[rowIndex] ?? -1)
  if (postedIndex === -1) return undefined
  const key = `${postedIndex}.${column.key}`
  return firstMessage(props.errors[props.name ? `${props.name}.${key}` : key] ?? props.errors[key])
}

const tableError = computed(() => (props.name ? firstMessage(props.errors[props.name]) : undefined))

const canRemove = computed(() => rows.value.length > props.minRows)
const full = computed(() => props.maxRows !== undefined && rows.value.length >= props.maxRows)

// Ids by row key and column position: a column key may hold any character.
const cellId = (rowIndex: number, columnIndex: number, part = 'field') => `pr-editable-table-${uid}-${rowKeys.value[rowIndex]}-${columnIndex}-${part}`
const captionId = `pr-editable-table-${uid}-caption`
const tableErrorId = `pr-editable-table-${uid}-error`
const limitId = `pr-editable-table-${uid}-limit`

function describedBy(rowIndex: number, columnIndex: number, column: PrEditableTableColumn): string | undefined {
  return [
    cellError(rowIndex, column) ? cellId(rowIndex, columnIndex, 'error') : undefined,
    column.hint ? cellId(rowIndex, columnIndex, 'hint') : undefined,
  ].filter(Boolean).join(' ') || undefined
}

function fieldName(rowIndex: number, column: PrEditableTableColumn): string | undefined {
  return props.name ? `${props.name}[${rowIndex}][${column.key}]` : undefined
}

function textValue(value: PrEditableTableValue | undefined): string {
  return value === null || value === undefined ? '' : String(value)
}

// A number field shows what is typed while it has the focus: « 1.0 » on its way to « 1.05 » must
// not turn into « 1 » when the row comes back with the number.
const drafts = ref<Record<string, string>>({})

function fieldValue(row: PrEditableTableRow, rowIndex: number, columnIndex: number, column: PrEditableTableColumn): string {
  return drafts.value[cellId(rowIndex, columnIndex)] ?? textValue(row[column.key])
}

function endDraft(rowIndex: number, columnIndex: number): void {
  const others = { ...drafts.value }
  delete others[cellId(rowIndex, columnIndex)]
  drafts.value = others
}

function update(rowIndex: number, columnIndex: number, column: PrEditableTableColumn, event: Event): void {
  const control = event.target as HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
  let value: PrEditableTableValue = control.value
  if (column.type === 'number') {
    drafts.value = { ...drafts.value, [cellId(rowIndex, columnIndex)]: control.value }
    if (control.value === '') {
      value = null
    } else {
      const number = (control as HTMLInputElement).valueAsNumber
      // A number still being typed (« 1e », « - »): nothing to keep yet.
      if (Number.isNaN(number)) return
      value = number
    }
  }
  commit(rows.value.map((row, index) => (index === rowIndex ? { ...row, [column.key]: value } : row)))
}

/** The first field of a row, or the add button when there is no row left (`rowIndex` out of range). */
function focusFirstField(rowIndex: number, total: number): void {
  void nextTick(() => {
    const target = rowIndex >= 0 && rowIndex < total && props.columns.length
      ? root.value?.querySelector<HTMLElement>(`[id="${cellId(rowIndex, 0)}"]`)
      : root.value?.querySelector<HTMLElement>('.pr-editable-table__add')
    target?.focus()
  })
}

// The last row removed, until the next change of rows: « Annuler la suppression » puts it back.
const removed = ref<{ row: PrEditableTableRow, key: number, index: number } | null>(null)

function addRow(): void {
  if (props.readonly) return
  if (full.value) {
    announce(messages.editableTable.maxRows(props.maxRows!))
    return
  }
  removed.value = null
  const next = [...rows.value, emptyRow()]
  commit(next)
  announce(messages.editableTable.added(next.length))
  focusFirstField(next.length - 1, next.length)
}

function removeRow(rowIndex: number): void {
  if (props.readonly || !canRemove.value) return
  const row = rows.value[rowIndex]
  if (!row) return
  removed.value = { row, key: rowKeys.value[rowIndex]!, index: rowIndex }
  const next = rows.value.filter((_, index) => index !== rowIndex)
  rowKeys.value = rowKeys.value.filter((_, index) => index !== rowIndex)
  commit(next)
  announce(messages.editableTable.removed(rowIndex + 1))
  // The row that took its place, else the one above, else the add button.
  focusFirstField(rowIndex < next.length ? rowIndex : rowIndex - 1, next.length)
}

function undoRemove(): void {
  const last = removed.value
  if (!last || full.value) return
  removed.value = null
  const index = Math.min(last.index, rows.value.length)
  const next = [...rows.value]
  next.splice(index, 0, last.row)
  const keys = [...rowKeys.value]
  keys.splice(index, 0, last.key)
  rowKeys.value = keys
  commit(next)
  announce(messages.editableTable.restored(index + 1))
  focusFirstField(index, next.length)
}

// Readonly: the value as the reader understands it, the label of a choice, a date in words.
function displayValue(row: PrEditableTableRow, column: PrEditableTableColumn): string {
  const value = row[column.key]
  if (value === null || value === undefined || value === '') return ''
  if (column.type === 'select') return column.options?.find((option) => option.value === String(value))?.label ?? String(value)
  if (column.type === 'number' && typeof value === 'number') return new Intl.NumberFormat(messages.locale).format(value)
  if (column.type === 'date' && /^\d{4}-\d{2}-\d{2}$/.test(String(value))) {
    return new Intl.DateTimeFormat(messages.locale, { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(`${value}T00:00:00Z`))
  }
  return String(value)
}

const controlClass = 'pr-editable-table__control pr:block pr:w-full pr:min-w-0 pr:min-h-[2.375rem] pr:rounded-[var(--pr-radius-md)] pr:border pr:bg-[var(--pr-color-surface)] pr:px-[var(--pr-space-3)] pr:py-[var(--pr-space-2)] pr:text-[length:var(--pr-font-size-field)] pr:leading-[var(--pr-line-height-tight)] pr:text-[color:var(--pr-color-text)] pr:transition-[border-color] pr:duration-[var(--pr-duration-fast)] pr:placeholder:text-[color:var(--pr-color-text-subtle)] pr:hover:border-[var(--pr-color-border-hover)] pr:focus-visible:outline-2 pr:focus-visible:outline-offset-2 pr:focus-visible:outline-[var(--pr-color-focus)]'
const headerCellClass = 'pr:border-b pr:border-[var(--pr-color-border)] pr:bg-[var(--pr-color-surface-subtle)] pr:p-[var(--pr-space-3)] pr:text-left pr:align-bottom pr:font-[750] pr:text-[color:var(--pr-color-text)]'
const bodyCellClass = 'pr:p-0 pr:align-top pr:@2xl:border-b pr:@2xl:border-[var(--pr-color-border)] pr:@2xl:p-[var(--pr-space-2)]'
const normalBorderClass = 'pr:border-[var(--pr-color-border-strong)]'
const errorBorderClass = 'pr:border-[var(--pr-color-danger)]'
const messageClass = 'pr-field-message pr:m-0 pr:text-[length:var(--pr-font-size-sm)] pr:leading-[var(--pr-line-height-normal)]'
const columnCount = computed(() => props.columns.length + (props.readonly ? 1 : 2))
</script>

<template>
  <!-- A container: the cards or the table follow the room the component has, not the screen (a side panel, PrWorkspace). -->
  <div ref="root" class="pr-editable-table pr:@container pr:grid pr:min-w-0 pr:gap-[var(--pr-space-3)] pr:text-[color:var(--pr-color-text)]" :class="{ 'pr-editable-table--readonly': readonly }">
    <!-- Wide: a real table, scrolled inside its frame if its columns need more room. Narrow: a card per row. -->
    <div class="pr-editable-table__frame pr:min-w-0 pr:@2xl:overflow-x-auto pr:@2xl:rounded-[var(--pr-radius-lg)] pr:@2xl:border pr:@2xl:border-[var(--pr-color-border)] pr:@2xl:bg-[var(--pr-color-surface)]">
      <table
        class="pr-editable-table__table pr:block pr:w-full pr:border-collapse pr:text-[length:var(--pr-font-size-sm)] pr:@2xl:table"
        :aria-label="caption ? undefined : ariaLabel"
        :aria-describedby="tableError ? tableErrorId : undefined"
      >
        <caption
          v-if="caption"
          :id="captionId"
          class="pr-editable-table__caption pr:block pr:pb-[var(--pr-space-3)] pr:text-left pr:font-semibold pr:text-[color:var(--pr-color-text)] pr:@2xl:table-caption pr:@2xl:p-[var(--pr-space-3)]"
          :class="{ 'pr:sr-only': captionHidden }"
        >
          {{ caption }}
        </caption>
        <!-- Kept for screen readers in the cards, where each field shows its own label. -->
        <thead class="pr:sr-only pr:@2xl:not-sr-only pr:@2xl:table-header-group">
          <tr>
            <th scope="col" class="pr:w-[1%] pr:whitespace-nowrap" :class="headerCellClass">{{ messages.editableTable.rowHeader }}</th>
            <th
              v-for="column in columns"
              :key="column.key"
              scope="col"
              :class="headerCellClass"
              :style="column.width ? { width: column.width } : undefined"
            >
              <span class="pr:inline-flex pr:items-baseline pr:gap-[var(--pr-space-1)]">
                {{ column.label }}<span v-if="column.required && !readonly" class="pr:text-[color:var(--pr-color-danger)]" aria-hidden="true">*</span>
              </span>
              <!-- Each field gives this hint itself (aria-describedby): hidden here from screen readers. -->
              <span v-if="column.hint && !readonly" class="pr:block pr:font-normal pr:text-[color:var(--pr-color-text-muted)]" aria-hidden="true">{{ column.hint }}</span>
            </th>
            <th v-if="!readonly" scope="col" class="pr:w-[1%]" :class="headerCellClass"><span class="pr:sr-only">{{ messages.editableTable.actions }}</span></th>
          </tr>
        </thead>
        <tbody class="pr:grid pr:gap-[var(--pr-space-3)] pr:@2xl:table-row-group">
          <tr
            v-for="(row, rowIndex) in rows"
            :key="rowKeys[rowIndex]"
            class="pr-editable-table__row pr:grid pr:min-w-0 pr:gap-[var(--pr-space-3)] pr:rounded-[var(--pr-radius-lg)] pr:border pr:border-[var(--pr-color-border)] pr:bg-[var(--pr-color-surface)] pr:p-[var(--pr-space-3)] pr:@2xl:table-row pr:@2xl:rounded-none pr:@2xl:border-0 pr:@2xl:bg-transparent pr:@2xl:p-0"
          >
            <th scope="row" class="pr-editable-table__row-header pr:block pr:text-left pr:font-semibold pr:text-[color:var(--pr-color-text)] pr:@2xl:table-cell pr:@2xl:text-[color:var(--pr-color-text-muted)] pr:@2xl:tabular-nums" :class="bodyCellClass">
              <span class="pr:@2xl:hidden">{{ messages.editableTable.row(rowIndex + 1) }}</span>
              <span class="pr:hidden pr:@2xl:inline">{{ rowIndex + 1 }}</span>
            </th>
            <td v-for="(column, columnIndex) in columns" :key="column.key" class="pr-editable-table__cell pr:block pr:min-w-0 pr:@2xl:table-cell" :class="bodyCellClass">
              <div class="pr:grid pr:min-w-0 pr:gap-[var(--pr-space-1)]">
                <template v-if="readonly">
                  <!-- The column's name, in the cards only: the header gives it in the table. -->
                  <span class="pr:font-semibold pr:@2xl:hidden">{{ column.label }}</span>
                  <span v-if="displayValue(row, column)" class="pr-editable-table__value pr:whitespace-pre-line pr:[overflow-wrap:anywhere]">{{ displayValue(row, column) }}</span>
                  <span v-else class="pr-editable-table__value pr:text-[color:var(--pr-color-text-muted)]">{{ messages.editableTable.emptyValue }}</span>
                </template>
                <template v-else>
                  <label :for="cellId(rowIndex, columnIndex)" class="pr-editable-table__label pr:inline-flex pr:w-fit pr:items-baseline pr:gap-[var(--pr-space-1)] pr:font-semibold pr:@2xl:hidden">
                    {{ column.label }}<span v-if="column.required" class="pr:text-[color:var(--pr-color-danger)]" aria-hidden="true">*</span>
                  </label>
                  <textarea
                    v-if="column.type === 'textarea'"
                    :id="cellId(rowIndex, columnIndex)"
                    :class="[controlClass, cellError(rowIndex, column) ? errorBorderClass : normalBorderClass]"
                    class="pr:resize-y pr:[field-sizing:content] pr:min-h-[4.5rem]"
                    rows="2"
                    :name="fieldName(rowIndex, column)"
                    :value="textValue(row[column.key])"
                    :placeholder="column.placeholder"
                    :required="column.required"
                    :aria-label="messages.editableTable.cell(column.label, rowIndex + 1)"
                    :aria-invalid="cellError(rowIndex, column) ? 'true' : undefined"
                    :aria-describedby="describedBy(rowIndex, columnIndex, column)"
                    @input="update(rowIndex, columnIndex, column, $event)"
                  />
                  <select
                    v-else-if="column.type === 'select'"
                    :id="cellId(rowIndex, columnIndex)"
                    :class="[controlClass, cellError(rowIndex, column) ? errorBorderClass : normalBorderClass]"
                    class="pr:cursor-pointer"
                    :name="fieldName(rowIndex, column)"
                    :value="textValue(row[column.key])"
                    :required="column.required"
                    :aria-label="messages.editableTable.cell(column.label, rowIndex + 1)"
                    :aria-invalid="cellError(rowIndex, column) ? 'true' : undefined"
                    :aria-describedby="describedBy(rowIndex, columnIndex, column)"
                    @change="update(rowIndex, columnIndex, column, $event)"
                  >
                    <option value="">{{ column.placeholder ?? messages.common.select }}</option>
                    <option v-for="option in column.options ?? []" :key="option.value" :value="option.value">{{ option.label }}</option>
                  </select>
                  <input
                    v-else
                    :id="cellId(rowIndex, columnIndex)"
                    :class="[controlClass, cellError(rowIndex, column) ? errorBorderClass : normalBorderClass]"
                    :type="column.type ?? 'text'"
                    :inputmode="column.type === 'number' ? 'decimal' : undefined"
                    :name="fieldName(rowIndex, column)"
                    :value="fieldValue(row, rowIndex, columnIndex, column)"
                    :placeholder="column.placeholder"
                    :required="column.required"
                    :min="column.min"
                    :max="column.max"
                    :step="column.type === 'number' ? (column.step ?? 'any') : undefined"
                    :aria-label="messages.editableTable.cell(column.label, rowIndex + 1)"
                    :aria-invalid="cellError(rowIndex, column) ? 'true' : undefined"
                    :aria-describedby="describedBy(rowIndex, columnIndex, column)"
                    @input="update(rowIndex, columnIndex, column, $event)"
                    @blur="endDraft(rowIndex, columnIndex)"
                  >
                  <!-- Shown under each field in the cards, in the header in the table: read with the field in both. -->
                  <p v-if="column.hint" :id="cellId(rowIndex, columnIndex, 'hint')" class="pr:text-[color:var(--pr-color-text-muted)] pr:@2xl:sr-only" :class="messageClass">{{ column.hint }}</p>
                  <p v-if="cellError(rowIndex, column)" :id="cellId(rowIndex, columnIndex, 'error')" class="pr-field-message--error pr:text-[color:var(--pr-color-danger)]" :class="messageClass">{{ cellError(rowIndex, column) }}</p>
                </template>
              </div>
            </td>
            <td v-if="!readonly" class="pr-editable-table__actions pr:block pr:@2xl:table-cell" :class="bodyCellClass">
              <PrButton
                v-if="canRemove"
                class="pr-editable-table__remove"
                variant="ghost"
                tone="danger"
                size="sm"
                :icon="Trash2"
                :aria-label="messages.editableTable.remove(rowIndex + 1)"
                @click="removeRow(rowIndex)"
              >
                <span class="pr:@2xl:sr-only">{{ messages.editableTable.removeShort }}</span>
              </PrButton>
            </td>
          </tr>
          <tr v-if="!rows.length" class="pr:block pr:@2xl:table-row">
            <td :colspan="columnCount" class="pr-editable-table__empty pr:block pr:rounded-[var(--pr-radius-lg)] pr:border pr:border-dashed pr:border-[var(--pr-color-border-strong)] pr:p-[var(--pr-space-4)] pr:text-center pr:text-[color:var(--pr-color-text-muted)] pr:@2xl:table-cell pr:@2xl:rounded-none pr:@2xl:border-0">
              {{ emptyText ?? messages.editableTable.empty }}
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <p v-if="tableError" :id="tableErrorId" class="pr-field-message--error pr:text-[color:var(--pr-color-danger)]" :class="messageClass">{{ tableError }}</p>

    <div v-if="!readonly" class="pr-editable-table__footer pr:flex pr:flex-wrap pr:items-center pr:gap-[var(--pr-space-3)]">
      <!-- aria-disabled, not disabled: at the limit the button stays focusable and reads the limit (aria-describedby). -->
      <PrButton
        class="pr-editable-table__add"
        variant="secondary"
        :icon="Plus"
        :aria-disabled="full ? 'true' : undefined"
        :aria-describedby="full ? limitId : undefined"
        @click="addRow"
      >
        {{ addLabel ?? messages.editableTable.add }}
      </PrButton>
      <span v-if="full" :id="limitId" class="pr:text-[color:var(--pr-color-text-muted)]" :class="messageClass">{{ messages.editableTable.maxRows(maxRows!) }}</span>
      <!-- No time limit to undo (WCAG 2.2.1): the offer stays until the next row is added or removed. -->
      <span v-if="removed" class="pr-editable-table__removed pr:inline-flex pr:flex-wrap pr:items-center pr:gap-[var(--pr-space-2)]">
        <span :class="messageClass">{{ messages.editableTable.removed(removed.index + 1) }}</span>
        <PrButton class="pr-editable-table__undo" variant="ghost" size="sm" :icon="Undo2" :disabled="full" @click="undoRemove">
          {{ messages.editableTable.undo }}
        </PrButton>
      </span>
    </div>

    <p class="pr:sr-only" role="status">{{ liveMessage }}</p>
  </div>
</template>
