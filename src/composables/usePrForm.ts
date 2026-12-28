import { computed, hasInjectionContext, nextTick, ref, toRaw, watch, type ComputedRef, type Ref } from 'vue'
import { usePrMessages } from '../i18n/context'
import { prMessagesFr } from '../i18n/messages'

export type PrValidationRule<T = unknown> = (value: T) => string | true

export interface PrFieldConfig<T = unknown> {
  initialValue: T
  rules?: PrValidationRule<T>[]
  /** Name of the field in `errorList` (`PrErrorSummary`): « Email : Adresse email invalide ». */
  label?: string
}

export interface PrFormOptions {
  /**
   * After a refused `handleSubmit` (rules or a 422), moves the focus to the first invalid field,
   * so keyboard and screen reader users land on what to fix. Default true.
   */
  focusOnError?: boolean
  /**
   * The form to search for invalid fields (a template ref). Without it, the form holding the
   * focused element, else the whole page.
   */
  form?: Ref<HTMLElement | null | undefined>
}

/** One message of `errorList`: a field's error (with its `label`), or a general one (`field` null). */
export interface PrFormError {
  field: string | null
  label?: string
  message: string
}

// `any`, not `unknown`: each field's rules take that field's value, and a rule for a string
// (`minLength()`) is not a rule for any value. Each field is still typed from its own config.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type PrFormSchema = Record<string, PrFieldConfig<any>>

type InferValue<C> = C extends PrFieldConfig<infer T> ? T : never

export interface PrFormReturn<S extends PrFormSchema> {
  fields: { [K in keyof S]: Ref<InferValue<S[K]>> }
  errors: { [K in keyof S]: Ref<string | null> }
  /** Messages from a 422 response that didn't match any field in the schema (e.g. array-item errors like `items.0.name` with no `items.name` field declared). */
  generalErrors: Ref<string[]>
  validate: () => boolean
  validateField: (field: keyof S) => boolean
  reset: () => void
  /** Validates, then runs `fn`. Resolves to false when refused, or when a submit is already running (`fn` is not called again). */
  handleSubmit: (fn: () => Promise<void> | void) => Promise<boolean>
  isValid: ComputedRef<boolean>
  isDirty: ComputedRef<boolean>
  /** True while `handleSubmit`'s callback is running — validation failures never set it, since the callback itself never runs. */
  isSubmitting: Ref<boolean>
  /** Every current message, fields in schema order then `generalErrors`: what `PrErrorSummary` lists. */
  errorList: ComputedRef<PrFormError[]>
  /** Moves the focus to the first invalid field (after the DOM shows the errors). `handleSubmit` does it itself. */
  focusFirstError: () => Promise<void>
}

const FOCUSABLE = 'input:not([type="hidden"]):not([disabled]), select:not([disabled]), textarea:not([disabled]), button:not([disabled]), [contenteditable="true"], [tabindex]'

