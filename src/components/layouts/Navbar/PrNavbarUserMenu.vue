<script setup lang="ts">
import { ChevronDown } from '@lucide/vue'
import { computed, ref, useId, type Component } from 'vue'
import PrAvatar from '../../atoms/Avatar/PrAvatar.vue'
import PrDropdownMenu from '../../molecules/DropdownMenu/PrDropdownMenu.vue'
import { usePrMessages } from '../../../i18n/context'

export interface PrNavbarUserMenuProps {
  /** Full display name, shown in the trigger and in the dropdown header. */
  name: string
  /** Appended in parentheses after the name (e.g. a member/staff identifier). */
  identifier?: string
  /** Shown as a muted line in the dropdown header. */
  email?: string
  /** Joined with " | " as the last muted line in the dropdown header. */
  roles?: string[]
  /** Shown instead of `roles` when it's empty. */
  rolesFallback?: string
  /**
   * The user's picture (PIO's `avatar_url`: their photo, or their identicon).
   * Without it, or if it fails to load, the generic person icon shows.
   */
  avatarUrl?: string | null
}

const props = withDefaults(defineProps<PrNavbarUserMenuProps>(), {
  identifier: undefined,
  email: undefined,
  roles: () => [],
  rolesFallback: undefined,
  avatarUrl: undefined,
})

const messages = usePrMessages()

// Declared rather than inferred: the inferred slot type copied reka's whole DropdownMenuItem
// type into the published .d.ts, which fails type checking in apps with other Vue/TS versions.
defineSlots<{
  header?: () => unknown
  default?: (props: {
    item: Component
    separator: Component
    itemClass: string
    dangerItemClass: string
    separatorClass: string
  }) => unknown
}>()

const open = ref(false)
const headerId = `pr-navbar-user-menu-${useId()}-header`

const displayName = computed(() => (
  props.identifier ? `${props.name} (${props.identifier})` : props.name
))
const rolesLabel = computed(() => (
  props.roles.length ? props.roles.join(' | ') : (props.rolesFallback ?? messages.navbar.unknownRole)
))
</script>

<template>
  <!-- The header (name, email, roles) is not a menu item, which screen readers skip: it describes the menu. -->
  <PrDropdownMenu v-model:open="open" side="bottom" align="end" :description-id="headerId">
    <template #trigger>
      <button
        type="button"
        class="pr-navbar-user-menu__trigger pr:inline-flex pr:cursor-pointer pr:items-center pr:gap-[var(--pr-space-2)] pr:rounded-[var(--pr-radius-lg)] pr:border-0 pr:bg-transparent pr:px-[var(--pr-space-3)] pr:py-[var(--pr-space-2)] pr:max-[22.5em]:px-[var(--pr-space-1)] pr:text-[color:var(--pr-color-navbar-text)] pr:transition-[background-color] pr:duration-[var(--pr-duration-fast)] pr:ease-[var(--pr-ease-standard)] pr:hover:bg-[var(--pr-color-navbar-muted)] pr:focus-visible:outline-2 pr:focus-visible:outline-offset-2 pr:focus-visible:outline-[var(--pr-color-focus)]"
      >
        <PrAvatar :src="avatarUrl" :size="28" />
        <!-- Below 768px only the picture shows: the name stays for screen readers, the button's name. -->
        <span class="pr-navbar-user-menu__name pr:max-w-[12rem] pr:line-clamp-2 pr:break-words pr:text-left pr:text-[length:var(--pr-font-size-sm)] pr:font-medium pr:max-md:sr-only">{{ displayName }}</span>
        <!-- Below 360px (or with a larger text), neither the arrow nor the side margins: they covered the logo. -->
        <ChevronDown
          class="pr:shrink-0 pr:max-[22.5em]:hidden pr:transition-transform pr:duration-[var(--pr-duration-fast)] pr:ease-[var(--pr-ease-standard)]"
          :class="{ 'pr:rotate-180': open }"
          :size="14"
          aria-hidden="true"
        />
      </button>
    </template>

    <template #default="{ item, separator, itemClass, dangerItemClass, separatorClass }">
      <div :id="headerId" class="pr-navbar-user-menu__header pr:mb-[var(--pr-space-1)] pr:border-b pr:border-[var(--pr-color-border)] pr:px-[var(--pr-space-3)] pr:pb-[var(--pr-space-2)]">
        <div class="pr:break-words pr:text-[length:var(--pr-font-size-sm)] pr:font-semibold pr:text-[color:var(--pr-color-text)]">{{ displayName }}</div>
        <div v-if="email" class="pr:break-all pr:text-[length:var(--pr-font-size-xs)] pr:text-[color:var(--pr-color-text-muted)]">{{ email }}</div>
        <div class="pr:break-words pr:text-[length:var(--pr-font-size-xs)] pr:text-[color:var(--pr-color-text-muted)]">{{ rolesLabel }}</div>
        <!-- Extra lines of the header (e.g. the role in the current app), below the roles. -->
        <slot name="header" />
      </div>

      <slot
        :item="item"
        :separator="separator"
        :item-class="itemClass"
        :danger-item-class="dangerItemClass"
        :separator-class="separatorClass"
      />
    </template>
  </PrDropdownMenu>
</template>
