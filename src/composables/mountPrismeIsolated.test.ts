// @vitest-environment jsdom
//
// Needs a real DOM (attachShadow, document.body) that the rest of Prisme's
// unit tests (plain `environment: 'node'`) don't require.
import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h } from 'vue'
import { PrPagination } from '../components/molecules/Pagination'
import { PrPopover } from '../components/molecules/Popover'
import { mountPrismeIsolated, type PrIsolatedMountOptions } from './mountPrismeIsolated'

describe('mountPrismeIsolated', () => {
  afterEach(() => {
    document.documentElement.removeAttribute('data-pr-theme')
    document.body.innerHTML = ''
  })

  it('mounts the component inside a shadow root attached to the target', () => {
    const target = document.createElement('div')
    document.body.appendChild(target)

    const Hello = defineComponent({
      props: { name: { type: String, required: true } },
      setup: (props) => () => h('p', `Hello ${props.name}`),
    })

    const { shadowRoot } = mountPrismeIsolated(Hello, target, {
      props: { name: 'Prisme' },
    })

    expect(target.shadowRoot).toBe(shadowRoot)
    expect(shadowRoot.textContent).toContain('Hello Prisme')
  })

  it('injects the given styles into the shadow root, not the document', () => {
    const target = document.createElement('div')
    document.body.appendChild(target)

    const Empty = defineComponent({ setup: () => () => h('div') })

    const { shadowRoot } = mountPrismeIsolated(Empty, target, {
      styles: '.pr-marker { color: red; }',
    })

    const styleTag = shadowRoot.querySelector('style')
    expect(styleTag?.textContent).toContain('.pr-marker')
    expect(document.head.innerHTML).not.toContain('.pr-marker')
  })

  it('does not inject a style tag when no styles are given', () => {
    const target = document.createElement('div')
    document.body.appendChild(target)

    const Empty = defineComponent({ setup: () => () => h('div') })

    const { shadowRoot } = mountPrismeIsolated(Empty, target)

    expect(shadowRoot.querySelector('style')).toBeNull()
  })

  it('unmount() tears down the mounted app', () => {
    const target = document.createElement('div')
    document.body.appendChild(target)

    const Hello = defineComponent({ setup: () => () => h('p', 'Hi') })

    const { shadowRoot, unmount } = mountPrismeIsolated(Hello, target)
    expect(shadowRoot.textContent).toContain('Hi')

    unmount()
    expect(shadowRoot.textContent).not.toContain('Hi')
  })

  it('mounts again on the same target after unmount()', () => {
    const target = document.createElement('div')
    const Hello = defineComponent({ props: { name: { type: String, required: true } }, setup: props => () => h('p', `Hello ${props.name}`) })

    const first = mountPrismeIsolated(Hello, target, { styles: '.pr-marker{}', props: { name: 'one' } })
    first.unmount()
    expect(first.shadowRoot.childNodes).toHaveLength(0)

    const second = mountPrismeIsolated(Hello, target, { styles: '.pr-marker{}', props: { name: 'two' } })
    // A late second call does not take the new component away.
    first.unmount()

    expect(second.shadowRoot).toBe(target.shadowRoot)
    expect(second.shadowRoot.querySelectorAll('style')).toHaveLength(1)
    expect(second.shadowRoot.querySelector('p')?.textContent).toBe('Hello two')
  })

  it('refuses a target already in use', () => {
    const target = document.createElement('div')
    const Hello = defineComponent({ setup: () => () => h('p', 'Hi') })
    mountPrismeIsolated(Hello, target)

    expect(() => mountPrismeIsolated(Hello, target)).toThrow()
    expect(target.shadowRoot?.querySelectorAll('p')).toHaveLength(1)
  })

  it('gives the components the French texts, or those of the messages option', () => {
    const previousLabel = (messages?: PrIsolatedMountOptions['messages']) => {
      const { shadowRoot } = mountPrismeIsolated(PrPagination, document.createElement('div'), { props: { pageCount: 3 }, messages })
      return shadowRoot.querySelector('.pr-pagination__prev')?.getAttribute('aria-label')
    }

    expect(previousLabel()).toBe('Page précédente')
    expect(previousLabel({ pagination: { previous: 'Avant' } })).toBe('Avant')
  })

  describe('theme option', () => {
    const Empty = defineComponent({ setup: () => () => h('div') })

    // MutationObserver callbacks run as a microtask.
    const flushObservers = () => new Promise(resolve => setTimeout(resolve))

    it('leaves the host attribute untouched when omitted', () => {
      const target = document.createElement('div')
      target.dataset.prTheme = 'light'
      document.documentElement.dataset.prTheme = 'dark'

      mountPrismeIsolated(Empty, target)

      expect(target.dataset.prTheme).toBe('light')
    })

    it('sets a fixed theme on the host, ignoring <html>', async () => {
      const target = document.createElement('div')
      document.documentElement.dataset.prTheme = 'light'

      mountPrismeIsolated(Empty, target, { theme: 'dark' })
      expect(target.dataset.prTheme).toBe('dark')

      document.documentElement.dataset.prTheme = 'light'
      await flushObservers()
      expect(target.dataset.prTheme).toBe('dark')
    })

    it("'document' mirrors <html data-pr-theme> and follows its changes", async () => {
      const target = document.createElement('div')
      document.documentElement.dataset.prTheme = 'dark'

      mountPrismeIsolated(Empty, target, { theme: 'document' })
      expect(target.dataset.prTheme).toBe('dark')

      document.documentElement.dataset.prTheme = 'light'
      await flushObservers()
      expect(target.dataset.prTheme).toBe('light')

      document.documentElement.removeAttribute('data-pr-theme')
      await flushObservers()
      expect(target.hasAttribute('data-pr-theme')).toBe(false)
    })

    it("'document' stops following <html> after unmount()", async () => {
      const target = document.createElement('div')
      document.documentElement.dataset.prTheme = 'light'

      const { unmount } = mountPrismeIsolated(Empty, target, { theme: 'document' })
      unmount()

      document.documentElement.dataset.prTheme = 'dark'
      await flushObservers()
      expect(target.dataset.prTheme).toBe('light')
    })
  })
})

