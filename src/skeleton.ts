import { defineComponent, h, type Component, type VNode } from 'vue'
import { prMessagesFr } from './i18n/messages'

/**
 * Colors of the loading placeholders, light and dark: the theme tokens' values written out,
 * since these styles paint before Prisme's stylesheet has loaded. `skeleton.test.ts` checks
 * they still match themes.css.
 */
export const PR_SKELETON_COLORS = {
  light: { navbar: '#0d2c99', background: '#f8fafc', border: '#e2e8f0', base: '#f1f5f9', shine: '#e2e8f0' },
  dark: { navbar: '#040e32', background: '#12131b', border: '#2c2d3c', base: '#2c2d3c', shine: '#3a3b4d' },
} as const

type SkeletonColors = (typeof PR_SKELETON_COLORS)[keyof typeof PR_SKELETON_COLORS]

const variables = (colors: SkeletonColors) => [
  `--pr-sk-navbar: ${colors.navbar};`,
  `--pr-sk-background: ${colors.background};`,
  `--pr-sk-border: ${colors.border};`,
  `--pr-sk-base: ${colors.base};`,
  `--pr-sk-shine: ${colors.shine};`,
].join(' ')

/**
 * CSS of the loading placeholders, to inline in `<head>` before anything else: it paints while
 * the app's CSS, Prisme's styles and Vue still load. Like `getPrThemeInitScript()`, an app writes
 * it into a Blade partial at install (`<style>${getPrSkeletonStyles()}</style>`).
 *
 * - Bones: `<span class="pr-sk pr-sk--text" aria-hidden="true">`, shapes `text`, `title`, `label`,
 *   `field`, `textarea`, `button`, `switch`, `icon`, `block`, `circle`; `pr-sk-stack` and
 *   `pr-sk-row` line them up.
 * - Whole page: `.pr-sk-page` right after `<div id="app" v-cloak>`, shown until Vue mounts, with
 *   `__navbar`, `__sidebar`, `__content` (`--centered` without sidebar) and `__card`, sized like
 *   `PrAppShell`. `__sidebar--drawer` goes with `PrSidebar mobile="drawer"`: no column on a phone. Without
 *   it, the column of a phone keeps the place of the « Menu » button at its top;
 *   `__sidebar--no-menu-button` goes with `:collapsible="false"`, which has no such button. `pr-sk-sr-only` holds its "loading" status for screen readers. Without
 *   JavaScript, Vue never mounts and the skeleton would stay: it is left out (`scripting: none`),
 *   while the app shows its page (a `<noscript>` style lifting `v-cloak`).
 */
