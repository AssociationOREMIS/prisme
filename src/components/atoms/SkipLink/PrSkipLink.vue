<script setup lang="ts">
import { usePrMessages } from '../../../i18n/context'

export interface PrSkipLinkProps {
  /** Id of the element the link reaches: the `<main>` of the page, which takes the focus (`tabindex="-1"`). */
  target?: string
  /** Text of the link, when it should say more than `messages.appShell.skipLink` (« Aller au contenu »). */
  label?: string
}

const props = withDefaults(defineProps<PrSkipLinkProps>(), {
  target: 'main-content',
  label: undefined,
})

const messages = usePrMessages()

// First stop of the keyboard on every page (RGAA 12.7, WCAG 2.4.1): hidden until it has the focus,
// then shown above everything. It goes first in the page, before the header.

// The link moves the focus itself: a page with a <base> element, or a script that takes over
// links, would otherwise load another address instead of reaching the content.
function skipToContent(event: MouseEvent) {
  const element = document.getElementById(props.target)
  if (!element) return
  event.preventDefault()
  element.focus({ preventScroll: true })
  element.scrollIntoView({ block: 'start' })
}
</script>

<template>
  <a class="pr-skip-link" :href="`#${target}`" @click="skipToContent"><slot>{{ label ?? messages.appShell.skipLink }}</slot></a>
</template>
