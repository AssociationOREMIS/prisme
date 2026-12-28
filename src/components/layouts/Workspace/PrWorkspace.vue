<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, shallowRef, useId, watch } from 'vue'
import { FolderOpen, GripVertical } from '@lucide/vue'
import { PrButton } from '../../atoms/Button'
import { PrSheet } from '../../molecules/Sheet'
import { usePrMessages } from '../../../i18n/context'

export interface PrWorkspaceProps {
  /**
   * Name of the reference pane (slot `reference`), a named region, and title of its sheet on a
   * small screen. « Dossier » by default.
   */
  referenceLabel?: string
  /** Name of the work pane (default slot), a named region. « Travail » by default. */
  mainLabel?: string
  /**
   * Shares of the width, the reference pane's first: `5/7` (default) gives the work pane the larger
   * one, `1/1` halves, `7/5` gives the larger one to the reference pane.
   */
  ratio?: '5/7' | '1/1' | '7/5'
  /**
   * Side of the reference pane on a wide layout, `start` (left, default) or `end` (right). The DOM
   * follows the side, so the reading and tab order always match what is seen.
   */
  referenceSide?: 'start' | 'end'
  /** Smallest width of each pane, a CSS length (`18rem` by default). */
  minPaneWidth?: string
  /**
   * Width of the component (not of the screen) from which the two panes sit side by side, in
   * pixels, 720 by default. Narrower, only the work pane shows and the reference opens in a sheet.
   * Given for a text of normal size (16px): it grows with the text size chosen in the browser.
   */
  breakpoint?: number
  /** `auto` (default) follows `breakpoint`; `columns` or `single` force one layout. */
  layout?: 'auto' | 'columns' | 'single'
  /**
   * Height of the two panes side by side, a CSS length. By default the screen's height under the
   * navbar of PrAppShell (`--pr-navbar-height`), less a small margin. Also `--pr-workspace-height`.
   */
  height?: string
  /**
   * Height of what stays fixed above the workspace (a navbar), a CSS length: the panes stick under it
   * and take the rest of the screen. `var(--pr-navbar-height)` by default, `0px` without a navbar.
   */
  offset?: string
  /** Each pane on a white, bordered and rounded surface (default). `false` for bare panes. */
  framed?: boolean
  /** A separator to resize the panes, with the pointer or the arrow keys. Off by default. */
  resizable?: boolean
  /** `localStorage` key that keeps the width chosen with the separator from one visit to the next. */
  storageKey?: string
  /** Open state of the sheet on a small screen, for `v-model:open`. Left empty, it keeps its own. */
  open?: boolean
  /** Label of the button that opens the sheet. « Voir le dossier » by default. */
  openLabel?: string
  /** A number shown on the button (how many documents), also said to screen readers. */
  count?: number
  /** Side the sheet comes from, `bottom` by default (within thumb's reach on a phone). */
  sheetSide?: 'left' | 'right' | 'top' | 'bottom'
  /** Size of the sheet (see PrSheet), `xl` by default: the reference needs room to be read. */
  sheetSize?: 'sm' | 'md' | 'lg' | 'xl'
}

const props = withDefaults(defineProps<PrWorkspaceProps>(), {
  referenceLabel: undefined,
  mainLabel: undefined,
  ratio: '5/7',
  referenceSide: 'start',
  minPaneWidth: '18rem',
  breakpoint: 720,
  layout: 'auto',
  height: undefined,
  offset: undefined,
  framed: true,
  resizable: false,
  storageKey: undefined,
  open: undefined,
  openLabel: undefined,
  count: undefined,
  sheetSide: 'bottom',
  sheetSize: 'xl',
})

const emit = defineEmits<{
  'update:open': [value: boolean]
}>()

const messages = usePrMessages()
const referenceName = computed(() => props.referenceLabel ?? messages.workspace.reference)
const mainName = computed(() => props.mainLabel ?? messages.workspace.main)
const buttonLabel = computed(() => props.openLabel ?? messages.workspace.open)
const referenceId = `pr-workspace-${useId()}`

