<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { ChevronLeft, ChevronRight, Pause, Play } from '@lucide/vue'
import { usePrMessages } from '../../../i18n/context'
import { PrButton } from '../../atoms/Button'
import type { PrCarouselItem } from './PrCarousel.vue'

/**
 * `PrCarousel variant="testimonials"`: a row of quote cards that goes by slowly on its own, in a
 * loop, faded at both ends, with a round arrow on each side (under the cards on a phone, where they
 * covered the text).
 *
 * Moving content needs a way to stop it (WCAG 2.2.2): a button pauses and resumes it, and using an
 * arrow or touching a card stops the row until that button is used, the visitor has taken over. It
 * also stops under the pointer and while the keyboard is in it. When the system asks for less
 * motion, nothing moves on its own: only the arrows and the finger move the row.
 */
const props = defineProps<{
  items: PrCarouselItem[]
  ariaLabel?: string
  autoplay: boolean
  secondsPerCard: number
}>()

const messages = usePrMessages()

/** Duration of the slide to the previous or next card, after a click on an arrow. */
const STEP_MILLISECONDS = 450

const track = ref<HTMLElement>()
const stopped = ref(false)
const hovered = ref(false)
const focused = ref(false)
/** Read by screen readers after an arrow or a swipe: which card now comes first. */
const announcement = ref('')
const reducedMotion = ref(false)
/** Right to left: the row goes the other way and the arrows point the other way. */
const rtl = ref(false)
/** On screen, even in part. */
const visible = ref(false)
const canPause = computed(() => props.autoplay && !reducedMotion.value && props.items.length > 1)

/** How far the row has gone, in pixels. Shown modulo one copy of the list, so the loop has no seam. */
let offset = 0
let step: { from: number, to: number, start: number } | null = null
/** A finger on the cards: where it started, and how far the row had gone then. */
let drag: { id: number, x: number, offset: number } | null = null
let lastFrame = 0
let frame = 0

/** Width of one card with its gap, and of one copy of the list (where the loop starts again). */
let card = 0
let loop = 0

/** Read when the row changes size (window, fonts, items), not on every frame. */
function measure(): void {
  const list = track.value?.querySelector<HTMLElement>('.pr-carousel__testimonials')
  const cards = list?.children
  const measurable = list && cards && cards.length > 1
  card = measurable ? Math.abs((cards[1] as HTMLElement).offsetLeft - (cards[0] as HTMLElement).offsetLeft) : 0
  loop = measurable ? list.offsetWidth : 0
}

function wrap(value: number, loop: number): number {
  return loop > 0 ? ((value % loop) + loop) % loop : 0
}

/** Goes by on its own. */
function runs(): boolean {
  return visible.value && props.autoplay && !stopped.value && !hovered.value && !focused.value && !reducedMotion.value && card > 0
}

function tick(now: number): void {
  const elapsed = lastFrame ? (now - lastFrame) / 1000 : 0
  lastFrame = now

  if (step) {
    const progress = Math.min(1, Math.max(0, now - step.start) / (reducedMotion.value ? 1 : STEP_MILLISECONDS))
    offset = step.from + (step.to - step.from) * (1 - (1 - progress) ** 3)
    if (progress === 1) step = null
  } else if (!drag && runs()) {
    offset += (card / props.secondsPerCard) * elapsed
  }

  const shown = wrap(offset, loop)
  if (!step && !drag) offset = shown
  if (track.value) track.value.style.transform = `translateX(${(rtl.value ? 1 : -1) * shown}px)`
  frame = step || runs() ? requestAnimationFrame(tick) : 0
}

/** Draws the row again, and goes on for as long as it moves: a row at rest or off the screen costs no battery. */
function wake(): void {
  if (frame || typeof requestAnimationFrame === 'undefined') return
  // The time spent at rest does not count: the row goes on from where it was.
  lastFrame = 0
  frame = requestAnimationFrame(tick)
}

watch([visible, () => props.autoplay, stopped, hovered, focused, reducedMotion], wake)

/** Slides to the start of the previous (-1) or next (1) card and stops the row. */
function go(direction: -1 | 1): void {
  stopped.value = true
  if (card === 0) return
  const position = offset / card
  slideTo(direction === 1 ? Math.floor(position + 0.01) + 1 : Math.ceil(position - 0.01) - 1)
}

function slideTo(target: number): void {
  step = { from: offset, to: target * card, start: performance.now() }
  wake()
  const total = props.items.length
  const index = wrap(target, total)
  announcement.value = `${messages.carousel.position(index + 1, total)}, ${props.items[index]?.title}`
}

