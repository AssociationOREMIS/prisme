import type { PrMessages } from './i18n/messages'

/**
 * The message Prisme shows over a page it keeps (a form refused, no network). Plain DOM and inline
 * styles, like the progress bar: no component to download at the very moment the network fails.
 */

const MARKER_VALUE = 'notice'
const BUTTON = 'box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;min-height:2.75rem;padding:0.25rem 0.75rem;'
  + 'border:1px solid var(--pr-color-border-strong);border-radius:var(--pr-radius-md);background:transparent;color:inherit;font:inherit;font-size:0.9375rem;line-height:1.25;font-weight:600;text-decoration:none;cursor:pointer'
// The buttons sit beside the text, under it on a phone.
const BOX = 'box-sizing:border-box;display:flex;flex-wrap:wrap;align-items:center;gap:0.5rem 1rem;padding:0.75rem;border:1px solid var(--pr-color-danger-border);border-left:4px solid var(--pr-color-danger);'
  + 'border-radius:var(--pr-radius-lg);background:var(--pr-color-surface-raised);color:var(--pr-color-text);font-family:var(--pr-font-sans, inherit);font-size:1rem;line-height:1.4;text-align:start;overflow-wrap:anywhere'
// Wide and low: on a computer it covers the navbar, not the back link and the title under it.
const FLOATING = ';position:fixed;top:0.5rem;left:50%;transform:translateX(-50%);z-index:var(--pr-z-toast);width:max-content;max-width:min(72rem, calc(100vw - 2rem));'
  + 'max-height:calc(100vh - 1rem);overflow:auto;box-shadow:var(--pr-shadow-md)'

export interface NoticeOptions {
  text: string
  messages: PrMessages
  /** The form it is about: inside a dialog, the message is placed above it, the rest of the page being out of reach. */
  form?: HTMLFormElement
  /** A link opened in a new tab, so the page and what was typed stay. */
  link?: { href: string, label: string }
  /** Moves the focus to the message, so the keyboard reaches its buttons. */
  focus?: boolean
}

let closeCurrent: (() => void) | null = null

export function closeNotice(): void {
  closeCurrent?.()
}

/** Shows a message in place of the previous one. The signal is aborted once it is closed. */
export function showNotice({ text, messages, form, link, focus }: NoticeOptions): AbortSignal {
  closeNotice()

  const closed = new AbortController()
  const previousFocus = document.activeElement

  const box = document.createElement('div')
  box.setAttribute('data-prisme', MARKER_VALUE)
  box.setAttribute('role', 'alert')
  box.tabIndex = -1

  const paragraph = document.createElement('p')
  // The minimum counts in the width of the floating box: a short text keeps the button beside it.
  paragraph.style.cssText = 'flex:1 1 20rem;min-width:min(20rem, calc(100vw - 8rem));margin:0;white-space:pre-line'
  paragraph.textContent = text

  const actions = document.createElement('div')
  actions.style.cssText = 'flex:0 1 auto;display:flex;flex-wrap:wrap;gap:0.5rem'
  if (link) {
    const anchor = document.createElement('a')
    anchor.href = link.href
    anchor.target = '_blank'
    anchor.textContent = link.label
    // Its long text may take two lines, to leave room for the other button beside it.
    anchor.style.cssText = `${BUTTON};flex:1 1 9rem;text-align:center`
    actions.append(anchor)
  }
  const button = document.createElement('button')
  // Inside a dialog the message may sit in another form: never a submit button.
  button.type = 'button'
  button.textContent = messages.common.close
  button.style.cssText = BUTTON
  actions.append(button)
  box.append(paragraph, actions)

  const close = (): void => {
    if (closeCurrent === close) closeCurrent = null
    const hadFocus = box.contains(document.activeElement)
    box.remove()
    closed.abort()
    if (hadFocus && previousFocus instanceof HTMLElement && previousFocus.isConnected) previousFocus.focus({ preventScroll: true })
  }
  closeCurrent = close
  button.addEventListener('click', close)

  const dialog = form?.isConnected ? form.closest('dialog, [role="dialog"], [role="alertdialog"]') : null
  if (form && dialog && dialog.getAttribute('data-state') !== 'closed') {
    box.style.cssText = `${BOX};margin-bottom:1rem`
    // The dialog gives the width here, and may be narrower than that minimum.
    paragraph.style.minWidth = '0'
    form.before(box)
    box.scrollIntoView?.({ block: 'nearest' })
  } else {
    box.style.cssText = BOX + FLOATING
    document.body.append(box)
  }
  if (focus) box.focus({ preventScroll: true })

  return closed.signal
}

