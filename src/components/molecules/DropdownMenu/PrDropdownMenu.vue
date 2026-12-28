<script setup lang="ts">
import {
  DropdownMenuArrow,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuItemIndicator,
  DropdownMenuLabel,
  DropdownMenuPortal,
  DropdownMenuRoot,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from 'reka-ui'
import { computed, onBeforeUnmount, ref, watch } from 'vue'

export interface PrDropdownMenuProps {
  open?: boolean
  defaultOpen?: boolean
  side?: 'top' | 'right' | 'bottom' | 'left'
  align?: 'start' | 'center' | 'end'
  label?: string
  /** Id of an element inside the menu that describes it, not a menu item (the user menu's name, email and roles). */
  descriptionId?: string
  /**
   * Opens when the mouse rests on the trigger, and closes once it has left both the trigger and the
   * menu (the menus of a site's header). The menu stays open while the mouse is over it, and Escape
   * closes it (WCAG 1.4.13). A touch screen and the keyboard open it as before; a click pins it open.
   * Opened by the mouse, the menu leaves the focus where it was. Off by default.
   */
  openOnHover?: boolean
}

const props = withDefaults(defineProps<PrDropdownMenuProps>(), {
  open: undefined,
  defaultOpen: false,
  side: 'bottom',
  align: 'end',
  label: undefined,
  descriptionId: undefined,
  openOnHover: false,
})

const emit = defineEmits<{
  'update:open': [value: boolean]
}>()

// Its own state when the app does not hold it (`v-model:open`), so that the mouse can open it too.
const localOpen = ref(props.defaultOpen)
const isOpen = computed(() => props.open ?? localOpen.value)
function setOpen(value: boolean) {
  localOpen.value = value
  emit('update:open', value)
}

// Opening waits a little, so that a mouse only passing over the bar opens nothing; closing waits a
// little more, so that the mouse can cross the gap between the trigger and the menu.
const OPEN_DELAY = 100
const CLOSE_DELAY = 250
let timer: ReturnType<typeof setTimeout> | undefined
// Opened by the mouse and not clicked since: leaving closes it, and the focus stays where it was.
const openedByHover = ref(false)
// A click on the trigger of a menu the mouse opened pins it, instead of the toggle closing it.
let pinOnClick = false

function clearTimer() {
  clearTimeout(timer)
  timer = undefined
}
function onPointerEnter(event: PointerEvent) {
  if (!props.openOnHover || event.pointerType !== 'mouse') return
  clearTimer()
  if (isOpen.value) return
  timer = setTimeout(() => {
    openedByHover.value = true
    setOpen(true)
  }, OPEN_DELAY)
}
function onTriggerPointerEnter(event: PointerEvent) {
  // Known from here for a menu the mouse opens, with neither a click nor a key on its trigger.
  trigger = event.currentTarget as HTMLElement
  onPointerEnter(event)
}
function onPointerLeave(event: PointerEvent) {
  if (!props.openOnHover || event.pointerType !== 'mouse') return
  clearTimer()
  if (!isOpen.value) return
  if (!openedByHover.value) return
  timer = setTimeout(() => setOpen(false), CLOSE_DELAY)
}
function onTriggerClick(event: MouseEvent) {
  trigger = event.currentTarget as HTMLElement
  pinOnClick = props.openOnHover && openedByHover.value && isOpen.value
}
function onUpdateOpen(value: boolean) {
  clearTimer()
  if (!value && pinOnClick) {
    pinOnClick = false
    openedByHover.value = false
    return
  }
  pinOnClick = false
  if (!value) openedByHover.value = false
  setOpen(value)
}
// The keyboard on the trigger of a menu the mouse opened: Enter, Space or the down arrow move into it
// (reka-ui would close it, or do nothing as it is already open).
const content = ref<{ $el?: HTMLElement } | null>(null)
// The trigger, for the focus to go back to it.
let trigger: HTMLElement | null = null
function onTriggerKeydown(event: KeyboardEvent) {
  trigger = event.currentTarget as HTMLElement
  if (!openedByHover.value || !isOpen.value || !['Enter', ' ', 'ArrowDown'].includes(event.key)) return
  event.preventDefault()
  event.stopImmediatePropagation()
  clearTimer()
  openedByHover.value = false
  focusTaken = true
  content.value?.$el?.querySelector<HTMLElement>('[role^=menuitem]:not([data-disabled])')?.focus()
}

// Opened by the mouse, the menu does not take the focus, nor give it back on closing: the keyboard
// user's place in the page stays where it was. Prisme gives it back itself, to the trigger, when the
// menu had it and it has not gone elsewhere since (a link clicked outside keeps it).
let focusTaken = false
function onOpenAutoFocus(event: Event) {
  // Opened by the app (`v-model:open`): the trigger the menu is labelled by.
  const labelledBy = event.target instanceof HTMLElement ? event.target.getAttribute('aria-labelledby') : null
  if (labelledBy) trigger = document.getElementById(labelledBy) ?? trigger
  focusTaken = !openedByHover.value
  if (!focusTaken) event.preventDefault()
}
function focusIsLost() {
  return !document.activeElement || document.activeElement === document.body
}
// A dialog opened by an entry (« Supprimer ») gives the focus back to what had it, that entry, gone with
// the menu since: the focus fell to the top of the page. It goes to the trigger instead.
function returnFocusAfterDialog(target: HTMLElement) {
  const dialog = document.activeElement?.closest('[role="dialog"], [role="alertdialog"]')
  if (!dialog || dialog.contains(target)) return
  // reka-ui's event, sent as the dialog goes. Afterwards, so that the dialog and the app choose first.
  dialog.addEventListener('focusScope.autoFocusOnUnmount', () => {
    setTimeout(() => {
      if (focusIsLost()) target.focus()
    }, 0)
  }, { once: true })
}
function onCloseAutoFocus(event: Event) {
  event.preventDefault()
  const returnFocus = focusTaken
  focusTaken = false
  if (!trigger) return
  const target = trigger
  setTimeout(() => {
    // Opened by the mouse too, as the entry clicked had the focus when its dialog opened.
    if (!focusIsLost()) returnFocusAfterDialog(target)
    else if (returnFocus) target.focus()
  }, 0)
}

watch(() => props.open, (value) => {
  if (value === false) openedByHover.value = false
})
onBeforeUnmount(clearTimer)

const itemClass = 'pr-dropdown-menu__item pr:flex pr:min-h-9 pr:cursor-pointer pr:items-center pr:gap-[var(--pr-space-2)] pr:rounded-[var(--pr-radius-md)] pr:px-[var(--pr-space-3)] pr:text-[length:var(--pr-font-size-sm)] pr:font-semibold pr:leading-[var(--pr-line-height-tight)] pr:text-[color:var(--pr-color-text)] pr:data-[highlighted]:bg-[var(--pr-color-surface-subtle)] pr:data-[disabled]:cursor-not-allowed pr:data-[disabled]:text-[color:var(--pr-color-text-subtle)] pr:focus-visible:outline-2 pr:focus-visible:outline-offset-2 pr:focus-visible:outline-[var(--pr-color-focus)]'
const checkboxItemClass = 'pr-dropdown-menu__checkbox-item pr:relative pr:flex pr:min-h-9 pr:cursor-pointer pr:items-center pr:gap-[var(--pr-space-2)] pr:rounded-[var(--pr-radius-md)] pr:py-0 pr:pr-[var(--pr-space-3)] pr:pl-[var(--pr-space-8)] pr:text-[length:var(--pr-font-size-sm)] pr:font-semibold pr:leading-[var(--pr-line-height-tight)] pr:text-[color:var(--pr-color-text)] pr:data-[highlighted]:bg-[var(--pr-color-surface-subtle)] pr:data-[disabled]:cursor-not-allowed pr:data-[disabled]:text-[color:var(--pr-color-text-subtle)] pr:focus-visible:outline-2 pr:focus-visible:outline-offset-2 pr:focus-visible:outline-[var(--pr-color-focus)]'
const dangerItemClass = `${itemClass} pr-dropdown-menu__item--danger pr:text-[color:var(--pr-color-danger)]! pr:data-[highlighted]:bg-[var(--pr-color-danger-soft)]`
const separatorClass = 'pr-dropdown-menu__separator pr:my-[var(--pr-space-1)] pr:h-px pr:bg-[var(--pr-color-border)]'
</script>

<template>
  <!-- Opened by the mouse, the menu is not modal: the rest of the page stays under the mouse, which
       can move on to the next menu of the bar. -->
  <DropdownMenuRoot
    :open="isOpen"
    :modal="!openOnHover"
    @update:open="onUpdateOpen"
  >
    <DropdownMenuTrigger as-child @pointerenter="onTriggerPointerEnter" @pointerleave="onPointerLeave" @click.capture="onTriggerClick" @keydown.capture="onTriggerKeydown">
      <slot name="trigger" />
    </DropdownMenuTrigger>
    <DropdownMenuPortal>
      <!-- collision-padding: keeps 8 px between the popup and the edges of a phone screen instead of touching them; the available-width/height variables of reka-ui cap it to the room left, a longer menu scrolls. -->
      <DropdownMenuContent
        ref="content"
        class="pr-dropdown-menu pr:z-[var(--pr-z-floating)] pr:min-w-[min(12rem,var(--reka-dropdown-menu-content-available-width))] pr:max-w-[var(--reka-dropdown-menu-content-available-width)] pr:max-h-[var(--reka-dropdown-menu-content-available-height)] pr:overflow-y-auto pr:rounded-[var(--pr-radius-lg)] pr:border pr:border-[var(--pr-color-border)] pr:bg-[var(--pr-color-surface)] pr:p-[var(--pr-space-2)] pr:text-[color:var(--pr-color-text)] pr:shadow-[var(--pr-shadow-md)] pr:data-[state=open]:animate-[pr-floating-in_var(--pr-duration-fast)_var(--pr-ease-standard)] pr:data-[state=closed]:animate-[pr-floating-out_var(--pr-duration-fast)_var(--pr-ease-standard)] pr:data-[side=top]:origin-bottom pr:data-[side=right]:origin-left pr:data-[side=bottom]:origin-top pr:data-[side=left]:origin-right"
        :side="side"
        :align="align"
        :side-offset="8"
        :collision-padding="8"
        :aria-describedby="descriptionId"
        @pointerenter="onPointerEnter"
        @pointerleave="onPointerLeave"
        @open-auto-focus="onOpenAutoFocus"
        @close-auto-focus="onCloseAutoFocus"
      >
        <DropdownMenuLabel v-if="label" class="pr-dropdown-menu__label pr:px-[var(--pr-space-3)] pr:py-[var(--pr-space-2)] pr:text-[length:var(--pr-font-size-xs)] pr:font-[750] pr:uppercase pr:tracking-[0.04em] pr:text-[color:var(--pr-color-text-muted)]">
          {{ label }}
        </DropdownMenuLabel>
        <slot
          :item="DropdownMenuItem"
          :checkbox-item="DropdownMenuCheckboxItem"
          :item-indicator="DropdownMenuItemIndicator"
          :separator="DropdownMenuSeparator"
          :item-class="itemClass"
          :checkbox-item-class="checkboxItemClass"
          :danger-item-class="dangerItemClass"
          :separator-class="separatorClass"
        />
        <DropdownMenuArrow class="pr-dropdown-menu__arrow pr:fill-[var(--pr-color-surface)]" :width="12" :height="6" aria-hidden="true" />
      </DropdownMenuContent>
    </DropdownMenuPortal>
  </DropdownMenuRoot>
</template>
