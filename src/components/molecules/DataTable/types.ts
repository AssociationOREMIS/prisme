export interface PrDataTableColumn {
  key: string
  label: string
  sortable?: boolean
  filterable?: boolean
  hideable?: boolean
  hidden?: boolean
  class?: string
  headerClass?: string
  align?: 'left' | 'center' | 'right'
  width?: string
  formatter?: (value: unknown, row: Record<string, unknown>, column: PrDataTableColumn) => unknown
}

export interface PrDataTableRowAction {
  label: string
  /** `danger` colors a destructive action (Supprimer), like PrButton's `tone`. */
  tone?: 'danger'
  disabled?: boolean
}

export interface PrDataTableSort {
  key: string
  direction: 'asc' | 'desc'
}

export interface PrDataTableProps {
  /**
   * Title of the table (its `<caption>`), which screen readers announce with it: « Bénévoles
   * inscrits ». Shown above the table, or read only with `captionHidden`. A table without a caption
   * nor an `aria-label` warns in the console.
   */
  caption?: string
  /** Keeps the `caption` for screen readers only, when a visible title already sits above the table. */
  captionHidden?: boolean
  /** Name of the table when it has no `caption` (prefer `caption`). */
  ariaLabel?: string
  /**
   * Key of the column that names each row (the person's name): its cells become row headers
   * (`<th scope="row">`), read with every other cell of the row.
   */
  rowHeaderKey?: string
  /** Name of a row's actions button. Defaults to « Actions pour » and the row's first visible column. */
  actionsLabel?: (row: Record<string, unknown>) => string
  columns?: PrDataTableColumn[]
  rows?: Record<string, unknown>[]
  rowKey?: string
  loading?: boolean
  /** Shown when the table has no row at all. */
  emptyText?: string
  /** Shown when the search filter matches no row (« Aucun bénévole ne correspond »). Defaults to « Aucun résultat ». */
  noResultsMessage?: string
  pageSize?: number
  pageSizeOptions?: number[]
  selectable?: boolean
  hidePagination?: boolean
  hideViewOptions?: boolean
  /**
   * Keeps the scroll position when the page of the table changes. By default, the new page shows from
   * its first row when the top of the table is out of sight above (a long page on a phone).
   */
  keepScrollPosition?: boolean
  /** Shows « 3 lignes sélectionnées sur 40 » under a `selectable` table. */
  showSelectedRowsCount?: boolean
  filterKey?: string
  filterPlaceholder?: string
  /**
   * Visible label above the search field (RGAA 11.2). Without it the field is named by its placeholder
   * only (`aria-label`), which disappears once something is typed.
   */
  filterLabel?: string
  rowActions?: PrDataTableRowAction[]
  /**
   * When true, `rows` is expected to already contain only the current
   * page (sorted and filtered by the backend). Pagination, sorting and
   * filtering are no longer computed locally: `page`, `sort` and `filter`
   * become controlled inputs, and their changes are emitted instead of
   * applied, so the parent can refetch from the server.
   *
   * One action may change two of them (a filter also goes back to page 1, emitted first): fetch in a
   * single `watch` on the four values rather than in each event, for one request per action. When the
   * app itself changes the sort, the filter or the page size, the page stays the one it gives.
   */
  serverSide?: boolean
  /** Total row count across all pages. Required when `serverSide` is true. */
  totalRows?: number
  /** Controlled current page, used when `serverSide` is true. */
  page?: number
  /** Controlled sort state, used when `serverSide` is true. */
  sort?: PrDataTableSort | null
  /** Controlled filter value, used when `serverSide` is true. */
  filter?: string
}
