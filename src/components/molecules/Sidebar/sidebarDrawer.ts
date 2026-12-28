import { shallowRef, type Ref, type ShallowRef } from 'vue'

export interface PrSidebarDrawer {
  open: Ref<boolean>
  /** The button that opens it: it gets the focus back. */
  trigger: ShallowRef<HTMLElement | null>
  toggle: () => void
}

/**
 * The `PrSidebar mobile="drawer"` of the page while it shows as a drawer. Shared by the module and not
 * by provide/inject: in a Blade page, PrNavbar and PrSidebar have no common Prisme parent.
 */
export const prSidebarDrawer = shallowRef<PrSidebarDrawer>()
