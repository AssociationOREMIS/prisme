<script setup lang="ts">
import { Check, ChevronDown, ChevronUp } from '@lucide/vue'
import { computed, useId } from 'vue'
import {
  SelectContent,
  SelectGroup,
  SelectIcon,
  SelectItem,
  SelectItemIndicator,
  SelectItemText,
  SelectLabel,
  SelectPortal,
  SelectRoot,
  SelectScrollDownButton,
  SelectScrollUpButton,
  SelectTrigger,
  SelectValue,
  SelectViewport,
} from 'reka-ui'
import { PrLabel } from '../../atoms/Label'
import { useErrorText, type PrFieldError } from '../../fieldError'
import { usePrMessages } from '../../../i18n/context'
import { useFieldValue } from '../../fieldValue'
import { useControlAttrs } from '../../controlAttrs'
import { warnWithoutName } from '../../accessibleName'
import { fieldControlPaddingClass, fieldControlSizeClass, type PrFieldSize } from '../../fieldSize'
import { groupOptions, optionSection } from '../../optionGroups'

export interface PrSelectOption {
  label: string
  value: string
  disabled?: boolean
  /** Name of the group the option is listed under; without it, the option is outside any group. */
  group?: string
}

export interface PrSelectProps {
  modelValue?: string
  defaultValue?: string
  options?: PrSelectOption[]
  label?: string
  /** Accessible name when no visible `label` is shown (e.g. a compact select beside its own text). */
  ariaLabel?: string
  placeholder?: string
  hint?: string
  error?: PrFieldError
  disabled?: boolean
  required?: boolean
  name?: string
  id?: string
  /** `lg`: the larger field of a public site's form (50 px high, 17 px text, 16 px label). */
  size?: PrFieldSize
}

const props = withDefaults(defineProps<PrSelectProps>(), {
  modelValue: undefined,
  defaultValue: undefined,
  options: () => [],
  label: undefined,
  ariaLabel: undefined,
  placeholder: undefined,
  hint: undefined,
  error: undefined,
  disabled: false,
  required: false,
  name: undefined,
  id: undefined,
  size: 'md',
})

warnWithoutName('PrSelect', props.label)

const messages = usePrMessages()

// One message, or the first of Laravel's array of messages.
const errorText = useErrorText(() => props.error)

const emit = defineEmits<{
  'update:modelValue': [value: string]
}>()

defineSlots<{
  /** Beside the control, on its line (a button that submits the field): it lines up with the control, not with the hint. */
  append?: () => unknown
}>()

const generatedId = useId()
const triggerId = computed(() => props.id ?? `pr-select-${generatedId}`)
const hintId = computed(() => `${triggerId.value}-hint`)
const errorId = computed(() => `${triggerId.value}-error`)
// reka-ui refuses an empty item value: an option `{ value: '' }` ("Aucun", "Sans type") goes
// through as an internal value, and comes back out as ''.
const EMPTY = '__pr-select-empty__'
const toInternal = (value: string | undefined) => (value === '' ? EMPTY : value)
const itemValue = (value: string) => (value === '' ? EMPTY : value)
const toExternal = (value: string) => (value === EMPTY ? '' : value)
const hasEmptyOption = computed(() => props.options.some((option) => option.value === ''))

const sections = computed(() => groupOptions(props.options))
const SelectSection = optionSection(SelectGroup, SelectLabel, 'pr-select')

// The value shown: with v-model, the parent's; without (a Blade form, `model-value` or
// `default-value` as a starting point), the field's own, so a choice sticks instead of snapping back
// to the attribute. With an empty option, reka's own hidden <select> would post the internal value: the field
// then posts through its own hidden input, so it needs the current value even without v-model.
const { value: currentValue, set: setCurrentValue } = useFieldValue(props, () => undefined)

function update(value: unknown) {
  if (typeof value !== 'string') return
  setCurrentValue(toExternal(value))
  emit('update:modelValue', toExternal(value))
}

