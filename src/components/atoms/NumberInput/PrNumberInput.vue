<script setup lang="ts">
import { Minus, Plus } from '@lucide/vue'
import { computed, ref, useId, watch } from 'vue'
import { useErrorText, type PrFieldError } from '../../fieldError'
import { useFieldValue } from '../../fieldValue'
import { usePrMessages } from '../../../i18n/context'
import { warnWithoutName } from '../../accessibleName'
import { fieldControlHeightClass, fieldControlTextClass, fieldLabelSizeClass, type PrFieldSize } from '../../fieldSize'

export interface PrNumberInputProps {
  /** `null` when the field is empty. */
  modelValue?: number | null
  defaultValue?: number | null
  label?: string
  hint?: string
  error?: PrFieldError
  disabled?: boolean
  required?: boolean
  min?: number
  max?: number
  step?: number
  placeholder?: string
  id?: string
  name?: string
  /** `lg`: the larger field of a public site's form (50 px high, 17 px text, 16 px label). */
  size?: PrFieldSize
}

const props = withDefaults(defineProps<PrNumberInputProps>(), {
  modelValue: undefined,
  defaultValue: undefined,
  label: undefined,
  hint: undefined,
  error: undefined,
  disabled: false,
  required: false,
  min: undefined,
  max: undefined,
  step: 1,
  placeholder: undefined,
  id: undefined,
  name: undefined,
  size: 'md',
})

warnWithoutName('PrNumberInput', props.label)

const messages = usePrMessages()

// One message, or the first of Laravel's array of messages.
const errorText = useErrorText(() => props.error)

const emit = defineEmits<{
  'update:modelValue': [value: number | null]
}>()

const generatedId = useId()
const inputId = computed(() => props.id ?? `pr-number-input-${generatedId}`)
const hintId = computed(() => `${inputId.value}-hint`)
const errorId = computed(() => `${inputId.value}-error`)
// The error, then the hint: the hint stays shown with the error, the format it gives is what
// fixing the error needs (RGAA 11.10).
const describedBy = computed(() => [
  errorText.value ? errorId.value : undefined,
  props.hint ? hintId.value : undefined,
].filter(Boolean).join(' ') || undefined)

// Without a v-model (a plain Blade form), the +/- buttons and typing must still change the
// value: the field keeps it, while a real v-model controls it.
const { value: currentValue, set: setCurrentValue } = useFieldValue(props, () => null)

/** `showInField`: the field shows the value even while it has the focus (keyboard steps). */
function setValue(value: number | null, showInField = !isFocused.value) {
  setCurrentValue(value)
  if (showInField) inputValue.value = value === null ? '' : String(value)
  emit('update:modelValue', value)
}

// Rounded to the step's decimals: 0.1 + 0.2 gives 0.3, not 0.30000000000000004.
const stepDecimals = computed(() => (String(props.step).split('.')[1] ?? '').length)
const roundToStep = (value: number) => Number(value.toFixed(stepDecimals.value))

// The phone keyboard: digits only, or with the decimal separator. Neither has a minus sign on
// iOS: when the value may be negative, the browser's own keyboard for a number field stays.
const inputMode = computed(() => {
  if (props.min === undefined || props.min < 0) return undefined
  return stepDecimals.value ? 'decimal' : 'numeric'
})

const canDecrement = computed(() => {
  if (props.disabled) return false
  if (props.min === undefined) return true
  return (currentValue.value ?? 0) > props.min
})

const canIncrement = computed(() => {
  if (props.disabled) return false
  if (props.max === undefined) return true
  return (currentValue.value ?? 0) < props.max
})

function clamp(value: number): number {
  let v = value
  if (props.min !== undefined) v = Math.max(props.min, v)
  if (props.max !== undefined) v = Math.min(props.max, v)
  return v
}