// --- Layout -------------------------------------------------------------------------------------
// The breakpoint applies to the component's own width, not to the screen's: in PrAppShell with the
// sidebar open, a 1000 px screen leaves about 650 px, too little for two readable panes.
const root = ref<HTMLElement>()
const width = ref(typeof window === 'undefined' ? 0 : window.innerWidth)
// The panes have a smallest width in rem: with a text at 150 %, two of them no longer fit in 720 px.
const textScale = ref(1)
let observer: ResizeObserver | undefined
let frame = 0

function measure(newWidth: number) {
  width.value = newWidth
  textScale.value = (Number.parseFloat(getComputedStyle(document.documentElement).fontSize) || 16) / 16
}

const isWide = computed(() => {
  if (props.layout === 'columns') return true
  if (props.layout === 'single') return false
  return width.value >= props.breakpoint * textScale.value
})

onMounted(() => {
  if (!root.value) return
  // Measured at once, before the first paint: the guess from the screen's width is replaced
  // without a flash. Then followed as the window, the zoom or the sidebar change it.
  measure(root.value.clientWidth)
  if (typeof ResizeObserver === 'undefined') return
  // Applied on the next frame: switching layouts inside the observer's callback resized the
  // element again in the same frame ("ResizeObserver loop completed with undelivered notifications").
  observer = new ResizeObserver((entries) => {
    const entry = entries[0]
    if (!entry) return
    cancelAnimationFrame(frame)
    frame = requestAnimationFrame(() => {
      measure(entry.contentRect.width)
    })
  })
  observer.observe(root.value)
})

onBeforeUnmount(() => {
  observer?.disconnect()
  cancelAnimationFrame(frame)
})

// DOM order = visual order: the tab order goes from left to right, as the eye does (WCAG 2.4.3,
// RGAA 12.8). Keyed, so switching sides moves the panes without remounting their content.
const parts = computed(() => (props.referenceSide === 'end' ? ['main', 'separator', 'reference'] as const : ['reference', 'separator', 'main'] as const))

// --- Width of the panes ----------------------------------------------------------------------------
const MIN_SHARE = 20
const MAX_SHARE = 80
const STEP = 5

const ratioShare = { '5/7': (5 / 12) * 100, '1/1': 50, '7/5': (7 / 12) * 100 } as const

function clampShare(value: number) {
  return Math.min(MAX_SHARE, Math.max(MIN_SHARE, value))
}

function readStoredShare(): number | undefined {
  if (!props.resizable || !props.storageKey || typeof window === 'undefined') return undefined
  try {
    const value = Number.parseFloat(window.localStorage.getItem(props.storageKey) ?? '')
    return Number.isFinite(value) ? clampShare(value) : undefined
  } catch {
    // Storage blocked (private mode, sandboxed frame): the ratio applies.
    return undefined
  }
}

/** Share of the reference pane, in % of the width of the two panes. */
const share = ref(readStoredShare() ?? ratioShare[props.ratio])
watch(() => props.ratio, (ratio) => {
  share.value = ratioShare[ratio]
})

function saveShare() {
  if (!props.storageKey) return
  try {
    window.localStorage.setItem(props.storageKey, String(Math.round(share.value * 100) / 100))
  } catch {
    // Not kept, still applied.
  }
}

const separatorShown = computed(() => props.resizable && isWide.value)

const gridStyle = computed(() => {
  if (!isWide.value) return {}
  const min = `minmax(min(${props.minPaneWidth}, 100%), ${share.value}fr)`
  const other = `minmax(min(${props.minPaneWidth}, 100%), ${100 - share.value}fr)`
  const middle = separatorShown.value ? ' 1.5rem ' : ' '
  return { gridTemplateColumns: props.referenceSide === 'end' ? `${other}${middle}${min}` : `${min}${middle}${other}` }
})

const rootStyle = computed(() => ({
  ...(props.offset ? { '--pr-workspace-offset': props.offset } : {}),
  ...(props.height ? { '--pr-workspace-height': props.height } : {}),
  ...gridStyle.value,
}))

function isRtl() {
  return root.value ? getComputedStyle(root.value).direction === 'rtl' : false
}