// The error, then the hint: the hint stays shown with the error, the format it gives is what
// fixing the error needs (RGAA 11.10).
const describedBy = computed(() => [
  errorText.value ? errorId.value : undefined,
  props.hint ? hintId.value : undefined,
].filter(Boolean).join(' ') || undefined)

// reka-ui adds a native <select> for the form, hidden at the top left corner of the nearest positioned
// ancestor. When the browser refuses an empty required field it focuses that <select>: without one
// the page jumped to its top and the message was not seen. The row holds it, as high as the trigger, so its
// message shows below it; the scroll margin keeps the label in view too, under a sticky navbar.
const rowClass = 'pr:relative pr:min-w-0 pr:[&>select]:top-0! pr:[&>select]:h-full! pr:[&>select]:m-0! pr:[&>select]:[inset-inline:0.5rem_auto]! pr:[&>select]:scroll-mt-14'

// `aria-*`, `data-*`... reach the trigger (and `autocomplete` the select reka posts), class and
// style stay on the wrapper.
defineOptions({ inheritAttrs: false })
const { rootAttrs, controlAttrs } = useControlAttrs()
function triggerAttrs() {
  return Object.fromEntries(Object.entries(controlAttrs()).filter(([key]) => key !== 'autocomplete'))
}
</script>

