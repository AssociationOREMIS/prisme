<script setup lang="ts">
import { ExternalLink } from '@lucide/vue'
import { usePrMessages } from '../../../i18n/context'

// What a link with `target="_blank"` adds after its text (RGAA 13.2): a small icon for the eyes,
// « (nouvel onglet) » for screen readers. Internal to PrLink, PrButton and PrSidebarItem.
const messages = usePrMessages()
</script>

<template>
  <ExternalLink class="pr-new-tab-icon pr:inline-block pr:size-[0.85em] pr:shrink-0 pr:ms-[0.25em] pr:align-[-0.1em]" aria-hidden="true" /><span class="pr:sr-only">{{ ` ${messages.common.newTab}` }}</span>
</template>
