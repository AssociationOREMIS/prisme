<script setup lang="ts">
import { computed, useSlots } from 'vue'
import { PrSection } from '../Section'

export interface PrHeroProps {
  /** Title of the page (or the `title` slot). */
  title?: string
  /** Lead text under the title (or the `description` slot). */
  description?: string
  /** Level of the title: `h1` (default) when the hero opens the page, `h2` otherwise. */
  headingLevel?: 1 | 2
  /** Decorative squares on the right half. Hidden on small screens and in forced colors. Off with a `background`. */
  pattern?: boolean
  /**
   * Image behind the hero (a URL): the hero then spans the page, under a dark veil, its text in the
   * dark theme (a `PrSection`). Put it outside any `PrContainer`.
   */
  background?: string
  /** With `background`: the image stays still while the page scrolls (off on touch screens and with reduced motion). */
  parallax?: boolean
  /** With `background`: strength of the dark veil, in percent (70 by default). */
  overlay?: number
  /** With `background`: starts under the floating navbar, the image showing behind it. */
  underNavbar?: boolean
  /** `start` (default): text on the left. `center`: title, text and actions centered. */
  align?: 'start' | 'center'
  /**
   * With `background`: width of the content, as `PrContainer`. `narrow` (48rem, default) keeps a
   * centered column; `wide` (80rem) lines the text up with the rest of the page, the home page of a
   * public site with something on the right (`media` slot).
   */
  width?: 'narrow' | 'wide'
}

const props = withDefaults(defineProps<PrHeroProps>(), {
  title: undefined,
  description: undefined,
  headingLevel: 1,
  pattern: true,
  background: undefined,
  parallax: false,
  overlay: 70,
  underNavbar: false,
  align: 'start',
  width: 'narrow',
})

const slots = useSlots()

// The `media` slot takes the right of the hero: the decorative squares would sit under it.
const hasMedia = computed(() => Boolean(slots.media))
const showPattern = computed(() => props.pattern && !props.background && !hasMedia.value)

const sectionProps = computed(() => props.background
  ? {
      as: 'div',
      width: props.width,
      spacing: 'lg',
      background: props.background,
      parallax: props.parallax,
      overlay: props.overlay,
      underNavbar: props.underNavbar,
    }
  : {})

/** The decorative squares, in percent of the pattern layer: left, top, size (rem), accent color (filled, no outline). */
const squares: Array<{ x: number, y: number, size: number, accent?: boolean }> = [
  { x: 18, y: 12, size: 2.5 },
  { x: 40, y: 6, size: 1.5, accent: true },
  { x: 62, y: 18, size: 3.25 },
  { x: 84, y: 8, size: 2 },
  { x: 30, y: 44, size: 1.75 },
  { x: 52, y: 52, size: 2.75, accent: true },
  { x: 76, y: 46, size: 2.25 },
  { x: 92, y: 62, size: 1.5, accent: true },
  { x: 12, y: 74, size: 1.5, accent: true },
  { x: 38, y: 80, size: 2.25 },
  { x: 66, y: 82, size: 1.75 },
  { x: 86, y: 86, size: 2.5 },
]

function squareStyle(square: { x: number, y: number, size: number }) {
  return { left: `${square.x}%`, top: `${square.y}%`, width: `${square.size}rem`, height: `${square.size}rem` }
}

// Next to the pattern, the text keeps to the left half so the squares never sit under a word. Only in a
// hero of 48rem or more (container query): in a narrow column of a wide window, half was less than a word.
const contentClass = computed(() => [
  showPattern.value ? 'pr:max-w-[48rem] pr:min-[1024px]:@min-[48rem]:max-w-[min(48rem,55%)]' : 'pr:max-w-[48rem]',
  // minmax(0,1fr): the column does not grow to its longest word, which the hero would cut off.
  'pr:grid-cols-[minmax(0,1fr)]',
  props.align === 'center' && 'pr:mx-auto pr:text-center pr:justify-items-center',
])
</script>