<template>
  <div v-bind="rootAttrs()" class="pr-select pr:grid pr:content-start pr:gap-[var(--pr-space-2)] pr:text-[color:var(--pr-color-text)]">
    <PrLabel v-if="label" :for="triggerId" :required="required" :disabled="disabled" :size="size">{{ label }}</PrLabel>
    <div :class="[rowClass, $slots.append ? 'pr-field__row pr:flex pr:items-center pr:gap-[var(--pr-space-2)]' : 'pr:grid']">
      <SelectRoot
        :model-value="toInternal(currentValue)"
        :default-value="toInternal(defaultValue)"
        :disabled="disabled"
        :required="required"
        :name="hasEmptyOption ? undefined : name"
        :autocomplete="typeof $attrs.autocomplete === 'string' ? $attrs.autocomplete : undefined"
        @update:model-value="update"
      >
        <SelectTrigger
          v-bind="triggerAttrs()"
          :id="triggerId"
          :aria-label="label ? undefined : ariaLabel"
          class="pr-select__trigger pr:inline-flex pr:w-full pr:min-w-0 pr:flex-1 pr:cursor-pointer pr:items-center pr:justify-between pr:text-start pr:gap-[var(--pr-space-3)] pr:rounded-[var(--pr-radius-md)] pr:border pr:border-[var(--pr-color-border-strong)] pr:bg-[var(--pr-color-surface)] pr:py-[var(--pr-space-1)] pr:leading-[var(--pr-line-height-tight)] pr:text-[color:var(--pr-color-text)] pr:focus-visible:outline-2 pr:focus-visible:outline-offset-2 pr:focus-visible:outline-[var(--pr-color-focus)] pr:data-[placeholder]:text-[color:var(--pr-color-text-subtle)] pr:data-[disabled]:cursor-not-allowed pr:data-[disabled]:opacity-60"
          :class="[fieldControlSizeClass[size], fieldControlPaddingClass[size], { 'pr:border-[var(--pr-color-danger)]': Boolean(errorText) }]"
          :aria-invalid="errorText ? 'true' : undefined"
          :aria-describedby="describedBy"
        >
          <!-- Aligned to the start like a text field (a <button> centers its text), on two lines at
             most in a narrow select rather than cut: still readable with larger text spacing (WCAG 1.4.12). -->
          <SelectValue class="pr-select__value pr:min-w-0 pr:line-clamp-2 pr:break-words" :placeholder="placeholder ?? messages.common.select" />
          <SelectIcon class="pr-select__icon pr:inline-flex pr:shrink-0 pr:text-[color:var(--pr-color-text-muted)]">
            <ChevronDown :size="16" aria-hidden="true" />
          </SelectIcon>
        </SelectTrigger>
        <SelectPortal>
          <!-- collision-padding: keeps 8 px between the popup and the edges of a phone screen instead of touching them; the available-width/height variables of reka-ui cap it to the room left. -->
          <SelectContent
            class="pr-select__content pr:z-[var(--pr-z-floating)] pr:max-h-[min(20rem,var(--reka-select-content-available-height))] pr:min-w-[var(--reka-select-trigger-width)] pr:max-w-[var(--reka-select-content-available-width)] pr:overflow-hidden pr:rounded-[var(--pr-radius-lg)] pr:border pr:border-[var(--pr-color-border)] pr:bg-[var(--pr-color-surface)] pr:text-[color:var(--pr-color-text)] pr:shadow-[var(--pr-shadow-md)] pr:data-[state=open]:animate-[pr-floating-in_var(--pr-duration-fast)_var(--pr-ease-standard)] pr:data-[state=closed]:animate-[pr-floating-out_var(--pr-duration-fast)_var(--pr-ease-standard)] pr:data-[side=top]:origin-bottom pr:data-[side=right]:origin-left pr:data-[side=bottom]:origin-top pr:data-[side=left]:origin-right"
            position="popper"
            :side-offset="8"
            :collision-padding="8"
          >
            <SelectScrollUpButton class="pr-select__scroll-button pr:grid pr:h-7 pr:place-items-center pr:text-[color:var(--pr-color-text-muted)]">
              <ChevronUp :size="16" aria-hidden="true" />
            </SelectScrollUpButton>
            <SelectViewport class="pr-select__viewport pr:p-[var(--pr-space-2)]">
              <SelectSection v-for="section in sections" :key="section.key" :group="section.group">
                <SelectItem
                  v-for="option in section.options"
                  :key="option.value"
                  class="pr-select__item pr:relative pr:flex pr:min-h-9 pr:pointer-coarse:min-h-11 pr:cursor-pointer pr:items-center pr:rounded-[var(--pr-radius-md)] pr:py-[var(--pr-space-2)] pr:pr-[var(--pr-space-8)] pr:pl-[var(--pr-space-3)] pr:text-[length:var(--pr-font-size-sm)] pr:font-semibold pr:leading-[var(--pr-line-height-tight)] pr:data-[highlighted]:bg-[var(--pr-color-surface-subtle)] pr:outline-none pr:data-[highlighted]:outline-solid pr:data-[highlighted]:outline-2 pr:data-[highlighted]:-outline-offset-2 pr:data-[highlighted]:outline-[var(--pr-color-focus)] pr:data-[disabled]:cursor-not-allowed pr:data-[disabled]:text-[color:var(--pr-color-text-subtle)]"
                  :value="itemValue(option.value)"
                  :disabled="option.disabled"
                >
                  <SelectItemText>{{ option.label }}</SelectItemText>
                  <SelectItemIndicator class="pr-select__item-indicator pr:absolute pr:right-[var(--pr-space-3)] pr:inline-flex pr:text-[color:var(--pr-color-primary)]">
                    <Check :size="16" aria-hidden="true" />
                  </SelectItemIndicator>
                </SelectItem>
              </SelectSection>
            </SelectViewport>
            <SelectScrollDownButton class="pr-select__scroll-button pr:grid pr:h-7 pr:place-items-center pr:text-[color:var(--pr-color-text-muted)]">
              <ChevronDown :size="16" aria-hidden="true" />
            </SelectScrollDownButton>
          </SelectContent>
        </SelectPortal>
      </SelectRoot>
      <input v-if="name && hasEmptyOption" type="hidden" :name="name" :value="currentValue ?? ''">
      <slot name="append" />
    </div>
    <p v-if="hint" :id="hintId" class="pr-field-message pr:m-0 pr:text-[length:var(--pr-font-size-sm)] pr:leading-[var(--pr-line-height-normal)] pr:text-[color:var(--pr-color-text-muted)]">{{ hint }}</p>
    <p v-if="errorText" :id="errorId" class="pr-field-message pr-field-message--error pr:m-0 pr:text-[length:var(--pr-font-size-sm)] pr:leading-[var(--pr-line-height-normal)] pr:text-[color:var(--pr-color-danger)]">{{ errorText }}</p>
  </div>
</template>
