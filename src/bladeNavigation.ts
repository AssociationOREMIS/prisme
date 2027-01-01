import { compile, nextTick, shallowRef, type App, type RenderFunction, type VNode } from 'vue'
import { closeNotice, readCloudflareBlock, readServerMessage, showNotice, type NoticeOptions } from './bladeNotice'
import { refreshCurrentAddress } from './components/atoms/Link/currentAddress'
import { focusTarget } from './composables/usePrForm'
import { prMessagesFr, type PrMessages } from './i18n/messages'
import { PR_BEFORE_NAVIGATE, PR_NAVIGATED, PR_SUBMIT_FAILED, type PrBeforeNavigateDetail } from './utils/navigationEvents'

/**
 * Navigation without page reloads for Vue apps mounted over Blade pages (`navigation: 'swap'` of
 * `registerPrisme`). The server still answers every link and every form with a full HTML page: a click
 * or a submission fetches it, and the app's root template is replaced by the new page's `#app`. Vue patches the difference, so
 * the navbar and sidebar keep their DOM and state (only their props change, the active item for
 * instance) while the content (`.pr-shell-grid__content`, else the page's `<main>`), keyed per page, is
 * rebuilt from scratch. A layout with neither has its first element rebuilt. The links that mark the
 * current page (`PrLink`, `PrNavigationMenu`, `PrSidebarItem`) follow the new address.
 *
 * Anything a swap could not reproduce falls back to a normal page load: another layout or other
 * scripts and stylesheets (a page with its own `@push('scripts')`), a non-HTML answer (a download),
 * a network error, a redirect to another site (an expired session sent to the SSO).
 *
 * A form is sent the way the browser would send it (same fields, same button, same CSRF token), and
 * the page the server redirects to is shown: the next page after a success, the same page with its
 * errors and old values after a failed validation. A form is not sent again when its answer cannot be
 * swapped: the page it led to is loaded by its address, a file is saved. After an error (or offline) the
 * page stays with the form as it was filled in, and a message says what happened (bladeNotice.ts).
 * It stays too when it led to a sign-in page, the session having ended. Only an answer the browser refuses
 * to read (a redirect to another site), while the page of the form still opens, leaves the form to it.
 */

/** The part of the layout that changes from one page to the next. */
const CONTENT = '.pr-shell-grid__content'

/**
 * The content of a page: the shell grid's, else its `<main>` (a public site's header, footer and
 * admin bar around it), else the first element of the app that Vue renders (`<pr-crawlable>`, the
 * copy of a header for robots, renders nothing).
 */
function pageContent(appElement: Element): Element | null {
  return appElement.querySelector(CONTENT) ?? appElement.querySelector('main') ?? appElement.querySelector(':scope > :not(pr-crawlable)')
}

/** Marker on the elements Prisme adds, shared with blade.ts. */
export const MARKER = 'data-prisme'

/** Links never handled: opened elsewhere, downloads, opted out with `data-prisme-reload` (see `isNavigableLink` for the rest). */
const EXCLUDED_LINKS = '[download], [target]:not([target="_self"]), [data-prisme-reload] a, a[data-prisme-reload]'

/**
 * Addresses that give a file, by how their path ends. The browser asks for them alone: fetched first,
 * on hover or on click, the server would make the PDF or the ZIP twice.
 */
export const FILE_ENDINGS = [
  '/download', '/telecharger', '/export', '/pdf',
  '.pdf', '.zip', '.csv', '.xls', '.xlsx', '.ods', '.doc', '.docx', '.odt', '.ppt', '.pptx', '.odp', '.ics', '.json', '.xml',
]

function givesFile(url: URL): boolean {
  const path = url.pathname.toLowerCase().replace(/\/$/, '')
  return FILE_ENDINGS.some(ending => path.endsWith(ending))
}

/**
 * What a public page says about itself in its `<head>`, different on every page: its description,
 * canonical address, robots rule, share cards and structured data (JSON-LD). Replaced on each swap,
 * so the document keeps describing the page shown (a share button, a crawler running the page).
 */
const PAGE_METADATA = [
  'meta[name="description"]',
  'meta[name="robots"]',
  'link[rel="canonical"]',
  'link[rel="alternate"][hreflang]',
  'meta[property^="og:"]',
  'meta[property^="article:"]',
  'meta[name^="twitter:"]',
  'script[type="application/ld+json"]',
].join(', ')

/** On the button of a form being sent, styled in layout.css. */
const SUBMITTING = 'data-prisme-submitting'

/** Forms always sent the browser's way, opted out with `data-prisme-reload` (see `requestOf` for the rest). */
const EXCLUDED_FORMS = '[data-prisme-reload] form, form[data-prisme-reload]'

/**
 * On an element of the page someone lands on once signed out (« Connexion », « Vous êtes déconnecté »),
 * opt-in. Nothing else tells it apart: Laravel redirects a form sent without a session like one it took.
 */
const SIGNED_OUT = '[data-prisme-signed-out]'

/** On the message a form leads to, opt-in: brought on screen and focused. */
const FOCUS_AFTER_SUBMIT = '[data-prisme-focus]'

/** A hovered link is fetched after this delay, and the answer kept this long for the click. */
const HOVER_DELAY = 80
/** The same for a finger: long enough to see it move when it starts a scroll. */
const TOUCH_DELAY = 100
/** A finger that moves further than this (px) scrolls, it does not tap. */
const TOUCH_SLOP = 4
const PREFETCH_TTL = 15_000

