<script setup lang="ts">
import { Check } from '@lucide/vue'
import {
  StepperDescription,
  StepperIndicator,
  StepperItem,
  StepperRoot,
  StepperSeparator,
  StepperTitle,
  StepperTrigger,
} from 'reka-ui'
import { nextTick, onMounted, ref, useId, watch, type ComponentPublicInstance } from 'vue'
import { usePrMessages } from '../../../i18n/context'
import { showInScroller } from '../../showInScroller'

export interface PrStep {
  label: string
  description?: string
  disabled?: boolean
}

export interface PrStepperProps {
  modelValue?: number
  defaultValue?: number
  steps?: PrStep[]
  orientation?: 'horizontal' | 'vertical'
  linear?: boolean
  /** Name of the group of steps for screen readers (defaults to `messages.stepper.label`). */
  ariaLabel?: string
}

const props = withDefaults(defineProps<PrStepperProps>(), {
  modelValue: undefined,
  defaultValue: 1,
  steps: () => [],
  orientation: 'horizontal',
  linear: false,
  ariaLabel: undefined,
})

const emit = defineEmits<{
  'update:modelValue': [value: number]
}>()

const messages = usePrMessages()
const generatedId = useId()
const stepId = (index: number): string => `pr-stepper-${generatedId}-${index}`

// On a phone the row of steps may scroll sideways: the last ones, the current one included, start out of sight.
const root = ref<ComponentPublicInstance | null>(null)
function showActiveStep() {
  const row: HTMLElement | undefined = root.value?.$el
  showInScroller(row, row?.querySelector('.pr-stepper__item[data-state="active"]'))
}
onMounted(showActiveStep)
// Two getters, not one returning an array: a new array of the same steps must not undo a scroll made by hand.
watch([() => props.modelValue, () => props.steps.length], showActiveStep, { flush: 'post' })

async function onChange(value: number | undefined) {
  if (value === undefined) return
  emit('update:modelValue', value)
  // Without `v-model`, no prop changes.
  await nextTick()
  showActiveStep()
}
</script>

