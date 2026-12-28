<script setup lang="ts">
import { Check, ChevronDown, X } from '@lucide/vue'
import {
  ComboboxAnchor,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxGroup,
  ComboboxInput,
  ComboboxItem,
  ComboboxItemIndicator,
  ComboboxLabel,
  ComboboxPortal,
  ComboboxRoot,
  ComboboxTrigger,
  ComboboxViewport,
  useFilter,
} from 'reka-ui'
import { computed, nextTick, onBeforeUnmount, ref, useId, watch } from 'vue'
import { PrLabel } from '../../atoms/Label'
import { useErrorText, type PrFieldError } from '../../fieldError'
import { usePrMessages } from '../../../i18n/context'
import { useFieldValue } from '../../fieldValue'
import { useLiveAnnouncer } from '../../liveAnnouncer'
import { useControlAttrs } from '../../controlAttrs'
import { warnWithoutName } from '../../accessibleName'
import { fieldControlHeightClass, fieldControlPaddingClass, fieldControlTextClass, fieldRowClass, type PrFieldSize } from '../../fieldSize'
import { groupOptions, optionSection } from '../../optionGroups'
import { rootOf } from '../../rootNode'

export interface PrComboboxOption {
  label: string
  value: string
  disabled?: boolean
  /** Name of the group the option is listed under; without it, the option is outside any group. */
  group?: string
}

export interface PrComboboxProps {
  modelValue?: string | string[]
  defaultValue?: string | string[]
  options?: PrComboboxOption[]
  placeholder?: string
  /** Shown once the field has the focus, where the user types to search (« Rechercher un bénévole »). Defaults to `placeholder`. */
  searchPlaceholder?: string
  label?: string
  hint?: string
  error?: PrFieldError
  disabled?: boolean
  required?: boolean
  multiple?: boolean
  name?: string
  id?: string
  /**
   * Searches on the server as the person types: returns the options for a query. `options` then
   * only gives the labels of the values already selected (`old('city_id')`).
   */
  search?: (query: string, signal: AbortSignal) => Promise<PrComboboxOption[]>
  /**
   * The same from Blade, without JavaScript: `GET search-url?q=...` answers JSON, an array of
   * `{ label, value }` or a Laravel resource collection (`{ data: [...] }`).
   */
  searchUrl?: string
  /** Name of the query parameter sent to `search-url`. */
  searchParam?: string
  /** Characters to type before searching. */
  minChars?: number
  /** Milliseconds without typing before searching. */
  debounce?: number
  /** `lg`: the larger field of a public site's form (50 px high, 17 px text, 16 px label). */
  size?: PrFieldSize
}

const props = withDefaults(defineProps<PrComboboxProps>(), {
  modelValue: undefined,
  defaultValue: undefined,
  options: () => [],
  placeholder: undefined,
  searchPlaceholder: undefined,
  label: undefined,
  hint: undefined,
  error: undefined,
  disabled: false,
  required: false,
  multiple: false,
  name: undefined,
  id: undefined,
  search: undefined,
  searchUrl: undefined,
  searchParam: 'q',
  minChars: 2,
  debounce: 250,
  size: 'md',
})

warnWithoutName('PrCombobox', props.label)

const messages = usePrMessages()

// `autocomplete`, `aria-*`... reach the search field, class and style stay on the wrapper.
defineOptions({ inheritAttrs: false })
const { rootAttrs, controlAttrs } = useControlAttrs()

// One message, or the first of Laravel's array of messages.
const errorText = useErrorText(() => props.error)

const emit = defineEmits<{
  'update:modelValue': [value: string | string[]]
}>()

defineSlots<{
  /** Beside the control, on its line (a button that submits the field): it lines up with the control, not with the hint. */
  append?: () => unknown
}>()

const generatedId = useId()
const inputId = computed(() => props.id ?? `pr-combobox-${generatedId}`)
const hintId = computed(() => `${inputId.value}-hint`)
const labelId = computed(() => `${inputId.value}-label`)
const errorId = computed(() => `${inputId.value}-error`)
// The error, then the hint: the hint stays shown with the error, the format it gives is what
// fixing the error needs (RGAA 11.10).
const describedBy = computed(() => [
  errorText.value ? errorId.value : undefined,
  props.hint ? hintId.value : undefined,
].filter(Boolean).join(' ') || undefined)

