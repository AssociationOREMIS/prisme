<script setup lang="ts">
import { computed, mergeProps, shallowRef, useAttrs, useSlots, watch, type Component } from 'vue'
import { PrLink, type PrLinkTo } from '../Link'
import { opensNewTab, withNewTab } from '../Link/newTab'
import PrNewTabHint from '../Link/PrNewTabHint.vue'
import { PrSpinner } from '../Spinner'
import { PrTooltip } from '../../molecules/Tooltip'
import { prButtonActions, type PrButtonAction } from './actions'
import { ButtonTooltipTrigger } from './ButtonTooltipTrigger'
import { usePrMessages } from '../../../i18n/context'

export interface PrButtonProps {
  /**
   * Default `primary`, `ghost` with an `action`. `link`: text in the primary color, no
   * background, underlined on hover, for « Lire l'article → » or « Voir tout ». `cta`: the call to
   * action of a public page (« Adhérer à OREMIS »), a pill in a primary gradient, in capitals.
   */
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'link' | 'cta'
  size?: 'sm' | 'md' | 'lg'
  type?: 'button' | 'submit' | 'reset'
  disabled?: boolean
  loading?: boolean
  /**
   * Text shown next to the spinner while `loading` (« Connexion… »), in place of the label. Without
   * it, the spinner alone covers the label, and the button keeps its width. No effect on an icon-only
   * button.
   */
  loadingLabel?: string
  /** Renders a link (`<a>`) styled as a button: for navigation, a button inside a link is not accessible. */
  href?: string
  /** Route of the app's Vue Router: a link that navigates without reloading the page (see `PrLink`). */
  to?: PrLinkTo
  /**
   * A soft glow that breathes around the button, to draw the eye to the one action of a page,
   * without flashing nor overflowing onto its neighbours. It plays once only when the user asks
   * for less motion. Keep it to one button per page.
   */
  pulse?: boolean
  /** Icon (a Lucide component) shown before the label, or after it with `icon-position="end"`. */
  icon?: Component
  /** Where the icon goes next to the label: `start` (default) or `end` (an arrow after « Lire l'article »). */
  iconPosition?: 'start' | 'end'
  /**
   * Name of an icon-only button (`icon` and no label in the slot): a square button whose name is
   * `label`, also shown as a tooltip. Row actions of a table: Voir, Modifier, Supprimer...
   */
  label?: string
  /** `danger` turns a discreet button (`ghost`, `secondary`) red: Supprimer, Retirer, Rejeter in a table. */
  tone?: 'default' | 'danger'
  /** A usual action (view, edit, delete...): its icon, label and tone, see `prButtonActions`. */
  action?: PrButtonAction
  /**
   * `round`: fully rounded ends, a circle for an icon-only button (the arrows of a carousel), a pill
   * with a label. `default`: the corners of the other buttons. The `cta` variant is always a pill.
   */
  shape?: 'default' | 'round'
}

// The attributes given to the button (@click, class, data-*, form...) go to the actual <button>/<a>:
// an icon-only button's root is its tooltip, which would otherwise receive them and swallow the click.
defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<PrButtonProps>(), {
  variant: undefined,
  size: 'md',
  type: 'button',
  disabled: false,
  loading: false,
  loadingLabel: undefined,
  href: undefined,
  to: undefined,
  pulse: false,
  icon: undefined,
  iconPosition: 'start',
  label: undefined,
  tone: undefined,
  action: undefined,
  shape: 'default',
})

const messages = usePrMessages()

const preset = computed(() => (props.action ? prButtonActions[props.action] : undefined))
const variant = computed(() => props.variant ?? (props.action ? 'ghost' : 'primary'))
const icon = computed(() => props.icon ?? preset.value?.icon)
const label = computed(() => props.label ?? (props.action ? messages.actions[props.action] : undefined))
const tone = computed(() => props.tone ?? (preset.value && 'tone' in preset.value ? preset.value.tone : 'default'))

const slots = useSlots()
const isIconOnly = computed(() => Boolean(icon.value && !slots.default))