/** How long a form stays busy while the browser loads the next page, in case it never leaves this one. */
const LEAVING_TIMEOUT = 30_000

interface FetchedPage {
  url: string
  title: string
  template: string
  assets: string[]
  /** The page's metadata (PAGE_METADATA), as HTML, to replace the current one. */
  metadata: string[]
  csrfToken: string | null
  /** The new page's `<html lang>`: screen readers pronounce its text in that language (RGAA 8.3). */
  lang: string | null
}

/** `id` names the entry in the scroll positions (see `readPositions`). */
type HistoryState = { prisme: true, id?: string }

/** Where the page was scrolled to, by history entry. */
type Positions = Record<string, number>

interface FormRequest {
  method: 'GET' | 'POST'
  url: string
  body: FormData
}

type Submitter = HTMLButtonElement | HTMLInputElement

/**
 * Scripts a proxy adds to every response, never the same twice: Cloudflare's bot detection writes the
 * request's id inline, and Rocket Loader its own loader. They live under Cloudflare's reserved `/cdn-cgi/`.
 */
const isInjectedByProxy = (element: Element): boolean =>
  (element.getAttribute('src') ?? element.textContent ?? '').includes('/cdn-cgi/')

/**
 * The scripts and stylesheets of a document, outside the app. A page that brings one the current
 * document lacks (its own `@push('scripts')`) cannot be swapped. The current document may have more,
 * added while it ran (Vite's dev styles, a script the app loaded): those do not prevent a swap.
 *
 * Not counted: data that runs nothing (JSON-LD, JSON), different on every page of a public site,
 * and what sits in `<noscript>`, plain text in a browser running scripts but elements in a parsed page.
 */
function assetsOf(doc: Document, app: Element | null): string[] {
  const assets: string[] = []

  for (const element of doc.querySelectorAll(`script, link[rel="stylesheet"], link[rel="modulepreload"], style`)) {
    if (element.hasAttribute(MARKER) || (app && app.contains(element)) || element.closest('noscript')) continue
    if (element.matches('script[type="speculationrules"], script[type="application/ld+json"], script[type="application/json"]') || isInjectedByProxy(element)) continue
    assets.push(element.getAttribute('src') ?? element.getAttribute('href') ?? element.textContent ?? '')
  }

  return assets
}

/** In a text being edited, a click on a link places the cursor: browsers never follow it. */
const isInEditedText = (link: Element): boolean =>
  (link.closest('[contenteditable]')?.getAttribute('contenteditable') ?? 'false') !== 'false'

function isNavigableLink(link: HTMLAnchorElement): boolean {
  if (link.matches(EXCLUDED_LINKS) || isInEditedText(link)) return false

  const url = new URL(link.href, location.href)
  if (url.origin !== location.origin || /logout/i.test(url.pathname) || givesFile(url)) return false

  // A link to an anchor of the current page is left to the browser.
  return !(url.hash && url.pathname === location.pathname && url.search === location.search)
}

/** `true` only tells of a network interface, `false` is certain. */
const isOffline = (): boolean => navigator.onLine === false

const csrfTokenOf = (doc: Document): string | null => doc.querySelector('meta[name="csrf-token"]')?.getAttribute('content') ?? null

const withoutHash = (url: string): string => url.split('#')[0]

/** The fields the browser would send, the clicked button included. */
function formDataOf(form: HTMLFormElement, submitter: Submitter | null): FormData {
  try {
    return new FormData(form, submitter)
  } catch {
    const data = new FormData(form)
    if (submitter?.name) data.append(submitter.name, submitter.value)
    return data
  }
}

/** The request a form submission makes, or null when the browser keeps it (see EXCLUDED_FORMS). */
function requestOf(form: HTMLFormElement, submitter: Submitter | null): FormRequest | null {
  if (form.matches(EXCLUDED_FORMS) || submitter?.hasAttribute('data-prisme-reload')) return null

  const attribute = (name: string, override: string): string | null => submitter?.getAttribute(override) ?? form.getAttribute(name)
  const method = (attribute('method', 'formmethod') ?? 'get').toUpperCase()
  if (method !== 'GET' && method !== 'POST') return null

  const target = attribute('target', 'formtarget')
  if ((target && target !== '_self') || attribute('enctype', 'formenctype') === 'text/plain') return null

  const url = new URL(attribute('action', 'formaction') || location.href, location.href)
  if (url.origin !== location.origin || /logout/i.test(url.pathname)) return null

  const body = formDataOf(form, submitter)
  if (method === 'GET') {
    // An export with its filters: a file, like the links above.
    if (givesFile(url)) return null
    // Like the browser: the fields replace the query of the action, files are left out.
    const fields = [...body].filter((entry): entry is [string, string] => typeof entry[1] === 'string')
    url.search = new URLSearchParams(fields).toString()
    url.hash = ''
  }

  return { method, url: url.href, body }
}

/** Saves a file a form answered with (an export), as the browser would have. */
async function saveFile(response: Response, url: URL): Promise<void> {
  const disposition = response.headers.get('content-disposition') ?? ''
  const name = /filename\*=(?:UTF-8'')?([^;]+)/i.exec(disposition)?.[1] ?? /filename="?([^";]+)"?/i.exec(disposition)?.[1]
  const link = document.createElement('a')
  link.href = URL.createObjectURL(await response.blob())
  link.download = name ? decodeURIComponent(name.trim()) : url.pathname.split('/').pop() || 'telechargement'
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(link.href), 60_000)
}

