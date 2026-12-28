<script setup lang="ts">
import { computed, useId } from 'vue'
import { Circle } from '@lucide/vue'
import { RadioGroupIndicator, RadioGroupItem, RadioGroupRoot } from 'reka-ui'
import { PrLabel } from '../../atoms/Label'
import { fieldLabelSizeClass, type PrFieldSize } from '../../fieldSize'
import { useErrorText, type PrFieldError } from '../../fieldError'
import { useFieldValue } from '../../fieldValue'

export interface PrRadioOption {
  label: string
  value: string
  description?: string
  disabled?: boolean
}

export interface PrRadioGroupProps {
  modelValue?: string
  defaultValue?: string
  options?: PrRadioOption[]
  label?: string
  hint?: string
  error?: PrFieldError
  name?: string
  orientation?: 'horizontal' | 'vertical'
  disabled?: boolean
  required?: boolean
  /** `lg`: 16 px labels, the radio buttons of a public site's form. */
  size?: PrFieldSize
}

const props = withDefaults(defineProps<PrRadioGroupProps>(), {
  modelValue: undefined,
  defaultValue: undefined,
  options: () => [],
  label: undefined,
  hint: undefined,
  error: undefined,
  name: undefined,
  orientation: 'vertical',
  disabled: false,
  required: false,
  size: 'md',
})

// One message, or the first of Laravel's array of messages.
const errorText = useErrorText(() => props.error)

const emit = defineEmits<{
  'update:modelValue': [value: string]
}>()

const generatedId = useId()

// Without a v-model (a plain Blade form with only `default-value`), binding the root to
// `modelValue ?? defaultValue` would keep it controlled at a constant value and freeze the
// selection. Track the live value locally, as PrSlider does; a real v-model still wins.
const { value: rootValue, set: setValue } = useFieldValue(props, () => undefined)
const labelId = computed(() => `pr-radio-group-${generatedId}-label`)
const hintId = computed(() => `pr-radio-group-${generatedId}-hint`)
const errorId = computed(() => `pr-radio-group-${generatedId}-error`)
// The error, then the hint: the hint stays shown with the error, the format it gives is what
// fixing the error needs (RGAA 11.10).
const describedBy = computed(() => [
  errorText.value ? errorId.value : undefined,
  props.hint ? hintId.value : undefined,
].filter(Boolean).join(' ') || undefined)

const radioRootClass = computed(() => [
  'pr-radio-group__root',
  // The native input of the form is hidden in here: the browser focuses it when it refuses an empty required
  // field, so it has the place and the height of the first radio. Elsewhere the page jumped to its top and the
  // message was not seen. The scroll margin keeps the group's label in view too, under a sticky navbar.
  'pr:relative pr:[&>[data-hidden]]:top-0! pr:[&>[data-hidden]]:h-[1.125rem]! pr:[&>[data-hidden]]:scroll-mt-14 pr:[&>[data-hidden]]:m-0! pr:[&>[data-hidden]]:[inset-inline:0.5rem_auto]!',
  props.orientation === 'horizontal'
    ? 'pr-radio-group__root--horizontal pr:flex pr:flex-wrap pr:gap-[var(--pr-space-4)]'
    : 'pr:grid pr:gap-[var(--pr-space-3)]',
])

function updateValue(value: unknown) {
  if (typeof value === 'string') {
    setValue(value)
    emit('update:modelValue', value)
  }
}
</script>

<template>
  <div class="pr-radio-group pr:grid pr:content-start pr:gap-[var(--pr-space-2)] pr:text-[color:var(--pr-color-text)]">
    <!-- A group has no single input for the label to point at: it names the radiogroup through aria-labelledby. -->
    <PrLabel v-if="label" :id="labelId" :required="required" :disabled="disabled" :size="size">{{ label }}</PrLabel>
    <RadioGroupRoot
      :class="radioRootClass"
      :model-value="rootValue"
      :orientation="orientation"
      :disabled="disabled"
      :required="required"
      :name="name"
      :aria-invalid="errorText ? 'true' : undefined"
      :aria-labelledby="label ? labelId : undefined"
      :aria-describedby="describedBy"
      @update:model-value="updateValue"
    >
      <label
        v-for="option in options"
        :key="option.value"
        class="pr-radio-group__option pr:inline-flex pr:items-start pr:gap-[var(--pr-space-3)]"
        :class="{ 'pr-radio-group__option--disabled pr:cursor-not-allowed pr:text-[color:var(--pr-color-text-muted)]': disabled || option.disabled }"
      >
        <!-- touch target: an invisible ::after is a 24 x 24 px square centred on the control, the clickable area (WCAG 2.5.8) without changing the look, for a radio of 18 px used without a label (a table row, a toolbar). -->
        <RadioGroupItem
          :id="`${generatedId}-${option.value}`"
          class="pr-radio-group__item pr:relative pr:after:absolute pr:after:left-1/2 pr:after:top-1/2 pr:after:size-6 pr:after:-translate-x-1/2 pr:after:-translate-y-1/2 pr:inline-grid pr:size-[1.125rem] pr:shrink-0 pr:cursor-pointer pr:place-items-center pr:rounded-[var(--pr-radius-full)] pr:border pr:border-[var(--pr-color-border-strong)] pr:bg-[var(--pr-color-surface)] pr:p-0 pr:text-[color:var(--pr-color-primary)] pr:focus-visible:outline-2 pr:focus-visible:outline-offset-2 pr:focus-visible:outline-[var(--pr-color-focus)] pr:data-[state=checked]:border-[var(--pr-color-primary)] pr:data-[disabled]:cursor-not-allowed pr:data-[disabled]:opacity-60"
          :value="option.value"
          :disabled="disabled || option.disabled"
          :aria-labelledby="option.description ? `${generatedId}-${option.value}-label` : undefined"
          :aria-describedby="option.description ? `${generatedId}-${option.value}-description` : undefined"
        >
          <RadioGroupIndicator class="pr-radio-group__indicator pr:inline-grid pr:size-full pr:place-items-center pr:leading-none">
            <Circle :size="8" fill="currentColor" aria-hidden="true" />
          </RadioGroupIndicator>
        </RadioGroupItem>
        <span class="pr-radio-group__text pr:grid pr:min-w-0 pr:gap-[var(--pr-space-1)]">
          <!-- The label names the radio, the description describes it (both made up its name). -->
          <span :id="`${generatedId}-${option.value}-label`" class="pr-radio-group__label pr:inline-flex pr:items-baseline pr:gap-[var(--pr-space-1)] pr:font-[650] pr:leading-[var(--pr-line-height-tight)]" :class="fieldLabelSizeClass[size]">{{ option.label }}</span>
          <span v-if="option.description" :id="`${generatedId}-${option.value}-description`" class="pr-radio-group__description pr:text-[length:var(--pr-font-size-sm)] pr:leading-[var(--pr-line-height-normal)] pr:text-[color:var(--pr-color-text-muted)]">
            {{ option.description }}
          </span>
        </span>
      </label>
    </RadioGroupRoot>
    <p v-if="hint" :id="hintId" class="pr-field-message pr:m-0 pr:text-[length:var(--pr-font-size-sm)] pr:leading-[var(--pr-line-height-normal)] pr:text-[color:var(--pr-color-text-muted)]">{{ hint }}</p>
    <p v-if="errorText" :id="errorId" class="pr-field-message pr-field-message--error pr:m-0 pr:text-[length:var(--pr-font-size-sm)] pr:leading-[var(--pr-line-height-normal)] pr:text-[color:var(--pr-color-danger)]">{{ errorText }}</p>
  </div>
</template>
