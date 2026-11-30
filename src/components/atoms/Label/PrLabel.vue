<script setup lang="ts">
import { computed } from 'vue'
import { fieldLabelSizeClass, type PrFieldSize } from '../../fieldSize'

export interface PrLabelProps {
  for?: string
  required?: boolean
  disabled?: boolean
  /** `lg`: 16 px, the label of a field in a public site's form. */
  size?: PrFieldSize
}

const props = withDefaults(defineProps<PrLabelProps>(), {
  for: undefined,
  required: false,
  disabled: false,
  size: 'md',
})

const labelClass = computed(() => [
  'pr-label pr:inline-flex pr:w-fit pr:items-baseline pr:gap-[var(--pr-space-1)] pr:font-semibold pr:leading-[var(--pr-line-height-tight)] pr:text-[color:var(--pr-color-text)]',
  fieldLabelSizeClass[props.size],
  props.disabled ? 'pr-label--disabled pr:cursor-not-allowed pr:text-[color:var(--pr-color-text-muted)]' : '',
])
</script>

<template>
  <label :class="labelClass" :for="props.for">
    <slot />
    <span v-if="required" class="pr-label__required pr:text-[color:var(--pr-color-danger)]" aria-hidden="true">*</span>
  </label>
</template>
