/** A cell's value: text, a date (YYYY-MM-DD) or a choice as a string, a number (`null` when empty). */
export type PrEditableTableValue = string | number | null

/** A row: a value per column `key`. Other fields (an `id`) are kept as they are. */
export type PrEditableTableRow = Record<string, PrEditableTableValue | undefined>

export interface PrEditableTableOption {
  label: string
  value: string
}

export interface PrEditableTableColumn {
  /** Field of the row, and the last part of the posted name (`name[0][key]`). */
  key: string
  /** Column header; each field is named « label, ligne N ». */
  label: string
  /** `text` by default. `textarea` for a few lines, `select` with `options`. */
  type?: 'text' | 'textarea' | 'number' | 'date' | 'select'
  /** The choices of a `select` column. */
  options?: PrEditableTableOption[]
  required?: boolean
  /** Width of the column in the wide layout (`12rem`, `30%`). */
  width?: string
  /** A short help under the header (the wide layout) or under each field (the cards). */
  hint?: string
  placeholder?: string
  /** Bounds of a `number` or `date` column, and the step of a `number` one. */
  min?: number | string
  max?: number | string
  step?: number
}