<template>
  <!-- Horizontal steps keep one row and scroll sideways on a narrow screen instead of overflowing
       (p-1 keeps the focus rings inside the scroll area). relative: the visually hidden texts
       (absolutely positioned) stay inside that scroll area instead of widening the page. -->
  <!-- reka names the group « progress » and reads « Step 2 of 4 », in English: the name is replaced
       and its status hidden, a French one (messages.stepper.status) takes its place. -->
  <!-- Horizontal: the steps share the width, and the line of each one stretches to the next circle. The
       texts start under their circle, whatever the length of the line. -->
  <StepperRoot
    ref="root"
    v-slot="{ modelValue: currentStep }"
    class="pr-stepper pr:relative pr:flex pr:max-w-full pr:[&>[role=status]:not([data-pr-stepper-status])]:hidden"
    :aria-label="ariaLabel ?? messages.stepper.label"
    :class="orientation === 'vertical' ? 'pr:flex-col pr:gap-0' : 'pr:flex-row pr:items-start pr:overflow-x-auto pr:p-1'"
    :model-value="modelValue"
    :default-value="defaultValue"
    :linear="linear"
    :orientation="orientation"
    @update:model-value="onChange"
  >
    <StepperItem
      v-for="(step, index) in steps"
      :key="index"
      class="pr-stepper__item pr:group/item pr:flex"
      :class="orientation === 'vertical'
        ? 'pr:flex-row pr:items-center pr:gap-[var(--pr-space-3)]'
        : ['pr:flex-col', index < steps.length - 1 ? 'pr:flex-auto' : 'pr:flex-initial']"
      :step="index + 1"
      :disabled="step.disabled"
    >
      <div
        class="pr:flex pr:items-center"
        :class="orientation === 'vertical' ? 'pr:flex-col' : 'pr:flex-row'"
      >
        <!-- A real <button> around the indicator (as-child made the indicator a focusable <span>
             with no role). Indicator text uses primary-contrast: white was invisible on the
             dark theme's near-white primary. -->
        <!-- Named "Étape 1 Identité": the visible number, then the title, so a voice command
             that says what is shown on the button ("1") reaches it (WCAG 2.5.3). -->
        <StepperTrigger
          :aria-labelledby="`${stepId(index)}-number ${stepId(index)}-title`"
          class="pr-stepper__trigger pr:flex pr:cursor-pointer pr:items-center pr:justify-center pr:rounded-full pr:border-0 pr:bg-transparent pr:p-0 pr:focus-visible:outline-2 pr:focus-visible:outline-offset-2 pr:focus-visible:outline-[var(--pr-color-focus)] pr:group-data-[disabled]/item:cursor-not-allowed pr:group-data-[disabled]/item:opacity-50"
        >
          <StepperIndicator
            class="pr-stepper__indicator pr:flex pr:h-8 pr:w-8 pr:shrink-0 pr:items-center pr:justify-center pr:rounded-full pr:border-2 pr:text-[length:var(--pr-font-size-sm)] pr:font-semibold pr:transition-colors pr:duration-[var(--pr-duration-fast)] pr:ease-[var(--pr-ease-standard)] pr:group-data-[state=active]/item:border-[var(--pr-color-primary)] pr:group-data-[state=active]/item:bg-[var(--pr-color-primary)] pr:group-data-[state=active]/item:text-[color:var(--pr-color-primary-contrast)] pr:group-data-[state=completed]/item:border-[var(--pr-color-primary)] pr:group-data-[state=completed]/item:bg-[var(--pr-color-primary)] pr:group-data-[state=completed]/item:text-[color:var(--pr-color-primary-contrast)] pr:group-data-[state=inactive]/item:border-[var(--pr-color-border-strong)] pr:group-data-[state=inactive]/item:bg-[var(--pr-color-surface)] pr:group-data-[state=inactive]/item:text-[color:var(--pr-color-text-muted)]"
          >
            <Check :size="14" aria-hidden="true" class="pr:hidden pr:group-data-[state=completed]/item:block" />
            <span :id="`${stepId(index)}-number`" class="pr:group-data-[state=completed]/item:hidden"><span class="pr:sr-only">{{ `${messages.stepper.step} ` }}</span>{{ index + 1 }}</span>
          </StepperIndicator>
        </StepperTrigger>
        <StepperSeparator
          v-if="index < steps.length - 1"
          class="pr-stepper__separator pr:block pr:bg-[var(--pr-color-border)] pr:transition-colors pr:duration-[var(--pr-duration-fast)] pr:group-data-[state=completed]/item:bg-[var(--pr-color-primary)]"
          :class="orientation === 'vertical' ? 'pr:ms-[calc(1rem-1px)] pr:mt-1 pr:h-8 pr:w-0.5' : 'pr:mx-1 pr:h-0.5 pr:min-w-8 pr:flex-1'"
        />
      </div>
      <div
        class="pr-stepper__content"
        :class="orientation === 'vertical' ? 'pr:py-[var(--pr-space-2)]' : ['pr:mt-[var(--pr-space-2)]', index < steps.length - 1 && 'pr:pe-[var(--pr-space-3)]']"
      >
        <!-- A span, not reka's <h4>: steps are not sections of the page. Vertical, it keeps the margins of the h4, which space the steps. -->
        <StepperTitle
          :id="`${stepId(index)}-title`"
          as="span"
          class="pr-stepper__title pr:block pr:text-[length:var(--pr-font-size-sm)] pr:font-semibold pr:leading-[var(--pr-line-height-tight)] pr:text-[color:var(--pr-color-text)] pr:group-data-[state=inactive]/item:text-[color:var(--pr-color-text-muted)]"
          :class="{ 'pr:my-[1.33em]': orientation === 'vertical' }"
        >
          {{ step.label }}
        </StepperTitle>
        <StepperDescription
          v-if="step.description"
          class="pr-stepper__description pr:mt-0.5 pr:text-[length:var(--pr-font-size-xs)] pr:leading-[var(--pr-line-height-normal)] pr:text-[color:var(--pr-color-text-muted)]"
        >
          {{ step.description }}
        </StepperDescription>
      </div>
    </StepperItem>
    <p class="pr-stepper__status pr:sr-only" role="status" data-pr-stepper-status>{{ currentStep ? messages.stepper.status(currentStep, steps.length) : '' }}</p>
  </StepperRoot>
</template>