/**
 * Loads a page the browser's way, when it cannot be swapped. In one place so the tests can see
 * which page is loaded: jsdom cannot leave its document.
 */
export const documentLoader = {
  assign: (url: string): void => location.assign(url),
  replace: (url: string): void => location.replace(url),
  reload: (): void => location.reload(),
}

const POSITIONS_KEY = 'prisme:scroll'

/** The positions outlive the document: a reload, or Back from a page loaded in full, starts a new one. */
function readPositions(): Positions {
  try {
    return JSON.parse(sessionStorage.getItem(POSITIONS_KEY) ?? '{}') as Positions
  } catch {
    return {}
  }
}

function writePositions(positions: Positions): void {
  try {
    // Merged: a page the back/forward cache brings back does not know those of the pages after it.
    sessionStorage.setItem(POSITIONS_KEY, JSON.stringify({ ...readPositions(), ...positions }))
  } catch {
    // Storage blocked or full: the page opens at the top.
  }
}

const newEntryId = (): string => Math.random().toString(36).slice(2)

/** Shows a page that cannot be swapped and must not be asked for again (another layout answering a form). */
function replaceDocument(html: string): void {
  document.open()
  document.write(html)
  document.close()

  // `document.open()` removed every listener: without these, Back changed the address and nothing else.
  history.pushState({ prisme: true } satisfies HistoryState, '', location.href)
  window.addEventListener('popstate', () => documentLoader.reload())
}

/** Vue's patch flag that turns its compiler optimisations off for a node (`PatchFlags.BAIL`). */
const BAIL = -2
/** Slot flag of slots that may change from one render to the next (`SlotFlags.DYNAMIC`). */
const DYNAMIC_SLOTS = 2

/**
 * Vue patches a compiled template against its previous render using the block tree the compiler
 * recorded, which assumes both renders come from the same template. Two pages are two templates:
 * every node the root template renders, slot content included, is marked to be compared in full.
 */
function bailOut(node: unknown): void {
  if (Array.isArray(node)) {
    node.forEach(bailOut)
    return
  }
  if (!node || typeof node !== 'object' || !('__v_isVNode' in node)) return

  const vnode = node as unknown as VNode & { dynamicChildren: VNode[] | null }
  vnode.patchFlag = BAIL
  vnode.dynamicChildren = null

  const children = vnode.children as unknown
  if (Array.isArray(children)) {
    children.forEach(bailOut)
  } else if (children && typeof children === 'object') {
    const slots = children as Record<string, unknown>
    for (const [name, slot] of Object.entries(slots)) {
      if (typeof slot !== 'function') continue
      slots[name] = (...args: unknown[]) => {
        const rendered = (slot as (...slotArgs: unknown[]) => unknown)(...args)
        bailOut(rendered)
        return rendered
      }
    }
    slots._ = DYNAMIC_SLOTS
  }
}

/**
 * Takes over link clicks and form submissions for the app mounted on `container`, from the template it was mounted with.
 * Returns the template to mount the app with: its main content carries a key, so each page gets
 * fresh components while the shell around it is only patched.
 */
