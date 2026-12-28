<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { ChevronLeft, ChevronRight } from '@lucide/vue'
import { usePrMessages } from '../../../i18n/context'
import { PrBadge } from '../../atoms/Badge'
import PrCarouselTestimonials from './PrCarouselTestimonials.vue'

export interface PrCarouselItem {
  title: string
  description?: string
  /** `cards`: address of the article. The title is the link, the whole card can be clicked. */
  href?: string
  /** `cards`: image at the top of the card (a URL). Decorative: the title says what the card is. */
  image?: string
  /** `cards`: label above the title (a category). */
  tag?: string
  /** `cards`: date shown under the title, as written (« 12 mars 2026 »). */
  date?: string
  /** `cards`: the same date for machines (`2026-03-12`), the `datetime` of its `<time>`. */
  datetime?: string
  /** `testimonials`: the words of the person, `title` being their name. `description` if left empty. */
  quote?: string
  /** `testimonials`: who the person is, under their name (« 17 ans », « Parent », « CPE »). */
  role?: string
}

export interface PrCarouselProps {
  items?: PrCarouselItem[]
  ariaLabel?: string
  /**
   * `default`: one item at a time, its title and text (testimonials). `cards`: a row of cards
   * (image, label, title, date, text), three on a wide screen, two on a tablet, one and a bit on a
   * phone, scrolled one card at a time by the buttons, by swiping or with the arrow keys: the news
   * of a public site. `testimonials`: a row of quote cards (quote, initial, name, role) that goes
   * by slowly on its own, with a round arrow on each side and a button to pause it; an arrow or a
   * finger on a card stops it too, the pointer and the keyboard pause it, and it never moves on its
   * own when less motion is asked. A finger moves the cards.
   */
  variant?: 'default' | 'cards' | 'testimonials'
  /** `cards`: level of the card titles, `3` by default (under the section's `h2`). */
  headingLevel?: 2 | 3 | 4
  /** `testimonials`: goes by on its own (`true` by default); `false` leaves only the arrows and the swipe. */
  autoplay?: boolean
  /** `testimonials`: seconds for one card to go by, slow enough to read it (`14` by default). */
  secondsPerCard?: number
}

const props = withDefaults(defineProps<PrCarouselProps>(), {
  items: () => [],
  ariaLabel: undefined,
  variant: 'default',
  headingLevel: 3,
  autoplay: true,
  secondsPerCard: 14,
})

const messages = usePrMessages()

const index = ref(0)
const current = computed(() => props.items[index.value])
const positionLabel = computed(() => messages.carousel.position(index.value + 1, props.items.length))

function move(delta: number) {
  const total = props.items.length
  if (total === 0) return
  index.value = (index.value + delta + total) % total
}

// Cards: a list that scrolls sideways (scroll snapping). The buttons only show when the cards do
// not all fit, and stay focusable at either end (aria-disabled): the focus never falls on the page.
const track = ref<HTMLElement>()
const atStart = ref(true)
const atEnd = ref(true)
// A scrolling area must be reachable with the keyboard: through its links, or itself without any.
const trackFocusable = computed(() => props.items.some(item => !item.href))

function isRtl(element: HTMLElement) {
  return getComputedStyle(element).direction === 'rtl'
}

function updateEnds() {
  const element = track.value
  if (!element) return
  // Right-to-left pages scroll towards negative values.
  const position = Math.abs(element.scrollLeft)
  atStart.value = position <= 1
  atEnd.value = position + element.clientWidth >= element.scrollWidth - 1
}

/** One card forward (1) or back (-1), in the reading direction. */
function scrollCards(direction: -1 | 1) {
  const element = track.value
  if (!element || (direction < 0 ? atStart.value : atEnd.value)) return
  const card = element.querySelector<HTMLElement>('.pr-carousel__card')
  const gap = Number.parseFloat(getComputedStyle(element).columnGap) || 0
  const step = (card?.offsetWidth ?? element.clientWidth) + gap
  const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  element.scrollBy({ left: direction * step * (isRtl(element) ? -1 : 1), behavior: reduced ? 'auto' : 'smooth' })
}

