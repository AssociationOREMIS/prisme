/**
 * Events of the navigation without reload (`navigation: 'swap'` of `registerPrisme`), on `document`.
 * In their own file: `usePrUnsavedGuard` listens to them without bringing in the navigation and Vue's compiler.
 */

/** Before the page changes, nothing touched yet. `preventDefault()` keeps the page, its address included. */
export const PR_BEFORE_NAVIGATE = 'prisme:before-navigate'
/** The new page is shown. */
export const PR_NAVIGATED = 'prisme:navigated'
/** A form was sent (or could not be) and the page stays: what was typed is not known to be saved. */
export const PR_SUBMIT_FAILED = 'prisme:submit-failed'

export interface PrBeforeNavigateDetail {
  url: string
  /** `link`: a link followed. `form`: a GET form (search, filters). `history`: Back or Forward. */
  type: 'link' | 'form' | 'history'
}

export interface PrNavigatedDetail {
  url: string
}

export interface PrSubmitFailedDetail {
  form: HTMLFormElement
  /** HTTP status of the answer, `null` when none came. 419 too when the form led to the sign-in page: the session has ended. */
  status: number | null
  /** The server took the form and redirected: the status is the one of the page after it, the form was probably saved. */
  redirected: boolean
}

declare global {
  interface DocumentEventMap {
    'prisme:before-navigate': CustomEvent<PrBeforeNavigateDetail>
    'prisme:navigated': CustomEvent<PrNavigatedDetail>
    'prisme:submit-failed': CustomEvent<PrSubmitFailedDetail>
  }
}
