import { computed, onUpdated, ref, watch, type Ref } from 'vue'

const FOCUSABLE = 'a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex="0"]'

/**
 * A table wider than its frame, on a phone: `data-scroll-more` says on which sides something is
 * hidden, and table.css fades those edges. A small measure rather than a CSS background on the
 * frame, which the opaque header band would cover.
 *
 * Bind `scrollAttrs` on the frame. The frame also becomes a named, focusable region when it scrolls
 * and holds nothing to focus: Safari would not let the keyboard scroll it. Otherwise its links and
 * buttons already bring the hidden columns into view, without one more Tab stop.
 */
export function useScrollHint(scroller: Ref<HTMLElement | null>, name: () => string | undefined) {
  const hidden = ref<'left' | 'right' | 'both'>()
  const needsFocus = ref(false)

  function measure() {
    const frame = scroller.value
    const table = frame?.querySelector('table')
    if (!frame || !table) return
    const frameBox = frame.getBoundingClientRect()
    const tableBox = table.getBoundingClientRect()
    // Compared on screen, not from scrollLeft, which is negative in a right-to-left page. 2 px: the
    // border of the frame and the rounding of a zoomed page.
    const left = tableBox.left < frameBox.left - 2
    const right = tableBox.right > frameBox.right + 2
    hidden.value = left && right ? 'both' : left ? 'left' : right ? 'right' : undefined
    needsFocus.value = hidden.value !== undefined && !table.querySelector(FOCUSABLE)
  }

  // Not onMounted: the frame of PrTable appears later when `stacked` is turned off.
  watch(scroller, (frame, _previous, onCleanup) => {
    if (!frame) return
    measure()
    frame.addEventListener('scroll', measure, { passive: true })
    const observer = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(measure)
    observer?.observe(frame)
    const table = frame.querySelector('table')
    if (table) observer?.observe(table)
    onCleanup(() => {
      frame.removeEventListener('scroll', measure)
      observer?.disconnect()
    })
  }, { flush: 'post' })
  // A row with a button added to a table that had none.
  onUpdated(measure)

  const scrollAttrs = computed(() => ({
    'data-scroll-more': hidden.value,
    ...(needsFocus.value ? { tabindex: 0, role: name() ? 'region' : undefined, 'aria-label': name() } : {}),
  }))

  return { scrollAttrs }
}
