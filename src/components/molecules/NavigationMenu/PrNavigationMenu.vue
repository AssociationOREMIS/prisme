<script setup lang="ts">
import { ChevronDown } from '@lucide/vue'
import { computed, ref, useId } from 'vue'
import { PrLink, type PrLinkTo } from '../../atoms/Link'
import { isCurrentAddress } from '../../atoms/Link/currentAddress'
import { PrDropdownMenu } from '../DropdownMenu'
import { usePrMessages } from '../../../i18n/context'
import { usePrNavigationOrientation } from './context'

export interface PrNavigationMenuItem {
  label: string
  /** Address of the page. */
  href?: string
  /** Route of the app's Vue Router, instead of `href`: navigates without reloading (see `PrLink`). */
  to?: PrLinkTo
  /**
   * Marks the current page. Worked out when omitted: from the router with `to`, otherwise by
   * comparing `href` with the address (sub-pages too, never for `/`), as `PrSidebarItem` does.
   */
  active?: boolean
  /**
   * The links of a group (« Qui sommes-nous ? »), one level deep: the item is then a button that
   * opens them in a menu when horizontal, and a titled group of links when vertical (the menu of a
   * phone). Its own `href` and `to` are not used.
   */
  children?: PrNavigationMenuItem[]
}

/**
 * The links of a navigation with active-state detection, on one level, or two with `children`:
 * a group opens a menu on wide screens (a `PrDropdownMenu`) and becomes a titled list in the menu
 * of a phone. Not reka-ui's `NavigationMenu` (mega menus).
 */
export interface PrNavigationMenuProps {
  items?: PrNavigationMenuItem[]
  /** Name for screen readers (the element shows no text of its own). */
  ariaLabel?: string
  /**
   * `default`: links on a grey hover, the active one on a light primary background.
   * `subtle`: plain text links for a site header; the active one in the primary color and
   * underlined (not by its color alone, WCAG 1.4.1).
   */
  variant?: 'default' | 'subtle'
  /**
   * `horizontal` (default): links side by side, wrapping onto a new line when they run out of
   * room. `vertical`: one link per line, the whole width, large touch targets: the menu of a
   * phone. Inside a `PrNavbarMenu`, vertical unless set otherwise.
   */
  orientation?: 'horizontal' | 'vertical'
  /**
   * Horizontal: a group opens its menu as soon as the mouse rests on it (see `PrDropdownMenu`
   * `openOnHover`), and only one is open at a time. A touch screen and the keyboard still open it,
   * a click pins it. On by default; `false` opens a group on a click only.
   */
  openOnHover?: boolean
}

const props = withDefaults(defineProps<PrNavigationMenuProps>(), {
  items: () => [],
  ariaLabel: undefined,
  variant: 'default',
  orientation: undefined,
  openOnHover: true,
})

// The group whose menu is open: moving to the next one closes the previous one at once.
const openGroup = ref<number | null>(null)
function setGroupOpen(index: number, open: boolean) {
  if (open) openGroup.value = index
  else if (openGroup.value === index) openGroup.value = null
}

const messages = usePrMessages()
const inherited = usePrNavigationOrientation()
const orientation = computed(() => props.orientation ?? inherited ?? 'horizontal')
const generatedId = useId()

/** A group is current when one of its links is: shown on its button (not by color alone). */
function isGroupCurrent(group: PrNavigationMenuItem): boolean {
  return (group.children ?? []).some(child => child.active ?? (child.href !== undefined && isCurrentAddress(child.href)))
}

function itemKey(item: PrNavigationMenuItem): string {
  return item.href ?? (item.to !== undefined ? JSON.stringify(item.to) : item.label)
}

const linkBaseClass = 'pr-navigation-menu__link pr:inline-flex pr:items-center pr:rounded-[var(--pr-radius-md)] pr:no-underline pr:focus-visible:outline-2 pr:focus-visible:outline-offset-2 pr:focus-visible:outline-[var(--pr-color-focus)] pr:[overflow-wrap:break-word]'

