<script setup lang="ts">
import { computed, inject, nextTick, onBeforeUnmount, onMounted, provide, ref, shallowRef, watch } from 'vue'
import { prAppShellContextKey } from '../../layouts/AppShell/appShellContext'
import PrSidebarCollapseButton from './PrSidebarCollapseButton.vue'
import { prSidebarContextKey } from './sidebarContext'
import { prSidebarDrawer, type PrSidebarDrawer } from './sidebarDrawer'
import { usePrMessages } from '../../../i18n/context'

export interface PrSidebarProps {
  /** Name for screen readers (the element shows no text of its own). */
  ariaLabel?: string
  collapsible?: boolean
  collapsed?: boolean
  defaultCollapsed?: boolean
  /**
   * What a phone shows (below 48.75em, 780 px at the usual text size). `rail` (default): a column of
   * icons, opened by its « Menu » button. `drawer`: no column, the page takes the full width and the
   * menu opens from a « Menu » button that `PrNavbar` shows by itself, so the page needs one.
   */
  mobile?: 'rail' | 'drawer'
}

const props = withDefaults(defineProps<PrSidebarProps>(), {
  ariaLabel: undefined,
  collapsible: true,
  collapsed: undefined,
  defaultCollapsed: undefined,
  mobile: 'rail',
})

const messages = usePrMessages()

const emit = defineEmits<{
  'update:collapsed': [value: boolean]
}>()

// 780 px at the usual text size, in em to follow the text size set in the browser: a menu as wide as
// its text would leave no room for the page. Exactly the query of Tailwind's `max-[48.75em]`: at
// 780 px sharp, the script and the classes have to agree.
const MOBILE_QUERY = 'not all and (min-width: 48.75em)'

// Optional bridge: when nested in a PrAppShell without an explicit `collapsed`
// prop, the sidebar mirrors the shell's collapse state so the pre-wired
// composition keeps working. It's never required for PrSidebar to function.
const shell = inject(prAppShellContextKey, null)

const isMobile = ref(typeof window !== 'undefined' && window.matchMedia(MOBILE_QUERY).matches)
let mediaQuery: MediaQueryList | undefined

function handleMediaChange(event: MediaQueryListEvent) {
  isMobile.value = event.matches
}

onMounted(() => {
  mediaQuery = window.matchMedia(MOBILE_QUERY)
  isMobile.value = mediaQuery.matches
  mediaQuery.addEventListener('change', handleMediaChange)
})

onBeforeUnmount(() => {
  mediaQuery?.removeEventListener('change', handleMediaChange)
})

const internalCollapsed = ref(props.defaultCollapsed ?? shell?.collapsed.value ?? isMobile.value)

const collapsed = computed({
  get: () => props.collapsed ?? shell?.collapsed.value ?? internalCollapsed.value,
  set: (value) => {
    internalCollapsed.value = value
    emit('update:collapsed', value)
    if (props.collapsed === undefined) {
      shell?.setCollapsed(value)
    }
  },
})

const mobileExpanded = ref(false)
const isNarrow = computed(() => (isMobile.value ? !mobileExpanded.value : collapsed.value))

function toggle() {
  if (isMobile.value) {
    mobileExpanded.value = !mobileExpanded.value
    return
  }
  collapsed.value = !collapsed.value
}

// Opened from an entry whose sub-items a narrow sidebar hides. A sidebar without its button
// (`collapsible` off) stays narrow on a computer: nothing would fold it back.
function expand() {
  if (isMobile.value) {
    opener = activeElement()
    mobileExpanded.value = true
  }
  else if (props.collapsible) collapsed.value = false
}

function closeMobileFlyout() {
  if (isMobile.value) {
    mobileExpanded.value = false
  }
}

function handleKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape') {
    closeMobileFlyout()
  }
}

// Escape is only listened to while the mobile flyout is open.
watch(mobileExpanded, (open) => {
  if (open) window.addEventListener('keydown', handleKeydown)
  else window.removeEventListener('keydown', handleKeydown)
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', handleKeydown)
})