/** Moves the value by `steps` steps (negative: down), within min and max. */
function stepBy(steps: number, showInField?: boolean) {
  if (steps < 0 ? !canDecrement.value : !canIncrement.value) return
  setValue(clamp(roundToStep((currentValue.value ?? 0) + steps * props.step)), showInField)
}

const decrement = () => stepBy(-1)
const increment = () => stepBy(1)

/*
 * Keyboard, as the spinbutton pattern (WAI-ARIA APG): the arrows move one step, Page Up and Page
 * Down ten, Home and End go to the minimum and the maximum. The browser's own arrows skipped the
 * step rounding and the v-model; it also had no Page or Home/End keys.
 */
function onKeydown(event: KeyboardEvent) {
  if (props.disabled || event.altKey || event.ctrlKey || event.metaKey) return

  const steps = { ArrowUp: 1, ArrowDown: -1, PageUp: 10, PageDown: -10 }[event.key]
  let target: number | undefined
  if (steps !== undefined) {
    stepBy(steps, true)
  }
  else if (event.key === 'Home' && props.min !== undefined) {
    target = props.min
  }
  else if (event.key === 'End' && props.max !== undefined) {
    target = props.max
  }
  else {
    return
  }

  event.preventDefault()
  if (target !== undefined && target !== currentValue.value) setValue(target, true)
}

// Local text buffer so the field can be visually emptied while typing
// (e.g. to retype a value) without desyncing from modelValue until blur.
const isFocused = ref(false)
const asText = (value: number | null | undefined) => (value === null || value === undefined ? '' : String(value))
const inputValue = ref(asText(currentValue.value))

watch(currentValue, (value) => {
  if (!isFocused.value) inputValue.value = asText(value)
})

function onFocus() {
  isFocused.value = true
}

function onInput(event: Event) {
  const raw = (event.target as HTMLInputElement).value
  inputValue.value = raw
  if (raw.trim() === '') return
  const num = parseFloat(raw)
  if (!Number.isNaN(num)) setValue(clamp(num))
}

function onBlur() {
  isFocused.value = false
  // Emptied: the field is now empty (null), it does not take its old value back.
  if (inputValue.value.trim() === '') {
    if (currentValue.value !== null && currentValue.value !== undefined) setValue(null)
    return
  }
  const num = parseFloat(inputValue.value)
  if (Number.isNaN(num)) {
    inputValue.value = asText(currentValue.value)
    return
  }
  const clamped = clamp(num)
  inputValue.value = String(clamped)
  if (clamped !== currentValue.value) setValue(clamped)
}

// The wheel changes a focused number field (12 became 11 while scrolling to the save button) and holds
// the page still. Without the focus the page scrolls and the value stays; passive, so it never delays it.
function onWheel(event: WheelEvent) {
  const input = event.currentTarget as HTMLInputElement
  if (input.matches(':focus')) input.blur()
}

// The template root is a wrapper <div>, not the <input> — forward fallthrough
// attrs (inputmode, autofocus, data-*, ...) to the actual control.
defineOptions({ inheritAttrs: false })
</script>

