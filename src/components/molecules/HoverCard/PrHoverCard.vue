<script setup lang="ts">
import {
  HoverCardArrow,
  HoverCardContent,
  HoverCardPortal,
  HoverCardRoot,
  HoverCardTrigger,
} from 'reka-ui'

export interface PrHoverCardProps {
  openDelay?: number
  closeDelay?: number
  side?: 'top' | 'right' | 'bottom' | 'left'
  align?: 'start' | 'center' | 'end'
}

withDefaults(defineProps<PrHoverCardProps>(), {
  openDelay: 250,
  closeDelay: 150,
  side: 'top',
  align: 'center',
})
</script>

<template>
  <HoverCardRoot :open-delay="openDelay" :close-delay="closeDelay">
    <HoverCardTrigger as-child>
      <slot name="trigger" />
    </HoverCardTrigger>
    <HoverCardPortal>
      <!-- collision-padding: keeps 8 px between the popup and the edges of a phone screen instead of touching them; the available-height variable of reka-ui caps it to the room left. -->
      <HoverCardContent
        class="pr-hover-card pr:z-[var(--pr-z-floating)] pr:w-[min(20rem,calc(100vw-var(--pr-space-6)))] pr:max-h-[var(--reka-hover-card-content-available-height)] pr:flex pr:flex-col pr:rounded-[var(--pr-radius-lg)] pr:border pr:border-[var(--pr-color-border)] pr:bg-[var(--pr-color-surface)] pr:text-[length:var(--pr-font-size-sm)] pr:leading-[var(--pr-line-height-normal)] pr:text-[color:var(--pr-color-text)] pr:shadow-[var(--pr-shadow-md)] pr:origin-[var(--reka-hover-card-content-transform-origin)] pr:data-[state=open]:animate-[pr-floating-in_var(--pr-duration-fast)_var(--pr-ease-standard)] pr:data-[state=closed]:animate-[pr-floating-out_var(--pr-duration-fast)_var(--pr-ease-standard)] pr:data-[side=top]:origin-bottom pr:data-[side=right]:origin-left pr:data-[side=bottom]:origin-top pr:data-[side=left]:origin-right"
        :side="side"
        :align="align"
        :side-offset="8"
        :collision-padding="8"
      >
        <!-- The content scrolls, not the card itself, which would hide its arrow. -->
        <div class="pr-hover-card__content pr:min-h-0 pr:overflow-y-auto pr:p-[var(--pr-space-4)]">
          <slot />
        </div>
        <HoverCardArrow class="pr-hover-card__arrow pr:fill-[var(--pr-color-surface)]" :width="12" :height="6" aria-hidden="true" />
      </HoverCardContent>
    </HoverCardPortal>
  </HoverCardRoot>
</template>