export function getPrSkeletonStyles(): string {
  return `
:root { ${variables(PR_SKELETON_COLORS.light)} }
:root[data-pr-theme="dark"] { ${variables(PR_SKELETON_COLORS.dark)} }
@media (prefers-color-scheme: dark) { :root:not([data-pr-theme]) { ${variables(PR_SKELETON_COLORS.dark)} } }
body { margin: 0; background: var(--pr-sk-background); }
@keyframes pr-sk-shine { to { background-position-x: -200%; } }
.pr-sk { display: block; flex-shrink: 0; max-width: 100%; border-radius: 0.375rem; background: linear-gradient(90deg, var(--pr-sk-base), var(--pr-sk-shine), var(--pr-sk-base)) 0 0 / 200% 100%; animation: pr-sk-shine 1.4s ease-in-out infinite; }
@media (prefers-reduced-motion: reduce) { .pr-sk { animation: none; } }
.pr-sk--text { height: 0.875rem; width: 100%; }
.pr-sk--title { height: 2.5rem; width: min(22rem, 70%); }
.pr-sk--label { height: 0.875rem; width: 8rem; }
.pr-sk--field { height: 2.5rem; width: 100%; }
.pr-sk--textarea { height: 6rem; width: 100%; }
.pr-sk--button { height: 2.375rem; width: 9rem; display: inline-block; vertical-align: middle; }
.pr-sk--switch { height: 1.25rem; width: 2.25rem; border-radius: 999px; }
.pr-sk--icon { height: 2.25rem; width: 2.25rem; border-radius: 0.5rem; }
.pr-sk--block { height: 4rem; width: 100%; }
.pr-sk--circle { height: 2rem; width: 2rem; border-radius: 999px; }
.pr-sk-stack { display: flex; flex-direction: column; gap: 0.5rem; }
.pr-sk-row { display: flex; align-items: center; gap: 0.75rem; }
.pr-sk-page { display: none; }
#app[v-cloak] + .pr-sk-page { display: grid; grid-template-columns: auto minmax(0, 1fr); grid-template-rows: 3.75rem minmax(0, 1fr); min-height: 100svh; }
@media (scripting: none) { #app[v-cloak] + .pr-sk-page { display: none; } }
.pr-sk-page__navbar { grid-column: 1 / -1; background: var(--pr-sk-navbar); }
.pr-sk-page__sidebar { display: flex; flex-direction: column; gap: 1.25rem; width: 17.5rem; box-sizing: border-box; padding: 1.25rem 1rem; border-right: 1px solid var(--pr-sk-border); }
.pr-sk-page__content { display: flex; flex-direction: column; gap: 1.5rem; min-width: 0; padding: 2rem; }
.pr-sk-page__content--centered { grid-column: 1 / -1; box-sizing: border-box; width: 100%; max-width: 36rem; margin-inline: auto; padding: 4rem 1rem; }
.pr-sk-page__card { display: flex; flex-direction: column; gap: 0.75rem; padding: 1.5rem; border: 1px solid var(--pr-sk-border); border-radius: 0.5rem; }
@media (width < 48.75em) {
  .pr-sk-page__sidebar { width: min(4.375rem, max(70px, 20vw)); align-items: center; padding-inline: 0; }
  .pr-sk-page__sidebar::before { content: ""; box-sizing: border-box; flex-shrink: 0; align-self: stretch; height: 3.5rem; margin-top: -1.25rem; border-bottom: 1px solid var(--pr-sk-border); background: linear-gradient(var(--pr-sk-base), var(--pr-sk-base)) center / 2.25rem 1.75rem no-repeat; }
  .pr-sk-page__sidebar--no-menu-button::before { content: none; }
  .pr-sk-page__sidebar .pr-sk-stack { display: none; }
  .pr-sk-page__content { padding: 1rem; }
  .pr-sk-page__sidebar--drawer { display: none; }
  .pr-sk-page__sidebar--drawer ~ .pr-sk-page__content { grid-column: 1 / -1; }
}
.pr-sk-sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
`.trim()
}

export interface PrLoadFailedScriptOptions {
  /** `id` of the element Vue mounts on, hidden by `v-cloak` until then. Default `app`. */
  appId?: string
  /** Time (ms) left to a slow connection before the message shows. Default 15000. */
  timeout?: number
  /** Scripts whose failure says nothing about the page. Default: the OREMIS chat bubble. */
  ignore?: string
  message?: string
  reloadLabel?: string
}

/**
 * Script to inline in the layout, before the app's own: when that one does not load (a weak mobile
 * network, a file gone), Vue never mounts and the page would stay hidden, or on its skeleton, for
 * good. It then shows a message and a button to reload. If Vue starts after all, the message goes.
 *
 * Like `getPrThemeInitScript()`, an app writes it into a Blade partial at install. With a Content
 * Security Policy, the nonce goes on the tag: `<script nonce="{{ Vite::cspNonce() }}">`. The script
 * adds no markup and no `<style>` of its own, so it needs nothing else.
 */
