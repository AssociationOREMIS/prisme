<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { focusTarget, type PrFormError } from '../../../composables/usePrForm'
import { usePrMessages } from '../../../i18n/context'
import { rootOf } from '../../rootNode'
import { PrAlert } from '../Alert'

/** Laravel's `$errors->toArray()`: each field's name and its messages. */
export type PrErrorBag = Record<string, string | string[]>

export interface PrErrorSummaryProps {
  /**
   * `errorList` of `usePrForm`, plain messages (`$errors->all()` in Blade), or Laravel's error bag
   * (`$errors->toArray()`). With a field's name, the message is a link that moves the focus to the field.
   */
  errors?: Array<PrFormError | string> | PrErrorBag
  /** Defaults to the messages' `errorSummary.title`, which counts the errors. */
  title?: string
  /**
   * Moves the focus to the summary when it appears (after a refused submit, as GOV.UK does): a screen
   * reader reads it, the keyboard goes on to its links. Off by default: `usePrForm` focuses the first field.
   */
  focusOnShow?: boolean
}

const props = withDefaults(defineProps<PrErrorSummaryProps>(), {
  errors: () => [],
  title: undefined,
  focusOnShow: false,
})

const messages = usePrMessages()

interface Line {
  text: string
  field: string | null
}

const lines = computed<Line[]>(() => {
  if (!Array.isArray(props.errors)) {
    return Object.entries(props.errors).flatMap(([field, value]) =>
      (Array.isArray(value) ? value : [value]).map(text => ({ text, field })))
  }
  return props.errors.map((error) => {
    if (typeof error === 'string') return { text: error, field: null }
    return {
      text: error.label ? messages.errorSummary.item(error.label, error.message) : error.message,
      field: error.field,
    }
  })
})

/**
 * Names a field may carry in the page, and its place among the fields of that name: `email`, and for
 * Laravel's `address.city`, `sections.1.title`, `rows.1.tags` (a whole `rows[1][tags][]`) or `documents.1`
 * (the second `documents[]`) their bracket forms.
 */
function namesOf(field: string): Array<[name: string, index: number]> {
  const [first, ...rest] = field.split('.')
  if (!rest.length) return [[field, 0], [`${field}[]`, 0]]
  const isIndex = (part: string) => /^\d+$/.test(part)
  const brackets = (parts: string[]) => first + parts.map(part => `[${part}]`).join('')
  const last = rest[rest.length - 1]
  const index = Number(rest.filter(isIndex).at(-1) ?? 0)
  return [
    [field, 0],
    [brackets(rest), 0],
    [brackets([...rest, '']), 0],
    ...(isIndex(last) ? [[brackets([...rest.slice(0, -1), '']), index] as [string, number]] : []),
    [brackets(rest.map(part => (isIndex(part) ? '' : part))), index],
    [`${first}[]`, index],
  ]
}

/** The field of that name: several files or choices share one field, so past the last one it is the first. */
function fieldNamed(root: Document | ShadowRoot, [name, index]: [name: string, index: number]): HTMLElement | undefined {
  // PrCombobox and PrTagInput post hidden inputs, one per choice and none while empty: they mark their text field.
  const marked = [...root.querySelectorAll<HTMLElement>('[data-pr-field]')].filter(element => element.dataset.prField === name)
  const fields = marked.length ? marked : [...root.querySelectorAll<HTMLElement>('[name]')].filter(element => element.getAttribute('name') === name)
  return fields[index] ?? fields[0]
}

/** The focusable control of a field: by id, then by name; a hidden input or native twin leads to the control around it. */
function controlOf(root: Document | ShadowRoot, field: string): HTMLElement | null {
  const found = root.getElementById(field)
    ?? namesOf(field).map(name => fieldNamed(root, name)).find(Boolean)
  let node: HTMLElement | null = found ?? null
  for (let depth = 0; node && depth < 4; depth += 1) {
    const target = focusTarget(node)
    if (target) return target
    node = node.parentElement
  }
  return null
}

function goTo(event: MouseEvent, field: string) {
  const control = controlOf(rootOf(event.currentTarget as Element), field)
  if (!control) return
  event.preventDefault()
  control.focus()
  control.scrollIntoView?.({ block: 'center' })
}

const summary = ref<InstanceType<typeof PrAlert> | null>(null)

// Rendered only with errors: a role="alert" region inserted into the page is announced at once.
watch(() => lines.value.length > 0, async (shown) => {
  if (!shown || !props.focusOnShow) return
  await nextTick()
  ;(summary.value?.$el as HTMLElement | undefined)?.focus()
}, { immediate: true })
</script>

<template>
  <PrAlert
    v-if="lines.length"
    ref="summary"
    class="pr-error-summary pr:focus-visible:outline-2 pr:focus-visible:outline-offset-2 pr:focus-visible:outline-[var(--pr-color-focus)]"
    variant="danger"
    :title="title ?? messages.errorSummary.title(lines.length)"
    :tabindex="focusOnShow ? -1 : undefined"
  >
    <ul class="pr-error-summary__list pr:m-0 pr:grid pr:list-disc pr:gap-[var(--pr-space-1)] pr:pl-[var(--pr-space-5)]">
      <li v-for="(line, index) in lines" :key="index">
        <a
          v-if="line.field"
          class="pr-error-summary__link pr:font-semibold pr:text-[color:var(--pr-color-text)] pr:underline pr:underline-offset-2 pr:focus-visible:outline-2 pr:focus-visible:outline-offset-2 pr:focus-visible:outline-[var(--pr-color-focus)]"
          :href="`#${line.field}`"
          @click="goTo($event, line.field)"
        >{{ line.text }}</a>
        <template v-else>
          {{ line.text }}
        </template>
      </li>
    </ul>
  </PrAlert>
</template>