export function enableSwapNavigation(app: App, container: Element, options: { prefetch: boolean, messages?: PrMessages }): void {
  const root = app._component as { render?: RenderFunction, template?: string }
  if (root.render || root.template || !container.id) return

  const messages = options.messages ?? prMessagesFr
  const texts = messages.navigation

  let pageKey = 0
  const keyMain = (appElement: Element): void => {
    pageContent(appElement)?.setAttribute('key', `prisme-page-${pageKey++}`)
  }

  // Without hoisting: static content compiled to a single HTML string is never patched in production.
  const compileTemplate = (template: string): RenderFunction => compile(template, {
    isCustomElement: app.config.isCustomElement,
    ...app.config.compilerOptions,
    hoistStatic: false,
  })

  keyMain(container)
  const current = shallowRef(compileTemplate(container.innerHTML))
  let cacheOwner = current.value

  // Delegates to the compiled template of the page shown. `_rc` makes Vue give it the proxy
  // runtime-compiled templates expect (`with (_ctx)`); the render cache holds the previous
  // template's handlers by index, so it is emptied when the template changes. The root only
  // renders again on a new page, so comparing in full costs nothing the rest of the time.
  const render = function (this: unknown, ...args: unknown[]) {
    if (current.value !== cacheOwner) {
      (args[1] as unknown[]).length = 0
      cacheOwner = current.value
    }
    const tree = (current.value as (...renderArgs: unknown[]) => unknown).apply(this, args)
    bailOut(tree)
    return tree
  } as RenderFunction & { _rc?: boolean }
  render._rc = true
  root.render = render

  let currentUrl = withoutHash(location.href)
  let pending: { controller: AbortController, kind: 'push' | 'pop' | 'submit' } | null = null
  const prefetched = new Map<string, { page: Promise<FetchedPage | null>, at: number }>()

  const positions = readPositions()

  /** The id of the current history entry, given to the ones the browser created (an anchor followed). Null for an entry of the app. */
  const entryId = (): string | null => {
    const state = history.state as HistoryState | null
    if (state?.prisme && state.id) return state.id
    if (state ? !state.prisme : withoutHash(location.href) !== currentUrl) return null

    const id = newEntryId()
    history.replaceState({ ...state, prisme: true, id } satisfies HistoryState, '')
    return id
  }

  // A reopened page still too short to be back where it was read: what it shows meanwhile is not a position to keep.
  let reopening = false

  const savePosition = (): void => {
    // While Back waits for its page, the entry is already the other page's.
    if (reopening || pending?.kind === 'pop') return
    const id = entryId()
    if (id) positions[id] = window.scrollY
  }

  const pushEntry = (url: string): void => history.pushState({ prisme: true, id: newEntryId() } satisfies HistoryState, '', url)

  history.scrollRestoration = 'manual'
  history.replaceState({ ...history.state, prisme: true, id: history.state?.id ?? newEntryId() } satisfies HistoryState, '')
  const reopenedAt = positions[(history.state as HistoryState).id ?? '']
  if (reopenedAt) {
    reopening = true
    // Once the app is mounted, right after this.
    void nextTick(() => restoreWhenTall(container, reopenedAt, () => { reopening = false }))
  } else {
    // Without waiting for a scroll: Back must find a page left from its top, through an anchor.
    savePosition()
  }

  const request = (url: string, init: RequestInit = {}): Promise<Response> => fetch(url, {
    ...init,
    credentials: 'same-origin',
    headers: { Accept: 'text/html', 'X-Prisme-Navigation': '1', ...init.headers },
  })

  const isHtml = (response: Response): boolean => !!response.headers.get('content-type')?.includes('text/html')

  /** The page an HTML answer holds, or null when it has no app to swap (another layout, an error page). */
  const parsePage = (html: string, finalUrl: URL, requestedUrl: string): FetchedPage | null => {
    const doc = new DOMParser().parseFromString(html, 'text/html')
    const appElement = doc.getElementById(container.id)
    if (!appElement) return null

    keyMain(appElement)

    return {
      url: finalUrl.href + (finalUrl.hash ? '' : new URL(requestedUrl, location.href).hash),
      title: doc.title,
      template: appElement.innerHTML,
      assets: assetsOf(doc, appElement),
      metadata: [...doc.head.querySelectorAll(PAGE_METADATA)].map(element => element.outerHTML),
      csrfToken: csrfTokenOf(doc),
      lang: doc.documentElement.getAttribute('lang'),
    }
  }

  const fetchPage = async (url: string, init?: RequestInit): Promise<FetchedPage | null> => {
    const response = await request(url, init)
    const finalUrl = new URL(response.url || url)
    if (finalUrl.origin !== location.origin || !isHtml(response)) {
      // A file the address did not tell: not downloaded for nothing.
      response.body?.cancel().catch(() => undefined)
      return null
    }

    return parsePage(await response.text(), finalUrl, url)
  }

  const canSwap = (page: FetchedPage): boolean => {
    const currentAssets = new Set(assetsOf(document, container))
    return page.assets.every(asset => currentAssets.has(asset))
  }

  const takePrefetched = (url: string): Promise<FetchedPage | null> | null => {
    const entry = prefetched.get(withoutHash(url))
    prefetched.delete(withoutHash(url))
    return entry && Date.now() - entry.at < PREFETCH_TTL ? entry.page : null
  }

  const progress = progressBar()
  // Before the first page change: screen readers do not read a region inserted together with its text.
  announcer()

  /** The request under way: one at a time, and Back must know whether it may drop it. */
  const begin = (kind: 'push' | 'pop' | 'submit'): AbortSignal => {
    pending?.controller.abort()
    pending = { controller: new AbortController(), kind }
    return pending.controller.signal
  }

  /** Tells the page is about to change, before anything does. False when a listener keeps it. */
  const mayNavigate = (url: string, type: PrBeforeNavigateDetail['type']): boolean =>
    document.dispatchEvent(new CustomEvent(PR_BEFORE_NAVIGATE, { cancelable: true, detail: { url, type } }))

  /** Back or Forward given up: the address is already the other page's, the shown one's comes back. */
  const restoreAddress = (): void => {
    pushEntry(currentUrl)
    savePosition()
  }

  const navigate = async (url: string, mode: 'push' | 'pop', scrollY?: number): Promise<void> => {
    const signal = begin(mode)
    const startedAt = performance.now()
    const stopProgress = progress.startAfter(150)

    let page: FetchedPage | null
    try {
      page = await (takePrefetched(url) ?? fetchPage(url, { signal }))
    } catch {
      page = null
    } finally {
      stopProgress()
    }
    if (signal.aborted) return
    pending = null

    if (!page || !canSwap(page)) {
      // The browser would put its own error page in place of this one, and of what is typed in it.
      if (isOffline()) {
        if (mode === 'pop') restoreAddress()
        showNotice({ text: texts.offlinePage, messages })
        return
      }
      if (mode === 'pop') {
        documentLoader.replace(page?.url ?? url)
      } else {
        documentLoader.assign(page?.url ?? url)
      }
      return
    }

    if (mode === 'push') {
      savePosition()
      pushEntry(page.url)
    }
    currentUrl = withoutHash(page.url)

    await showPage(page, () => restoreScroll(scrollY ?? 0, scrollY === undefined ? new URL(page.url).hash : ''))

    navigated(startedAt, page.url)
  }

  /** The form stays as it was filled in, with a message. */
  const keepForm = (form: HTMLFormElement, status: number | null, notice: Pick<NoticeOptions, 'text' | 'link'>, redirected = false): AbortSignal => {
    document.dispatchEvent(new CustomEvent(PR_SUBMIT_FAILED, { detail: { form, status, redirected } }))
    return showNotice({ ...notice, form, messages, focus: true })
  }

  // CSRF tokens the server no longer takes, and the one that replaced them. A Vue component may write
  // the old one back in its hidden field when it renders: it is replaced again on the way out.
  const expiredTokens = new Set<string>()
  let renewedToken: string | null = null

  /** The page of someone signed out, unless it is the one shown: its own form may well lead back to it. */
  const isSignedOutPage = (doc: Document): boolean => !!doc.querySelector(SIGNED_OUT) && !container.querySelector(SIGNED_OUT)

  /** Asks for the current page again to give its forms a valid token, returned. Null when it now leads elsewhere (signed out). */
  const renewToken = async (): Promise<string | null> => {
    try {
      const response = await request(location.href)
      if (!response.ok || response.redirected || !isHtml(response)) return null

      const doc = new DOMParser().parseFromString(await response.text(), 'text/html')
      if (isSignedOutPage(doc)) return null
      const token = csrfTokenOf(doc) ?? doc.querySelector('input[name="_token"]')?.getAttribute('value')
      if (!token) return null

      for (const input of document.querySelectorAll<HTMLInputElement>('input[name="_token"]')) {
        expiredTokens.add(input.value)
        input.value = token
      }
      expiredTokens.delete(token)
      renewedToken = token
      document.querySelector('meta[name="csrf-token"]')?.setAttribute('content', token)
      return token
    } catch {
      return null
    }
  }

  /** 419: the form is fine but its token is not. The person sends it again themselves, never Prisme. */
  const handleExpired = async (form: HTMLFormElement, sentToken: unknown, signal: AbortSignal): Promise<void> => {
    if (typeof sentToken === 'string') expiredTokens.add(sentToken)

    const token = await renewToken()
    if (signal.aborted) return
    if (token !== null) {
      // The token just refused, given again: sending once more would change nothing.
      keepForm(form, 419, { text: token === sentToken ? texts.sessionStuck : texts.sessionRenewed })
      return
    }

    offerSignIn(form)
  }

  /** The session has ended: the filled form stays, and works again once they signed in from another tab. */
  const offerSignIn = (form: HTMLFormElement): void => {
    const closed = keepForm(form, 419, { text: texts.signedOut, link: { href: location.href, label: texts.signIn } })
    // Back from the tab where they signed in.
    window.addEventListener('focus', async () => {
      if (await renewToken() !== null && !closed.aborted) showNotice({ text: texts.sessionRenewed, form, messages })
    }, { signal: closed })
  }

  /**
   * Why an answer could not be read, when it was a redirect to another site: the page of the form now
   * redirects too, so the session has ended (SSO). Otherwise it is where the form leads (OAuth, payment).
   */
  const isPageClosed = async (signal: AbortSignal): Promise<boolean> => {
    try {
      const response = await request(location.href, { redirect: 'manual', signal })
      return response.type === 'opaqueredirect' || response.status === 401
    } catch {
      return false
    }
  }

  /** An error answered a form. Its page is not shown in place of the form, only what it says. */
  const handleRefusal = async (form: HTMLFormElement, response: Response, html: string | null, sentToken: unknown, signal: AbortSignal): Promise<void> => {
    const { status } = response
    if (status === 419) {
      await handleExpired(form, sentToken, signal)
      return
    }
    // The form was taken and led to another page: the error is that page's, not a refusal of the form.
    if (response.redirected) {
      keepForm(form, status, { text: texts.nextPageFailed, link: { href: response.url, label: texts.nextPage } }, true)
      return
    }

    const doc = html === null ? null : new DOMParser().parseFromString(html, 'text/html')
    const blockCode = doc && readCloudflareBlock(response, doc)
    if (blockCode !== null) {
      keepForm(form, status, { text: texts.blocked(blockCode) })
      return
    }
    if (status < 500 && doc) {
      const appElement = doc.getElementById(container.id)
      const message = readServerMessage(appElement ? pageContent(appElement) : doc.body)
      if (message) {
        keepForm(form, status, { text: `${message}\n${texts.textKept}` })
        return
      }
    }

    const reason = status === 413 ? texts.tooLarge : status === 429 ? texts.tooManyRequests : texts.refused
    const text = status < 500 ? `${reason}\n${texts.textKept}` : texts.serverError
    if (!doc || html === null) {
      keepForm(form, status, { text })
      return
    }

    // The page itself stays one click away (Laravel's error page while developing). Opened from a
    // blob, it needs the server's address for its own files.
    const base = document.createElement('base')
    base.href = response.url || location.href
    const page = html.replace(/<head[^>]*>/i, head => head + base.outerHTML)
    const href = URL.createObjectURL(new Blob([page], { type: 'text/html;charset=utf-8' }))
    keepForm(form, status, { text, link: { href, label: texts.errorPage } })
      .addEventListener('abort', () => URL.revokeObjectURL(href), { once: true })
  }

  /**
   * Sends a form and shows the page it leads to. The request is never sent twice: whatever answer
   * cannot be swapped is shown another way (the page loaded by its address, a file saved, a message).
   * Resolves `true` when the browser is leaving the page, which stays on screen until the next one comes.
   */
  const submit = async (form: HTMLFormElement, submitter: Submitter | null, formRequest: FormRequest, stopProgress: () => void): Promise<boolean> => {
    const signal = begin('submit')
    const startedAt = performance.now()
    closeNotice()

    if (isOffline()) {
      keepForm(form, null, { text: texts.offline })
      return false
    }

    // The data changed: a page fetched on hover may be outdated.
    prefetched.clear()
    const { body } = formRequest
    if (renewedToken !== null && expiredTokens.has(String(body.get('_token')))) body.set('_token', renewedToken)

    let response: Response
    try {
      response = await request(formRequest.url, { method: 'POST', body, signal })
    } catch {
      if (signal.aborted) return false
      if (isOffline()) {
        keepForm(form, null, { text: texts.interrupted })
        return false
      }
      const closed = await isPageClosed(signal)
      if (signal.aborted) return false
      if (closed) {
        offerSignIn(form)
        return false
      }
      // The answer cannot be read (a redirect to another site): the browser sends the form again.
      submitNatively(form, submitter, formRequest)
      return true
    }

    const finalUrl = new URL(response.url || formRequest.url)
    if (finalUrl.origin !== location.origin) {
      documentLoader.assign(finalUrl.href)
      return true
    }
    if (response.ok && !isHtml(response)) {
      await saveFile(response, finalUrl)
      return false
    }

    let html: string | null
    try {
      html = isHtml(response) ? await response.text() : null
    } catch {
      // The connection was cut in the middle of the answer.
      if (!signal.aborted) keepForm(form, response.status, { text: texts.interrupted })
      return false
    }
    if (signal.aborted) return false

    if (html !== null && isSignedOutPage(new DOMParser().parseFromString(html, 'text/html'))) {
      offerSignIn(form)
      return false
    }

    const page = html === null ? null : parsePage(html, finalUrl, formRequest.url)
    // 422: the form shown again with its errors, by an app that does not redirect.
    if (html === null || (!response.ok && !(response.status === 422 && page && canSwap(page)))) {
      await handleRefusal(form, response, html, body.get('_token'), signal)
      return false
    }
    if (!page || !canSwap(page)) {
      // A redirect is followed by its address, like the browser does; an answer to the form itself
      // (a page of another layout) cannot be asked for again, so it is shown as it came.
      if (response.redirected) {
        documentLoader.assign(finalUrl.href)
        return true
      }
      replaceDocument(html)
      return false
    }
    stopProgress()

    // A page rendered by the POST itself keeps the current address: reloading it must not send the form.
    const url = response.redirected ? page.url : location.href
    const samePage = withoutHash(url) === currentUrl
    if (!samePage) {
      savePosition()
      pushEntry(url)
      currentUrl = withoutHash(url)
    }

    // Back on the same page (failed validation), the scroll stays and the first field in error gets the focus.
    const scrollY = window.scrollY
    await showPage({ ...page, url }, () => restoreScroll(samePage ? scrollY : 0, samePage ? '' : new URL(url).hash))
    if (!samePage || !focusFirstInvalid(pageContent(container))) focusMessage(pageContent(container))

    navigated(startedAt, url)
    return false
  }

  const navigated = (startedAt: number, url: string): void => {
    measure(startedAt, url)
    document.dispatchEvent(new CustomEvent(PR_NAVIGATED, { detail: { url } }))
  }

  const showPage = async (page: FetchedPage, afterRender: () => void): Promise<void> => {
    closeNotice()
    // The new page comes with its own token.
    expiredTokens.clear()
    renewedToken = null

    const swap = async (): Promise<void> => {
      refreshCurrentAddress()
      current.value = compileTemplate(page.template)
      document.title = page.title
      if (page.lang && page.lang !== document.documentElement.lang) document.documentElement.lang = page.lang
      if (page.csrfToken) document.querySelector('meta[name="csrf-token"]')?.setAttribute('content', page.csrfToken)
      replaceMetadata(page.metadata)
      await nextTick()
      afterRender()
    }

    const startViewTransition = (document as Document & { startViewTransition?: (update: () => Promise<void>) => { updateCallbackDone: Promise<void> } }).startViewTransition
    if (startViewTransition && document.head.querySelector(`style[${MARKER}="transitions"]`) && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      await startViewTransition.call(document, swap).updateCallbackDone
    } else {
      await swap()
    }

    // Even if it never scrolls, for Back after an anchor of this page. A page reopened by Back has its own already.
    if (positions[entryId() ?? ''] === undefined) savePosition()
    announce(container, page.title)
  }

  const listeners = new AbortController()
  const listen = { signal: listeners.signal }
  app.onUnmount(() => {
    listeners.abort()
    closeNotice()
  })

  document.addEventListener('click', (event) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return

    const link = (event.target as Element | null)?.closest?.('a[href]')
    if (!(link instanceof HTMLAnchorElement) || !isNavigableLink(link)) return

    event.preventDefault()
    if (mayNavigate(link.href, 'link')) void navigate(link.href, 'push')
  }, listen)

  const submitting = new WeakSet<HTMLFormElement>()

  /** The page shown again by the back/forward cache, or never left (a download, a refusal to leave). */
  const whenBack = (callback: () => void): void => {
    const waiting = new AbortController()
    const back = (): void => {
      waiting.abort()
      clearTimeout(timer)
      callback()
    }
    const timer = setTimeout(back, LEAVING_TIMEOUT)
    window.addEventListener('pageshow', (event) => { if (event.persisted) back() }, { signal: waiting.signal })
  }

  // On the document, after the form's own handlers: a submission they prevented (a confirm() refused,
  // a Vue `@submit.prevent`) is left alone.
  document.addEventListener('submit', (event) => {
    const form = event.target
    if (event.defaultPrevented || !(form instanceof HTMLFormElement)) return

    const submitter = (event as SubmitEvent).submitter as Submitter | null
    const formRequest = requestOf(form, submitter)
    if (!formRequest) return

    event.preventDefault()
    if (formRequest.method === 'GET') {
      if (mayNavigate(formRequest.url, 'form')) void navigate(formRequest.url, 'push')
      return
    }

    // A double click sends the form once.
    if (submitting.has(form)) return
    submitting.add(form)
    form.setAttribute('aria-busy', 'true')
    // The button pressed shows it is working (styles.css, after a short delay) and cannot be pressed again.
    const button = submitter ?? form.querySelector<HTMLElement>('button:not([type]), [type="submit"]')
    button?.setAttribute(SUBMITTING, '')
    // Already there, it belongs to the app (its own loading state), which takes it off itself: never put back.
    const disables = button?.getAttribute('aria-disabled') !== 'true'
    if (disables) button?.setAttribute('aria-disabled', 'true')
    const stopProgress = progress.startAfter(150)
    const release = (): void => {
      stopProgress()
      submitting.delete(form)
      form.removeAttribute('aria-busy')
      button?.removeAttribute(SUBMITTING)
      if (disables) button?.removeAttribute('aria-disabled')
    }
    // While the browser loads the next page, the form still looks busy and is not sent a second time.
    submit(form, submitter, formRequest, stopProgress).then(isLeaving => isLeaving ? whenBack(release) : release(), (error: unknown) => {
      release()
      throw error
    })
  }, listen)

  window.addEventListener('scroll', savePosition, { ...listen, passive: true })
  // `visibilitychange` too: a phone may drop a tab in the background without a word.
  const keepPositions = (): void => {
    savePosition()
    writePositions(positions)
  }
  window.addEventListener('pagehide', keepPositions, listen)
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') keepPositions() }, listen)

  window.addEventListener('popstate', (event) => {
    const state = event.state as HistoryState | null
    const scrollY = state?.prisme && state.id ? positions[state.id] : undefined
    if (withoutHash(location.href) === currentUrl) {
      // Back then Forward before the page came: the one shown is the right one again. A form being sent goes on.
      if (pending?.kind === 'pop') {
        pending.controller.abort()
        pending = null
      }
      // Between two anchors of the page. An anchor just followed has no state yet: the browser scrolls to it.
      if (scrollY !== undefined) window.scrollTo(0, scrollY)
      else if (!state) savePosition()
      return
    }
    if (!state?.prisme) return
    if (!mayNavigate(location.href, 'history')) {
      restoreAddress()
      return
    }
    void navigate(location.href, 'pop', scrollY)
  }, listen)

  if (!options.prefetch) return

  const prefetchableLink = (target: EventTarget | null): HTMLAnchorElement | null => {
    const link = (target as Element | null)?.closest?.('a[href]')
    if (!(link instanceof HTMLAnchorElement) || link.matches('[data-no-prefetch], [data-no-prefetch] a') || !isNavigableLink(link)) return null
    return link
  }

  const prefetch = (link: HTMLAnchorElement): void => {
    const url = withoutHash(link.href)
    const entry = prefetched.get(url)
    if (url === currentUrl || (entry && Date.now() - entry.at < PREFETCH_TTL)) return
    // The name browsers give such a request: Laravel then does not take it for the last page visited.
    const page = fetchPage(link.href, { headers: { Purpose: 'prefetch' } }).catch(() => null)
    prefetched.set(url, { page, at: Date.now() })
  }

  // Hover prefetch that works in every browser (Speculation Rules would load pages a swap never uses).
  let timer: ReturnType<typeof setTimeout> | undefined
  const prefetchAfter = (delay: number, target: EventTarget | null): void => {
    const link = prefetchableLink(target)
    if (!link) return

    clearTimeout(timer)
    timer = setTimeout(() => prefetch(link), delay)
  }
  /** Where the finger was put down. */
  let pressed: { x: number, y: number } | null = null
  const cancelPrefetch = (): void => {
    clearTimeout(timer)
    pressed = null
  }

  document.addEventListener('pointerover', event => prefetchAfter(HOVER_DELAY, event.target), listen)
  document.addEventListener('pointerout', cancelPrefetch, listen)

  // A finger never hovers: the page is fetched while it presses the link, a moment before the click.
  document.addEventListener('pointerdown', (event) => {
    if (event.pointerType === 'mouse') return
    pressed = { x: event.clientX, y: event.clientY }
    prefetchAfter(TOUCH_DELAY, event.target)
  }, { ...listen, passive: true })
  // The finger scrolls the page: its first move says so before the browser does (pointercancel).
  document.addEventListener('pointermove', (event) => {
    if (pressed && Math.hypot(event.clientX - pressed.x, event.clientY - pressed.y) > TOUCH_SLOP) cancelPrefetch()
  }, { ...listen, passive: true })
  document.addEventListener('pointercancel', cancelPrefetch, listen)
  // The click has just asked for the page itself.
  document.addEventListener('click', cancelPrefetch, listen)
  app.onUnmount(cancelPrefetch)
}