export function getPrLoadFailedScript(options: PrLoadFailedScriptOptions = {}): string {
  // `<` escaped: a text could otherwise close the script it is written in.
  const settings = JSON.stringify({
    appId: options.appId ?? 'app',
    timeout: options.timeout ?? 15_000,
    ignore: options.ignore ?? '[data-oremis-chat]',
    message: options.message ?? prMessagesFr.loadFailed.page,
    reload: options.reloadLabel ?? prMessagesFr.loadFailed.reload,
  }).replaceAll('<', '\\u003c')

  return `(() => {
  const settings = ${settings};
  let shown = false;
  function show() {
    const app = document.getElementById(settings.appId);
    if (shown || !app || !app.hasAttribute('v-cloak')) return;
    shown = true;
    const box = document.createElement('div');
    box.setAttribute('data-prisme', 'load-failed');
    box.setAttribute('role', 'alert');
    box.style.cssText = 'box-sizing:border-box;max-width:36rem;margin:3rem auto;padding:1.5rem;border:1px solid #8291a7;border-radius:0.5rem;background:#fff;color:#0f172a;font:1rem/1.5 system-ui,sans-serif';
    const text = document.createElement('p');
    text.style.cssText = 'margin:0 0 1rem';
    text.textContent = settings.message;
    const button = document.createElement('button');
    button.type = 'button';
    button.style.cssText = 'min-height:2.75rem;padding:0.5rem 1rem;border:0;border-radius:0.375rem;background:#0d2c99;color:#fff;font:inherit;font-weight:600;cursor:pointer';
    button.textContent = settings.reload;
    button.addEventListener('click', () => location.reload());
    box.append(text, button);
    app.before(box);
    const skeleton = app.nextElementSibling;
    const hidesSkeleton = skeleton instanceof HTMLElement && skeleton.classList.contains('pr-sk-page');
    if (hidesSkeleton) skeleton.style.display = 'none';
    new MutationObserver((_, observer) => {
      if (app.hasAttribute('v-cloak')) return;
      observer.disconnect();
      box.remove();
      if (hidesSkeleton) skeleton.style.display = '';
    }).observe(app, { attributes: true, attributeFilter: ['v-cloak'] });
  }
  function whenRead() {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', show, { once: true });
    else show();
  }
  window.addEventListener('error', (event) => {
    const script = event.target;
    if (script instanceof HTMLScriptElement && script.type === 'module' && !script.matches(settings.ignore)) whenRead();
  }, true);
  setTimeout(whenRead, settings.timeout);
})();`
}

const bone = (shape: string, style?: string): VNode => h('span', { class: `pr-sk pr-sk--${shape}`, style, 'aria-hidden': 'true' })

const labelled = (shape: string, style?: string): Component => defineComponent(() => () => h('div', { class: 'pr-sk-stack' }, [bone('label'), bone(shape, style)]))

// The bar of text gives way in a narrow column. Inline: the styles an app wrote at its last install do not.
const line = (shape: string, size: string): VNode => h('div', { class: 'pr-sk-row' }, [bone(shape, size), bone('text', 'width: 10rem; flex-shrink: 1')])

const inline = (shape: string, size: string): Component => defineComponent(() => () => line(shape, size))

/** A group of radios or boxes: two options, the fewest it can have, so the real one never pulls the page up. */
const options = (size: string): Component => defineComponent(() => () => h('div', { class: 'pr-sk-stack' }, [bone('label'), line('text', size), line('text', size)]))

// Vue renders a placeholder without the component's props: each one draws the usual shape of
// that component, not its content. A closed dialog only shows its trigger, a button. A component whose
// height is all in its props (a table, tabs) has none: a wrong height moves the page as much as no height.
// Only classes and inline styles: the CSS an app wrote at its last install must still draw them.
const shapes: Record<string, Component> = {
  PrSelect: labelled('field'),
  PrCombobox: labelled('field'),
  PrDatePicker: labelled('field'),
  PrNumberInput: labelled('field'),
  PrTextarea: labelled('textarea'),
  PrFileUpload: labelled('block', 'height: 8rem'),
  PrRadioGroup: options('width: 1.125rem; height: 1.125rem; border-radius: 999px'),
  PrCheckboxGroup: options('width: 1.125rem; height: 1.125rem'),
  PrCard: defineComponent(() => () => h('div', { class: 'pr-sk-page__card' }, [bone('label'), bone('text')])),
  PrSwitch: inline('switch', ''),
  PrCheckbox: inline('text', 'width: 1rem; height: 1rem'),
  PrDialog: defineComponent(() => () => bone('button')),
  PrAlertDialog: defineComponent(() => () => bone('button')),
}

/**
 * The placeholder of a lazily loaded Prisme component while its chunk loads, drawn with
 * `getPrSkeletonStyles()`'s classes, or undefined to leave the space empty (toasts, menus...):
 * `registerPrisme(app, { loading: prSkeletonFor })`.
 */
export function prSkeletonFor(name: string): Component | undefined {
  return shapes[name]
}

/**
 * A plain placeholder of the height you give, for a component of the app loaded on demand, or for one
 * `prSkeletonFor` does not know: `loadingComponent: prSkeletonBlock('12rem')`. Give the height it has
 * with little content: a page that grows a little disturbs less than one that shrinks.
 */
export function prSkeletonBlock(height = '4rem'): Component {
  return defineComponent(() => () => bone('block', `height: ${height}`))
}
