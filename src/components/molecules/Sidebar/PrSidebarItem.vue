<script setup lang="ts">
import { isCurrentAddress } from '../../atoms/Link/currentAddress'
import { opensNewTab } from '../../atoms/Link/newTab'
import PrNewTabHint from '../../atoms/Link/PrNewTabHint.vue'
import { PrTooltip } from '../Tooltip'
import { ChevronRight } from '@lucide/vue'
import { computed, inject, ref, useSlots, watch } from 'vue'
import PrSidebarIcon from './PrSidebarIcon.vue'
import PrSidebarItemBody from './PrSidebarItemBody.vue'
import PrSidebarItemSubItems from './PrSidebarItemSubItems.vue'
import { prSidebarContextKey } from './sidebarContext'
import {
  sidebarItemClass,
  sidebarItemLinkBaseClass,
  sidebarItemLinkDisabledClass,
} from './sidebarItemStyles'
import type { PrSidebarItemProps } from './types'
import { usePrMessages } from '../../../i18n/context'

const props = withDefaults(defineProps<PrSidebarItemProps>(), {
  as: undefined,
  href: undefined,
  description: undefined,
  target: undefined,
  rel: undefined,
  active: undefined,
  disabled: false,
  expanded: undefined,
  defaultExpanded: false,
  badgeCount: undefined,
  badgeMax: 99,
  badgeDot: false,
})

const emit = defineEmits<{
  'update:expanded': [value: boolean]
}>()

const messages = usePrMessages()
const slots = useSlots()
const sidebar = inject(prSidebarContextKey, null)
const hasSubItems = computed(() => Boolean(slots.default))
const componentTag = computed(() => props.as ?? (props.href ? 'a' : 'button'))
const resolvedActive = computed(() => {
  if (props.active !== undefined) return props.active
  return isCurrentAddress(props.href)
})
const internalExpanded = ref(props.defaultExpanded || resolvedActive.value)
const isExpanded = computed({
  get: () => props.expanded ?? internalExpanded.value,
  set: (value) => {
    internalExpanded.value = value
    emit('update:expanded', value)
  },
})

const componentAttrs = computed(() => {
  if (componentTag.value === 'button') {
    return {
      type: 'button',
      disabled: props.disabled,
    }
  }

  return {
    href: props.href,
    target: props.target,
    rel: props.rel ?? (opensNewTab(props.target) ? 'noopener' : undefined),
    'aria-disabled': props.disabled ? 'true' : undefined,
    tabindex: props.disabled ? -1 : undefined,
  }
})
const itemLabel = computed(() => props.label)
const isNarrow = computed(() => Boolean(sidebar?.isNarrow.value))
// The badge is drawn on the icon, before the label: screen readers hear it after the label
// instead (« Membres, 3 notifications »). In a narrow sidebar the label is hidden, so it is
// said here too: the link's name never comes down to its badge alone.
const badgeText = computed(() => {
  if ((props.badgeCount ?? 0) > 0) return messages.sidebar.notifications(props.badgeCount)
  return props.badgeDot ? messages.sidebar.notifications(undefined) : ''
})
// A link opened in a new tab says so after its label: with the icon and its hidden text when the
// label shows, in the hidden text of a narrow sidebar otherwise.
const showsNewTab = computed(() => componentTag.value !== 'button' && opensNewTab(props.target))
const screenReaderText = computed(() => {
  const narrowLabel = showsNewTab.value ? `${itemLabel.value} ${messages.common.newTab}` : itemLabel.value
  const parts = [isNarrow.value ? narrowLabel : '', badgeText.value].filter(Boolean)
  if (!parts.length) return ''
  return isNarrow.value ? parts.join(', ') : `, ${parts.join(', ')}`
})
// In a narrow sidebar the sub-items are hidden: « folded » for an entry whose press shows them,
// nothing for a link, whose press opens its page.
const ariaExpanded = computed(() => {
  if (!hasSubItems.value) return undefined
  if (!isNarrow.value) return isExpanded.value
  return props.href ? undefined : false
})
const itemClass = computed(() => [
  sidebarItemClass,
  {
    'pr-sidebar-item--active': resolvedActive.value,
    'pr-sidebar-item--disabled': props.disabled,
    'pr-sidebar-item--with-subitems': hasSubItems.value,
    'pr-sidebar-item--expanded': isExpanded.value,
  },
])

const linkClass = computed(() => [
  sidebarItemLinkBaseClass,
  'pr:group/sidebar-item',
  props.disabled ? sidebarItemLinkDisabledClass : '',
])

watch(
  resolvedActive,
  (active) => {
    if (active && hasSubItems.value) {
      isExpanded.value = true
    }
  },
)

function handleClick(event: MouseEvent) {
  if (props.disabled) {
    // A disabled entry rendered as a link must not navigate.
    event.preventDefault()
    return
  }

  if (hasSubItems.value && !props.href) {
    // A narrow sidebar hides the sub-items: it opens on them. Folding them there changed nothing on
    // screen, and the menu then opened without them.
    if (isNarrow.value) {
      if (!isExpanded.value) isExpanded.value = true
      sidebar?.expand()
      return
    }
    isExpanded.value = !isExpanded.value
    return
  }

  sidebar?.closeMobileFlyout()
}
</script>

<template>
  <div
    :class="itemClass"
    :data-expanded="isExpanded ? 'true' : 'false'"
  >
    <!-- In a narrow sidebar (a rail of icons), the label shows in a tooltip on hover and on keyboard focus
         (RGAA 10.4): a title attribute only showed on hover, after a delay. -->
    <PrTooltip :content="itemLabel" side="right" :disabled="!isNarrow || !itemLabel">
      <component
        :is="componentTag"
        :class="linkClass"
        v-bind="componentAttrs"
        :aria-current="resolvedActive ? 'page' : undefined"
        :aria-expanded="ariaExpanded"
        @click="handleClick"
      >
        <PrSidebarIcon
          :icon="icon"
          :active="resolvedActive"
          :badge-count="badgeCount"
          :badge-max="badgeMax"
          :badge-dot="badgeDot"
        />
        <PrSidebarItemBody :label="label" :description="description" :active="resolvedActive" />
        <span v-if="showsNewTab && !isNarrow" class="pr-sidebar-item__new-tab pr:inline-flex pr:items-center pr:text-[color:var(--pr-color-text-subtle)]"><PrNewTabHint /></span>
        <span v-if="screenReaderText" class="pr:sr-only">{{ screenReaderText }}</span>
        <ChevronRight
          v-if="hasSubItems"
          class="pr-sidebar-item__chevron pr:shrink-0 pr:text-[color:var(--pr-color-text-subtle)] pr:transition-[color,transform] pr:duration-[200ms] pr:ease-[var(--pr-ease-standard)]"
          :class="{ 'pr:rotate-90': isExpanded }"
          aria-hidden="true"
          :size="16"
        />
      </component>
    </PrTooltip>

    <PrSidebarItemSubItems v-if="hasSubItems" v-show="isExpanded">
      <slot />
    </PrSidebarItemSubItems>
  </div>
</template>