function measure(startedAt: number, url: string): void {
  performance.measure?.('prisme:navigation', { start: startedAt, detail: { url } })
  console.debug(`[prisme] page affichee sans rechargement en ${Math.round(performance.now() - startedAt)} ms`)
}

/** Sends a form the browser's way, with the button it was sent with. */
function submitNatively(form: HTMLFormElement, submitter: Submitter | null, formRequest: FormRequest): void {
  if (submitter?.name) {
    const input = document.createElement('input')
    input.type = 'hidden'
    input.name = submitter.name
    input.value = submitter.value
    form.append(input)
  }
  form.setAttribute('action', formRequest.url)
  form.setAttribute('method', formRequest.method)
  HTMLFormElement.prototype.submit.call(form)
}

/** How long a reopened page may take to grow back to where it was read. */
const GROWTH_TIMEOUT = 3_000

/** Scrolls a page just opened, again as it grows (components loaded on demand), until the person does something. */
function restoreWhenTall(container: Element, scrollY: number, onEnd: () => void): void {
  const isThere = (): boolean => {
    window.scrollTo({ top: scrollY, behavior: 'instant' })
    return Math.abs(window.scrollY - scrollY) < 2
  }
  if (isThere()) {
    onEnd()
    return
  }

  const observer = new ResizeObserver(() => { if (isThere()) stop() })
  const waiting = new AbortController()
  const stop = (): void => {
    observer.disconnect()
    clearTimeout(timer)
    waiting.abort()
    onEnd()
  }
  const timer = setTimeout(stop, GROWTH_TIMEOUT)
  // `click` too: a screen reader may send nothing else.
  for (const type of ['wheel', 'touchstart', 'pointerdown', 'keydown', 'click', 'popstate']) {
    window.addEventListener(type, stop, { signal: waiting.signal, passive: true })
  }
  observer.observe(container)
}

