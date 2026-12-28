<script setup lang="ts">
import { Check } from '@lucide/vue'
import { computed, onMounted, ref, useId } from 'vue'
import { usePrMessages } from '../../../i18n/context'
import { contrastRatio, PR_MIN_TEXT_CONTRAST, readableOn, toHexColor } from '../../../utils/color'
import { PR_BLACK_WHITE, PR_BRAND_COLORS, PR_PALETTE_HUES, PR_PALETTE_SHADES, PR_RECENT_COLORS_MAX } from '../../../utils/palette'
import { PrButton } from '../../atoms/Button'
import { PrInput } from '../../atoms/Input'

export interface PrColorPickerProps {
  /** The color, `#rrggbb` (any CSS hex or `rgb()` is read), or null for none. */
  modelValue?: string | null
  /** Name of the whole picker for screen readers (« Couleur du texte »). */
  label: string
  /**
   * `text`: the color is a text's, read on `against` (a background). `background`: the color is a
   * background, under a text of color `against`. Decides the sample and the wording only: the
   * contrast is the same both ways.
   */
  mode?: 'text' | 'background'
  /** The other color of the pair, the one the contrast is measured against. */
  against?: string
  /** Contrast under which a color is said hard to read (4.5:1, WCAG 1.4.3). */
  minContrast?: number
  /** Offers « Aucune couleur » (`update:modelValue` null). */
  allowNone?: boolean
  noneLabel?: string
  /** `localStorage` key of the « Récentes » row, shared by the pickers that use it; null: no row. */
  recentKey?: string | null
}

const props = withDefaults(defineProps<PrColorPickerProps>(), {
  modelValue: null,
  mode: 'text',
  against: '#ffffff',
  minContrast: PR_MIN_TEXT_CONTRAST,
  allowNone: true,
  noneLabel: undefined,
  recentKey: 'pr-color-picker-recent',
})

const emit = defineEmits<{
  'update:modelValue': [value: string | null]
  /** A color was chosen (a swatch, « Appliquer » or « Aucune couleur »): a popover may close. */
  'pick': [value: string | null]
}>()

const messages = usePrMessages()
const id = useId()
const current = computed(() => toHexColor(props.modelValue))
const recent = ref<string[]>([])
// The swatch under the mouse or the keyboard focus: the sample shows it before it is chosen.
const previewed = ref<string | null>(null)
const customDraft = ref(current.value ?? '')
const customError = ref<string | undefined>(undefined)

interface Swatch { value: string, name: string }

const brandSwatches = computed<Swatch[]>(() => [...PR_BRAND_COLORS, ...PR_BLACK_WHITE]
  .map(color => ({ value: color.value, name: messages.colorPicker.brandName(color.name) })))

// Row by row, one shade per row and one hue per column, as in the menus of office suites.
const paletteSwatches = computed<Swatch[]>(() => PR_PALETTE_SHADES.flatMap((shade, shadeIndex) => PR_PALETTE_HUES
  .map(hue => ({ value: hue.shades[shadeIndex], name: messages.colorPicker.shadeName(messages.colorPicker.hueName(hue.name), shade) }))))

const recentSwatches = computed<Swatch[]>(() => recent.value.map(value => ({ value, name: value })))

const groups = computed(() => [
  { key: 'brand', title: messages.colorPicker.brand, swatches: brandSwatches.value, columns: brandSwatches.value.length },
  { key: 'palette', title: messages.colorPicker.palette, swatches: paletteSwatches.value, columns: PR_PALETTE_HUES.length },
  ...(recentSwatches.value.length ? [{ key: 'recent', title: messages.colorPicker.recent, swatches: recentSwatches.value, columns: PR_RECENT_COLORS_MAX }] : []),
])

function ratioOf(color: string | null): number | null {
  return color ? contrastRatio(color, props.against) : null
}

function isReadable(color: string): boolean {
  return (ratioOf(color) ?? 21) >= props.minContrast
}

function formatRatio(ratio: number): string {
  return ratio.toLocaleString(messages.locale, { maximumFractionDigits: 1 })
}

/** Short, on the fixed height under the sample: the long sentence is read to screen readers. */
function contrastShort(color: string | null): string {
  const ratio = ratioOf(color)
  if (ratio === null) return ''

  return messages.colorPicker.contrastShort(formatRatio(ratio), ratio >= props.minContrast, formatRatio(props.minContrast))
}

function contrastText(color: string | null): string {
  const ratio = ratioOf(color)
  if (ratio === null) return ''

  return messages.colorPicker.contrast(formatRatio(ratio), ratio >= props.minContrast, formatRatio(props.minContrast))
}

function swatchLabel(swatch: Swatch): string {
  return isReadable(swatch.value) ? swatch.name : `${swatch.name}, ${messages.colorPicker.lowContrast}`
}