describe('mountPrismeIsolated @property rules', () => {
  it('copies them into the document once, where the browser applies them', () => {
    const styles = '@property --tw-border-style{syntax:"*";inherits:false;initial-value:solid}\n.pr-card{border-style:var(--tw-border-style)}'
    const first = document.createElement('div')
    const second = document.createElement('div')
    document.body.append(first, second)

    mountPrismeIsolated(defineComponent({ render: () => h('p') }), first, { styles })
    mountPrismeIsolated(defineComponent({ render: () => h('p') }), second, { styles })

    const copies = document.head.querySelectorAll('style[data-prisme-properties]')
    expect(copies).toHaveLength(1)
    expect(copies[0].textContent).toContain('@property --tw-border-style')
    expect(copies[0].textContent).not.toContain('.pr-card')
  })

  it('teleports the floating parts inside the shadow root, where Prisme\'s styles reach them', async () => {
    const target = document.createElement('div')
    document.body.appendChild(target)

    const WithPopover = defineComponent({
      setup: () => () => h(PrPopover, { defaultOpen: true }, {
        trigger: () => h('button', { type: 'button' }, 'Ouvrir'),
        default: () => h('p', { class: 'popover-text' }, 'Contenu du popover'),
      }),
    })

    // jsdom has no ResizeObserver, which the popover's positioning uses.
    globalThis.ResizeObserver ??= class { observe() {} unobserve() {} disconnect() {} } as unknown as typeof ResizeObserver
    const { shadowRoot, portalTarget } = mountPrismeIsolated(WithPopover, target)

    expect(portalTarget.parentNode).toBe(shadowRoot)
    await vi.waitFor(() => expect(portalTarget.querySelector('.popover-text')?.textContent).toBe('Contenu du popover'))
    expect(document.body.querySelector('.popover-text')).toBeNull()
  })
})