function togglePause(): void {
  stopped.value = !stopped.value
  // The pointer or the focus is still on the button: it moves again right away all the same.
  hovered.value = false
  focused.value = false
}

/** How far a finger goes before it is a swipe and not a tap, in pixels. */
const SWIPE_PIXELS = 24

// A finger moves the cards. The mouse is left alone: it selects the text, and has the arrows.
function onPointerDown(event: PointerEvent): void {
  if (event.pointerType === 'mouse' || !event.isPrimary) return
  stopped.value = true
  step = null
  drag = { id: event.pointerId, x: event.clientX, offset }
}

function onPointerMove(event: PointerEvent): void {
  if (!drag || event.pointerId !== drag.id) return
  offset = drag.offset + (rtl.value ? 1 : -1) * (event.clientX - drag.x)
  wake()
}

/** Finger lifted, or gesture taken over by the browser to scroll the page (`pointercancel`). */
function onPointerEnd(event: PointerEvent): void {
  if (!drag || event.pointerId !== drag.id) return
  const start = drag.offset
  drag = null
  if (card === 0) return
  const moved = offset - start
  // A tap, or a page scrolled up or down: the card being read stays where it is.
  if (event.type === 'pointercancel' || Math.abs(moved) < SWIPE_PIXELS) {
    offset = start
    wake()
  } else {
    // Up to the next card in the direction of the finger, even for a short swipe.
    slideTo(moved > 0 ? Math.ceil(offset / card) : Math.floor(offset / card))
  }
}

/** Only the keyboard's focus stops the row: after a click, the arrow keeps the focus but the row goes on until then. */
function onFocusIn(event: FocusEvent): void {
  focused.value = event.target instanceof HTMLElement && event.target.matches(':focus-visible')
}

/** The first letter of the last word: « M. Lefèvre » gives « L ». */
function initialOf(name: string): string {
  return Array.from(name.trim().split(/\s+/).pop() ?? '')[0] ?? ''
}

let motionQuery: MediaQueryList | undefined
let resizeObserver: ResizeObserver | undefined
let visibilityObserver: IntersectionObserver | undefined
const onMotionChange = (event: MediaQueryListEvent): void => {
  reducedMotion.value = event.matches
}

onMounted(() => {
  motionQuery = window.matchMedia?.('(prefers-reduced-motion: reduce)')
  reducedMotion.value = motionQuery?.matches ?? false
  rtl.value = track.value ? getComputedStyle(track.value).direction === 'rtl' : false
  motionQuery?.addEventListener?.('change', onMotionChange)
  measure()
  if (track.value && typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(() => {
      measure()
      wake()
    })
    resizeObserver.observe(track.value)
  }
  if (track.value?.parentElement && typeof IntersectionObserver !== 'undefined') {
    visibilityObserver = new IntersectionObserver((entries) => {
      visible.value = entries.at(-1)?.isIntersecting ?? true
    })
    visibilityObserver.observe(track.value.parentElement)
  } else {
    visible.value = true
  }
})

onBeforeUnmount(() => {
  if (typeof cancelAnimationFrame !== 'undefined') cancelAnimationFrame(frame)
  frame = 0
  resizeObserver?.disconnect()
  visibilityObserver?.disconnect()
  motionQuery?.removeEventListener?.('change', onMotionChange)
})

const arrowClass = 'pr-carousel__arrow pr:row-[2] pr:shadow-[var(--pr-shadow-md)] pr:min-[40em]:absolute pr:min-[40em]:row-[1] pr:min-[40em]:col-[1/-1] pr:min-[40em]:top-1/2 pr:min-[40em]:z-[1] pr:min-[40em]:-translate-y-1/2'
</script>