/** False when no field is in error. A group (checkboxes) hands the focus to its first control. */
function focusFirstInvalid(content: Element | null): boolean {
  for (const invalid of content?.querySelectorAll<HTMLElement>('[aria-invalid="true"]') ?? []) {
    const target = focusTarget(invalid)
    target?.focus()
    if (target) return true
  }
  return false
}

/** The message marked `data-prisme-focus`, often above a form sent from its bottom. */
function focusMessage(content: Element | null): void {
  const message = content?.querySelector<HTMLElement>(FOCUS_AFTER_SUBMIT)
  if (!message) return

  if (message.tabIndex < 0 && !message.hasAttribute('tabindex')) message.setAttribute('tabindex', '-1')
  message.scrollIntoView?.({ block: 'center' })
  message.focus({ preventScroll: true })
}

function restoreScroll(scrollY: number, hash: string): void {
  const target = hash ? document.getElementById(decodeURIComponent(hash.slice(1))) : null
  if (target) {
    target.scrollIntoView()
  } else {
    window.scrollTo(0, scrollY)
  }
}

/**
 * The `<head>` describes the page shown: its description, canonical address, share cards and JSON-LD.
 * Built from a parsed document, the new elements never run (a JSON-LD block is data anyway).
 */
function replaceMetadata(metadata: string[]): void {
  for (const element of document.head.querySelectorAll(PAGE_METADATA)) element.remove()

  const template = document.createElement('template')
  template.innerHTML = metadata.join('')
  document.head.append(template.content)
}

