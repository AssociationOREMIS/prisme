<script setup lang="ts">
import { computed, useId } from 'vue'
import { PrCheckbox } from '../../atoms/Checkbox'
import { fieldLabelSizeClass, type PrFieldSize } from '../../fieldSize'
import { useErrorText, type PrFieldError } from '../../fieldError'
import { usePrMessages } from '../../../i18n/context'
import { useFieldValue } from '../../fieldValue'

export interface PrCheckboxOption {
  label: string
  value: string
  description?: string
  disabled?: boolean
}

export interface PrCheckboxGroupProps {
  /** Values of the ticked boxes. */
  modelValue?: string[]
  /** Values ticked at first, in a Blade form without `v-model`. */
  defaultValue?: string[]
  options?: PrCheckboxOption[]
  /** The question the boxes answer: the group's `<legend>` (RGAA 11.5, 11.6). */
  label?: string
  hint?: string
  error?: PrFieldError
  /** Name of every box in a native form: `roles[]` posts the ticked values as an array to Laravel. */
  name?: string
  orientation?: 'horizontal' | 'vertical'
  disabled?: boolean
  /** Shows the asterisk of a required answer, and says it to screen readers: at least one box, checked by the server or `usePrForm`. */
  required?: boolean
  /** `lg`: 16 px labels, the checkboxes of a public site's form. */
  size?: PrFieldSize
}

const props = withDefaults(defineProps<PrCheckboxGroupProps>(), {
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

const emit = defineEmits<{
  'update:modelValue': [value: string[]]
}>()

const messages = usePrMessages()

// One message, or the first of Laravel's array of messages.
const errorText = useErrorText(() => props.error)

// Without a v-model (a Blade form), the group keeps the ticked values itself.
const { value: selected, set: setSelected } = useFieldValue<string[]>(props, () => [])

const generatedId = useId()
const hintId = computed(() => `pr-checkbox-group-${generatedId}-hint`)
const errorId = computed(() => `pr-checkbox-group-${generatedId}-error`)
// The error, then the hint (RGAA 11.10), read when the focus enters the group.
const describedBy = computed(() => [
  errorText.value ? errorId.value : undefined,
  props.hint ? hintId.value : undefined,
].filter(Boolean).join(' ') || undefined)

function isChecked(value: string): boolean {
  return (selected.value ?? []).includes(value)
}

function toggle(value: string, checked: boolean | 'indeterminate') {
  const current = selected.value ?? []
  // Kept in the options' order, whatever the order of the clicks.
  const next = props.options
    .map(option => option.value)
    .filter(item => (item === value ? checked === true : current.includes(item)))
  setSelected(next)
  emit('update:modelValue', next)
}
</script>

<template>
  <!-- A fieldset and its legend: the question is read with each box (RGAA 11.5), unlike a label beside a list. -->
  <fieldset
    class="pr-checkbox-group pr:m-0 pr:grid pr:min-w-0 pr:content-start pr:gap-[var(--pr-space-2)] pr:border-0 pr:p-0 pr:text-[color:var(--pr-color-text)]"
    :aria-describedby="describedBy"
    :aria-invalid="errorText ? 'true' : undefined"
    :disabled="disabled"
  >
    <legend
      v-if="label"
      class="pr-checkbox-group__legend pr:mb-[var(--pr-space-2)] pr:p-0 pr:font-semibold pr:leading-[var(--pr-line-height-tight)]"
      :class="fieldLabelSizeClass[size]"
    >
      {{ label }}<span v-if="required" class="pr-label__required pr:ms-[var(--pr-space-1)] pr:text-[color:var(--pr-color-danger)]" aria-hidden="true">*</span>
      <!-- A fieldset has no aria-required: the word is in the name of the group. -->
      <span v-if="required" class="pr:sr-only"> ({{ messages.checkboxGroup.required }})</span>
    </legend>
    <div
      class="pr-checkbox-group__options"
      :class="orientation === 'horizontal' ? 'pr-checkbox-group__options--horizontal pr:flex pr:flex-wrap pr:gap-[var(--pr-space-4)]' : 'pr:grid pr:gap-[var(--pr-space-3)]'"
    >
      <PrCheckbox
        v-for="option in options"
        :key="option.value"
        :name="name"
        :value="option.value"
        :label="option.label"
        :description="option.description"
        :disabled="disabled || option.disabled"
        :size="size"
        :model-value="isChecked(option.value)"
        @update:model-value="toggle(option.value, $event)"
      />
    </div>
    <p v-if="hint" :id="hintId" class="pr-field-message pr:m-0 pr:text-[length:var(--pr-font-size-sm)] pr:leading-[var(--pr-line-height-normal)] pr:text-[color:var(--pr-color-text-muted)]">{{ hint }}</p>
    <p v-if="errorText" :id="errorId" class="pr-field-message pr-field-message--error pr:m-0 pr:text-[length:var(--pr-font-size-sm)] pr:leading-[var(--pr-line-height-normal)] pr:text-[color:var(--pr-color-danger)]">{{ errorText }}</p>
  </fieldset>
</template>
