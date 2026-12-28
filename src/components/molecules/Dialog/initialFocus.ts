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

/**
 * `open-auto-focus` of a dialog: the field marked `autofocus`, or else the first one, instead of the
 * cross (typing did nothing, and Enter closed the dialog). A dialog without a field keeps
 * reka-ui's choice, the cross.
 */
export function focusField(event: Event): void {
  const dialog = event.target
  // The app chose by itself.
  if (event.defaultPrevented || !(dialog instanceof HTMLElement)) return

  const fields = Array.from(dialog.querySelectorAll<HTMLElement>(FIELD)).filter(canTakeFocus)
  // closest: PrRadioGroup and others put the attribute on the element around the field.
  const chosen = fields.find(element => element.closest('[autofocus]'))
  const field = chosen ?? fields[0]
  if (!field) return
  // Under a long text to read first: someone would type in a field they do not see. A field marked
  // `autofocus` is a choice of the app: it is scrolled into view instead.
  const body = field.closest('.pr-dialog__body')
  const bottom = Math.min(dialog.getBoundingClientRect().bottom, body?.getBoundingClientRect().bottom ?? Infinity)
  if (!chosen && field.getBoundingClientRect().top > bottom) return

  event.preventDefault()
  // On a touch screen, a focused field opens the keyboard, which would cover the text just opened.
  const isTouch = window.matchMedia?.('(pointer: coarse)').matches
  if (isTouch) dialog.focus({ preventScroll: true })
  else field.focus({ preventScroll: !chosen })
}
