import { getCurrentScope, hasInjectionContext, onScopeDispose, toValue, type MaybeRefOrGetter } from 'vue'
import { usePrMessages } from '../i18n/context'
import { prMessagesFr } from '../i18n/messages'
import { PR_BEFORE_NAVIGATE, PR_NAVIGATED, PR_SUBMIT_FAILED, type PrBeforeNavigateDetail } from '../utils/navigationEvents'

export interface PrUnsavedGuardOptions {
  /** Question asked before a page change without reload. When the tab closes, the browser asks its own. */
  message?: string
}

export interface PrUnsavedGuardReturn {
  /**
   * Lets the page go without a question, for the form being saved (`@submit="allowLeaving"`). The guard
   * is back as soon as something is typed again, or when the submission fails.
   */
  allowLeaving: () => void
}

/** Page changes the person already agreed to: two guards on a page ask one question. */
const agreed = new WeakSet<Event>()

/**
 * Asks before leaving a page with unsaved changes, while `isDirty` is true: a link, a GET form, Back
 * and Forward with the navigation without reload (`prisme:before-navigate`), and a closed or reloaded
 * tab (`beforeunload`). Removed on its own with the component.
 */
export function usePrUnsavedGuard(isDirty: MaybeRefOrGetter<boolean>, options: PrUnsavedGuardOptions = {}): PrUnsavedGuardReturn {
  const messages = hasInjectionContext() ? usePrMessages() : prMessagesFr
  const listeners = new AbortController()
  // Two permissions: the form being saved keeps its own until the answer, however long it takes. The
  // other one, given to a page change or to a link, is over with the next thing done on the page.
  let isSaving = false
  let hasAgreed = false

  const allowLeaving = (): void => { isSaving = true }
  const endAgreement = (): void => { hasAgreed = false }
  const rearm = (): void => {
    isSaving = false
    hasAgreed = false
  }
  const mustAsk = (): boolean => !isSaving && !hasAgreed && toValue(isDirty)

  if (typeof window === 'undefined') return { allowLeaving }

  document.addEventListener(PR_BEFORE_NAVIGATE, (event: CustomEvent<PrBeforeNavigateDetail>) => {
    if (event.defaultPrevented || !mustAsk()) return

    if (!agreed.has(event) && !window.confirm(options.message ?? messages.navigation.unsaved)) {
      event.preventDefault()
      return
    }
    agreed.add(event)
    // The page may still be loaded the browser's way: `beforeunload` must not ask again.
    hasAgreed = true
  }, { signal: listeners.signal })

  window.addEventListener('beforeunload', (event) => {
    if (mustAsk()) event.preventDefault()
  }, { signal: listeners.signal })

  // An e-mail address or a phone number opens another app: the page stays, though browsers fire `beforeunload`.
  document.addEventListener('click', (event) => {
    const link = (event.target as Element | null)?.closest?.<HTMLAnchorElement>('a[href]')
    if (!link || !['mailto:', 'tel:', 'sms:'].includes(link.protocol)) return
    hasAgreed = true
    setTimeout(endAgreement, 1000)
  }, { signal: listeners.signal, capture: true })

  const passive = { signal: listeners.signal, capture: true, passive: true }
  for (const name of ['input', PR_NAVIGATED, PR_SUBMIT_FAILED]) document.addEventListener(name, rearm, passive)
  // Still on the page and doing something else: the agreement was for the previous attempt only. A tap
  // or a scroll while the form is being sent says nothing about it.
  for (const name of ['keydown', 'pointerdown']) document.addEventListener(name, endAgreement, passive)

  if (getCurrentScope()) onScopeDispose(() => listeners.abort())

  return { allowLeaving }
}