function onCardsKeydown(event: KeyboardEvent) {
  if (!track.value || (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight')) return
  event.preventDefault()
  scrollCards((event.key === 'ArrowRight') !== isRtl(track.value) ? 1 : -1)
}

let resizeObserver: ResizeObserver | null = null
onMounted(() => {
  if (props.variant !== 'cards' || !track.value) return
  updateEnds()
  if (typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(updateEnds)
    resizeObserver.observe(track.value)
  }
})
onBeforeUnmount(() => resizeObserver?.disconnect())
watch(() => props.items.length, () => nextTick(updateEnds))

const buttonClass = 'pr-carousel__button pr:inline-grid pr:size-8 pr:cursor-pointer pr:place-items-center pr:rounded-[var(--pr-radius-md)] pr:border pr:border-[var(--pr-color-border)] pr:bg-[var(--pr-color-surface)] pr:text-[color:var(--pr-color-text)] pr:hover:bg-[var(--pr-color-surface-subtle)] pr:focus-visible:outline-2 pr:focus-visible:outline-offset-2 pr:focus-visible:outline-[var(--pr-color-focus)]'
const cardButtonClass = 'pr-carousel__button pr:inline-grid pr:size-11 pr:cursor-pointer pr:place-items-center pr:rounded-full pr:border pr:border-[var(--pr-color-border-strong)] pr:bg-[var(--pr-color-surface)] pr:text-[color:var(--pr-color-text)] pr:hover:bg-[var(--pr-color-surface-subtle)] pr:focus-visible:outline-2 pr:focus-visible:outline-offset-2 pr:focus-visible:outline-[var(--pr-color-focus)] pr:aria-disabled:cursor-not-allowed pr:aria-disabled:opacity-50 pr:aria-disabled:hover:bg-[var(--pr-color-surface)]'
</script>

<template>
  <PrCarouselTestimonials
    v-if="variant === 'testimonials'"
    :items="items"
    :aria-label="ariaLabel"
    :autoplay="autoplay"
    :seconds-per-card="secondsPerCard"
  />
  <section
    v-else-if="variant === 'cards'"
    class="pr-carousel pr-carousel--cards pr:grid pr:gap-[var(--pr-space-4)]"
    :aria-roledescription="messages.carousel.roleDescription"
    :aria-label="ariaLabel ?? messages.carousel.label"
  >
    <!-- A list: screen readers say how many cards there are and which one is read. -->
    <!-- eslint-disable-next-line vuejs-accessibility/no-static-element-interactions -- a scrolling list whose arrow keys move one card -->
    <ul
      ref="track"
      class="pr-carousel__track pr:m-0 pr:grid pr:list-none pr:grid-flow-col pr:auto-cols-[minmax(15rem,85%)] pr:gap-[var(--pr-space-6)] pr:overflow-x-auto pr:overscroll-x-contain pr:p-[var(--pr-space-1)] pr:[scroll-snap-type:x_mandatory] pr:[scrollbar-width:thin] pr:min-[640px]:auto-cols-[calc((100%-var(--pr-space-6))/2)] pr:min-[1024px]:auto-cols-[calc((100%-2*var(--pr-space-6))/3)] pr:focus-visible:outline-2 pr:focus-visible:outline-offset-2 pr:focus-visible:outline-[var(--pr-color-focus)]"
      :tabindex="trackFocusable ? 0 : undefined"
      @scroll.passive="updateEnds"
      @keydown="onCardsKeydown"
    >
      <li
        v-for="item in items"
        :key="item.href ?? item.title"
        class="pr-carousel__card pr:relative pr:flex pr:min-w-0 pr:flex-col pr:overflow-hidden pr:rounded-[var(--pr-radius-xl)] pr:border pr:border-[var(--pr-color-border)] pr:bg-[var(--pr-color-surface)] pr:text-[color:var(--pr-color-text)] pr:[scroll-snap-align:start] pr:transition-shadow pr:duration-[var(--pr-duration-fast)] pr:ease-[var(--pr-ease-standard)] pr:hover:shadow-[var(--pr-shadow-md)] pr:has-[a:focus-visible]:outline-2 pr:has-[a:focus-visible]:-outline-offset-2 pr:has-[a:focus-visible]:outline-[var(--pr-color-focus)]"
      >
        <img
          v-if="item.image"
          :src="item.image"
          alt=""
          loading="lazy"
          decoding="async"
          class="pr-carousel__image pr:block pr:aspect-video pr:w-full pr:object-cover"
        >
        <div v-else class="pr-carousel__placeholder pr:aspect-video pr:w-full pr:bg-[var(--pr-color-primary-soft)]" aria-hidden="true" />
        <div class="pr-carousel__body pr:flex pr:flex-1 pr:flex-col pr:items-start pr:gap-[var(--pr-space-2)] pr:p-[var(--pr-space-5)]">
          <PrBadge v-if="item.tag" shape="tag" variant="primary">{{ item.tag }}</PrBadge>
          <component
            :is="`h${headingLevel}`"
            class="pr-carousel__title pr:m-0 pr:font-[family-name:var(--pr-font-heading)] pr:text-[length:var(--pr-font-size-lg)] pr:font-bold pr:leading-[var(--pr-line-height-tight)] pr:text-[color:var(--pr-color-heading)] pr:[overflow-wrap:break-word]"
          >
            <!-- The whole card is clickable (an ::after over it), only the link is read. -->
            <a
              v-if="item.href"
              :href="item.href"
              class="pr-carousel__link pr:text-inherit pr:no-underline pr:hover:underline pr:after:absolute pr:after:inset-0 pr:after:content-[''] pr:focus-visible:outline-none"
            >{{ item.title }}</a>
            <template v-else>{{ item.title }}</template>
          </component>
          <time
            v-if="item.date"
            :datetime="item.datetime"
            class="pr-carousel__date pr:text-[length:var(--pr-font-size-sm)] pr:text-[color:var(--pr-color-text-muted)]"
          >{{ item.date }}</time>
          <p v-if="item.description" class="pr-carousel__description pr:m-0 pr:text-[length:var(--pr-font-size-sm)] pr:leading-[var(--pr-line-height-normal)]">
            {{ item.description }}
          </p>
        </div>
      </li>
    </ul>
    <div v-if="!(atStart && atEnd)" class="pr-carousel__controls pr:flex pr:justify-end pr:gap-[var(--pr-space-2)]">
      <button :class="cardButtonClass" type="button" :aria-label="messages.carousel.previous" :aria-disabled="atStart ? 'true' : undefined" @click="scrollCards(-1)">
        <ChevronLeft class="pr:rtl:-scale-x-100" :size="18" aria-hidden="true" />
      </button>
      <button :class="cardButtonClass" type="button" :aria-label="messages.carousel.next" :aria-disabled="atEnd ? 'true' : undefined" @click="scrollCards(1)">
        <ChevronRight class="pr:rtl:-scale-x-100" :size="18" aria-hidden="true" />
      </button>
    </div>
  </section>

  <!-- eslint-disable-next-line vuejs-accessibility/no-static-element-interactions -- a focusable carousel region: arrow keys move between slides -->
  <section
    v-else
    class="pr-carousel pr:grid pr:grid-cols-[auto_1fr_auto] pr:items-center pr:gap-[var(--pr-space-3)] pr:rounded-[var(--pr-radius-lg)] pr:border pr:border-[var(--pr-color-border)] pr:bg-[var(--pr-color-surface)] pr:p-[var(--pr-space-4)] pr:focus-visible:outline-2 pr:focus-visible:outline-offset-2 pr:focus-visible:outline-[var(--pr-color-focus)]"
    :aria-roledescription="messages.carousel.roleDescription"
    :aria-label="ariaLabel ?? messages.carousel.label"
    tabindex="0"
    @keydown.left.prevent="move(-1)"
    @keydown.right.prevent="move(1)"
  >
    <button :class="buttonClass" type="button" :aria-label="messages.carousel.previous" @click="move(-1)">
      <ChevronLeft :size="16" aria-hidden="true" />
    </button>
    <div
      class="pr-carousel__item pr:grid pr:min-w-0 pr:gap-[var(--pr-space-1)] pr:text-center pr:[&_span]:text-[length:var(--pr-font-size-sm)] pr:[&_span]:text-[color:var(--pr-color-text-muted)]"
      role="group"
      :aria-roledescription="messages.carousel.slideRoleDescription"
      :aria-label="positionLabel"
      aria-live="polite"
      aria-atomic="true"
    >
      <strong>{{ current?.title }}</strong>
      <span v-if="current?.description">{{ current.description }}</span>
    </div>
    <button :class="buttonClass" type="button" :aria-label="messages.carousel.next" @click="move(1)">
      <ChevronRight :size="16" aria-hidden="true" />
    </button>
  </section>
</template>
