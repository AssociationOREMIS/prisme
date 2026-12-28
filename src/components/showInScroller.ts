/** Room kept around the item, for its focus ring. */
const MARGIN = 4

/**
 * Scrolls a row of tabs or steps sideways, just enough to show `item`; nothing when it is already
 * fully visible. Not `scrollIntoView`, which may also move the page. Compared on screen rather than
 * from `scrollLeft`, which is negative in a right-to-left page.
 */
export function showInScroller(scroller: Element | null | undefined, item: Element | null | undefined) {
  if (!scroller || !item || scroller.scrollWidth <= scroller.clientWidth) return
  const box = scroller.getBoundingClientRect()
  const itemBox = item.getBoundingClientRect()
  const before = itemBox.left - MARGIN - box.left
  const after = itemBox.right + MARGIN - box.right
  // Wider than the row: its start comes first.
  if (before < 0 || itemBox.width > box.width) scroller.scrollLeft += before
  else if (after > 0) scroller.scrollLeft += after
}