// Without a v-model (a plain Blade form), keep the selection locally so it shows and gets
// submitted through the hidden inputs; a real v-model still takes priority.
const { value: currentValue, set: setCurrentValue } = useFieldValue(props, () => (props.multiple ? [] : undefined))

// Server-side search: results replace the options; every label seen is kept, so a selected value
// still shows its label once the results have changed.
const isRemote = computed(() => Boolean(props.search || props.searchUrl))
const remoteOptions = ref<PrComboboxOption[]>([])
const searchState = ref<'idle' | 'short' | 'loading' | 'done' | 'failed'>('short')
const knownLabels = new Map<string, string>()

// reka mounts a component per option: with over a thousand, the first letter froze a phone for seconds.
// Such a list is filtered here, and shows its first options only. Before any typing, the choices come
// first, as they were on opening: unticking one must not move the rows under the pointer.
const MAX_SHOWN = 200
const isLong = computed(() => !isRemote.value && props.options.length > MAX_SHOWN)
const longListTerm = ref('')
const choicesOnOpening = ref<string[]>([])
const { contains } = useFilter({ sensitivity: 'base' })
const matches = computed(() => (isLong.value ? props.options.filter(option => contains(option.label, longListTerm.value)) : []))
const isCut = computed(() => matches.value.length > MAX_SHOWN)
const visibleOptions = computed(() => {
  if (isRemote.value) return remoteOptions.value
  if (!isLong.value) return props.options
  if (!isCut.value) return matches.value
  const first = matches.value.slice(0, MAX_SHOWN)
  if (longListTerm.value) return first
  return [...matches.value.slice(MAX_SHOWN).filter(option => choicesOnOpening.value.includes(option.value)), ...first]
})

const sections = computed(() => groupOptions(visibleOptions.value))
const ComboboxSection = optionSection(ComboboxGroup, ComboboxLabel, 'pr-combobox')

function remember(options: PrComboboxOption[]) {
  for (const option of options) knownLabels.set(option.value, option.label)
}

watch(() => props.options, remember, { immediate: true })

async function fetchOptions(query: string, signal: AbortSignal): Promise<PrComboboxOption[]> {
  if (props.search) return props.search(query, signal)
  const url = new URL(props.searchUrl as string, window.location.href)
  url.searchParams.set(props.searchParam, query)
  const response = await fetch(url, { headers: { Accept: 'application/json' }, credentials: 'same-origin', signal })
  if (!response.ok) throw new Error(`HTTP ${response.status}`)
  const body = await response.json()
  return (Array.isArray(body) ? body : body.data ?? []) as PrComboboxOption[]
}

let searchTimer: ReturnType<typeof setTimeout> | undefined
let searchController: AbortController | undefined

function cancelSearch() {
  clearTimeout(searchTimer)
  searchController?.abort()
}

function onSearchTerm(term: string) {
  if (!isRemote.value) return
  cancelSearch()
  const query = term.trim()
  if (query.length < props.minChars) {
    remoteOptions.value = []
    searchState.value = 'short'
    return
  }
  searchState.value = 'loading'
  searchTimer = setTimeout(async () => {
    const controller = new AbortController()
    searchController = controller
    try {
      const options = await fetchOptions(query, controller.signal)
      if (controller.signal.aborted) return
      remember(options)
      remoteOptions.value = options
      searchState.value = 'done'
    } catch {
      if (controller.signal.aborted) return
      remoteOptions.value = []
      searchState.value = 'failed'
    }
  }, props.debounce)
}

onBeforeUnmount(cancelSearch)

// For screen readers, the number of results once a search is done.
const remoteStatus = computed(() => (searchState.value === 'done' ? messages.combobox.results(remoteOptions.value.length) : remoteMessage.value))

const remoteMessage = computed(() => {
  switch (searchState.value) {
    case 'short': return props.minChars > 1 ? messages.combobox.typeAtLeast(props.minChars) : messages.combobox.typeToSearch
    case 'loading': return messages.combobox.searching
    case 'failed': return messages.combobox.searchFailed
    default: return remoteOptions.value.length ? '' : messages.common.noResults
  }
})

const { message: liveMessage, announce } = useLiveAnnouncer()

function setValue(value: string | string[]) {
  // A value picked in a multiple combobox only shows as a new chip: say it.
  const before = Array.isArray(currentValue.value) ? currentValue.value : []
  if (Array.isArray(value)) {
    const added = value.filter(v => !before.includes(v))
    if (added.length) announce(added.map(v => messages.combobox.selected(labelFor(v))).join(', '))
  }
  setCurrentValue(value)
  emit('update:modelValue', value)
}