/** The element to focus for an invalid field: itself, or for a group (radios, toggles) its focusable item. */
export function focusTarget(invalid: HTMLElement): HTMLElement | null {
  // The native twin of a select, a checkbox... only serves the form: nothing would show the focus.
  const isVisible = (element: HTMLElement) => element.getAttribute('aria-hidden') !== 'true'
  if (invalid.matches(FOCUSABLE) && isVisible(invalid)) return invalid
  const candidates = [...invalid.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(isVisible)
  // A roving group keeps one item in the tab order (tabindex 0): the selected one.
  return candidates.find(element => element.tabIndex >= 0) ?? candidates[0] ?? null
}

/** Deep-clones a field value so mutating a form field never mutates the schema's initial value (or a previous snapshot of it). */
function cloneFieldValue<T>(value: T): T {
  // A value taken from a parent's `ref` is a reactive proxy, at any depth: `structuredClone` refuses them.
  const raw = toRaw(value)
  if (raw === null || typeof raw !== 'object') return raw
  if (Array.isArray(raw)) return raw.map(cloneFieldValue) as T
  if (Object.getPrototypeOf(raw) === Object.prototype) {
    return Object.fromEntries(Object.entries(raw).map(([key, item]) => [key, cloneFieldValue(item)])) as T
  }
  return structuredClone(raw)
}

function isFieldValueEqual(a: unknown, b: unknown): boolean {
  if (a === b) return true
  if (a instanceof Date || b instanceof Date) {
    return a instanceof Date && b instanceof Date && a.getTime() === b.getTime()
  }
  if (Array.isArray(a) || Array.isArray(b)) {
    return Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((item, index) => isFieldValueEqual(item, b[index]))
  }
  if (typeof a === 'object' && a !== null && typeof b === 'object' && b !== null) {
    const aKeys = Object.keys(a)
    const bKeys = Object.keys(b)
    return aKeys.length === bKeys.length && aKeys.every((key) => isFieldValueEqual((a as Record<string, unknown>)[key], (b as Record<string, unknown>)[key]))
  }
  return false
}

export function usePrForm<S extends PrFormSchema>(schema: S, options: PrFormOptions = {}): PrFormReturn<S> {
  type Keys = keyof S

  const fields = {} as { [K in Keys]: Ref<InferValue<S[K]>> }
  const errors = {} as { [K in Keys]: Ref<string | null> }
  const initialValues = {} as { [K in Keys]: InferValue<S[K]> }
  const generalErrors = ref<string[]>([])
  const isSubmitting = ref(false)

  for (const key in schema) {
    const initialValue = cloneFieldValue(schema[key].initialValue) as InferValue<S[typeof key]>
    initialValues[key as Keys] = initialValue
    fields[key as Keys] = ref(cloneFieldValue(initialValue)) as Ref<InferValue<S[typeof key]>>
    errors[key as Keys] = ref(null)
  }

  function validateField(key: Keys): boolean {
    const config = schema[key as string]
    const value = fields[key].value
    if (!config.rules?.length) {
      errors[key].value = null
      return true
    }
    for (const rule of config.rules) {
      const result = (rule as PrValidationRule)(value)
      if (result !== true) {
        errors[key].value = result
        return false
      }
    }
    errors[key].value = null
    return true
  }

  // An error leaves as soon as its field is right, without waiting for the next submit. A field without
  // error is never checked while it is being filled. `sync`: a value changed just before the errors of
  // a 422 are set must not clear them afterwards.
  for (const key in schema) {
    watch(fields[key], () => {
      if (errors[key].value !== null) validateField(key)
    }, { deep: true, flush: 'sync' })
  }

  function validate(): boolean {
    let valid = true
    for (const key in schema) {
      if (!validateField(key as Keys)) valid = false
    }
    return valid
  }

  function reset(): void {
    for (const key in schema) {
      fields[key as Keys].value = cloneFieldValue(initialValues[key as Keys])
      errors[key as Keys].value = null
    }
    generalErrors.value = []
  }

  async function focusFirstError(): Promise<void> {
    if (typeof document === 'undefined') return
    await nextTick()
    const root = options.form?.value ?? document.activeElement?.closest('form') ?? document
    const invalid = root.querySelector<HTMLElement>('[aria-invalid="true"]')
    if (invalid) focusTarget(invalid)?.focus()
  }

  async function handleSubmit(fn: () => Promise<void> | void): Promise<boolean> {
    // A double click, or Enter pressed twice: the record would be created twice.
    if (isSubmitting.value) return false
    generalErrors.value = []
    if (!validate()) {
      if (options.focusOnError !== false) await focusFirstError()
      return false
    }
    isSubmitting.value = true
    try {
      await fn()
      return true
    }
    catch (err) {
      const response = (err as { response?: { status?: number, data?: { errors?: LaravelValidationErrors } } })
        ?.response
      if (response?.status === 422 && response.data?.errors) {
        generalErrors.value = fromLaravelErrors({ errors } as Pick<PrFormReturn<S>, 'errors'>, response.data.errors)
      }
      else {
        throw err
      }
    }
    finally {
      isSubmitting.value = false
    }
    // Once `isSubmitting` is false: fields disabled during the submit cannot take the focus before.
    if (options.focusOnError !== false) await focusFirstError()
    return false
  }

  const isValid = computed(() =>
    Object.values(errors).every(e => (e as Ref<string | null>).value === null),
  )

  const isDirty = computed(() =>
    Object.keys(schema).some(key => !isFieldValueEqual(fields[key as Keys].value, initialValues[key as Keys])),
  )

  const errorList = computed<PrFormError[]>(() => [
    ...Object.keys(schema).flatMap((key) => {
      const message = errors[key as Keys].value
      return message ? [{ field: key, label: schema[key].label, message }] : []
    }),
    ...generalErrors.value.map(message => ({ field: null, message })),
  ])

  return { fields, errors, generalErrors, validate, validateField, reset, handleSubmit, isValid, isDirty, isSubmitting, errorList, focusFirstError }
}

// Built-in validation rule helpers. Their default messages come from the app's messages when
// the rule is made in a component's setup, French otherwise (a rule made at module level).
function validationMessages() {
  return (hasInjectionContext() ? usePrMessages() : prMessagesFr).validation
}

export const required =
  (message = validationMessages().required): PrValidationRule<unknown> =>
  (value) => {
    if (value === null || value === undefined) return message
    if (typeof value === 'string' && value.trim() === '') return message
    if (Array.isArray(value) && value.length === 0) return message
    return true
  }

export const email =
  (message = validationMessages().email): PrValidationRule<string> =>
  (value) => {
    if (!value) return true
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) || message
  }

