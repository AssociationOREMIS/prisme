<script setup lang="ts">
import { Menu } from '@lucide/vue'
import { computed, onBeforeUnmount, shallowRef, watchEffect } from 'vue'
import { usePrMessages } from '../../../i18n/context'
import { prSidebarDrawer } from './sidebarDrawer'

// The button PrNavbar shows for a `PrSidebar mobile="drawer"`, below 48.75em. Nothing otherwise.
// Next to it the title gives way: an icon keeps its size, a full logo stays readable (5rem). Only with
// a large text on a small phone (18em, where the title is hidden) do they shrink further, rather than widen the page.
const messages = usePrMessages()
const isOpen = computed(() => prSidebarDrawer.value?.open.value ?? false)

const button = shallowRef<HTMLElement | null>(null)
watchEffect(() => {
  if (prSidebarDrawer.value && button.value) prSidebarDrawer.value.trigger.value = button.value
}, { flush: 'post' })
onBeforeUnmount(() => {
  if (prSidebarDrawer.value?.trigger.value === button.value) prSidebarDrawer.value!.trigger.value = null
})
</script>

<template>
  <button
    v-if="prSidebarDrawer"
    ref="button"
    class="pr-navbar__sidebar-button pr:inline-grid pr:min-h-[44px] pr:min-w-[44px] pr:shrink-0 pr:cursor-pointer pr:content-center pr:justify-items-center pr:gap-0.5 pr:rounded-[var(--pr-radius-md)] pr:border-0 pr:bg-transparent pr:px-[var(--pr-space-1)] pr:text-[0.75rem] pr:font-[650] pr:leading-none pr:text-inherit pr:transition-[background-color] pr:duration-[var(--pr-duration-fast)] pr:hover:bg-[color-mix(in_srgb,currentColor_14%,transparent)] pr:focus-visible:outline-2 pr:focus-visible:outline-offset-2 pr:focus-visible:outline-[var(--pr-color-focus)] pr:[&~*_.pr-navbar\_\_logo]:shrink pr:max-[18em]:[&~*_.pr-navbar\_\_logo]:min-w-0 pr:min-[18em]:[&~*_.pr-navbar\_\_logo]:min-w-9 pr:min-[18em]:[&~*_.pr-navbar\_\_logo:not([class*=logo--])]:min-w-20"
    type="button"
    :aria-expanded="isOpen"
    @click="prSidebarDrawer.toggle"
  >
    <Menu aria-hidden="true" :size="20" />
    <span>{{ messages.navbar.menu }}</span>
  </button>
</template>