<template>
  <section
    class="pr-carousel pr-carousel--testimonials pr:relative pr:grid pr:min-w-0 pr:grid-cols-[minmax(0,1fr)_auto_auto_auto_minmax(0,1fr)] pr:items-center pr:gap-x-[var(--pr-space-3)]"
    :aria-roledescription="messages.carousel.roleDescription"
    :aria-label="ariaLabel ?? messages.carousel.label"
    @pointerenter="hovered = true"
    @pointerleave="hovered = false"
    @focusin="onFocusIn"
    @focusout="focused = false"
  >
    <PrButton
      :class="[arrowClass, 'pr:col-[2] pr:min-[40em]:start-0']"
      variant="secondary"
      shape="round"
      :icon="rtl ? ChevronRight : ChevronLeft"
      :label="messages.carousel.previous"
      @click="go(-1)"
    />
    <!-- Sideways, the finger moves the cards; up and down, it still scrolls the page (pan-y).
         The pointer is noticed here too: after « Reprendre », it comes from inside the section. -->
    <div
      class="pr-carousel__viewport pr:col-[1/-1] pr:row-[1] pr:min-w-0 pr:touch-pan-y pr:overflow-hidden pr:[mask-image:linear-gradient(to_right,transparent,#000_6%,#000_94%,transparent)]"
      @pointerenter="hovered = true"
      @pointerdown="onPointerDown"
      @pointermove="onPointerMove"
      @pointerup="onPointerEnd"
      @pointercancel="onPointerEnd"
    >
      <div ref="track" class="pr-carousel__track pr:flex pr:w-max pr:will-change-transform">
        <!-- The list twice in a row, so the loop has no seam; the copy is hidden from screen readers and the keyboard. -->
        <ul
          v-for="copy in 2"
          :key="copy"
          class="pr-carousel__testimonials pr:m-0 pr:flex pr:list-none pr:items-stretch pr:gap-[var(--pr-space-6)] pr:p-0 pr:pt-[var(--pr-space-2)] pr:pe-[var(--pr-space-6)] pr:pb-[var(--pr-space-6)]"
          :aria-hidden="copy === 2 ? 'true' : undefined"
          :inert="copy === 2"
        >
          <li
            v-for="(item, index) in items"
            :key="index"
            class="pr-carousel__testimonial pr:grid pr:w-[min(22rem,75vw)] pr:flex-none"
          >
            <figure class="pr:m-0 pr:flex pr:flex-col pr:gap-[var(--pr-space-5)] pr:rounded-[var(--pr-radius-xl)] pr:border pr:border-[var(--pr-color-border)] pr:bg-[var(--pr-color-surface)] pr:p-[var(--pr-space-6)] pr:shadow-[var(--pr-shadow-md)]">
              <!-- The opening quote of the page's language (« in French), drawn in the primary colour; no-close-quote keeps every card at the first level. -->
              <blockquote class="pr-carousel__quote pr:m-0 pr:text-[length:var(--pr-font-size-md)] pr:leading-[var(--pr-line-height-normal)] pr:text-[color:var(--pr-color-text)] pr:before:mb-[var(--pr-space-3)] pr:before:block pr:before:font-[family-name:Georgia,serif] pr:before:text-5xl pr:before:leading-[0.5] pr:before:text-[color:var(--pr-color-primary)] pr:before:content-[open-quote] pr:after:content-[no-close-quote]">
                <p class="pr:m-0">
                  {{ item.quote ?? item.description }}
                </p>
              </blockquote>
              <figcaption class="pr:mt-auto pr:flex pr:items-center pr:gap-[var(--pr-space-3)] pr:border-t pr:border-[var(--pr-color-border)] pr:pt-[var(--pr-space-4)] pr:text-[length:var(--pr-font-size-sm)]">
                <span class="pr:grid pr:size-10 pr:flex-none pr:place-items-center pr:rounded-[var(--pr-radius-full)] pr:bg-[var(--pr-color-primary-soft)] pr:font-[family-name:var(--pr-font-heading)] pr:font-bold pr:text-[color:var(--pr-color-primary)]" aria-hidden="true">{{ initialOf(item.title) }}</span>
                <span class="pr:grid">
                  <strong class="pr:text-[color:var(--pr-color-heading)]">{{ item.title }}</strong>
                  <span v-if="item.role" class="pr:text-[color:var(--pr-color-text-muted)]">{{ item.role }}</span>
                </span>
              </figcaption>
            </figure>
          </li>
        </ul>
      </div>
    </div>
    <PrButton
      v-if="canPause"
      class="pr-carousel__pause pr:col-[3] pr:row-[2] pr:max-[19em]:col-[1/-1] pr:max-[19em]:row-[3] pr:max-[19em]:justify-self-center"
      variant="ghost"
      size="sm"
      :icon="stopped ? Play : Pause"
      @click="togglePause"
    >
      {{ stopped ? messages.carousel.resume : messages.carousel.pause }}
    </PrButton>
    <PrButton
      :class="[arrowClass, 'pr:col-[4] pr:min-[40em]:end-0']"
      variant="secondary"
      shape="round"
      :icon="rtl ? ChevronLeft : ChevronRight"
      :label="messages.carousel.next"
      @click="go(1)"
    />
    <p class="pr:sr-only" aria-live="polite">{{ announcement }}</p>
  </section>
</template>