if (icon.value && !slots.default && !label.value) {
  console.warn('[prisme] PrButton: an icon-only button needs a `label`, its accessible name and tooltip.')
}

const showsLoadingLabel = computed(() => props.loading && Boolean(props.loadingLabel))
const isUnavailable = computed(() => props.disabled || props.loading)
const isLink = computed(() => props.href !== undefined || props.to !== undefined)
// A link that works goes through PrLink (plain <a>, or the router's link with `to`). A disabled
// one is an <a> without address: not focusable, not followed, announced as a disabled link.
const tag = computed(() => (isLink.value ? (isUnavailable.value ? 'a' : PrLink) : 'button'))
// The button says the new tab itself, inside its content: PrLink leaves it out.
const linkProps = computed(() => (isLink.value && !isUnavailable.value ? { href: props.href, to: props.to, newTabHint: false } : {}))

// A loading button keeps the focus: `disabled` would drop it on <body> (a keyboard or screen reader
// user pressing « Confirmer » lost their place while the request ran). It is announced as
// unavailable (aria-disabled) and ignores clicks instead. An `aria-disabled` given by the app works
// the same way, for a button that must stay focusable (the last page's « Page suivante »).
const attrs = useAttrs()
const isAriaDisabled = computed(() => {
  const value = attrs['aria-disabled']
  return props.loading || (isLink.value && props.disabled) || value === true || value === 'true'
})
const isNativeDisabled = computed(() => !isLink.value && props.disabled)

// A link with `target="_blank"` says so (RGAA 13.2): a small icon after the label and
// « (nouvel onglet) » for screen readers; an icon-only button has it in its name and tooltip.
const showsNewTab = computed(() => isLink.value && opensNewTab(attrs.target))
const iconOnlyName = computed(() => (showsNewTab.value ? withNewTab(label.value, messages.common.newTab) : label.value))
const ariaLabel = computed(() => {
  const given = typeof attrs['aria-label'] === 'string' ? attrs['aria-label'] : undefined
  return showsNewTab.value ? withNewTab(given, messages.common.newTab) : given
})

// The tooltip of an icon-only button is mounted at its first hover or focus (see ButtonTooltipTrigger).
const tooltip = shallowRef<{ element: HTMLElement, event: Event }>()
const tooltipAttrs = shallowRef<Record<string, unknown>>({})

function mountTooltip(event: Event) {
  if (tooltip.value || isUnavailable.value) return
  tooltip.value = { element: event.currentTarget as HTMLElement, event }
}

// A link that becomes unavailable is another element: the next hover starts again from it.
watch([tag, isIconOnly], () => {
  tooltip.value = undefined
  tooltipAttrs.value = {}
})

function blockWhenAriaDisabled(event: Event) {
  if (!isAriaDisabled.value) return
  event.preventDefault()
  event.stopImmediatePropagation()
}

const buttonBaseClass = [
  'pr-button',
  // Fits its label on one line when there is room, wraps between words instead of overflowing on a
  // narrow screen. `break-word`, not `anywhere`: a word only breaks when it cannot fit at all, so a
  // table column never shrinks the button down to « Gé / rer ».
  // No `relative` here: layout.css sets it through :where(), so an app's class can still place the
  // button (an arrow over a carousel); Prisme's utilities, loaded after the app's styles, would win.
  'pr:inline-flex pr:max-w-full pr:items-center pr:justify-center pr:text-center',
  'pr:border',
  'pr:font-bold pr:leading-[var(--pr-line-height-tight)] pr:no-underline pr:[overflow-wrap:break-word]',
  'pr:cursor-pointer pr:transition-[background-color,border-color,color,box-shadow]',
  'pr:duration-[var(--pr-duration-fast)] pr:ease-[var(--pr-ease-standard)]',
  'pr:focus-visible:outline-2 pr:focus-visible:outline-offset-2 pr:focus-visible:outline-[var(--pr-color-focus)]',
  'pr:disabled:cursor-not-allowed pr:disabled:opacity-[0.58]',
  // A link has no `disabled`, and a loading button keeps the focus: aria-disabled, and no pointer
  // events so neither hover nor click.
  'pr:aria-disabled:pointer-events-none pr:aria-disabled:opacity-[0.58]',
  'pr:[&_svg]:shrink-0',
]