// Moving the separator to the right grows the left pane: the reference one at `start`, the work one
// at `end` (mirrored again in a right-to-left page).
function towardsReference(rightward: boolean) {
  const referenceOnLeft = (props.referenceSide === 'start') !== isRtl()
  return rightward === referenceOnLeft ? 1 : -1
}

function onSeparatorKeydown(event: KeyboardEvent) {
  let next: number | undefined
  if (event.key === 'ArrowLeft') next = share.value + STEP * towardsReference(false)
  else if (event.key === 'ArrowRight') next = share.value + STEP * towardsReference(true)
  else if (event.key === 'Home') next = MIN_SHARE
  else if (event.key === 'End') next = MAX_SHARE
  if (next === undefined) return
  event.preventDefault()
  share.value = clampShare(next)
  saveShare()
}

let dragging = false

function onSeparatorPointerdown(event: PointerEvent) {
  if (event.button !== 0) return
  dragging = true
  ;(event.currentTarget as HTMLElement).setPointerCapture?.(event.pointerId)
  event.preventDefault()
}

function onSeparatorPointermove(event: PointerEvent) {
  if (!dragging || !root.value) return
  const box = root.value.getBoundingClientRect()
  if (box.width <= 0) return
  const fromLeft = ((event.clientX - box.left) / box.width) * 100
  const referenceOnLeft = (props.referenceSide === 'start') !== isRtl()
  share.value = clampShare(referenceOnLeft ? fromLeft : 100 - fromLeft)
}

function onSeparatorPointerup(event: PointerEvent) {
  if (!dragging) return
  dragging = false
  ;(event.currentTarget as HTMLElement).releasePointerCapture?.(event.pointerId)
  saveShare()
}

// --- Sheet on a small screen -------------------------------------------------------------------------
const localOpen = ref(props.open ?? false)
watch(() => props.open, (value) => {
  if (value !== undefined) localOpen.value = value
})
const isOpen = computed(() => props.open ?? localOpen.value)
let pressedToggle = false
function setOpen(value: boolean) {
  // Only the sheet's own button opens it from here, the app goes through `open`.
  pressedToggle = value
  localOpen.value = value
  emit('update:open', value)
}

// The reference is rendered once. Its single Teleport stays in the reference pane, and moves into the
// sheet's body while the sheet is open: an open tab or a zoomed image survive the trip, where two
// renderings (one per layout) would each keep their own state.
const sheetTarget = shallowRef<HTMLElement | null>(null)
function setSheetTarget(element: unknown) {
  sheetTarget.value = element instanceof HTMLElement ? element : null
}

// The sheet scrolls, not the reference, and is destroyed when it closes: its position is noted as it
// scrolls, and given back once the reference is in the next sheet (`post`: after the Teleport moved it).
let sheetScrollTop = 0
// What had the focus when the app opened the sheet itself (`v-model:open`, a link in the work pane).
let openedFrom: Element | null = null
watch(sheetTarget, (target, _previous, onCleanup) => {
  const body = target?.closest<HTMLElement>('.pr-sheet__body')
  if (!body) return
  // Read before the sheet takes the focus, on the next tick.
  const active = activeElement()
  openedFrom = pressedToggle || active === document.body || active === toggleButton() ? null : active
  pressedToggle = false
  body.scrollTop = sheetScrollTop
  const onScroll = () => {
    sheetScrollTop = body.scrollTop
  }
  body.addEventListener('scroll', onScroll, { passive: true })
  const sheet = body.closest<HTMLElement>('.pr-sheet')
  sheet?.addEventListener('focusScope.autoFocusOnUnmount', onSheetCloseAutoFocus)
  onCleanup(() => {
    body.removeEventListener('scroll', onScroll)
    sheet?.removeEventListener('focusScope.autoFocusOnUnmount', onSheetCloseAutoFocus)
  })
}, { flush: 'post' })

// A function ref: in a v-for, a plain template ref would collect an array.
const referencePane = shallowRef<HTMLElement | null>(null)
function setReferencePane(element: unknown) {
  referencePane.value = element instanceof HTMLElement ? element : null
}