/** What PrCombobox reads of reka's ComboboxRoot: its highlighted option and its filtered count. */
interface ComboboxRootExposed {
  highlightedElement?: HTMLElement | null
  filtered?: { count?: number }
  highlightFirstItem?: () => void
}
const rootRef = ref<ComboboxRootExposed | null>(null)
const anchorRef = ref<{ $el: HTMLElement } | null>(null)

// reka points aria-activedescendant at the highlighted option, and keeps doing so once a new
// search has removed it from the list: an id that no longer exists (axe aria-valid-attr-value).
// Checked after each change of the list, the attribute is dropped until an option is highlighted.
const activeDescendant = ref<string>()
const isOpen = ref(false)
async function syncActiveDescendant() {
  await nextTick()
  const element = rootRef.value?.highlightedElement
  activeDescendant.value = isOpen.value && element && element.isConnected && element.id ? element.id : undefined
}
watch(
  [() => rootRef.value?.highlightedElement, visibleOptions, searchState],
  syncActiveDescendant,
  { flush: 'post', immediate: true },
)

// Closed, the list is gone (once its animation ends): no active option to point at.
function onOpenChange(open: boolean) {
  isOpen.value = open
  if (open) {
    // A new search each time. Not on closing: the list would change while it fades out.
    onSearchTerm('')
    longListTerm.value = ''
    choicesOnOpening.value = [currentValue.value ?? []].flat()
    if (isCut.value) announce(messages.combobox.more(MAX_SHOWN))
    void syncActiveDescendant()
  } else {
    cancelSearch()
    activeDescendant.value = undefined
  }
}

// The number of options left as the person types, read once they pause.
function onSearchInput(term: string) {
  if (isRemote.value) {
    // Closed, the text is the label of the choice put back by reka, not a search: a server that looks
    // for names does not find « Paris (75001) », and the list then opened on « Aucun résultat ».
    if (isOpen.value) onSearchTerm(term)
    return
  }
  // What the person types is read in onNativeInput: this is the text put back or emptied by reka.
  if (isOpen.value) longListTerm.value = term.trim()
  if (isLong.value) return
  void nextTick(() => {
    const count = rootRef.value?.filtered?.count
    if (count !== undefined && term.trim() !== '') announce(messages.combobox.results(count), 600)
  })
}

// The click that opens the list also selects the label of the choice: typing then replaces it,
// instead of searching « FranceCan ». On the click and not on the focus, which comes before the
// caret is placed. Once open, a click places the caret as usual.
function selectLabel() {
  if (props.multiple || isOpen.value) return
  const input = (anchorRef.value?.$el as HTMLElement | undefined)?.querySelector('input')
  // A part of the text selected with the mouse stays as it is.
  if (input && input.selectionStart === input.selectionEnd) input.select()
}

// Once reka has handled the letter: the first one opens the list, which starts a new search.
// The term is kept for a short list too: its options may still be loading.
async function searchLongList(term: string) {
  await nextTick()
  longListTerm.value = term
  if (!term || !isLong.value) return
  announce(messages.combobox.results(matches.value.length), 600)
  await nextTick()
  rootRef.value?.highlightFirstItem?.()
}

// Emptied by hand, the field has no choice anymore: it came back on leaving the field, and the form
// sent it while the field looked empty. A required field keeps its choice until another is picked.
function onNativeInput(event: Event) {
  if (!isRemote.value) void searchLongList((event.target as HTMLInputElement).value.trim())
  if (props.multiple || props.required || !hasValue.value) return
  if ((event.target as HTMLInputElement).value === '') setValue('')
}

const displayValue = computed(() => (val: string | string[]) => {
  if (Array.isArray(val)) return val.map(labelFor).join(', ')
  return val ? labelFor(val) : ''
})

const isFocused = ref(false)
const fieldPlaceholder = computed(() => {
  const placeholder = props.placeholder ?? messages.common.select
  if (isFocused.value) return props.searchPlaceholder ?? placeholder
  return hasValue.value ? undefined : placeholder
})

const hasValue = computed(() => {
  if (Array.isArray(currentValue.value)) return currentValue.value.length > 0
  return Boolean(currentValue.value)
})