/** Screen readers hear the new page's title, and keyboard focus restarts at the content. */
function announce(container: Element, title: string): void {
  const main = pageContent(container)
  if (main instanceof HTMLElement) {
    if (!main.hasAttribute('tabindex')) main.setAttribute('tabindex', '-1')
    main.focus({ preventScroll: true })
  }

  const region = announcer()
  clearTimeout(announceTimer)
  // Emptied first: the same title again (a form shown with its errors) would not be read.
  region.textContent = ''
  announceTimer = setTimeout(() => { region.textContent = title }, ANNOUNCE_DELAY)
}

/** Screen readers miss a change made too soon after another. */
const ANNOUNCE_DELAY = 100
let announceTimer: ReturnType<typeof setTimeout> | undefined

/** The status region the titles are written in, added to the page if needed. */
function announcer(): HTMLElement {
  const existing = document.querySelector<HTMLElement>(`[${MARKER}="announcer"]`)
  if (existing) return existing

  const region = document.createElement('div')
  region.setAttribute(MARKER, 'announcer')
  region.setAttribute('aria-live', 'polite')
  region.setAttribute('role', 'status')
  region.style.cssText = 'position:absolute;width:1px;height:1px;margin:-1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap'
  document.body.append(region)
  return region
}

/** A thin bar at the top of the window when a page takes a while to come. */
function progressBar(): { startAfter: (delay: number) => () => void } {
  return {
    startAfter(delay) {
      let bar: HTMLElement | null = null
      const timer = setTimeout(() => {
        bar = document.createElement('div')
        bar.setAttribute(MARKER, 'progress')
        bar.setAttribute('aria-hidden', 'true')
        bar.style.cssText = 'position:fixed;inset:0 auto auto 0;z-index:1000;height:3px;width:30%;background:var(--pr-color-primary, #1d4ed8);transition:width 8s cubic-bezier(.1,.7,.1,1)'
        document.body.append(bar)
        if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
        requestAnimationFrame(() => requestAnimationFrame(() => { if (bar) bar.style.width = '90%' }))
      }, delay)

      return () => {
        clearTimeout(timer)
        bar?.remove()
      }
    },
  }
}