function activeElement() {
  // Inside a shadow root (mountPrismeIsolated), the document only sees the host.
  return ((root.value?.getRootNode() ?? document) as Document | ShadowRoot).activeElement
}

function toggleButton() {
  return root.value?.querySelector<HTMLElement>('.pr-workspace__toggle') ?? undefined
}

// The button sits in a sticky bar: a plain focus() scrolls the page to the bar's place in the flow, at the
// very end, and the reader loses the question being answered. Reka's own event, listened to on the sheet's
// element: PrSheet does not pass `close-auto-focus` on. Opened from elsewhere, or closed by the wide layout
// that removes the button, Reka does as usual.
function onSheetCloseAutoFocus(event: Event) {
  if (isWide.value || openedFrom?.isConnected) return
  const button = toggleButton()
  const active = activeElement()
  // Focus already taken elsewhere (another layer): Reka leaves it there.
  if (!button || (active && active !== document.body && !(event.currentTarget as HTMLElement).contains(active))) return
  event.preventDefault()
  button.focus({ preventScroll: true })
}

// The focus never falls back to the page when the layout changes under it: from the hidden reference
// pane to the button that opens it, from the closing sheet to the reference pane (or back to where the
// app opened the sheet from, if the focus had not entered the reference).
watch(isWide, async (wide) => {
  const active = typeof document === 'undefined' ? null : activeElement()
  if (wide) {
    const content = sheetTarget.value
    const hadFocus = isOpen.value && !!(openedFrom?.isConnected ? content : content?.closest('.pr-sheet'))?.contains(active)
    if (isOpen.value) setOpen(false)
    await nextTick()
    if (hadFocus) referencePane.value?.focus()
  } else {
    const hadFocus = !!referencePane.value?.contains(active)
    await nextTick()
    if (hadFocus) toggleButton()?.focus({ preventScroll: true })
  }
})

const countText = computed(() => (props.count === undefined ? undefined : messages.workspace.count(props.count)))

const paneFrameClass = computed(() => (props.framed
  ? 'pr:rounded-[var(--pr-radius-lg)] pr:border pr:border-[var(--pr-color-border)] pr:bg-[var(--pr-color-surface)] pr:p-[var(--pr-space-5)] pr:max-[480px]:p-[var(--pr-space-4)]'
  : ''))

// Side by side, each pane scrolls on its own, and takes the keyboard focus so that the arrows
// scroll it even when it holds no link nor field (WCAG 2.1.1).
const widePaneClass = 'pr:min-h-0 pr:overflow-y-auto pr:overscroll-contain pr:focus-visible:outline-2 pr:focus-visible:outline-offset-2 pr:focus-visible:outline-[var(--pr-color-focus)]'
</script>