// The current page is styled from `data-current`, set by PrLink: the same rule whether the
// link was found current by the router or by the address.
const variantClass = {
  default: 'pr:px-[var(--pr-space-3)] pr:font-[650] pr:text-[color:var(--pr-color-text-muted)] pr:hover:bg-[var(--pr-color-surface-subtle)] pr:hover:text-[color:var(--pr-color-text)] pr:data-[current=true]:bg-[var(--pr-color-primary-soft)] pr:data-[current=true]:text-[color:var(--pr-color-primary)]',
  subtle: 'pr:px-[var(--pr-space-4)] pr:font-medium pr:text-[color:var(--pr-color-text)] pr:underline-offset-[6px] pr:decoration-2 pr:hover:underline pr:data-[current=true]:text-[color:var(--pr-color-primary)] pr:data-[current=true]:underline',
} as const

// Vertical: a phone menu, every link a full-width row of 44 px at least (WCAG 2.5.5), in the
// regular text size; the current one also gets the soft primary background.
const orientationClass = {
  horizontal: 'pr:min-h-[2.375rem] pr:text-[length:var(--pr-font-size-sm)]',
  vertical: 'pr:w-full pr:min-h-[2.75rem] pr:text-[length:var(--pr-font-size-md)] pr:data-[current=true]:bg-[var(--pr-color-primary-soft)]',
} as const
</script>

<template>
  <nav
    class="pr-navigation-menu pr:gap-[var(--pr-space-1)]"
    :class="[
      `pr-navigation-menu--${variant}`,
      `pr-navigation-menu--${orientation}`,
      orientation === 'vertical' ? 'pr:flex pr:flex-col pr:items-stretch' : 'pr:inline-flex pr:flex-wrap pr:items-center',
    ]"
    :aria-label="ariaLabel ?? messages.navigationMenu.label"
  >
    <template v-for="(item, index) in items" :key="itemKey(item)">
      <!-- A group on a wide screen: a button opening its links, as on most public sites. -->
      <PrDropdownMenu
        v-if="item.children?.length && orientation === 'horizontal'"
        align="start"
        :label="item.label"
        :open-on-hover="openOnHover"
        :open="openGroup === index"
        @update:open="setGroupOpen(index, $event)"
      >
        <template #trigger>
          <button
            type="button"
            class="pr-navigation-menu__trigger pr:cursor-pointer pr:gap-[var(--pr-space-1)] pr:border-0 pr:bg-transparent pr:font-[inherit]"
            :class="[linkBaseClass, variantClass[variant], orientationClass.horizontal]"
            :data-current="isGroupCurrent(item) ? 'true' : undefined"
          >
            {{ item.label }}
            <ChevronDown class="pr-navigation-menu__chevron pr:shrink-0" :size="16" aria-hidden="true" />
          </button>
        </template>
        <template #default="{ item: menuItem, itemClass }">
          <component :is="menuItem" v-for="child in item.children" :key="itemKey(child)" as-child :class="itemClass">
            <PrLink class="pr:no-underline pr:data-[current=true]:text-[color:var(--pr-color-primary)]" :href="child.href" :to="child.to" :current="child.active" current-detection>
              {{ child.label }}
            </PrLink>
          </component>
        </template>
      </PrDropdownMenu>

      <!-- A group in a vertical menu (a phone): its title, then its links, every one visible. -->
      <div
        v-else-if="item.children?.length"
        role="group"
        :aria-labelledby="`pr-navigation-menu-${generatedId}-${index}`"
        class="pr-navigation-menu__group pr:mt-[var(--pr-space-3)] pr:grid pr:gap-[var(--pr-space-1)]"
      >
        <p
          :id="`pr-navigation-menu-${generatedId}-${index}`"
          class="pr-navigation-menu__group-title pr:m-0 pr:px-[var(--pr-space-4)] pr:text-[length:var(--pr-font-size-xs)] pr:font-bold pr:uppercase pr:tracking-[0.04em] pr:text-[color:var(--pr-color-text-muted)]"
        >
          {{ item.label }}
        </p>
        <PrLink
          v-for="child in item.children"
          :key="itemKey(child)"
          :class="[linkBaseClass, variantClass[variant], orientationClass[orientation]]"
          :href="child.href"
          :to="child.to"
          :current="child.active"
          current-detection
        >
          {{ child.label }}
        </PrLink>
      </div>

      <PrLink
        v-else
        :class="[linkBaseClass, variantClass[variant], orientationClass[orientation]]"
        :href="item.href"
        :to="item.to"
        :current="item.active"
        current-detection
      >
        {{ item.label }}
      </PrLink>
    </template>
  </nav>
</template>
