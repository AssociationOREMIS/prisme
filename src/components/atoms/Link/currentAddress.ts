import { shallowRef } from 'vue'

/**
 * The address of the page shown, as a reactive value: a link marks itself current while rendering,
 * and a navigation that changes the page without rebuilding the link (the swap navigation of a Blade
 * app, where the navbar is only patched) calls `refreshCurrentAddress()` so the link renders again.
 */
const currentAddress = shallowRef(typeof window === 'undefined' ? '' : window.location.href)

/** Tells the links that the address changed without a page load. */
export function refreshCurrentAddress(): void {
  if (typeof window !== 'undefined') currentAddress.value = window.location.href
}

/** The path without its trailing slash, so `/adherer` and `/adherer/` are the same page. */
function normalize(path: string) {
  return path.length > 1 ? path.replace(/\/+$/, '') : path
}

/**
 * Whether `href` is the page shown: the same address, or a page under it unless `exact`. The home
 * page is only current on itself, never on every page under it.
 */
export function isCurrentAddress(href: string | undefined, exact = false): boolean {
  if (!href || typeof window === 'undefined') return false
  // Read for its reactivity only: the address itself comes from window.location, always up to date.
  void currentAddress.value
  let url: URL
  try {
    url = new URL(href, window.location.href)
  } catch {
    return false
  }
  if (url.origin !== window.location.origin) return false
  const path = normalize(url.pathname)
  const here = normalize(window.location.pathname)
  return here === path || (!exact && path !== '/' && here.startsWith(`${path}/`))
}
