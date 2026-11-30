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