// Tags of a multiple combobox: the box then wraps them on several lines.
const hasTags = computed(() => props.multiple && Array.isArray(currentValue.value) && currentValue.value.length > 0)

const fieldElement = () => rootOf(anchorRef.value?.$el as HTMLElement | undefined).getElementById(inputId.value)

function clearValueAndFocus() {
  setValue(props.multiple ? [] : '')
  // The clear button disappears with the value: the focus goes back to the field.
  void nextTick(() => fieldElement()?.focus())
}

function removeValue(value: string) {
  if (!Array.isArray(currentValue.value)) return
  const index = currentValue.value.indexOf(value)
  setValue(currentValue.value.filter(v => v !== value))
  announce(messages.combobox.removed(labelFor(value)))
  // The chip's button had the focus and is gone: the next chip's button takes it, or the previous
  // one, or the field (the focus fell on <body> otherwise).
  void nextTick(() => {
    const anchor = anchorRef.value?.$el as HTMLElement | undefined
    const buttons = anchor ? Array.from(anchor.querySelectorAll<HTMLElement>('.pr-combobox__tag-remove')) : []
    const target = buttons[index] ?? buttons[index - 1] ?? fieldElement()
    target?.focus()
  })
}

function labelFor(value: string) {
  return props.options?.find(o => o.value === value)?.label ?? knownLabels.get(value) ?? value
}
</script>