// The drawer is opened by a button of PrNavbar, often in another part of the page: the focus goes
// into the menu, and back to that button when the menu closes with the focus inside.
const panel = ref<HTMLElement | null>(null)
// The entry that opened the menu, for the focus when `collapsible` is off: the close button then goes
// away with the open menu.
let opener: Element | null = null

function activeElement() {
  // Inside a shadow root (mountPrismeIsolated), the document only sees the host.
  return ((panel.value?.getRootNode() ?? document) as Document | ShadowRoot).activeElement
}

const drawer: PrSidebarDrawer = { open: mobileExpanded, trigger: shallowRef(null), toggle }
const isDrawer = computed(() => props.mobile === 'drawer' && isMobile.value)

function removeDrawer() {
  if (prSidebarDrawer.value === drawer) prSidebarDrawer.value = undefined
}

watch(isDrawer, (active) => {
  if (active) prSidebarDrawer.value = drawer
  else removeDrawer()
}, { immediate: true })
onBeforeUnmount(removeDrawer)

watch(mobileExpanded, async (open) => {
  if (!isDrawer.value) {
    if (!open && !props.collapsible && activeElement()?.matches('.pr-sidebar__collapse')) {
      (opener as HTMLElement | null)?.focus({ preventScroll: true })
    }
    return
  }
  if (!open) {
    if (panel.value?.contains(activeElement())) drawer.trigger.value?.focus({ preventScroll: true })
    return
  }
  await nextTick()
  panel.value?.querySelector<HTMLElement>('.pr-sidebar__collapse')?.focus({ preventScroll: true })
})

// The open flyout covers the page: tabbing out of it would land on content hidden behind the
// backdrop, so leaving it with the focus closes it.
function handleFocusOut(event: FocusEvent) {
  const next = event.relatedTarget
  // The drawer's own button closes it on click: closed here first, that click would open it again.
  // In a shadow root of its own, only the host of that root is seen from here.
  const trigger = drawer.trigger.value
  if (next && trigger && (next === trigger || next === (trigger.getRootNode() as ShadowRoot).host)) return
  if (mobileExpanded.value && next instanceof Node && !(event.currentTarget as HTMLElement).contains(next)) {
    closeMobileFlyout()
  }
}

provide(prSidebarContextKey, {
  collapsed,
  isNarrow,
  isMobile,
  toggle,
  expand,
  closeMobileFlyout,
})
</script>