// The vertical padding only shows on a label of several lines: on one line, the minimum height is larger.
const buttonSizeClass: Record<NonNullable<PrButtonProps['size']>, string> = {
  sm: 'pr:min-h-[2rem] pr:py-[0.25rem]',
  md: 'pr:min-h-[2.375rem] pr:py-[0.25rem]',
  lg: 'pr:min-h-[2.75rem] pr:py-[0.375rem]',
}

/**
 * The side padding, apart: with the one of the link or of the call to action on the same element, the
 * order of the CSS would choose. A link has none, it lines up with the text around it.
 */
const buttonPaddingClass: Record<NonNullable<PrButtonProps['size']>, string> = {
  sm: 'pr:px-[var(--pr-space-3)]',
  md: 'pr:px-[var(--pr-space-4)]',
  lg: 'pr:px-[var(--pr-space-5)]',
}

const buttonTextClass: Record<NonNullable<PrButtonProps['size']>, string> = {
  sm: 'pr:gap-[var(--pr-space-2)] pr:text-[length:var(--pr-font-size-sm)]',
  md: 'pr:gap-[var(--pr-space-2)] pr:text-[length:var(--pr-font-size-md)]',
  lg: 'pr:gap-[var(--pr-space-3)] pr:text-[length:var(--pr-font-size-lg)]',
}

/** Square buttons, the height of each size. */
const iconOnlySizeClass: Record<NonNullable<PrButtonProps['size']>, string> = {
  sm: 'pr:size-8 pr:p-0',
  md: 'pr:size-[2.375rem] pr:p-0',
  lg: 'pr:size-[2.75rem] pr:p-0',
}

const iconSize: Record<NonNullable<PrButtonProps['size']>, number> = { sm: 16, md: 18, lg: 20 }

// The discreet variants in red, whole (two text colours on one element would leave the winner to
// Tailwind's order). A transparent red tint on hover reads on light and dark surfaces alike.
const dangerHover = 'pr:[&:not(:disabled):hover]:bg-[color-mix(in_srgb,var(--pr-color-danger)_12%,transparent)] pr:[&:not(:disabled):hover]:text-[color:var(--pr-color-danger-hover)]'
const dangerToneClass: Partial<Record<NonNullable<PrButtonProps['variant']>, string>> = {
  secondary: `pr:bg-[var(--pr-color-surface)] pr:text-[color:var(--pr-color-danger)] pr:shadow-[var(--pr-shadow-xs)] ${dangerHover}`,
  ghost: `pr:bg-transparent pr:text-[color:var(--pr-color-danger)] ${dangerHover}`,
  link: 'pr:bg-transparent pr:text-[color:var(--pr-color-danger)] pr:[&:not(:disabled):hover]:text-[color:var(--pr-color-danger-hover)]',
}