<template>
  <component
    :is="background ? PrSection : 'div'"
    v-bind="sectionProps"
    class="pr-hero pr:@container pr:relative pr:isolate pr:overflow-hidden"
    :class="background ? 'pr-hero--image' : 'pr:w-[stretch] pr:py-[var(--pr-space-12)] pr:max-[780px]:py-[var(--pr-space-8)]'"
  >
    <!-- With an image the root is a PrSection: full width, veil, dark theme, parallax, the content in
         a column (`width`). Without, a block of the page, in the page's container. -->
    <!-- `stretch`: a size container has no width of its own and would collapse in a centered flex or grid
         parent. Not 100 %, which a margin set by the page would push out of it. -->
    <!-- A div, not a <header>: outside <main> that would be a second banner landmark. -->
    <div
      v-if="showPattern"
      class="pr-hero__pattern pr:pointer-events-none pr:absolute pr:inset-y-0 pr:right-0 pr:z-[-1] pr:w-[42%] pr:opacity-60 pr:max-[1024px]:hidden pr:@max-[48rem]:hidden pr:forced-colors:hidden"
      aria-hidden="true"
    >
      <span
        v-for="(square, index) in squares"
        :key="index"
        class="pr-hero__square pr:absolute pr:block pr:rounded-[var(--pr-radius-md)] pr:border"
        :class="square.accent
          ? 'pr-hero__square--accent pr:border-transparent pr:bg-[color-mix(in_srgb,var(--pr-color-accent)_45%,transparent)]'
          : 'pr:border-[var(--pr-color-primary-border)] pr:bg-[var(--pr-color-primary-soft)]'"
        :style="squareStyle(square)"
      />
    </div>
    <div
      class="pr-hero__layout"
      :class="hasMedia && 'pr:grid pr:grid-cols-[minmax(0,1fr)] pr:items-center pr:gap-[var(--pr-space-8)] pr:min-[1024px]:@min-[48rem]:grid-cols-[minmax(0,11fr)_minmax(0,6fr)]'"
    >
      <!-- On a phone, a title word of 14 letters or more is cut with a hyphen (as in PrPageHeader). -->
      <div class="pr-hero__content pr:grid pr:gap-[var(--pr-space-4)]" :class="contentClass">
        <component
          :is="`h${headingLevel}`"
          class="pr-hero__title pr:max-[30rem]:supports-[hyphenate-limit-chars:14]:hyphens-auto pr:[hyphenate-limit-chars:14_4_4] pr:m-0 pr:max-w-full pr:font-[family-name:var(--pr-font-heading)] pr:text-[clamp(2rem,1.5rem+2vw,3rem)] pr:font-bold pr:leading-[1.15] pr:text-[color:var(--pr-color-heading)] pr:[overflow-wrap:break-word]"
        >
          <slot name="title">{{ title }}</slot>
        </component>
        <div
          v-if="description || $slots.description"
          class="pr-hero__description pr:max-w-full pr:[overflow-wrap:break-word] pr:text-[length:var(--pr-font-size-xl)] pr:font-semibold pr:leading-[var(--pr-line-height-normal)] pr:text-[color:var(--pr-color-text-muted)] pr:max-[780px]:text-[length:var(--pr-font-size-lg)]"
        >
          <slot name="description">{{ description }}</slot>
        </div>
        <div
          v-if="$slots.actions"
          class="pr-hero__actions pr:mt-[var(--pr-space-2)] pr:flex pr:flex-wrap pr:items-center pr:gap-[var(--pr-space-3)]"
          :class="{ 'pr:justify-center': align === 'center' }"
        >
          <slot name="actions" />
        </div>
        <slot />
      </div>
      <!-- Something beside the text on wide screens (an illustration, a logo), under it on phones. -->
      <div v-if="hasMedia" class="pr-hero__media pr:grid pr:justify-items-center">
        <slot name="media" />
      </div>
    </div>
  </component>
</template>
