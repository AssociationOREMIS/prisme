// @vitest-environment jsdom
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { mount } from '@vue/test-utils'
import { defineComponent } from 'vue'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Folder, Inbox } from '@lucide/vue'
import { mountPrismeIsolated } from '../../../composables/mountPrismeIsolated'
import { PrNavbar } from '../../layouts/Navbar'
import { PrSidebar, PrSidebarItem, PrSidebarSection, PrSidebarSubItem } from '.'

beforeEach(() => {
  // A phone: the sidebar is a rail that opens as a flyout over the page.
  vi.stubGlobal('matchMedia', (query: string) => ({ matches: true, media: query, addEventListener() {}, removeEventListener() {} }))
})

afterEach(() => {
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
})

function mountPage() {
  const Page = defineComponent({
    components: { PrSidebar },
    template: '<div><PrSidebar><a href="/benevoles">Bénévoles</a></PrSidebar><button id="outside">Contenu</button></div>',
  })
  const wrapper = mount(Page, { attachTo: document.body })
  const aside = () => wrapper.find('.pr-sidebar').attributes('data-mobile-expanded')
  return { wrapper, aside }
}

describe('PrSidebar mobile flyout', () => {
  it('closes when the focus leaves it', async () => {
    const { wrapper, aside } = mountPage()
    await wrapper.find('.pr-sidebar__collapse').trigger('click')
    expect(aside()).toBe('true')

    await wrapper.find('.pr-sidebar').trigger('focusout', { relatedTarget: wrapper.find('#outside').element })

    expect(aside()).toBe('false')
  })

  it('stays open while the focus moves inside it', async () => {
    const { wrapper, aside } = mountPage()
    await wrapper.find('.pr-sidebar__collapse').trigger('click')

    await wrapper.find('.pr-sidebar').trigger('focusout', { relatedTarget: wrapper.find('a').element })

    expect(aside()).toBe('true')
  })

  it('closes with Escape', async () => {
    const { wrapper, aside } = mountPage()
    await wrapper.find('.pr-sidebar__collapse').trigger('click')

    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    await wrapper.vm.$nextTick()

    expect(aside()).toBe('false')
  })
})

describe('PrSidebarSection', () => {
  function mountSections() {
    const Page = defineComponent({
      components: { PrSidebar, PrSidebarSection },
      template: `
        <PrSidebar>
          <PrSidebarSection label="Chat"><a href="/conversations">Conversations</a></PrSidebarSection>
          <PrSidebarSection label="Administration"><a href="/journal">Journal</a></PrSidebarSection>
        </PrSidebar>
      `,
    })
    return mount(Page, { attachTo: document.body })
  }

  it('names the group of entries with its label', () => {
    const wrapper = mountSections()
    const group = wrapper.findAll('[role="group"]')[1]

    const label = document.getElementById(group.attributes('aria-labelledby')!)

    expect(label?.textContent?.trim()).toBe('Administration')
  })

  it('shows a line instead of the label in the phone rail, and the label once opened', async () => {
    const wrapper = mountSections()
    expect(wrapper.find('.pr-sidebar-section__divider').exists()).toBe(true)
    expect(wrapper.find('.pr-sidebar-section__label').classes()).toContain('pr:sr-only')

    await wrapper.find('.pr-sidebar__collapse').trigger('click')

    expect(wrapper.find('.pr-sidebar-section__divider').exists()).toBe(false)
    expect(wrapper.find('.pr-sidebar-section__label').classes()).not.toContain('pr:sr-only')
  })
})

describe('PrSidebar on a short screen', () => {
  it('sticks to the top of the window once the navbar no longer follows the scroll', () => {
    const { wrapper } = mountPage()
    const classes = wrapper.find('.pr-sidebar').classes()
    // The navbar's height, which places the sidebar and gives its height, no longer counts (measured
    // in the browser by the stories « Phone on its side »).
    expect(classes).toContain('pr:top-[var(--pr-navbar-height)]')
    expect(classes).toContain('pr:h-[calc(100svh-var(--pr-navbar-height))]')
    expect(classes).toContain('pr:[@media(max-height:31.25em)]:[--pr-navbar-height:0rem]')
  })
})

