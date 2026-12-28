/**
 * The toast viewports of the page, in the order they appeared. A page message (`<pr-toast>` in a Blade
 * layout) and the toasts of `usePrToast` are in separate viewports, in the same corner: each one is
 * shifted past those that came after it, the latest nearest the edge, as within one viewport.
 */
const viewports: HTMLElement[] = []
let observer: ResizeObserver | undefined
let removals: MutationObserver | undefined

/** Buttons a toast must never cover: the chat's, and above all the way out of the page. */
const KEEP_CLEAR = '.pr-fab__button, .pr-quick-exit__button'

/** Extents measured from the edge the toasts start from: `near` its closest side, `far` the other. */
interface Extent { near: number, far: number }

function extentsToClear(viewport: HTMLElement, atTop: boolean): Extent[] {
  const area = viewport.getBoundingClientRect()
  return Array.from((viewport.getRootNode() as ParentNode).querySelectorAll(KEEP_CLEAR))
    .map(button => button.getBoundingClientRect())
    .filter(box => box.width > 0 && box.right > area.left && box.left < area.right)
    .map(box => atTop ? { near: box.top, far: box.bottom } : { near: window.innerHeight - box.bottom, far: window.innerHeight - box.top })
    .sort((a, b) => a.near - b.near)
}

function place(): void {
  const shown = viewports.filter(viewport => viewport.childElementCount > 0).reverse()
  for (const atTop of [true, false]) {
    // The CSS decides the edge (at the top on a phone, whatever the position): read, not guessed.
    const group = shown.filter(viewport => (getComputedStyle(viewport).flexDirection === 'column-reverse') === atTop)
    if (!group.length) continue

    // Two neighbours share one padding: without it, there would be twice the space between them.
    const heights = group.map(viewport => viewport.offsetHeight - (Number.parseFloat(getComputedStyle(viewport).paddingTop) || 0))
    const total = heights.reduce((sum, height) => sum + height, 0)
    const style = getComputedStyle(group[0])
    const offset = Number.parseFloat(atTop ? style.top : style.bottom) || 0
    let start = offset
    for (const { near, far } of extentsToClear(group[0], atTop)) {
      if (near < start + total && far > start) start = far
    }

    let shift = start - offset
    group.forEach((viewport, index) => {
      viewport.style.marginTop = atTop && shift ? `${shift}px` : ''
      viewport.style.marginBottom = !atTop && shift ? `${shift}px` : ''
      shift += heights[index]
    })
  }
}

// An open dialog brings back the focus that leaves it (reka-ui's FocusScope, listening on the document):
// F8, which leads to the toasts, did nothing. The toasts lie above the dialog and their buttons can be
// clicked, so the keyboard may go there too. Leaving them, the focus returns to the dialog.
const isInToasts = (target: EventTarget | null) => target instanceof Node && viewports.some(viewport => viewport.parentElement?.contains(target))
/** What had the focus before it went into the toasts. */
let origin: HTMLElement | undefined

function onFocusIn(event: FocusEvent) {
  if (isInToasts(event.target)) event.stopPropagation()
  else origin = undefined
}
function onFocusOut(event: FocusEvent) {
  if (!isInToasts(event.relatedTarget)) return
  event.stopPropagation()
  if (event.target instanceof HTMLElement && !isInToasts(event.target)) origin = event.target
}
function onMouseDown(event: MouseEvent) {
  if (!isInToasts(event.target)) {
    origin = undefined
    return
  }
  // A click on a toast leaves the focus in the open dialog: the person goes on typing there.
  const active = document.activeElement
  if (!isInToasts(active) && active?.closest('[role="dialog"], [role="alertdialog"]')) event.preventDefault()
}

/** Once the toast that had the focus is gone, the focus goes back where it came from, or typing did nothing. */
function giveFocusBack() {
  if (!origin) return
  const active = document.activeElement
  const isLost = !active || active === document.body || viewports.some(viewport => viewport === active && !viewport.childElementCount)
  if (isLost) origin.focus({ preventScroll: true })
}

/** Places a toast viewport among those of the page, until the returned function is called. */
export function placeToastViewport(viewport: HTMLElement): () => void {
  const root = document.documentElement
  if (!viewports.length) {
    root.addEventListener('focusin', onFocusIn)
    root.addEventListener('focusout', onFocusOut)
    root.addEventListener('mousedown', onMouseDown, true)
    removals = new MutationObserver(giveFocusBack)
    // Its size changes with each toast that comes or goes, and between a phone and a wide screen.
    if (typeof ResizeObserver !== 'undefined') observer = new ResizeObserver(place)
  }
  viewports.push(viewport)
  observer?.observe(viewport)
  removals?.observe(viewport, { childList: true })

  return () => {
    viewports.splice(viewports.indexOf(viewport), 1)
    giveFocusBack()
    observer?.unobserve(viewport)
    if (viewports.length) {
      place()
      return
    }
    root.removeEventListener('focusin', onFocusIn)
    root.removeEventListener('focusout', onFocusOut)
    root.removeEventListener('mousedown', onMouseDown, true)
    observer?.disconnect()
    removals?.disconnect()
    origin = undefined
  }
}
