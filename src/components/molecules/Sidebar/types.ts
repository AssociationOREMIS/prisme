import type { Component } from 'vue'

export interface PrSidebarItemProps {
  as?: string | Component
  href?: string
  icon: Component
  label: string
  description?: string
  /**
   * `_blank` opens the link in a new tab (a public site beside the back-office): the item then
   * says it with a small icon and « (nouvel onglet) » for screen readers (RGAA 13.2).
   */
  target?: string
  /** `rel` of the link (`noopener` by default with `target="_blank"`). */
  rel?: string
  active?: boolean
  disabled?: boolean
  expanded?: boolean
  defaultExpanded?: boolean
  /** Displays a red counter badge on the icon (e.g. pending items). Capped at `badgeMax`. */
  badgeCount?: number
  badgeMax?: number
  /** Displays a plain red dot badge, for a "there's something new" indicator with no exact count. */
  badgeDot?: boolean
}

export interface PrSidebarSubItemProps {
  as?: string | Component
  href?: string
  icon: Component
  label: string
  description?: string
  active?: boolean
  disabled?: boolean
  badgeCount?: number
  badgeMax?: number
  badgeDot?: boolean
}