describe('PrSidebar breakpoints', () => {
  it('follow the text size of the browser, one rule for the script, the classes and the styles', () => {
    const query = vi.fn((media: string) => ({ matches: true, media, addEventListener() {}, removeEventListener() {} }))
    vi.stubGlobal('matchMedia', query)
    const { wrapper } = mountPage()

    expect(new Set(query.mock.calls.map(([media]) => media))).toEqual(new Set(['not all and (min-width: 48.75em)']))
    expect(wrapper.find('.pr-sidebar').attributes('class')).not.toMatch(/max-\[\d+px\]|max-height:\d+px/)
    for (const file of ['styles/layout.css', 'styles/rtl.css', 'skeleton.ts']) {
      const source = readFileSync(path.resolve('src', file), 'utf8')
      expect(source.match(/@media \([^)]*\dpx\)/g)?.filter(rule => !rule.includes('1024px')) ?? [], file).toEqual([])
    }
  })
})

describe('PrSidebar counters', () => {
  it('grow with the text of the page', () => {
    const wrapper = mount(PrSidebarItem, { props: { icon: Folder, label: 'Dossiers', href: '/dossiers', badgeCount: 128 } })
    expect(wrapper.find('.pr-sidebar-item__badge').text()).toBe('99+')
    expect(wrapper.find('.pr-sidebar-item__badge').attributes('class')).toMatch(/pr:text-\[[\d.]+rem\]/)
  })
})

describe('PrSidebarItem with sub-items in a narrow sidebar', () => {
  function mountMenu(sidebar: Record<string, unknown> = {}, item: Record<string, unknown> = {}) {
    return mount(defineComponent({
      components: { PrSidebar, PrSidebarItem, PrSidebarSubItem },
      setup: () => ({ sidebar, item, Folder, Inbox }),
      template: `
        <PrSidebar v-bind="sidebar">
          <PrSidebarItem :icon="Folder" label="Dossiers" v-bind="item">
            <PrSidebarSubItem :icon="Inbox" label="Mes dossiers" href="/dossiers" />
          </PrSidebarItem>
        </PrSidebar>
      `,
    }), { attachTo: document.body })
  }
  const press = (wrapper: ReturnType<typeof mountMenu>) => wrapper.find('button.pr-sidebar-item__link').trigger('click')

  it.each([true, false])('opens the menu on its sub-items on a phone (open by default: %s)', async (defaultExpanded) => {
    const wrapper = mountMenu({}, { defaultExpanded })
    expect(wrapper.find('button.pr-sidebar-item__link').attributes('aria-expanded')).toBe('false')

    await press(wrapper)

    expect(wrapper.find('.pr-sidebar').attributes('data-mobile-expanded')).toBe('true')
    expect(wrapper.find('.pr-sidebar-item').attributes('data-expanded')).toBe('true')
    expect(wrapper.find('button.pr-sidebar-item__link').attributes('aria-expanded')).toBe('true')

    // Once the menu is open, a press folds them as before.
    await press(wrapper)
    expect(wrapper.find('.pr-sidebar-item').attributes('data-expanded')).toBe('false')
  })

  it('widens a folded menu on a computer, unless it has no button to fold it back', async () => {
    vi.stubGlobal('matchMedia', (media: string) => ({ matches: false, media, addEventListener() {}, removeEventListener() {} }))
    const wrapper = mountMenu({ defaultCollapsed: true }, { defaultExpanded: true })
    await press(wrapper)
    expect(wrapper.find('.pr-sidebar').attributes('data-collapsed')).toBe('false')
    expect(wrapper.find('.pr-sidebar-item').attributes('data-expanded')).toBe('true')

    const fixed = mountMenu({ defaultCollapsed: true, collapsible: false })
    await press(fixed)
    expect(fixed.find('.pr-sidebar').attributes('data-collapsed')).toBe('true')
  })

  it('leaves a controlled entry to the app', async () => {
    const wrapper = mountMenu({}, { expanded: false })
    await press(wrapper)

    expect(wrapper.findComponent(PrSidebarItem).emitted('update:expanded')).toEqual([[true]])
    expect(wrapper.find('.pr-sidebar-item').attributes('data-expanded')).toBe('false')
  })
})

describe('PrSidebar on a phone', () => {
  it('starts with a button that reads « Menu », then « Fermer le menu »', async () => {
    const { wrapper } = mountPage()
    const button = wrapper.find('.pr-sidebar > :first-child')
    expect(button.text()).toBe('Menu')
    expect(button.attributes('aria-expanded')).toBe('false')
    expect(wrapper.findAll('.pr-sidebar__collapse')).toHaveLength(1)

    await button.trigger('click')

    expect(button.text()).toBe('Fermer le menu')
    expect(button.attributes('aria-expanded')).toBe('true')
  })
})