<template>
  <!-- Short screen: the navbar has scrolled away with the page, so its height no longer counts here
       (sidebar, open menu and backdrop start at the very top), and the open menu covers it. -->
  <div
    v-if="isMobile && mobileExpanded"
    class="pr-sidebar__backdrop pr:[@media(max-height:31.25em)]:[--pr-navbar-height:0rem] pr:fixed pr:inset-0 pr:top-[var(--pr-navbar-height)] pr:z-[44] pr:[@media(max-height:31.25em)]:z-[51] pr:bg-[var(--pr-color-overlay)] pr:animate-[pr-fade-in_150ms_var(--pr-ease-standard)]"
    aria-hidden="true"
    @click="closeMobileFlyout"
  />
  <div
    ref="panel"
    class="pr-sidebar pr:[@media(max-height:31.25em)]:[--pr-navbar-height:0rem] pr:sticky pr:top-[var(--pr-navbar-height)] pr:col-[1] pr:row-[2] pr:z-[40] pr:flex pr:h-[calc(100svh-var(--pr-navbar-height))] pr:max-h-full pr:w-[var(--pr-sidebar-width)] pr:flex-col pr:border-r pr:border-[var(--pr-color-border)] pr:bg-[var(--pr-color-background)] pr:text-[color:var(--pr-color-text)] pr:transition-[width] pr:duration-[var(--pr-duration-fast)] pr:ease-[var(--pr-ease-standard)] pr:data-[collapsed=true]:w-[var(--pr-sidebar-collapsed-width)] pr:data-[collapsed=true]:[&_.pr-sidebar-item\_\_link]:min-h-12 pr:data-[collapsed=true]:[&_.pr-sidebar-item\_\_link]:justify-center pr:data-[collapsed=true]:[&_.pr-sidebar-item\_\_link]:px-0 pr:data-[collapsed=true]:[&_.pr-sidebar-item\_\_link]:py-0 pr:data-[collapsed=true]:[&_.pr-sidebar-item\_\_body]:hidden pr:data-[collapsed=true]:[&_.pr-sidebar-item\_\_chevron]:hidden pr:data-[collapsed=true]:[&_.pr-sidebar-item\_\_subitems]:hidden pr:data-[collapsed=true]:[&_.pr-sidebar\_\_collapse-label]:hidden pr:max-[48.75em]:w-[var(--pr-sidebar-collapsed-width)] pr:max-[48.75em]:[&_.pr-sidebar-item\_\_link]:min-h-12 pr:max-[48.75em]:[&_.pr-sidebar-item\_\_link]:justify-center pr:max-[48.75em]:[&_.pr-sidebar-item\_\_link]:px-0 pr:max-[48.75em]:[&_.pr-sidebar-item\_\_link]:py-0 pr:max-[48.75em]:[&_.pr-sidebar-item\_\_body]:hidden pr:max-[48.75em]:[&_.pr-sidebar-item\_\_chevron]:hidden pr:max-[48.75em]:[&_.pr-sidebar-item\_\_subitems]:hidden pr:max-[48.75em]:[&_.pr-sidebar\_\_collapse-label]:hidden pr:max-[48.75em]:data-[mobile-expanded=true]:fixed pr:max-[48.75em]:data-[mobile-expanded=true]:inset-[var(--pr-navbar-height)_auto_0_0] pr:max-[48.75em]:data-[mobile-expanded=true]:z-[45] pr:max-[48.75em]:data-[mobile-expanded=true]:[@media(max-height:31.25em)]:z-[52] pr:max-[48.75em]:data-[mobile=drawer]:data-[mobile-expanded=false]:hidden pr:max-[48.75em]:[&_.pr-sidebar-item\_\_icon-box]:size-[min(2.25rem,max(36px,11vw))] pr:max-[48.75em]:data-[mobile-expanded=true]:h-[calc(100svh-var(--pr-navbar-height))] pr:max-[48.75em]:data-[mobile-expanded=true]:w-[min(var(--pr-sidebar-width),calc(100vw-min(3rem,48px)))] pr:max-[48.75em]:data-[mobile-expanded=true]:shadow-[var(--pr-shadow-md)] pr:max-[48.75em]:data-[mobile-expanded=true]:[&_.pr-sidebar-item\_\_link]:justify-start pr:max-[48.75em]:data-[mobile-expanded=true]:[&_.pr-sidebar-item\_\_body]:grid pr:max-[48.75em]:data-[mobile-expanded=true]:[&_.pr-sidebar-item\_\_chevron]:block pr:max-[48.75em]:data-[mobile-expanded=true]:[&_.pr-sidebar-item\_\_subitems]:grid pr:max-[48.75em]:data-[mobile-expanded=true]:[&_.pr-sidebar\_\_collapse-label]:inline"
    :data-collapsed="collapsed ? 'true' : 'false'"
    :data-mobile="mobile"
    :data-mobile-expanded="mobileExpanded ? 'true' : 'false'"
    @focusout="handleFocusOut"
  >
    <!-- On a phone the button comes first: at the bottom of the icons, nobody saw it. An open menu
         always has it, even with `collapsible` off: an entry with sub-items opens it too. -->
    <PrSidebarCollapseButton v-if="isMobile && (collapsible || mobile === 'drawer' || mobileExpanded)" />
    <div class="pr-sidebar__scroll pr:min-h-0 pr:flex-auto pr:overflow-y-auto pr:px-[var(--pr-space-4)] pr:max-[48.75em]:px-[min(var(--pr-space-4),16px)] pr:py-[var(--pr-space-5)]">
      <nav class="pr-sidebar__nav pr:grid pr:gap-[var(--pr-space-2)]" :aria-label="ariaLabel ?? messages.sidebar.label">
        <slot />
      </nav>
    </div>

    <div v-if="$slots.footer" class="pr-sidebar__footer pr:grid pr:gap-[var(--pr-space-2)] pr:p-[var(--pr-space-3)]">
      <slot name="footer" />
    </div>
    <PrSidebarCollapseButton v-if="collapsible && !isMobile" />
  </div>
</template>