<template>
  <div v-bind="rootAttrs()" class="pr-combobox pr:grid pr:content-start pr:gap-[var(--pr-space-2)] pr:text-[color:var(--pr-color-text)]">
    <PrLabel v-if="label" :id="labelId" :for="inputId" :required="required" :disabled="disabled" :size="size">{{ label }}</PrLabel>
    <div :class="fieldRowClass(Boolean($slots.append))">
      <ComboboxRoot
        ref="rootRef"
        class="pr:relative pr:min-w-0 pr:flex-1"
        :model-value="currentValue"
        :multiple="multiple"
        :disabled="disabled"
        :ignore-filter="isRemote || isLong"
        open-on-click
        @update:open="onOpenChange"
        @update:model-value="setValue($event as string | string[])"
      >
        <ComboboxAnchor
          ref="anchorRef"
          class="pr-combobox__anchor pr:inline-flex pr:w-full pr:items-center pr:gap-[var(--pr-space-2)] pr:rounded-[var(--pr-radius-md)] pr:border pr:border-[var(--pr-color-border-strong)] pr:focus-within:outline-2 pr:focus-within:outline-offset-2 pr:focus-within:outline-[var(--pr-color-focus)]"
          :class="[
            fieldControlHeightClass[size],
            fieldControlPaddingClass[size],
            // Disabled as a text field is: grey, and still readable.
            disabled ? 'pr:cursor-not-allowed pr:bg-[var(--pr-color-surface-subtle)]' : 'pr:bg-[var(--pr-color-surface)]',
            { 'pr:border-[var(--pr-color-danger)]': Boolean(errorText) },
          ]"
        >
          <!-- The tags wrap in here, so the clear button and the arrow stay at the end of the box. With one
             line of tags the box is as high as without. -->
          <div class="pr-combobox__values pr:flex pr:min-w-0 pr:flex-1 pr:flex-wrap pr:items-center pr:gap-x-[var(--pr-space-2)] pr:gap-y-[var(--pr-space-1)]" :class="{ 'pr:py-[var(--pr-space-1)]': hasTags }">
            <span
              v-for="value in multiple && Array.isArray(currentValue) ? currentValue : []"
              :key="value"
              class="pr-combobox__tag pr:inline-flex pr:items-center pr:gap-[var(--pr-space-1)] pr:rounded-[var(--pr-radius-sm)] pr:px-[var(--pr-space-2)] pr:py-0.5 pr:font-semibold pr:leading-[var(--pr-line-height-tight)] pr:text-[color:var(--pr-color-text)] pr:wrap-anywhere"
              :class="[disabled ? 'pr:bg-[var(--pr-color-surface)]' : 'pr:bg-[var(--pr-color-surface-subtle)]', size === 'lg' ? 'pr:text-[length:var(--pr-font-size-sm)]' : 'pr:text-[length:var(--pr-font-size-xs)]']"
            >
              {{ labelFor(value) }}
              <button
                v-if="!disabled"
                type="button"
                class="pr-combobox__tag-remove pr:-my-1 pr:-mr-1.5 pr:inline-grid pr:size-6 pr:place-items-center pr:p-0 pr:rounded-[0.25rem] pr:text-[color:var(--pr-color-text-muted)] pr:transition-colors pr:hover:text-[color:var(--pr-color-text)] pr:focus-visible:outline-2 pr:focus-visible:outline-offset-2 pr:focus-visible:outline-[var(--pr-color-focus)]"
                :aria-label="messages.combobox.remove(labelFor(value))"
                @click.stop="removeValue(value)"
              >
                <X :size="10" aria-hidden="true" />
              </button>
            </span>
            <ComboboxInput
              v-bind="controlAttrs()"
              :id="inputId"
              :data-pr-field="name"
              class="pr-combobox__input pr:min-w-0 pr:grow pr:border-0 pr:bg-transparent pr:leading-[var(--pr-line-height-tight)] pr:text-[color:var(--pr-color-text)] pr:outline-none pr:placeholder:text-[color:var(--pr-color-text-subtle)] pr:disabled:cursor-not-allowed pr:disabled:text-[color:var(--pr-color-text-muted)]"
              :class="[fieldControlTextClass[size], hasTags ? 'pr:py-[var(--pr-space-1)]' : 'pr:py-[var(--pr-space-2)]', hasTags && !disabled ? 'pr:w-20' : 'pr:w-0']"
              :display-value="multiple ? undefined : displayValue"
              :placeholder="fieldPlaceholder"
              :required="required && !hasValue"
              :aria-required="required || undefined"
              :aria-invalid="errorText ? 'true' : undefined"
              :aria-describedby="describedBy"
              :aria-activedescendant="activeDescendant"
              @click.capture="selectLabel"
              @input="onNativeInput"
              @update:model-value="onSearchInput"
              @focus="isFocused = true"
              @blur="isFocused = false"
            />
          </div>
          <button
            v-if="hasValue && !disabled"
            type="button"
            class="pr-combobox__clear pr:inline-grid pr:size-6 pr:shrink-0 pr:place-items-center pr:p-0 pr:rounded-[0.25rem] pr:text-[color:var(--pr-color-text-muted)] pr:transition-colors pr:hover:text-[color:var(--pr-color-text)] pr:focus-visible:outline-2 pr:focus-visible:outline-offset-2 pr:focus-visible:outline-[var(--pr-color-focus)]"
            :aria-label="messages.combobox.clear"
            @click.stop="clearValueAndFocus"
          >
            <X :size="14" aria-hidden="true" />
          </button>
          <!-- For the mouse and the finger only: the field itself opens the list for the keyboard and the
             screen readers. mousedown.prevent keeps the focus in the field; ::after reaches the edge of the box. -->
          <ComboboxTrigger
            class="pr-combobox__trigger pr:relative pr:-mx-1 pr:inline-grid pr:size-6 pr:shrink-0 pr:cursor-pointer pr:place-items-center pr:border-0 pr:bg-transparent pr:p-0 pr:text-[color:var(--pr-color-text-muted)] pr:after:absolute pr:after:-inset-y-1.5 pr:after:start-0 pr:after:-end-[var(--pr-space-2)] pr:disabled:cursor-not-allowed"
            aria-hidden="true"
            @mousedown.prevent
            @click.capture="selectLabel"
          >
            <ChevronDown class="pr-combobox__icon pr:shrink-0" :size="16" aria-hidden="true" />
          </ComboboxTrigger>
        </ComboboxAnchor>
        <ComboboxPortal>
          <!-- collision-padding: keeps 8 px between the popup and the edges of a phone screen instead of touching them; the available-width/height variables of reka-ui cap it to the room left. -->
          <ComboboxContent
            class="pr-combobox__content pr:z-[var(--pr-z-floating)] pr:max-h-[min(20rem,var(--reka-combobox-content-available-height))] pr:w-[var(--reka-combobox-trigger-width)] pr:overflow-hidden pr:rounded-[var(--pr-radius-lg)] pr:border pr:border-[var(--pr-color-border)] pr:bg-[var(--pr-color-surface)] pr:text-[color:var(--pr-color-text)] pr:shadow-[var(--pr-shadow-md)] pr:data-[state=open]:animate-[pr-floating-in_var(--pr-duration-fast)_var(--pr-ease-standard)] pr:data-[state=closed]:animate-[pr-floating-out_var(--pr-duration-fast)_var(--pr-ease-standard)] pr:data-[side=top]:origin-bottom pr:data-[side=bottom]:origin-top"
            position="popper"
            :side-offset="8"
            :collision-padding="8"
            :aria-labelledby="label ? labelId : undefined"
            :aria-label="label ? undefined : (controlAttrs()['aria-label'] as string | undefined) ?? fieldPlaceholder"
          >
            <ComboboxViewport class="pr-combobox__viewport pr:p-[var(--pr-space-2)]">
              <!-- Server-side search says where it stands: type more, searching, no result, failure.
                 A plain div in the listbox; screen readers hear it from the status region below. -->
              <div v-if="isRemote && remoteMessage" class="pr-combobox__status pr:py-[var(--pr-space-4)] pr:text-center pr:text-[length:var(--pr-font-size-sm)] pr:text-[color:var(--pr-color-text-muted)]">
                {{ remoteMessage }}
              </div>
              <ComboboxEmpty v-if="!isRemote" class="pr-combobox__empty pr:py-[var(--pr-space-4)] pr:text-center pr:text-[length:var(--pr-font-size-sm)] pr:text-[color:var(--pr-color-text-muted)]">
                {{ messages.common.noResults }}
              </ComboboxEmpty>
              <ComboboxSection v-for="section in sections" :key="section.key" :group="section.group">
                <ComboboxItem
                  v-for="option in section.options"
                  :key="option.value"
                  class="pr-combobox__item pr:relative pr:flex pr:min-h-9 pr:pointer-coarse:min-h-11 pr:cursor-pointer pr:items-center pr:rounded-[var(--pr-radius-md)] pr:py-[var(--pr-space-2)] pr:pr-[var(--pr-space-8)] pr:pl-[var(--pr-space-3)] pr:text-[length:var(--pr-font-size-sm)] pr:font-semibold pr:leading-[var(--pr-line-height-tight)] pr:data-[highlighted]:bg-[var(--pr-color-surface-subtle)] pr:data-[highlighted]:outline-solid pr:data-[highlighted]:outline-2 pr:data-[highlighted]:-outline-offset-2 pr:data-[highlighted]:outline-[var(--pr-color-focus)] pr:data-[disabled]:cursor-not-allowed pr:data-[disabled]:opacity-50"
                  :value="option.value"
                  :disabled="option.disabled"
                >
                  {{ option.label }}
                  <ComboboxItemIndicator class="pr-combobox__item-indicator pr:absolute pr:right-[var(--pr-space-3)] pr:inline-flex pr:text-[color:var(--pr-color-primary)]">
                    <Check :size="14" aria-hidden="true" />
                  </ComboboxItemIndicator>
                </ComboboxItem>
              </ComboboxSection>
              <!-- Announced on opening: a plain div here, as the status above. -->
              <div v-if="isCut" class="pr-combobox__more pr:p-[var(--pr-space-3)] pr:text-center pr:text-[length:var(--pr-font-size-sm)] pr:text-[color:var(--pr-color-text-muted)]">
                {{ messages.combobox.more(MAX_SHOWN) }}
              </div>
            </ComboboxViewport>
          </ComboboxContent>
        </ComboboxPortal>
      </ComboboxRoot>
      <slot name="append" />
    </div>
    <p v-if="isRemote" class="pr:sr-only" role="status">{{ remoteStatus }}</p>
    <p class="pr:sr-only" role="status">{{ liveMessage }}</p>
    <!-- ComboboxInput only ever carries the search text, not the selected
         value(s), so native form submission goes through these hidden inputs. -->
    <template v-if="name">
      <input v-if="!multiple" type="hidden" :name="name" :value="typeof currentValue === 'string' ? currentValue : ''">
      <input v-for="value in Array.isArray(currentValue) ? currentValue : []" v-else :key="value" type="hidden" :name="name" :value="value">
    </template>
    <p v-if="hint" :id="hintId" class="pr-field-message pr:m-0 pr:text-[length:var(--pr-font-size-sm)] pr:leading-[var(--pr-line-height-normal)] pr:text-[color:var(--pr-color-text-muted)]">{{ hint }}</p>
    <p v-if="errorText" :id="errorId" class="pr-field-message pr-field-message--error pr:m-0 pr:text-[length:var(--pr-font-size-sm)] pr:leading-[var(--pr-line-height-normal)] pr:text-[color:var(--pr-color-danger)]">{{ errorText }}</p>
  </div>
</template>