<template>
  <div
    ref="root"
    class="pr-workspace pr:min-w-0"
    :class="isWide
      ? 'pr-workspace--columns pr:grid pr:sticky pr:top-[calc(var(--pr-workspace-offset,var(--pr-navbar-height))+var(--pr-space-2))] pr:h-[var(--pr-workspace-height,calc(100vh-var(--pr-workspace-offset,var(--pr-navbar-height))-var(--pr-space-4)))] pr:supports-[height:100svh]:h-[var(--pr-workspace-height,calc(100svh-var(--pr-workspace-offset,var(--pr-navbar-height))-var(--pr-space-4)))]'
      : 'pr-workspace--single pr:flex pr:flex-col'"
    :style="[rootStyle, isWide && !separatorShown ? { columnGap: 'var(--pr-space-6)' } : {}]"
    :data-layout="isWide ? 'columns' : 'single'"
  >
    <template v-for="part in parts" :key="part">
      <template v-if="part === 'reference'">
        <!-- A named region, not an <aside>: the workspace sits in the app's <main>, where a
             complementary landmark would not be top level. Hidden on a small screen, its content
             then shown in the sheet. -->
        <section
          v-show="isWide"
          :id="referenceId"
          :ref="setReferencePane"
          class="pr-workspace__pane pr-workspace__reference"
          :class="[paneFrameClass, isWide ? widePaneClass : '']"
          :aria-label="referenceName"
          :tabindex="isWide ? 0 : -1"
        >
          <Teleport :to="sheetTarget" :disabled="!sheetTarget">
            <slot name="reference" />
          </Teleport>
        </section>

        <!-- Small screen: the bar holding the button. First in the DOM when the reference comes
             first, so the keyboard reaches the case file before the work, but shown at the bottom
             (order), within thumb's reach, sticking to the bottom of the screen while the workspace
             is in view. It takes its own room after the work pane: it never covers its end. -->
        <div
          v-if="!isWide"
          class="pr-workspace__bar pr:order-last pr:sticky pr:bottom-0 pr:z-[20] pr:mt-[var(--pr-space-4)] pr:flex pr:justify-center pr:border-t pr:border-[var(--pr-color-border)] pr:bg-[var(--pr-color-surface)] pr:px-[var(--pr-space-4)] pr:pt-[var(--pr-space-3)] pr:pb-[max(var(--pr-space-3),env(safe-area-inset-bottom))]"
        >
          <PrSheet
            :open="isOpen"
            :side="sheetSide"
            :size="sheetSize"
            :title="referenceName"
            @update:open="setOpen"
          >
            <template #trigger>
              <PrButton class="pr-workspace__toggle pr:w-full pr:max-w-[24rem]" variant="secondary" :icon="FolderOpen">
                {{ buttonLabel }}
                <template v-if="countText">
                  <span class="pr-workspace__count pr:inline-grid pr:min-w-[1.5rem] pr:place-items-center pr:rounded-[var(--pr-radius-full)] pr:bg-[var(--pr-color-primary)] pr:px-[var(--pr-space-2)] pr:text-[length:var(--pr-font-size-sm)] pr:font-bold pr:text-[color:var(--pr-color-primary-contrast)]" aria-hidden="true">{{ count }}</span>
                  <span class="pr:sr-only">({{ countText }})</span>
                </template>
              </PrButton>
            </template>
            <div :ref="setSheetTarget" class="pr-workspace__sheet-content" />
          </PrSheet>
        </div>
      </template>

      <!-- eslint-disable-next-line vuejs-accessibility/no-static-element-interactions -- a focusable window splitter (role="separator" with a value): arrow keys and pointer move it -->
      <div
        v-else-if="part === 'separator' && separatorShown"
        class="pr-workspace__separator pr:group pr:relative pr:flex pr:cursor-col-resize pr:touch-none pr:select-none pr:items-center pr:justify-center pr:rounded-[var(--pr-radius-md)] pr:text-[color:var(--pr-color-text-muted)] pr:hover:text-[color:var(--pr-color-text)] pr:focus-visible:outline-2 pr:focus-visible:outline-offset-2 pr:focus-visible:outline-[var(--pr-color-focus)]"
        role="separator"
        tabindex="0"
        aria-orientation="vertical"
        :aria-controls="referenceId"
        :aria-label="messages.workspace.resize(referenceName)"
        :aria-valuenow="Math.round(share)"
        :aria-valuemin="MIN_SHARE"
        :aria-valuemax="MAX_SHARE"
        :aria-valuetext="`${Math.round(share)} %`"
        @keydown="onSeparatorKeydown"
        @pointerdown="onSeparatorPointerdown"
        @pointermove="onSeparatorPointermove"
        @pointerup="onSeparatorPointerup"
        @pointercancel="onSeparatorPointerup"
      >
        <span class="pr:absolute pr:inset-y-0 pr:left-1/2 pr:w-px pr:-translate-x-1/2 pr:bg-[var(--pr-color-border)] pr:group-hover:bg-[var(--pr-color-border-strong)]" aria-hidden="true" />
        <GripVertical class="pr:relative pr:rounded-[var(--pr-radius-sm)] pr:bg-[var(--pr-color-surface-subtle)]" :size="16" aria-hidden="true" />
      </div>

      <section
        v-else-if="part === 'main'"
        class="pr-workspace__pane pr-workspace__main pr:min-w-0"
        :class="[paneFrameClass, isWide ? widePaneClass : '']"
        :aria-label="mainName"
        :tabindex="isWide ? 0 : undefined"
      >
        <slot />
      </section>
    </template>
  </div>
</template>
