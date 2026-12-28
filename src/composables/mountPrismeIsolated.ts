import { ConfigProvider } from 'reka-ui'
import { createApp, defineComponent, h, type App, type Component } from 'vue'
import { providePrMessages, type PrMessagesOverride } from '../i18n/provide'
import type { PrResolvedTheme } from './usePrTheme'

/**
 * - `'light'`/`'dark'`: fixed theme, whatever the host page does.
 * - `'document'`: mirrors `<html data-pr-theme>` (what `usePrTheme()` and
 *   `getPrThemeInitScript()` set) and follows its changes, so the isolated
 *   component switches theme along with a Prisme host page. Without that
 *   attribute on `<html>`, it follows the OS/browser preference.
 */
export type PrIsolatedTheme = PrResolvedTheme | 'document'

export interface PrIsolatedMountOptions {
  /** Props passed to the mounted component. */
  props?: Record<string, unknown>
  /**
   * CSS text injected into the shadow root, e.g. from
   * `import styles from '@oremis/prisme/styles.css?inline'` (Vite). Omit it
   * only if the component genuinely needs no Prisme styling.
   *
   * Only this CSS reaches the shadow root. In a library/embed build, the
   * `<style>` blocks of your own SFCs are emitted as a separate stylesheet
   * that is never injected there: pass their CSS here too, e.g.
   * `` `${prismeStyles}\n${myStyles}` `` with `myStyles` from
   * `import myStyles from './my-component.css?inline'`.
   */
  styles?: string
  /**
   * Theme of the mounted component. `<html data-pr-theme>` is invisible from
   * inside a shadow root, so the theme is set as `data-pr-theme` on `target`
   * (the shadow host) instead. Omitted, `target`'s attribute is left as is:
   * set it yourself, or leave it out to follow the OS/browser preference.
   */
  theme?: PrIsolatedTheme
  /** Texts Prisme writes itself, French by default: `prMessagesEn`, or a few replaced (see `PrMessagesOverride`). */
  messages?: PrMessagesOverride
}

export interface PrIsolatedMountResult {
  app: App
  shadowRoot: ShadowRoot
  /**
   * Where the floating parts (menus of `PrSelect` and `PrDropdownMenu`, `PrDialog`, `PrPopover`,
   * `PrTooltip`...) are teleported: inside the shadow root, after the component, so Prisme's styles
   * reach them. In the document's `<body>` they would be unstyled.
   */
  portalTarget: HTMLElement
  /** Unmounts the component and empties the shadow root: `target` can be mounted on again. */
  unmount: () => void
}

/**
 * Mounts a Vue component inside a shadow root attached to `target`, instead
 * of directly into the host document.
 *
 * `@oremis/prisme/styles.css` ships an unprefixed Tailwind reset: mounted
 * the normal way (a plain `createApp(...).mount(target)`) inside a page
 * built on another CSS framework (Bootstrap, etc.), that reset applies to
 * the whole page, not just the mounted component, and can silently break
 * unrelated elements elsewhere on the same page. Mounting inside a shadow
 * root confines Prisme's styles (passed via `options.styles`) to the
 * component itself, and also stops the host page's own CSS from leaking in.
 * One thing still comes from the page: `rem` is always the text size of its
 * `<html>`. On a page with `html { font-size: 62.5% }`, Prisme shrinks as much.
 * With `tokens.css` alone in `styles`, the text settings of the page's `<body>`
 * (size, uppercase, spacing...) come in too: set them on `:host` yourself.
 *
 * A component that accepts a `name` prop to render its own hidden `<input>`
 * for native form submission (`PrRichTextEditor`, `PrCombobox`, `PrTagInput`)
 * should not be given that prop here: an input inside a shadow tree isn't
 * included in the ancestor `<form>`'s native submission. Keep a real hidden
 * input in the light DOM instead, and sync it yourself (`v-model`/a
 * callback) rather than relying on the component's own hidden input.
 */
export function mountPrismeIsolated(
  component: Component,
  target: Element,
  options: PrIsolatedMountOptions = {}
): PrIsolatedMountResult {
  // A shadow root cannot be removed from its element: the one unmount() emptied is used again. One
  // still in use makes attachShadow() throw.
  const previousRoot = target.shadowRoot
  const shadowRoot = previousRoot && !previousRoot.hasChildNodes() ? previousRoot : target.attachShadow({ mode: 'open' })
  const stopThemeSync = applyHostTheme(target, options.theme)

  const style = options.styles ? document.createElement('style') : undefined
  if (style && options.styles) {
    style.textContent = options.styles
    shadowRoot.appendChild(style)
    registerPropertiesInDocument(options.styles, target.ownerDocument)
  }

  const mountPoint = document.createElement('div')
  shadowRoot.appendChild(mountPoint)

  // The floating parts teleport here (reka-ui's ConfigProvider `teleportTo`), not to the document's
  // body, out of reach of the shadow root's styles.
  const portalTarget = document.createElement('div')
  portalTarget.setAttribute('data-prisme-portals', '')
  shadowRoot.appendChild(portalTarget)

  const Root = defineComponent({
    name: 'PrismeIsolatedRoot',
    setup: () => () => h(ConfigProvider, { teleportTo: portalTarget }, () => h(component, options.props)),
  })
  const app = createApp(Root)
  providePrMessages(app, options.messages)
  app.mount(mountPoint)

  return {
    app,
    shadowRoot,
    portalTarget,
    unmount: () => {
      stopThemeSync()
      app.unmount()
      // Only what this mount added: a second call must not empty a newer mount.
      for (const node of [style, mountPoint, portalTarget]) node?.remove()
    },
  }
}

const PROPERTY_RULE = /@property\s+(--[\w-]+)\s*\{[^}]*\}/g
const registeredProperties = new WeakMap<Document, Set<string>>()

/**
 * Browsers ignore `@property` inside a shadow root, and Prisme's Tailwind utilities rely on
 * them for their defaults (`--tw-border-style: solid`...): without them, borders, shadows and
 * focus rings of an isolated component vanish. They only declare custom properties, so copying
 * them into the target's document, once each, changes nothing else on the host page.
 */
function registerPropertiesInDocument(css: string, doc: Document): void {
  const registered = registeredProperties.get(doc) ?? new Set<string>()
  registeredProperties.set(doc, registered)
  const rules = [...css.matchAll(PROPERTY_RULE)].filter(([, name]) => !registered.has(name))
  if (rules.length === 0) return

  for (const [, name] of rules) registered.add(name)
  const style = doc.createElement('style')
  style.setAttribute('data-prisme-properties', '')
  style.textContent = rules.map(([rule]) => rule).join('\n')
  doc.head.appendChild(style)
}

const THEME_ATTRIBUTE = 'data-pr-theme'

/** Returns a function that stops following `<html>` (a no-op for a fixed theme). */
function applyHostTheme(target: Element, theme: PrIsolatedTheme | undefined): () => void {
  if (theme === undefined) {
    return () => {}
  }

  if (theme !== 'document') {
    target.setAttribute(THEME_ATTRIBUTE, theme)
    return () => {}
  }

  const root = document.documentElement
  const mirror = () => {
    const value = root.getAttribute(THEME_ATTRIBUTE)
    if (value === null) {
      target.removeAttribute(THEME_ATTRIBUTE)
    } else {
      target.setAttribute(THEME_ATTRIBUTE, value)
    }
  }

  mirror()
  const observer = new MutationObserver(mirror)
  observer.observe(root, { attributes: true, attributeFilter: [THEME_ATTRIBUTE] })

  return () => observer.disconnect()
}