const sampleColor = computed(() => previewed.value ?? current.value)
const sampleStyle = computed(() => (props.mode === 'text'
  ? { color: sampleColor.value ?? 'inherit', backgroundColor: props.against }
  : { color: props.against, backgroundColor: sampleColor.value ?? 'transparent' }))

function readRecent(): string[] {
  if (!props.recentKey) return []
  try {
    const stored = JSON.parse(localStorage.getItem(props.recentKey) ?? '[]') as unknown

    return Array.isArray(stored) ? stored.map(value => toHexColor(String(value))).filter((value): value is string => value !== null).slice(0, PR_RECENT_COLORS_MAX) : []
  }
  catch {
    return []
  }
}

function remember(color: string) {
  if (!props.recentKey) return
  recent.value = [color, ...readRecent().filter(value => value !== color)].slice(0, PR_RECENT_COLORS_MAX)
  try {
    localStorage.setItem(props.recentKey, JSON.stringify(recent.value))
  }
  catch {
    // Private browsing or a full storage: the row stays for this page only.
  }
}

onMounted(() => {
  recent.value = readRecent()
})

function choose(color: string | null) {
  const value = color === null ? null : toHexColor(color)
  if (value) {
    remember(value)
    customDraft.value = value
  }
  customError.value = undefined
  emit('update:modelValue', value)
  emit('pick', value)
}

function applyCustom() {
  const draft = customDraft.value.trim()
  const value = toHexColor(draft.startsWith('#') ? draft : `#${draft}`)
  if (!value || !/^#?[0-9a-f]{6}$/i.test(draft)) {
    customError.value = messages.colorPicker.customInvalid

    return
  }
  choose(value)
}

function onNativeInput(event: Event) {
  customDraft.value = (event.target as HTMLInputElement).value
  customError.value = undefined
}

// The code field sits in the author's form: Enter applies the color instead of sending the form.
function onCustomKeydown(event: KeyboardEvent) {
  if (event.key !== 'Enter') return
  event.preventDefault()
  applyCustom()
}

/*
 * Each group is one stop of the Tab key (roving tabindex): the arrow keys move between its swatches
 * in two dimensions, Home and End go to its first and last. Moving never chooses: Enter, Space or a
 * click does, so going through the grid never recolors the text.
 */
function tabStop(swatches: Swatch[], index: number): 0 | -1 {
  const selected = swatches.findIndex(swatch => swatch.value === current.value)

  return index === (selected >= 0 ? selected : 0) ? 0 : -1
}

function onGroupKeydown(event: KeyboardEvent, columns: number) {
  const items = Array.from((event.currentTarget as HTMLElement).querySelectorAll<HTMLButtonElement>('button'))
  const index = items.indexOf(event.target as HTMLButtonElement)
  if (index < 0) return

  const next = {
    ArrowRight: Math.min(index + 1, items.length - 1),
    ArrowLeft: Math.max(index - 1, 0),
    ArrowDown: index + columns < items.length ? index + columns : index,
    ArrowUp: index - columns >= 0 ? index - columns : index,
    Home: 0,
    End: items.length - 1,
  }[event.key]
  if (next === undefined) return

  // Not up to a toolbar or a menu around the picker, whose own arrow keys would move away.
  event.preventDefault()
  event.stopPropagation()
  items.forEach((item, itemIndex) => item.setAttribute('tabindex', itemIndex === next ? '0' : '-1'))
  items[next]?.focus()
}
</script>