<template>
  <div class="pr-number-input pr:grid pr:content-start pr:gap-[var(--pr-space-2)] pr:text-[color:var(--pr-color-text)]">
    <label
      v-if="label"
      class="pr-number-input__label pr:inline-flex pr:w-fit pr:items-baseline pr:gap-[var(--pr-space-1)] pr:font-semibold pr:leading-[var(--pr-line-height-tight)]"
      :class="fieldLabelSizeClass[size]"
      :for="inputId"
    >
      <span>{{ label }}</span>
      <span v-if="required" class="pr:text-[color:var(--pr-color-danger)]" aria-hidden="true">*</span>
    </label>
    <div
      class="pr-number-input__control pr:inline-flex pr:w-full pr:overflow-hidden pr:rounded-[var(--pr-radius-md)] pr:border pr:border-[var(--pr-color-border-strong)] pr:bg-[var(--pr-color-surface)] pr:transition-[border-color] pr:duration-[var(--pr-duration-fast)] pr:ease-[var(--pr-ease-standard)] pr:focus-within:outline-2 pr:focus-within:outline-offset-2 pr:focus-within:outline-[var(--pr-color-focus)]"
      :class="[fieldControlHeightClass[size], { 'pr:border-[var(--pr-color-danger)]': Boolean(errorText) }]"
    >
      <button
        type="button"
        class="pr-number-input__btn pr:flex pr:h-full pr:cursor-pointer pr:items-center pr:justify-center pr:border-r pr:border-[var(--pr-color-border-strong)] pr:text-[color:var(--pr-color-text-muted)] pr:transition-colors pr:duration-[var(--pr-duration-fast)] pr:hover:bg-[var(--pr-color-surface-subtle)] pr:hover:text-[color:var(--pr-color-text)] pr:disabled:cursor-not-allowed pr:disabled:opacity-50"
        :class="size === 'lg' ? 'pr:min-w-[3.125rem]' : 'pr:min-w-[2.375rem]'"
        :disabled="!canDecrement"
        :aria-label="messages.numberInput.decrement"
        tabindex="-1"
        @click="decrement"
      >
        <Minus :size="14" aria-hidden="true" />
      </button>
      <input
        :id="inputId"
        :inputmode="inputMode"
        v-bind="$attrs"
        class="pr-number-input__field pr:min-w-0 pr:grow pr:border-0 pr:bg-transparent pr:px-[var(--pr-space-3)] pr:text-center pr:text-[color:var(--pr-color-text)] pr:outline-none pr:placeholder:text-[color:var(--pr-color-text-subtle)] pr:disabled:cursor-not-allowed pr:disabled:text-[color:var(--pr-color-text-muted)] pr:[appearance:textfield] pr:[&::-webkit-inner-spin-button]:appearance-none pr:[&::-webkit-outer-spin-button]:appearance-none"
        :class="fieldControlTextClass[size]"
        type="number"
        :value="inputValue"
        :min="min"
        :max="max"
        :step="step"
        :placeholder="placeholder"
        :disabled="disabled"
        :required="required"
        :name="name"
        :aria-invalid="errorText ? 'true' : undefined"
        :aria-describedby="describedBy"
        @input="onInput"
        @keydown="onKeydown"
        @wheel.passive="onWheel"
        @focus="onFocus"
        @blur="onBlur"
      >
      <button
        type="button"
        class="pr-number-input__btn pr:flex pr:h-full pr:cursor-pointer pr:items-center pr:justify-center pr:border-l pr:border-[var(--pr-color-border-strong)] pr:text-[color:var(--pr-color-text-muted)] pr:transition-colors pr:duration-[var(--pr-duration-fast)] pr:hover:bg-[var(--pr-color-surface-subtle)] pr:hover:text-[color:var(--pr-color-text)] pr:disabled:cursor-not-allowed pr:disabled:opacity-50"
        :class="size === 'lg' ? 'pr:min-w-[3.125rem]' : 'pr:min-w-[2.375rem]'"
        :disabled="!canIncrement"
        :aria-label="messages.numberInput.increment"
        tabindex="-1"
        @click="increment"
      >
        <Plus :size="14" aria-hidden="true" />
      </button>
    </div>
    <p v-if="hint" :id="hintId" class="pr-number-input__message pr-field-message pr:m-0 pr:text-[length:var(--pr-font-size-sm)] pr:leading-[var(--pr-line-height-normal)] pr:text-[color:var(--pr-color-text-muted)]">{{ hint }}</p>
    <p v-if="errorText" :id="errorId" class="pr-number-input__message pr-field-message pr-field-message--error pr:m-0 pr:text-[length:var(--pr-font-size-sm)] pr:leading-[var(--pr-line-height-normal)] pr:text-[color:var(--pr-color-danger)]">{{ errorText }}</p>
  </div>
</template>
