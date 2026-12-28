import { inject, provide, type InjectionKey } from 'vue'

type FieldListeners = Record<string, (event: Event) => void>

const popoverListenersKey: InjectionKey<FieldListeners> = Symbol('pr-dialog-field-listeners')

/**
 * Fields that change without a native event to listen to: outside a <form>, reka-ui's controls
 * (checkbox, select...) only tell their Vue parent; the others are changed by a button.
 */
const FIELD = [
  '.pr-rich-text-editor',
  '.pr-select',
  '.pr-combobox',
  '.pr-tag-input',
  '.pr-number-input',
  '.pr-slider',
  '.pr-toggle',
  '.pr-toggle-group',
  '.pr-color-picker',
  '.pr-file-upload',
  '.pr-editable-table',
  '[role="radiogroup"]',
  '[role="checkbox"]',
  '[role="switch"]',
  '[role="slider"]',
].join(',')

/** What shows the value of such a field. */
const VALUE = [
  'input:not([type="file"])',
  'textarea',
  'select',
  '[aria-checked]',
  '[aria-pressed]',
  '[aria-valuenow]',
  '.pr-select__value',
  '.pr-combobox__tag',
  '.pr-tag-input__tag',
].join(',')

// Its buttons follow the cursor (« Bold » is pressed on a bold word): only its text counts.
const EDITOR_VALUE = '[contenteditable="true"], input[type="hidden"]'

/** Typing there searches or plays, it fills nothing in (a value picked in a combobox is compared instead). */
const NOT_A_FIELD = '.pr-combobox, .pr-command, .pr-media-player'

function valueOf(field: Element): string {
  const values = Array.from(field.querySelectorAll(field.matches('.pr-rich-text-editor') ? EDITOR_VALUE : VALUE))
  // A file shows its upload progress too: only their number counts.
  const files = field.querySelectorAll('.pr-file-upload__item').length

  return JSON.stringify([files, ...[field, ...values].map((element) => {
    if (element instanceof HTMLInputElement && (element.type === 'checkbox' || element.type === 'radio')) return element.checked
    if (element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement || element instanceof HTMLSelectElement) return element.value
    const state = element.getAttribute('aria-checked') ?? element.getAttribute('aria-pressed') ?? element.getAttribute('aria-valuenow')
    return state ?? (element === field ? null : element.textContent)
  })])
}

/** Something left to fill in. */
const ANY_FIELD = `input:not([type="hidden"]), textarea, select, [contenteditable="true"], ${FIELD}`

/**
 * Tells whether the person changed a field of a dialog since it opened. A value set by the app
 * (a form filled by a request) does not count: a field is compared with what it held when the
 * person first touched it.
 */
export function useEditedFields() {
  const edited = new Set<Element>()
  const touched = new Map<Element, string>()
  let submitted: { form: Element, dialog: Element, fields: Set<Element> } | undefined

  // In the capture phase: before the field reacts, and whatever the app stops from bubbling.
  function onTouch(event: Event) {
    const { target, type } = event
    if (!(target instanceof Element)) return
    // Drawing and dropping a file fire neither `input` nor `change`.
    if (type === 'pointerdown' && target.matches('.pr-signature-pad__canvas')) edited.add(target)
    if (type === 'drop' && target.closest('.pr-file-upload')) edited.add(target)
    // At once: a popover often closes on the choice, and the picker goes before it shows the new color.
    if (type === 'click' && target.closest('.pr-color-picker [aria-pressed="false"]')) edited.add(target)
    const field = target.closest(FIELD)
    if (field && !touched.has(field)) touched.set(field, valueOf(field))
  }

  function onEdit(event: Event) {
    if (!(event.target instanceof Element) || event.target.closest(NOT_A_FIELD)) return
    // The hidden input of reka-ui's controls: it fires these events for a value set by the app too.
    const hidden = event.target.matches('[aria-hidden="true"]:not([type="file"]), [data-hidden]')
    if (!hidden) edited.add(event.target)
  }

  function editedFields(): Element[] {
    return [...edited, ...Array.from(touched).filter(([field, value]) => valueOf(field) !== value).map(([field]) => field)]
  }

  // What a form sends: its own fields, and those of an earlier step or of a popover, no longer in the dialog.
  function onSubmit(event: Event) {
    const { target: form, currentTarget: dialog } = event
    if (!(form instanceof Element) || !(dialog instanceof Element)) return
    submitted = { form, dialog, fields: new Set(editedFields().filter(field => form.contains(field) || !dialog.contains(field))) }
  }

  // A form replaced by « Copie envoyée » has nothing left to lose. One that is still there may have been
  // refused, and one replaced by other fields may be a step of a longer one: both still count.
  function isSent(field: Element): boolean {
    return !!submitted && submitted.fields.has(field) && !submitted.form.isConnected && !submitted.dialog.querySelector(ANY_FIELD)
  }

  const fieldListeners = {
    onPointerdownCapture: onTouch,
    onClickCapture: onTouch,
    onKeydownCapture: onTouch,
    onDropCapture: onTouch,
    onInputCapture: onEdit,
    onChangeCapture: onEdit,
  }

  // A popover is rendered out of the dialog, which never sees its events. Without `submit`: a small
  // form in a popover hands its values to the dialog, where they can still be lost.
  provide(popoverListenersKey, fieldListeners)

  return {
    listeners: { ...fieldListeners, onSubmitCapture: onSubmit },
    isEdited: () => editedFields().some(field => !isSent(field)),
    reset: () => {
      edited.clear()
      touched.clear()
      submitted = undefined
    },
  }
}

/** For a popover: the listeners of the dialog it is opened from, if any. */
export function useDialogFieldListeners(): FieldListeners | undefined {
  return inject(popoverListenersKey, undefined)
}