<template>
  <div class="pr-color-picker pr:grid pr:grid-cols-[minmax(0,1fr)] pr:gap-[var(--pr-space-3)] pr:text-[length:var(--pr-font-size-sm)]" role="group" :aria-label="label">
    <!-- The sample's « Aa » is generated content: it shows a pale color on purpose, a contrast checker
         would report it as a fault of the page. -->
    <div class="pr-color-picker__sample pr:flex pr:items-center pr:gap-[var(--pr-space-3)]">
      <span class="pr-color-picker__sample-box pr:inline-grid pr:h-10 pr:min-w-14 pr:place-items-center pr:rounded-[var(--pr-radius-md)] pr:border pr:border-[var(--pr-color-border-strong)] pr:px-[var(--pr-space-2)] pr:text-[length:var(--pr-font-size-lg)] pr:font-bold pr:before:content-['Aa']" :style="sampleStyle" aria-hidden="true" />
      <p class="pr-color-picker__contrast pr:m-0 pr:min-h-[2.6em] pr:flex-1 pr:content-center pr:leading-[1.3] pr:text-[color:var(--pr-color-text-muted)]" :class="sampleColor && !isReadable(sampleColor) ? 'pr:text-[color:var(--pr-color-warning)]! pr:font-semibold' : ''" aria-hidden="true">
        {{ contrastShort(sampleColor) }}
      </p>
    </div>
    <!-- What was chosen, read once: the sample above follows the mouse and would chatter. -->
    <p class="pr:sr-only" aria-live="polite">{{ current ? contrastText(current) : '' }}</p>

    <PrButton v-if="allowNone" type="button" size="sm" variant="ghost" class="pr-color-picker__none pr:justify-self-start" :aria-pressed="current === null" @click="choose(null)">
      {{ noneLabel ?? messages.colorPicker.none }}
    </PrButton>

    <div v-for="group in groups" :key="group.key" class="pr-color-picker__group pr:grid pr:grid-cols-[minmax(0,1fr)] pr:gap-[var(--pr-space-1)]">
      <p :id="`${id}-${group.key}`" class="pr-color-picker__heading pr:m-0 pr:font-semibold pr:text-[color:var(--pr-color-text-muted)]">{{ group.title }}</p>
      <!-- The columns shrink together on a narrow phone: wrapped, the hues would no longer line up and
           the arrow keys would move to the wrong shade. -->
      <!-- eslint-disable-next-line vuejs-accessibility/no-static-element-interactions -- roving focus: the swatches take the focus and the keys -->
      <div
        class="pr-color-picker__swatches pr:grid pr:w-max pr:max-w-full pr:gap-[0.25rem]"
        :style="{ gridTemplateColumns: `repeat(${group.columns}, minmax(0, 1.5rem))` }"
        role="group"
        :aria-labelledby="`${id}-${group.key}`"
        @keydown="onGroupKeydown($event, group.columns)"
        @mouseleave="previewed = null"
        @focusout="previewed = null"
      >
        <button
          v-for="(swatch, index) in group.swatches"
          :key="swatch.value + index"
          type="button"
          class="pr-color-picker__swatch pr:relative pr:inline-grid pr:aspect-square pr:w-full pr:cursor-pointer pr:place-items-center pr:rounded-[var(--pr-radius-sm)] pr:border pr:border-[color:rgb(0_0_0/0.2)] pr:p-0 pr:focus-visible:outline-2 pr:focus-visible:outline-offset-2 pr:focus-visible:outline-[var(--pr-color-focus)]"
          :class="swatch.value === current ? 'pr:ring-2 pr:ring-offset-1 pr:ring-[var(--pr-color-focus)]' : ''"
          :style="{ backgroundColor: swatch.value }"
          :tabindex="tabStop(group.swatches, index)"
          :title="swatchLabel(swatch)"
          :aria-label="swatchLabel(swatch)"
          :aria-pressed="swatch.value === current"
          :data-color="swatch.value"
          @mouseenter="previewed = swatch.value"
          @focus="previewed = swatch.value"
          @blur="previewed = null"
          @click="choose(swatch.value)"
        >
          <Check v-if="swatch.value === current" :size="14" :color="readableOn(swatch.value)" aria-hidden="true" />
        </button>
      </div>
    </div>

    <div class="pr-color-picker__custom pr:grid pr:gap-[var(--pr-space-1)]">
      <p class="pr-color-picker__heading pr:m-0 pr:font-semibold pr:text-[color:var(--pr-color-text-muted)]">{{ messages.colorPicker.custom }}</p>
      <div class="pr:flex pr:items-start pr:gap-[var(--pr-space-2)]">
        <!-- The browser's own picker, a shortcut to the code field beside it, which names it. -->
        <input
          type="color"
          class="pr-color-picker__native pr:mt-[1.75rem] pr:h-10 pr:w-10 pr:shrink-0 pr:cursor-pointer pr:rounded-[var(--pr-radius-md)] pr:border pr:border-[var(--pr-color-border-strong)] pr:bg-transparent pr:p-[0.125rem]"
          :value="toHexColor(customDraft) ?? current ?? '#000000'"
          :aria-label="messages.colorPicker.custom"
          @input="onNativeInput"
          @change="applyCustom"
        >
        <!-- eslint-disable-next-line vuejs-accessibility/no-static-element-interactions -- catches Enter from the field inside -->
        <div class="pr:min-w-0 pr:flex-1" @keydown="onCustomKeydown">
          <PrInput
            v-model="customDraft"
            :label="messages.colorPicker.customCode"
            :hint="messages.colorPicker.customHint"
            :error="customError"
            placeholder="#e6007e"
            autocomplete="off"
            spellcheck="false"
          >
            <template #append>
              <PrButton type="button" size="sm" variant="secondary" @click="applyCustom">{{ messages.colorPicker.apply }}</PrButton>
            </template>
          </PrInput>
        </div>
      </div>
    </div>
  </div>
</template>
