<script setup lang="ts">
import { computed, provide, ref } from 'vue'
import { prAppShellContextKey } from './appShellContext'
import { PrSkipLink } from '../../atoms/SkipLink'

export interface PrAppShellProps {
  collapsed?: boolean
  defaultCollapsed?: boolean
  /**
   * Id of the `<main>` element, target of the skip link (« Aller au contenu ») shown on the first
   * press of Tab. Change it only if the page already uses this id.
   */
  mainId?: string
  /** Text of the skip link, when it should say more than `messages.appShell.skipLink`. */
  skipLinkLabel?: string
  /** Leaves out the skip link, for a page that already has its own. */
  hideSkipLink?: boolean
}

const props = withDefaults(defineProps<PrAppShellProps>(), {
  collapsed: undefined,
  defaultCollapsed: false,
  mainId: 'main-content',
  skipLinkLabel: undefined,
  hideSkipLink: false,
})

const emit = defineEmits<{
  'update:collapsed': [value: boolean]
}>()

const internalCollapsed = ref(props.defaultCollapsed)

const collapsed = computed({
  get: () => props.collapsed ?? internalCollapsed.value,
  set: (value) => {
    internalCollapsed.value = value
    emit('update:collapsed', value)
  },
})

function setCollapsed(value: boolean) {
  collapsed.value = value
}

function toggleCollapsed() {
  collapsed.value = !collapsed.value
}

provide(prAppShellContextKey, {
  collapsed,
  toggleCollapsed,
  setCollapsed,
})
</script>

<template>
  <div
    class="pr-app-shell pr-shell-grid pr:bg-[var(--pr-color-surface-subtle)] pr:text-[color:var(--pr-color-text)]"
    :data-sidebar-collapsed="collapsed ? 'true' : 'false'"
  >
    <PrSkipLink v-if="!hideSkipLink" :target="mainId" :label="skipLinkLabel" />

    <slot name="navbar" />

    <slot name="sidebar" />

    <!-- tabindex="-1": the skip link (and Prisme's page navigation) moves the focus here, so the
         next Tab starts from the content. -->
    <main :id="mainId" class="pr-app-shell__content pr-shell-grid__content" tabindex="-1">
      <slot />
    </main>

    <!-- The footer (contentinfo landmark): where an app puts the « Accessibilité : partiellement
         conforme » link of its accessibility statement, the legal notice and the contact. -->
    <footer v-if="$slots.footer" class="pr-app-shell__footer pr-shell-grid__footer">
      <slot name="footer" />
    </footer>
  </div>
</template>