const buttonVariantClass: Record<NonNullable<PrButtonProps['variant']>, string> = {
  primary:
    'pr:bg-[var(--pr-color-primary)] pr:text-[color:var(--pr-color-primary-contrast)] pr:shadow-[var(--pr-shadow-xs)] pr:[&:not(:disabled):hover]:bg-[var(--pr-color-primary-hover)] pr:[&:not(:disabled):active]:bg-[var(--pr-color-primary-active)]',
  secondary:
    'pr:bg-[var(--pr-color-surface)] pr:text-[color:var(--pr-color-text)] pr:shadow-[var(--pr-shadow-xs)] pr:[&:not(:disabled):hover]:bg-[var(--pr-color-surface-subtle)]',
  ghost:
    'pr:bg-transparent pr:text-[color:var(--pr-color-text)] pr:[&:not(:disabled):hover]:bg-[var(--pr-color-surface-subtle)]',
  danger:
    'pr:bg-[var(--pr-color-danger-solid)] pr:text-[color:var(--pr-neutral-0)] pr:shadow-[var(--pr-shadow-xs)] pr:[&:not(:disabled):hover]:bg-[var(--pr-color-danger-solid-hover)]',
  link: 'pr:bg-transparent pr:text-[color:var(--pr-color-primary)] pr:[&:not(:disabled):hover]:text-[color:var(--pr-color-primary-hover)]',
  // A pill in a gradient of the primary color. The text keeps the primary contrast color, readable on
  // both ends of the gradient (checked in the contrast tests). On hover the gradient slides, the button
  // lifts and its shadow grows, all in 320 ms easing out, so it moves softly instead of jumping;
  // pressed, it sinks back. The gradient runs over twice the width (primary, active, primary) so its
  // position can move: a gradient itself cannot be animated.
  cta:
    'pr-button--cta pr:bg-[linear-gradient(90deg,var(--pr-color-primary)_0%,var(--pr-color-primary-active)_50%,var(--pr-color-primary)_100%)] pr:bg-[length:200%_100%] pr:bg-[position:0%_50%] pr:text-[color:var(--pr-color-primary-contrast)] pr:font-[family-name:var(--pr-font-heading)] pr:uppercase pr:tracking-[0.04em] pr:shadow-[0_0.75rem_1.5rem_color-mix(in_srgb,var(--pr-color-primary-active)_35%,transparent)] pr:transition-[translate,box-shadow,background-position]! pr:duration-[var(--pr-duration-moderate)]! pr:ease-[var(--pr-ease-out)]! pr:[&:not(:disabled):hover]:-translate-y-0.5 pr:[&:not(:disabled):hover]:bg-[position:100%_50%] pr:[&:not(:disabled):hover]:shadow-[0_1.125rem_2.25rem_color-mix(in_srgb,var(--pr-color-primary-active)_45%,transparent)] pr:[&:not(:disabled):active]:translate-y-0 pr:[&:not(:disabled):active]:shadow-[0_0.5rem_1rem_color-mix(in_srgb,var(--pr-color-primary-active)_35%,transparent)]',
}

/** The call to action is roomier than a button of the same size. Complete: it replaces the two tables above. */
const ctaSizeClass: Record<NonNullable<PrButtonProps['size']>, string> = {
  sm: 'pr:min-h-[2rem] pr:py-[0.25rem] pr:px-[var(--pr-space-5)]',
  md: 'pr:min-h-[3rem] pr:py-[0.25rem] pr:px-[var(--pr-space-6)]',
  lg: 'pr:min-h-[3.5rem] pr:py-[0.375rem] pr:px-[var(--pr-space-8)]',
}

// The halo: a soft glow drawn by ::after, hugging the button, that breathes in and out every 3 s
// (pr-pulse-glow). It never grows past 8 px, so it stays clear of a button next to it (gap of 12 px),
// and never scales: nothing jumps. pointer-events-none so it never catches a click meant for the page.
const pulseClass = "pr-button--pulse pr:after:pointer-events-none pr:after:absolute pr:after:inset-0 pr:after:rounded-[inherit] pr:after:content-[''] pr:after:animate-[pr-pulse-glow_3s_ease-in-out_infinite] pr:forced-colors:after:hidden"

// A link reads as text: no side padding (it lines up with the text around it), a lighter weight,
// underlined on hover. It keeps the height of its size, a target of 24 px at least (WCAG 2.5.8).
// `w-fit`: in a column (a stack, an aside) it keeps the width of its text instead of stretching.
const linkClass = 'pr-button--link pr:w-fit pr:px-0 pr:font-semibold pr:[&:not(:disabled):hover]:underline pr:underline-offset-4'

// One height and one side padding only.
const shapeClass = computed(() => {
  if (isIconOnly.value) return [iconOnlySizeClass[props.size]]
  if (variant.value === 'cta') return [ctaSizeClass[props.size]]
  return [buttonSizeClass[props.size], variant.value === 'link' ? linkClass : buttonPaddingClass[props.size]]
})

