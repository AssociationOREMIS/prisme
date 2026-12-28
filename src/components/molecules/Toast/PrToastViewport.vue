<script setup lang="ts">
// Where the toasts of one provider show. The page may hold several (each PrToast outside a
// PrToastProvider brings its own): `placeToastViewport` keeps them from covering one another.
import { injectToastProviderContext, ToastViewport } from 'reka-ui'
import { onMounted, onUnmounted } from 'vue'
import { usePrMessages } from '../../../i18n/context'
import { placeToastViewport } from './placement'

withDefaults(defineProps<{ position?: 'bottom-right' | 'top-right' }>(), { position: 'bottom-right' })

const messages = usePrMessages()
const provider = injectToastProviderContext()
let release: (() => void) | undefined

onMounted(() => {
  if (provider.viewport.value) release = placeToastViewport(provider.viewport.value)
})
// Once out of the page: only then is the focus of a removed toast lost, and given back.
onUnmounted(() => release?.())

// Literal classes, so that Tailwind finds them. On a phone, both are at the top.
const positionClass = {
  'bottom-right': 'pr:top-[var(--pr-toast-offset-top,0px)] pr:sm:top-auto pr:sm:bottom-[var(--pr-toast-offset-bottom,0px)] pr:sm:flex-col',
  'top-right': 'pr-toast__viewport--top pr:top-[var(--pr-toast-offset-top,var(--pr-navbar-height))]',
}
</script>

<template>
  <!-- max-h-dvh where supported: 100vh is the tallest viewport of mobile browsers, a toolbar can hide the last toast. -->
  <!-- aria-live="off": an open dialog hides the rest of the page from screen readers, except what holds an aria-live.
       Without it, the announcement of a toast was hidden too. The announcement keeps its own, this one reads nothing twice. -->
  <ToastViewport
    :label="messages.toast.region"
    aria-live="off"
    class="pr-toast__viewport pr:fixed pr:left-0 pr:right-0 pr:z-[var(--pr-z-toast)] pr:m-0 pr:flex pr:max-h-screen pr:supports-[height:100dvh]:max-h-dvh pr:w-full pr:list-none pr:flex-col-reverse pr:gap-[var(--pr-space-3)] pr:p-[var(--pr-space-4)] pr:sm:left-auto pr:sm:right-0 pr:sm:w-[min(26.25rem,calc(100vw-var(--pr-space-8)))]"
    :class="positionClass[position]"
  />
</template>