export const minLength =
  (min: number, message = validationMessages().minLength(min)): PrValidationRule<string> =>
  (value) => {
    if (!value) return true
    return value.length >= min || message
  }

export const maxLength =
  (max: number, message = validationMessages().maxLength(max)): PrValidationRule<string> =>
  (value) => {
    if (!value) return true
    return value.length <= max || message
  }

export const pattern =
  (regex: RegExp, message = validationMessages().pattern): PrValidationRule<string> =>
  (value) => {
    if (!value) return true
    return regex.test(value) || message
  }

// An optional number left empty: `required()` is the rule that refuses it, as for the texts above.
const isEmptyNumber = (value: unknown) => value === null || value === undefined || value === ''

export const min =
  (minVal: number, message = validationMessages().min(minVal)): PrValidationRule<number> =>
  (value) =>
    isEmptyNumber(value) || value >= minVal || message

export const max =
  (maxVal: number, message = validationMessages().max(maxVal)): PrValidationRule<number> =>
  (value) =>
    isEmptyNumber(value) || value <= maxVal || message

// Laravel 422 error integration
export type LaravelValidationErrors = Record<string, string[]>

/**
 * Applies a Laravel 422 error bag to a form's `errors` refs. Array-item keys
 * (e.g. `items.0.name`) fall back to their base field (`items.name`) when no
 * exact match exists, since a flat form schema can't declare one field per
 * row index. Messages that still don't match any field are returned instead
 * of being silently dropped, so callers can surface them (e.g. `generalErrors`).
 */
export function fromLaravelErrors<S extends PrFormSchema>(
  form: Pick<PrFormReturn<S>, 'errors'>,
  laravelErrors: LaravelValidationErrors,
): string[] {
  const errors = form.errors as Record<string, Ref<string | null>>
  const unmatched: string[] = []

  for (const field in laravelErrors) {
    const message = laravelErrors[field]?.[0]
    if (!message) continue

    const target = field in errors ? field : field.replace(/\.\d+(?=\.|$)/g, '')

    if (target in errors) {
      errors[target].value = message
    }
    else {
      unmatched.push(message)
    }
  }

  return unmatched
}