describe('PrSidebar with `collapsible` off on a phone', () => {
  it('has a close button while an entry holds it open, then gives the focus back to that entry', async () => {
    const Page = defineComponent({
      components: { PrSidebar, PrSidebarItem },
      template: '<PrSidebar :collapsible="false"><PrSidebarItem label="Dossiers"><PrSidebarItem label="Mes dossiers" href="/mine" /></PrSidebarItem></PrSidebar>',
    })
    const wrapper = mount(Page, { attachTo: document.body })
    expect(wrapper.find('.pr-sidebar__collapse').exists()).toBe(false)

    const entry = wrapper.find('button')
    entry.element.focus()
    await entry.trigger('click')
    const close = wrapper.find<HTMLElement>('.pr-sidebar__collapse')
    expect(close.text()).toBe('Fermer le menu')

    close.element.focus()
    await close.trigger('click')
    expect(wrapper.find('.pr-sidebar').attributes('data-mobile-expanded')).toBe('false')
    expect(wrapper.find('.pr-sidebar__collapse').exists()).toBe(false)
    expect(document.activeElement).toBe(entry.element)
  })
})

describe('PrSidebar mobile="drawer"', () => {
  // As in a Blade page with islands: two apps, nothing in common but the page.
  function mountIslands(mobile?: 'drawer') {
    const navbar = mount(PrNavbar, { attachTo: document.body })
    const sidebar = mount(PrSidebar, { props: { mobile }, slots: { default: '<a href="/benevoles">Bénévoles</a>' }, attachTo: document.body })
    return { navbar, sidebar, open: () => sidebar.find('.pr-sidebar').attributes('data-mobile-expanded') }
  }
  const flush = () => new Promise(resolve => setTimeout(resolve))

  it('adds nothing to the navbar by default', async () => {
    const { navbar } = mountIslands()
    await flush()
    expect(navbar.find('button').exists()).toBe(false)
  })

  it('opens from the « Menu » button of the navbar, and gives it the focus back', async () => {
    const { navbar, sidebar, open } = mountIslands('drawer')
    await flush()
    const button = navbar.find('.pr-navbar__sidebar-button')
    expect(button.text()).toBe('Menu')
    expect(button.attributes('aria-expanded')).toBe('false')

    await button.trigger('click')
    await flush()
    expect(open()).toBe('true')
    expect(button.attributes('aria-expanded')).toBe('true')
    expect(document.activeElement).toBe(sidebar.find('.pr-sidebar__collapse').element)

    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    await flush()
    expect(open()).toBe('false')
    expect(document.activeElement).toBe(button.element)

    sidebar.unmount()
    await flush()
    expect(navbar.find('.pr-navbar__sidebar-button').exists()).toBe(false)
  })

  it('closes from the same button, although the press takes the focus out of the menu first', async () => {
    const { navbar, open } = mountIslands('drawer')
    await flush()
    const button = navbar.find('.pr-navbar__sidebar-button')
    await button.trigger('click')
    await flush()

    ;(button.element as HTMLElement).focus()
    await button.trigger('click')

    expect(open()).toBe('false')
  })

  // Each island in a shadow root of its own (mountPrismeIsolated): the document only sees the hosts.
  function mountIsolatedIslands() {
    const [navbar, sidebar] = [PrNavbar, PrSidebar].map((component) => {
      const host = document.body.appendChild(document.createElement('div'))
      return mountPrismeIsolated(component, host, { props: component === PrSidebar ? { mobile: 'drawer' } : {} }).shadowRoot
    })
    return {
      navbar: navbar!,
      menu: () => navbar!.querySelector<HTMLElement>('.pr-navbar__sidebar-button')!,
      panel: sidebar!.querySelector<HTMLElement>('.pr-sidebar')!,
    }
  }

  it('gives the focus back to its button inside a shadow root', async () => {
    const { navbar, menu, panel } = mountIsolatedIslands()
    await flush()
    menu().click()
    await flush()
    expect(panel.dataset.mobileExpanded).toBe('true')

    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    await flush()

    expect(panel.dataset.mobileExpanded).toBe('false')
    expect(navbar.activeElement).toBe(menu())
  })

  it('closes from the same button when that button sits in another shadow root', async () => {
    const { navbar, menu, panel } = mountIsolatedIslands()
    await flush()
    menu().click()
    await flush()

    // What the browser reports there: the host of the button, not the button.
    panel.dispatchEvent(new FocusEvent('focusout', { relatedTarget: navbar.host, bubbles: true }))
    menu().click()
    await flush()

    expect(panel.dataset.mobileExpanded).toBe('false')
  })
})