/**
 * Default texts of Laravel, Symfony and web servers, in English and as laravel-lang translates them:
 * they tell a volunteer nothing. In lower case, without the final full stop.
 */
const DEFAULT_TEXTS = new Set([
  'bad request', 'unauthorized', 'payment required', 'forbidden', 'not found', 'method not allowed', 'not acceptable',
  'request timeout', 'request time-out', 'conflict', 'gone', 'precondition failed', 'payload too large', 'content too large',
  'request entity too large', 'uri too long', 'request-uri too large', 'unsupported media type', 'expectation failed',
  'unprocessable entity', 'unprocessable content', 'locked', 'page expired', 'session has expired', 'too many requests', 'too many attempts',
  'server error', 'internal server error', 'bad gateway', 'service unavailable', 'gateway timeout', 'gateway time-out',
  'this action is unauthorized', 'csrf token mismatch', 'the post data is too large', 'oops! an error occurred', 'whoops!',
  'requête erronée', 'non autorisé', 'paiement requis', 'interdit', 'non trouvé', 'méthode non autorisée', 'pas acceptable',
  'temps d\'attente de la requête dépassé', 'conflit', 'disparu', 'la précondition a échoué', 'charge utile trop grande',
  'uri trop long', 'type de média non supporté', 'comportement attendu insatisfaisant', 'entité non traitable', 'verrouillé',
  'page expirée', 'la session a expiré', 'trop de requêtes', 'erreur serveur', 'erreur interne du serveur', 'passerelle invalide',
  'service indisponible', 'temps d\'attente de la passerelle dépassé', 'cette action n\'est pas autorisée', 'oups !',
])
/** Around them: the code in words, the signature of the web server, and Symfony's page, the one Laravel shows for a 409 or a 413. */
const DEFAULT_LINE = /^(erreur \d{3}\.?$|nginx|apache|cloudflare$|the server returned a "\d{3}|something is broken\. please let us know)/

function isDefaultText(line: string): boolean {
  const text = line.toLowerCase().replaceAll('’', '\'')
  // A bare code, or one before a default text. "120 signatures reçues" is a reason of the app.
  const words = text.replace(/^\d{3}\b[\s:|-]*/, '').replace(/\.$/, '')
  return words === '' || DEFAULT_TEXTS.has(words) || DEFAULT_LINE.test(text)
}

/** Around the message of an error page: menus, ways out, what is not read. */
const AROUND = 'nav, header, footer, aside, script, style, template, noscript, svg, title, button, a, pr-button, pr-crawlable, pr-navbar, pr-sidebar, pr-footer, [hidden], [aria-hidden="true"]'
const MAX_LENGTH = 400

/**
 * The Ray ID of a submission Cloudflare stopped before the app (firewall, challenge), to find it in its
 * events: empty when unknown, null when the answer is not such a page. The `cf-ray` header proves nothing
 * by itself, every answer of a site behind Cloudflare has it.
 */
export function readCloudflareBlock(response: Response, doc: Document): string | null {
  if (response.status !== 403) return null
  if (!doc.getElementById('cf-error-details') && !response.headers.has('cf-mitigated')) return null

  // "a73119c7cc0fe1ba-MRS": the events have it without the data centre.
  const code = response.headers.get('cf-ray')?.split('-')[0] ?? doc.querySelector('.cf-footer-item strong')?.textContent?.trim() ?? ''
  return /^[0-9a-f]+$/i.test(code) ? code : ''
}

/** What an error page says to the person (`abort(403, 'Cet arrêté est signé.')`), or null when it says nothing of its own. */
export function readServerMessage(root: Element | null): string | null {
  if (!root) return null

  const copy = root.cloneNode(true) as Element
  for (const element of copy.querySelectorAll(AROUND)) element.remove()

  const lines: string[] = []
  const walker = document.createTreeWalker(copy, NodeFilter.SHOW_TEXT)
  while (walker.nextNode()) {
    const line = (walker.currentNode.textContent ?? '').replace(/\s+/g, ' ').trim()
    // Curly braces: a Vue interpolation of a page that was never mounted.
    if (line && !isDefaultText(line) && !line.includes('{{')) lines.push(line)
  }

  const text = lines.join('\n')
  if (!text) return null
  return text.length > MAX_LENGTH ? `${text.slice(0, MAX_LENGTH).trimEnd()}...` : text
}