const buttonClass = computed(() => [
  buttonBaseClass,
  buttonTextClass[props.size],
  ...shapeClass.value,
  // One border color only, for the same reason as the radius below: next to a transparent one, the outline of
  // the secondary button was lost, and on a card it read as plain text.
  variant.value === 'secondary' ? 'pr:border-[var(--pr-color-border-strong)]' : 'pr:border-transparent',
  // One radius class only: two on the same element leave the winner to the order of the CSS.
  variant.value === 'cta' || props.shape === 'round' ? 'pr:rounded-[var(--pr-radius-full)]' : 'pr:rounded-[var(--pr-radius-md)]',
  props.pulse && pulseClass,
  (tone.value === 'danger' && dangerToneClass[variant.value]) || buttonVariantClass[variant.value],
])
</script>

<template>
  <!-- A link when `href` or `to` is given. A disabled link drops its href (not focusable, not
       followed) and is announced as a disabled link. An icon-only button shows its label as a tooltip. -->
  <template v-if="isIconOnly">
    <component
      :is="tag"
      v-bind="mergeProps(tooltipAttrs, $attrs, linkProps)"
      :class="buttonClass"
      :type="isLink ? undefined : type"
      :disabled="isNativeDisabled || undefined"
      :role="isLink && isUnavailable ? 'link' : undefined"
      :aria-disabled="isAriaDisabled ? 'true' : undefined"
      :aria-busy="loading ? 'true' : undefined"
      :aria-label="iconOnlyName"
      :data-loading="loading ? 'true' : 'false'"
      @click.capture="blockWhenAriaDisabled"
      @pointerenter="mountTooltip"
      @pointermove="mountTooltip"
      @focus="mountTooltip"
    >
      <span v-if="loading" class="pr-button__loader pr:absolute pr:inset-0 pr:inline-flex pr:items-center pr:justify-center" aria-hidden="true">
        <PrSpinner size="sm" :aria-label="messages.common.loading" />
      </span>
      <component :is="icon" class="pr-button__icon" :class="{ 'pr:opacity-0': loading }" :size="iconSize[size]" aria-hidden="true" />
    </component>
    <PrTooltip v-if="tooltip" :content="iconOnlyName" :disabled="isUnavailable" :reference="tooltip.element">
      <ButtonTooltipTrigger v-bind="tooltip" @bind="tooltipAttrs = $event" />
    </PrTooltip>
  </template>
  <component
    :is="tag"
    v-else
    v-bind="{ ...$attrs, ...linkProps }"
    :class="buttonClass"
    :type="isLink ? undefined : type"
    :disabled="isNativeDisabled || undefined"
    :role="isLink && isUnavailable ? 'link' : undefined"
    :aria-disabled="isAriaDisabled ? 'true' : undefined"
    :aria-busy="loading ? 'true' : undefined"
    :aria-label="ariaLabel"
    :data-loading="loading ? 'true' : 'false'"
    @click.capture="blockWhenAriaDisabled"
  >
    <span
      v-if="loading && !showsLoadingLabel"
      class="pr-button__loader pr:absolute pr:inset-0 pr:inline-flex pr:items-center pr:justify-center"
      aria-hidden="true"
    >
      <PrSpinner size="sm" :aria-label="messages.common.loading" />
    </span>
    <!-- Hidden with opacity, not visibility: the label stays the button's accessible name while it loads. -->
    <span
      class="pr-button__content pr:inline-flex pr:items-center pr:justify-center pr:gap-[inherit]"
      :class="{ 'pr:opacity-0': loading && !showsLoadingLabel }"
    >
      <template v-if="showsLoadingLabel">
        <span class="pr:inline-flex" aria-hidden="true"><PrSpinner size="sm" /></span>
        {{ loadingLabel }}
      </template>
      <template v-else>
        <component :is="icon" v-if="icon && iconPosition === 'start'" class="pr-button__icon" :size="iconSize[size]" aria-hidden="true" />
        <slot />
        <component :is="icon" v-if="icon && iconPosition === 'end'" class="pr-button__icon pr-button__icon--end" :size="iconSize[size]" aria-hidden="true" />
        <span v-if="showsNewTab" class="pr-button__new-tab pr:inline-flex pr:items-center"><PrNewTabHint /></span>
      </template>
    </span>
  </component>
</template>
