import { computed, onBeforeUnmount, watch, type ComputedRef } from 'vue'

/**
 * A text being written in a small form, not saved yet. `pending` gives the whole value as it would
 * be once saved, or `null` when there is nothing to save. The app is told as it is typed: told when
 * its form is sent would be too late, a hidden field only follows at Vue's next render.
 */
export function usePendingDraft<T>(
  pending: () => T | null,
  options: { notify: (value: T | null) => void, keep: () => boolean, save: (value: T) => void },
): ComputedRef<T | null> {
  const value = computed(pending)

  // Compared by content: an app that binds a new array at each render would otherwise be told
  // again each time, and render again, without end.
  let told = 'null'
  function tell(next: T | null) {
    const key = JSON.stringify(next)
    if (key === told) return
    told = key
    options.notify(next)
  }
  watch(value, next => tell(next as T | null))

  onBeforeUnmount(() => {
    const last = value.value
    if (last !== null && options.keep()) options.save(last)
    tell(null)
  })

  return value
}
