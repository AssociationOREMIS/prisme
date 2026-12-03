<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { ChevronLeft, ChevronRight } from '@lucide/vue'
import { usePrMessages } from '../../../i18n/context'
import { PrButton } from '../../atoms/Button'
import type { PrCarouselItem } from './PrCarousel.vue'

/**
 * `PrCarousel variant="testimonials"`: a row of quote cards that goes by slowly on its own, in a
 * loop, faded at both ends, with a round arrow on each side.
 *
 * Moving content needs a way to stop it (WCAG 2.2.2): using an arrow stops the row for good, the
 * visitor has taken over. It also stops under the pointer and while the keyboard is in it. When the
 * system asks for less motion, nothing moves on its own: only the arrows move the row.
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
const reducedMotion = ref(false)
/** Right to left: the row goes the other way and the arrows point the other way. */
const rtl = ref(false)

/** How far the row has gone, in pixels. Shown modulo one copy of the list, so the loop has no seam. */
let offset = 0
let step: { from: number, to: number, start: number } | null = null
let lastFrame = 0
let frame = 0

/** Width of one card with its gap, and of one copy of the list (where the loop starts again). */
function measure(): { card: number, loop: number } {
  const list = track.value?.querySelector<HTMLElement>('.pr-carousel__testimonials')
  const cards = list?.children
  if (!list || !cards || cards.length < 2) return { card: 0, loop: 0 }
  return {
    card: Math.abs((cards[1] as HTMLElement).offsetLeft - (cards[0] as HTMLElement).offsetLeft),
    loop: list.offsetWidth,
  }
}

function wrap(value: number, loop: number): number {
  return loop > 0 ? ((value % loop) + loop) % loop : 0
}

function tick(now: number): void {
  const elapsed = lastFrame ? (now - lastFrame) / 1000 : 0
  lastFrame = now
  const { card, loop } = measure()

  if (step) {
    const progress = Math.min(1, (now - step.start) / (reducedMotion.value ? 1 : STEP_MILLISECONDS))
    offset = step.from + (step.to - step.from) * (1 - (1 - progress) ** 3)
    if (progress === 1) step = null
  } else if (props.autoplay && !stopped.value && !hovered.value && !focused.value && !reducedMotion.value && card > 0) {
    offset += (card / props.secondsPerCard) * elapsed
  }

  const shown = wrap(offset, loop)
  if (!step) offset = shown
  if (track.value) track.value.style.transform = `translateX(${(rtl.value ? 1 : -1) * shown}px)`
  frame = requestAnimationFrame(tick)
}

/** Slides to the start of the previous (-1) or next (1) card and stops the row. */
function go(direction: -1 | 1): void {
  stopped.value = true
  const { card } = measure()
  if (card === 0) return
  const position = offset / card
  const target = direction === 1 ? Math.floor(position + 0.01) + 1 : Math.ceil(position - 0.01) - 1
  step = { from: offset, to: target * card, start: performance.now() }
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
const onMotionChange = (event: MediaQueryListEvent): void => {
  reducedMotion.value = event.matches
}

onMounted(() => {
  motionQuery = window.matchMedia?.('(prefers-reduced-motion: reduce)')
  reducedMotion.value = motionQuery?.matches ?? false
  rtl.value = track.value ? getComputedStyle(track.value).direction === 'rtl' : false
  motionQuery?.addEventListener?.('change', onMotionChange)
  if (typeof requestAnimationFrame !== 'undefined') frame = requestAnimationFrame(tick)
})

onBeforeUnmount(() => {
  if (typeof cancelAnimationFrame !== 'undefined') cancelAnimationFrame(frame)
  motionQuery?.removeEventListener?.('change', onMotionChange)
})

const arrowClass = 'pr-carousel__arrow pr:absolute pr:top-1/2 pr:z-[1] pr:-translate-y-1/2 pr:shadow-[var(--pr-shadow-md)]'
</script>

<template>
  <section
    class="pr-carousel pr-carousel--testimonials pr:relative pr:grid pr:min-w-0 pr:grid-cols-[minmax(0,1fr)]"
    :aria-roledescription="messages.carousel.roleDescription"
    :aria-label="ariaLabel ?? messages.carousel.label"
    @pointerenter="hovered = true"
    @pointerleave="hovered = false"
    @focusin="onFocusIn"
    @focusout="focused = false"
  >
    <PrButton
      :class="[arrowClass, 'pr:start-0']"
      variant="secondary"
      shape="round"
      :icon="rtl ? ChevronRight : ChevronLeft"
      :label="messages.carousel.previous"
      @click="go(-1)"
    />
    <div class="pr-carousel__viewport pr:min-w-0 pr:overflow-hidden pr:[mask-image:linear-gradient(to_right,transparent,#000_6%,#000_94%,transparent)]">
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
      :class="[arrowClass, 'pr:end-0']"
      variant="secondary"
      shape="round"
      :icon="rtl ? ChevronLeft : ChevronRight"
      :label="messages.carousel.next"
      @click="go(1)"
    />
  </section>
</template>
