import { rootOf } from '../../rootNode'

/**
 * What a person fills in. Never a plain button: Enter would press « Supprimer » as soon as the dialog opens.
 * The groups stand for their items, which are out of the tab order until reka-ui gives the focus of the
 * group to the checked one, or else the first. A file area only opens the file picker.
 */
const FIELD = [
  'input:not([type="hidden"], [type="submit"], [type="button"], [type="reset"], [type="image"])',
  'textarea',
  'select',
  '[contenteditable="true"]',
  '[role="combobox"]',
  '[role="checkbox"]',
  '[role="radio"]',
  '[role="switch"]',
  '[role="slider"]',
  '[role="radiogroup"]',
  '.pr-toggle-group',
  '.pr-file-upload__dropzone',
].join(',')

function canTakeFocus(field: HTMLElement): boolean {
  // tabIndex: the native input hidden behind a checkbox or a file area is out of the tab order.
  return field.tabIndex >= 0 && !field.matches(':disabled, [aria-disabled="true"]') && field.checkVisibility?.() !== false
}

/** The field to give the focus to, if any. `chosen`: the app marked it `autofocus`. */
function fieldToFocus(dialog: HTMLElement): { field: HTMLElement, chosen: boolean } | undefined {
  const fields = Array.from(dialog.querySelectorAll<HTMLElement>(FIELD)).filter(canTakeFocus)
  // closest: PrRadioGroup and others put the attribute on the element around the field.
  const marked = fields.find(element => element.closest('[autofocus]'))
  if (marked) return { field: marked, chosen: true }
  const field = fields[0]
  if (!field) return undefined
  // Under a long text to read first: someone would type in a field they do not see. A field marked
  // `autofocus` is a choice of the app: it is scrolled into view instead.
  const body = field.closest('.pr-dialog__body')
  const bottom = Math.min(dialog.getBoundingClientRect().bottom, body?.getBoundingClientRect().bottom ?? Infinity)

  return field.getBoundingClientRect().top > bottom ? undefined : { field, chosen: false }
}

/** Gives the focus to the right field. False when the dialog has none to offer. */
function focusFirstField(dialog: HTMLElement): boolean {
  const target = fieldToFocus(dialog)
  if (!target) return false
  // On a touch screen, a focused field opens the keyboard, which would cover the text just opened.
  const isTouch = window.matchMedia?.('(pointer: coarse)').matches
  if (isTouch) dialog.focus({ preventScroll: true })
  else target.field.focus({ preventScroll: !target.chosen })

  return true
}

/** How long the fields of a dialog may take to come. Later, moving the focus would surprise. */
const LATE_FIELDS = 1000

/**
 * In a Blade page the components are loaded on demand: the first time a dialog opens, its fields come
 * just after it, and the focus stayed on the cross. It follows them until the person does something.
 */
function followLateFields(dialog: HTMLElement): void {
  const focused = () => rootOf(dialog).activeElement
  let expected: Element | null = null
  // reka-ui focuses the cross right after the event, before any microtask.
  queueMicrotask(() => { expected = focused() })

  const observer = new MutationObserver(() => {
    if (focused() !== expected) return stop()
    const target = fieldToFocus(dialog)
    // Same field as before, or an item of the same group: nothing to move.
    if (!target || target.field === expected || (expected && target.field.contains(expected))) return
    focusFirstField(dialog)
    expected = focused()
  })
  const timer = setTimeout(stop, LATE_FIELDS)
  function stop() {
    clearTimeout(timer)
    observer.disconnect()
    dialog.removeEventListener('keydown', stop, true)
    dialog.removeEventListener('pointerdown', stop, true)
  }
  dialog.addEventListener('keydown', stop, true)
  dialog.addEventListener('pointerdown', stop, true)
  observer.observe(dialog, { childList: true, subtree: true })
}

/**
 * `open-auto-focus` of a dialog: the field marked `autofocus`, or else the first one, instead of the
 * cross (typing did nothing, and Enter closed the dialog). A dialog without a field keeps
 * reka-ui's choice, the cross.
 */
export function focusField(event: Event): void {
  const dialog = event.target
  // The app chose by itself.
  if (event.defaultPrevented || !(dialog instanceof HTMLElement)) return

  if (focusFirstField(dialog)) event.preventDefault()
  followLateFields(dialog)
}
