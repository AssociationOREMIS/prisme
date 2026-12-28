export const sidebarIconBaseClass = [
  'pr-sidebar-item__icon-box pr:relative pr:inline-grid pr:size-9 pr:shrink-0 pr:place-items-center',
  'pr:rounded-[var(--pr-radius-lg)] pr:transition-[background-color,color]',
  'pr:duration-[var(--pr-duration-fast)] pr:ease-[var(--pr-ease-standard)]',
].join(' ')

// In rem, to grow with the text. The column of icons of a phone does not grow as much: a taller badge
// goes up there (same place with the usual text) rather than over the icon.
export const sidebarIconBadgeCountClass = [
  'pr-sidebar-item__badge pr:absolute pr:-top-1 pr:max-[48.75em]:top-[calc(16px-1.25rem)] pr:-right-1 pr:z-[1] pr:inline-flex pr:h-5 pr:min-w-5',
  'pr:items-center pr:justify-center pr:rounded-[var(--pr-radius-full)] pr:border-2 pr:border-[var(--pr-color-background)]',
  'pr:bg-[var(--pr-color-danger-solid)] pr:px-[0.1875rem] pr:text-[0.625rem] pr:font-[750] pr:leading-none pr:text-[color:var(--pr-neutral-0)]',
].join(' ')

export const sidebarIconBadgeDotClass = [
  'pr-sidebar-item__badge-dot pr:absolute pr:top-0 pr:right-0 pr:z-[1] pr:size-2.5 pr:rounded-[var(--pr-radius-full)]',
  'pr:border-2 pr:border-[var(--pr-color-background)] pr:bg-[var(--pr-color-danger)]',
].join(' ')

export const sidebarIconInactiveClass = [
  'pr:bg-[var(--pr-color-surface-subtle)] pr:text-[color:var(--pr-color-text-muted)]',
  'pr:group-hover/sidebar-item:bg-[var(--pr-color-border)]',
  'pr:group-hover/sidebar-item:text-[color:var(--pr-color-text)]',
].join(' ')

export const sidebarIconActiveClass =
  // The data/formation green, dark enough in the light theme for its white icon (4.56:1) and to
  // stand out from the sidebar and the inactive boxes (4.16:1). In the dark theme the green stays
  // light and the icon turns dark. The entry is also marked by aria-current and, when the label
  // shows, by its bolder weight.
  'pr-sidebar-item__icon-box--active pr:bg-[var(--pr-color-sidebar-active)] pr:text-[color:var(--pr-color-sidebar-active-contrast)]'
