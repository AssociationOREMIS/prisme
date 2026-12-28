<script setup lang="ts">
import { computed, useId } from 'vue'
import { SliderRange, SliderRoot, SliderThumb, SliderTrack } from 'reka-ui'
import { PrLabel } from '../Label'
import { usePrMessages } from '../../../i18n/context'
import { rootOf } from '../../rootNode'
import { useFieldValue } from '../../fieldValue'

export interface PrSliderProps {
  modelValue?: number
  defaultValue?: number
  label?: string
  min?: number
  max?: number
  step?: number
  disabled?: boolean
  id?: string
  name?: string
  showValue?: boolean
}

const props = withDefaults(defineProps<PrSliderProps>(), {
  modelValue: undefined,
  defaultValue: 0,
  label: undefined,
  min: 0,
  max: 100,
  step: 1,
  disabled: false,
  id: undefined,
  name: undefined,
  showValue: true,
})

const messages = usePrMessages()

const generatedId = useId()
const sliderId = computed(() => props.id ?? `pr-slider-${generatedId}`)

const emit = defineEmits<{
  'update:modelValue': [value: number]
}>()

// Without a v-model, `modelValue` is always undefined and `defaultValue` never
// changes — binding SliderRoot straight to `modelValue ?? defaultValue` would
// make it permanently controlled at a constant value, snapping the thumb back
// on every drag. Track the live value locally so uncontrolled usage (only
// `defaultValue` set) still moves, while a real v-model keeps taking priority.
const { value: currentValue, set: setCurrentValue } = useFieldValue(props, () => undefined)
const sliderValue = computed(() => [currentValue.value ?? props.min])

function updateValue(value: number[] | undefined) {
  const next = value?.[0] ?? props.min
  setCurrentValue(next)
  emit('update:modelValue', next)
}

// A finger that starts on the slider to scroll the page: reka-ui moves the value as soon as it
// presses, then the browser takes the gesture over and cancels it. The value goes back.
let pressedValue: number | undefined
function onPointerDown(event: PointerEvent) {
  if (event.isPrimary) pressedValue = sliderValue.value[0]
}
function onPointerCancel(event: PointerEvent) {
  if (!event.isPrimary || pressedValue === undefined || pressedValue === sliderValue.value[0]) return
  updateValue([pressedValue])
}

// SliderThumb renders as a <span role="slider">, which isn't a labelable HTML
// element — a native <label for="..."> click won't forward focus to it, so
// PrLabel's click has to be handled explicitly here.
function focusThumb(event: MouseEvent) {
  rootOf(event.currentTarget as Element).getElementById(sliderId.value)?.focus()
}
</script>

<template>
  <div class="pr-slider pr:grid pr:content-start pr:gap-[var(--pr-space-2)] pr:text-[color:var(--pr-color-text)]">
    <div v-if="label || showValue" class="pr-slider__header pr:flex pr:items-center pr:justify-between pr:gap-[var(--pr-space-3)]">
      <PrLabel v-if="label" :for="sliderId" :disabled="disabled" @click="focusThumb">{{ label }}</PrLabel>
      <!-- eslint-disable-next-line vuejs-accessibility/form-control-has-label -- a visual echo of the value, which the slider thumb already announces -->
      <output v-if="showValue" aria-hidden="true" class="pr-slider__value pr:text-[length:var(--pr-font-size-sm)] pr:leading-[var(--pr-line-height-tight)] pr:text-[color:var(--pr-color-text-muted)] pr:tabular-nums">{{ sliderValue[0] }}</output>
    </div>
    <SliderRoot
      class="pr-slider__root pr:relative pr:flex pr:h-5 pr:touch-pan-y pr:select-none pr:items-center pr:data-[disabled]:cursor-not-allowed pr:data-[disabled]:opacity-60"
      :model-value="sliderValue"
      :min="min"
      :max="max"
      :step="step"
      :disabled="disabled"
      :name="name"
      @pointerdown.capture="onPointerDown"
      @pointercancel="onPointerCancel"
      @update:model-value="updateValue"
    >
      <SliderTrack class="pr-slider__track pr:relative pr:h-1.5 pr:flex-auto pr:overflow-hidden pr:rounded-[var(--pr-radius-full)] pr:border pr:border-[var(--pr-color-border-strong)] pr:bg-[var(--pr-color-surface-subtle)]">
        <SliderRange class="pr-slider__range pr:absolute pr:h-full pr:rounded-[var(--pr-radius-full)] pr:bg-[var(--pr-color-primary)]" />
      </SliderTrack>
      <!-- touch target: an invisible ::after is a 24 x 24 px square centred on the thumb of 16 px, the clickable area (WCAG 2.5.8) without changing the look. -->
      <SliderThumb :id="sliderId" class="pr-slider__thumb pr:relative pr:after:absolute pr:after:left-1/2 pr:after:top-1/2 pr:after:size-6 pr:after:-translate-x-1/2 pr:after:-translate-y-1/2 pr:block pr:size-4 pr:cursor-grab pr:rounded-[var(--pr-radius-full)] pr:border-2 pr:border-[var(--pr-color-primary)] pr:bg-[var(--pr-color-surface)] pr:shadow-[var(--pr-shadow-sm)] pr:focus-visible:outline-2 pr:focus-visible:outline-offset-2 pr:focus-visible:outline-[var(--pr-color-focus)] pr:active:cursor-grabbing" :aria-label="label || messages.slider.value" :aria-disabled="disabled || undefined" />
    </SliderRoot>
  </div>
</template>
