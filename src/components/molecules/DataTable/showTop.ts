/**
 * Scrolls up to the top of `element` when it is out of sight above; nothing when it already shows.
 * Not `scrollIntoView`, which also moves the page around a panel whose content alone has to scroll.
 */
export function showTop(element: HTMLElement) {
  const page = document.scrollingElement ?? document.documentElement
  for (let parent = element.parentElement; parent && parent !== page && parent !== document.body; parent = parent.parentElement) {
    if (parent.scrollTop > 0 && /auto|scroll/.test(getComputedStyle(parent).overflowY)) {
      scrollUp(parent, element, parent.getBoundingClientRect().top + parent.clientTop)
    }
  }
  scrollUp(page, element, 0)
}

function scrollUp(scroller: Element, element: HTMLElement, visibleTop: number) {
  // The scroll padding is the height of a sticky navbar (layout.css).
  const padding = parseFloat(getComputedStyle(scroller).scrollPaddingTop) || 0
  const hidden = visibleTop + padding - element.getBoundingClientRect().top
  // `instant`: with a smooth scroll, the next scroller would be measured before this one has moved.
  if (hidden > 0) scroller.scrollBy({ top: -hidden, behavior: 'instant' })
}
