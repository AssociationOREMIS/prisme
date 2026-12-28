import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { LogOut } from '@lucide/vue'
import { expect, waitFor, within } from 'storybook/test'
import { PrButton, PrNavbar, PrNavbarUserMenu, PrNavigationMenu, PrQuickExit, PrThemeToggle } from '../../../../index'
import '../../navigation.stories.css'

const meta = {
  title: 'Navigation/Navbar',
  component: PrNavbar,
  tags: ['autodocs'],
  parameters: {
    prLayout: 'fullscreen',
  },
  args: {
    title: 'Navbar Title',
  },
  render: (args) => ({
    components: { PrNavbar },
    setup() {
      return { args }
    },
    template: '<div class="nav-story-navbar-frame"><PrNavbar v-bind="args" /></div>',
  }),
} satisfies Meta<typeof PrNavbar>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  args: {},
}

export const WithChildren: Story = {
  render: () => ({
    components: { PrButton, PrNavbar },
    template: `
      <div class="nav-story-navbar-frame">
        <PrNavbar title="Navbar Title">
          <PrButton>Button</PrButton>
        </PrNavbar>
      </div>
    `,
  }),
}

export const IconOnly: Story = {
  args: {
    title: 'Navbar Title',
    logoVariant: 'icon-only',
  },
}

export const WithDiagonalDivider: Story = {
  args: {
    title: 'Navbar Title',
    diagonalDivider: true,
  },
}

export const IconOnlyWithDiagonalDivider: Story = {
  args: {
    title: 'Navbar Title',
    logoVariant: 'icon-only',
    diagonalDivider: true,
  },
}

export const WithMobileLogo: Story = {
  args: {
    title: 'Navbar Title',
    logoSrc: '/oremis-logo.svg',
    mobileLogoSrc: '/oremis-icon.svg',
  },
}

export const ActionsVisibleOnMobile: Story = {
  render: () => ({
    components: { PrButton, PrNavbar },
    template: `
      <div class="nav-story-navbar-frame" style="width: min(390px, 100%);">
        <PrNavbar title="Navbar Title">
          <PrButton size="sm">Action</PrButton>
          <template #user>
            <span class="nav-story-avatar" aria-hidden="true">AD</span>
          </template>
        </PrNavbar>
      </div>
    `,
  }),
}

export const HideActionsOnMobile: Story = {
  args: {
    title: 'Navbar Title',
    hideActionsOnMobile: true,
  },
  render: (args) => ({
    components: { PrButton, PrNavbar },
    setup() {
      return { args }
    },
    template: `
      <div class="nav-story-navbar-frame" style="width: min(390px, 100%);">
        <PrNavbar v-bind="args">
          <PrButton size="sm">Action</PrButton>
        </PrNavbar>
      </div>
    `,
  }),
}

export const WithChildrenAndDiagonalDivider: Story = {
  render: () => ({
    components: { PrButton, PrNavbar },
    template: `
      <div class="nav-story-navbar-frame">
        <PrNavbar title="Navbar Title" diagonal-divider>
          <PrButton>Button</PrButton>
        </PrNavbar>
      </div>
    `,
  }),
}

// The header of a public site: a light rounded bar floating above the page, the color logo
// (white in the dark theme), the main navigation right after the brand.
export const Floating: Story = {
  render: () => ({
    components: { PrButton, PrNavbar, PrNavigationMenu, PrThemeToggle },
    setup() {
      const nav = [
        { label: 'Accueil', href: '#', active: true },
        { label: 'Comprendre', href: '#comprendre', active: false },
        { label: "Parler à quelqu'un", href: '#parler', active: false },
      ]
      return { nav, LogOut }
    },
    template: `
      <PrNavbar variant="floating" title="SOS Harcèlement" home-href="#">
        <template #nav>
          <PrNavigationMenu :items="nav" variant="subtle" aria-label="Navigation principale" />
        </template>
        <template #user>
          <PrButton variant="danger" size="sm" :icon="LogOut">Quitter vite</PrButton>
          <PrThemeToggle />
        </template>
      </PrNavbar>
    `,
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvasElement.querySelector('.pr-navbar--floating')).not.toBeNull()
    await expect(canvas.getByRole('navigation', { name: 'Navigation principale' })).toBeTruthy()
    await expect(canvas.getByRole('link', { name: 'Accueil' }).getAttribute('aria-current')).toBe('page')
  },
}

// A public site's bar centered on the width of its sections (`width="wide"`, as PrContainer). Below
// 780 px it stays on one line: the navigation and the call to action go into the menu (☰), the
// `user` slot (« Quitter vite », theme) stays in the bar. Narrow the window to see it.
export const FloatingWithMobileMenu: Story = {
  render: () => ({
    components: { PrButton, PrNavbar, PrNavbarUserMenu, PrNavigationMenu, PrQuickExit, PrThemeToggle },
    setup() {
      const nav = [
        { label: 'Accueil', href: '#', active: true },
        { label: 'Adhérer', href: '#adherer', active: false },
        { label: 'Nous contacter', href: '#contact', active: false },
      ]
      return { nav }
    },
    template: `
      <PrNavbar variant="floating" title="Adhésion" home-href="#" width="wide">
        <template #nav>
          <PrNavigationMenu :items="nav" variant="subtle" aria-label="Navigation principale" />
        </template>
        <template #actions>
          <PrButton variant="ghost" href="#benevole">Je deviens bénévole</PrButton>
        </template>
        <template #user>
          <PrThemeToggle />
        </template>
      </PrNavbar>
    `,
  }),
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector('.pr-navbar__inner')?.classList.contains('pr:max-w-[80rem]')).toBe(true)
    await expect(canvasElement.querySelector('.pr-navbar__menu')).not.toBeNull()
  },
}

// `layout` places each zone: here the call to action right after the navigation, the theme alone at
// the end (`spacer` takes the free room), and a zone of the app's own (`#help`) before it. The same
// prop works on the dark bar of the apps.
export const CustomLayout: Story = {
  render: () => ({
    components: { PrButton, PrNavbar, PrNavigationMenu, PrThemeToggle },
    setup() {
      const nav = [
        { label: 'Accueil', href: '#', active: true },
        { label: "S'informer", href: '#informer', active: false },
        { label: 'Nous contacter', href: '#contact', active: false },
      ]
      return { nav }
    },
    template: `
      <PrNavbar variant="floating" title="" home-href="#" :layout="['brand', 'nav', 'actions', 'spacer', 'help', 'user']">
        <template #nav>
          <PrNavigationMenu :items="nav" variant="subtle" aria-label="Navigation principale" />
        </template>
        <template #actions>
          <PrButton size="sm" href="#signaler">Faire un signalement</PrButton>
        </template>
        <template #help>
          <PrButton variant="ghost" size="sm" href="#aide">Aide</PrButton>
        </template>
        <template #user>
          <PrThemeToggle />
        </template>
      </PrNavbar>
    `,
  }),
  play: async ({ canvasElement }) => {
    const zones = [...canvasElement.querySelectorAll('.pr-navbar__inner > div:not(.pr-navbar__menu)')]
    await expect(zones.map((zone) => [...zone.classList].find((name) => /^pr-navbar__(brand|nav|actions|user|zone)$/.test(name)))).toEqual(['pr-navbar__brand', 'pr-navbar__nav', 'pr-navbar__actions', 'pr-navbar__zone', 'pr-navbar__user'])
    await expect(canvasElement.querySelector('.pr-navbar__zone--help')?.classList.contains('pr:ms-auto')).toBe(true)
  },
}

const siteNav = [
  { label: 'Accueil', href: '#', active: true },
  { label: "S'informer", href: '#informer', active: false },
  { label: 'Agir avec nous', href: '#agir', active: false },
  { label: 'Nous contacter', href: '#contact', active: false },
]

/** The bar of a public site with a volunteer logged in, above a page that scrolls. */
function siteBar(props = '', title = ''): Story['render'] {
  return () => ({
    components: { PrButton, PrNavbar, PrNavbarUserMenu, PrNavigationMenu, PrThemeToggle },
    setup: () => ({ siteNav }),
    template: `
      <PrNavbar variant="floating" title="${title}" home-href="#" ${props}>
        <template #nav>
          <PrNavigationMenu :items="siteNav" variant="subtle" aria-label="Navigation principale" />
        </template>
        <template #actions>
          <PrButton size="sm" href="#signaler">Faire un signalement</PrButton>
        </template>
        <template #user>
          <PrNavbarUserMenu name="Camille MARTIN" />
          <PrThemeToggle />
        </template>
      </PrNavbar>
      <div style="height: 120rem;" />
    `,
  })
}

function viewport(name: string, width: number, height: number) {
  return {
    parameters: { prLayout: 'fullscreen', viewport: { options: { [name]: { name, styles: { width: `${width}px`, height: `${height}px` } } } } },
    globals: { viewport: { value: name } },
  }
}

// A logo of 139 px, the widest that holds beside the account, the theme and the menu at 320 px.
const wideLogo = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 116 30"><rect y="5" width="116" height="20" rx="4" fill="#0060a1"/></svg>')}`

// A 320 px screen (WCAG 1.4.10): the account used to be drawn over the logo.
export const FloatingSmallPhone: Story = {
  ...viewport('smallPhone', 320, 640),
  render: siteBar(`logo-src="${wideLogo}" logo-src-dark="${wideLogo}"`),
  play: async ({ canvasElement }) => {
    const box = (selector: string) => canvasElement.querySelector(selector)!.getBoundingClientRect()
    // The logo has its width once loaded.
    await waitFor(() => expect(box('.pr-navbar__logo').width).toBeGreaterThan(100))
    const logo = box('.pr-navbar__logo')
    const user = box('.pr-navbar__user')
    await expect(user.left >= logo.right || user.top >= logo.bottom).toBe(true)
    await expect(box('.pr-navbar__menu').right).toBeLessThanOrEqual(box('.pr-navbar__inner').right)
    // The logo, the account, the theme and the menu hold on one line: the bar stays low.
    await expect(user.top).toBeLessThan(logo.bottom)
  },
}

// The title counts for its longest word: the account goes under the logo before « Formation » is cut.
export const FloatingTitleOnPhone: Story = {
  ...viewport('phone455', 455, 740),
  render: siteBar('', 'Formation'),
  play: async ({ canvasElement }) => {
    const box = (selector: string) => canvasElement.querySelector(selector)!.getBoundingClientRect()
    await waitFor(() => expect(box('.pr-navbar__logo').width).toBeGreaterThan(100))
    await document.fonts.ready
    const range = document.createRange()
    range.selectNodeContents(canvasElement.querySelector('.pr-navbar__title')!)
    await expect(new Set(Array.from(range.getClientRects(), line => Math.round(line.top))).size).toBe(1)
    await expect(box('.pr-navbar__user').left >= box('.pr-navbar__title').right || box('.pr-navbar__user').top >= box('.pr-navbar__title').bottom).toBe(true)
  },
}

// The brand between two spacers: on a narrow phone, the bar takes two lines rather than cover the logo.
export const FloatingCenteredBrandOnPhone: Story = {
  ...viewport('phone360', 360, 740),
  render: () => ({
    components: { PrButton, PrNavbar, PrNavigationMenu, PrThemeToggle },
    setup: () => ({ siteNav }),
    template: `
      <PrNavbar variant="floating" title="" home-href="#" :layout="['nav', 'spacer', 'brand', 'spacer', 'user']">
        <template #nav><PrNavigationMenu :items="siteNav" variant="subtle" aria-label="Navigation principale" /></template>
        <template #user><PrButton variant="danger" size="sm">Quitter vite</PrButton><PrThemeToggle /></template>
      </PrNavbar>
    `,
  }),
  play: async ({ canvasElement }) => {
    const box = (selector: string) => canvasElement.querySelector(selector)!.getBoundingClientRect()
    await waitFor(() => expect(box('.pr-navbar__logo').width).toBeGreaterThan(100))
    await expect(box('.pr-navbar__user').left >= box('.pr-navbar__logo').right || box('.pr-navbar__user').top >= box('.pr-navbar__logo').bottom).toBe(true)
  },
}

// « Quitter vite » in the bar, on phones of every width: it never covers the logo, and the menu button
// stays beside it, on the logo's line or under it (it went alone on a second line at 360 and 375 px).
const quickExitPhone = (width: number): Story => ({
  ...viewport(`phone${width}`, width, 740),
  render: Floating.render,
  play: async ({ canvasElement }) => {
    const box = (selector: string) => canvasElement.querySelector(selector)!.getBoundingClientRect()
    await waitFor(() => expect(box('.pr-navbar__logo').width).toBeGreaterThan(100))
    const logo = box('.pr-navbar__logo')
    const exit = within(canvasElement).getByRole('button', { name: 'Quitter vite' }).getBoundingClientRect()
    const menu = box('.pr-navbar__menu')
    await expect(exit.left >= logo.right || exit.top >= logo.bottom).toBe(true)
    await expect(Math.abs((menu.top + menu.bottom) / 2 - (exit.top + exit.bottom) / 2)).toBeLessThan(2)
    await expect(menu.left).toBeGreaterThan(exit.right)
    await expect(menu.right).toBeLessThanOrEqual(box('.pr-navbar__inner').right)
  },
})
export const FloatingQuickExit360: Story = quickExitPhone(360)
export const FloatingQuickExit375: Story = quickExitPhone(375)
export const FloatingQuickExit390: Story = quickExitPhone(390)
export const FloatingQuickExit412: Story = quickExitPhone(412)

// `menu-until="tablet"`: the menu up to 1024 px, for a bar whose links would take two lines there.
export const FloatingMenuUntilTablet: Story = {
  ...viewport('tablet', 820, 1180),
  render: siteBar('menu-until="tablet"'),
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole('button', { name: 'Menu' })).toBeVisible()
    await expect(canvasElement.querySelector('.pr-navbar__nav')).not.toBeVisible()
    await expect(canvasElement.querySelector<HTMLElement>('.pr-navbar')!.offsetHeight).toBeLessThan(130)
  },
}

// On two lines in a low window, the bar would hide a third of the page: it no longer follows the scroll.
export const FloatingTooTall: Story = {
  ...viewport('lowWindow', 820, 540),
  render: siteBar(),
  play: async ({ canvasElement }) => {
    const bar = canvasElement.querySelector<HTMLElement>('.pr-navbar')!
    await waitFor(() => expect(getComputedStyle(bar).position).toBe('relative'))
    await expect(getComputedStyle(document.documentElement).scrollPaddingTop).toBe('8px')
  },
}

// An app that sticks the bar under a bar of its own (`top`): on a short screen, where the bar no
// longer follows the scroll, that offset must not push it over the page.
export const FloatingUnderAnotherBar: Story = {
  ...viewport('shortScreen', 1280, 480),
  render: () => ({
    components: { PrNavbar },
    template: `
      <component :is="'style'">.nav-story-admin-bar ~ .pr-navbar.pr-navbar--floating { top: 2.5rem; }</component>
      <div class="nav-story-admin-bar" style="height: 2.5rem;">Administration</div>
      <PrNavbar variant="floating" title="" home-href="#" />
      <main style="height: 120rem;">Contenu</main>
    `,
  }),
  play: async ({ canvasElement }) => {
    const bar = canvasElement.querySelector('.pr-navbar')!
    await expect(getComputedStyle(bar).position).toBe('relative')
    await expect(bar.getBoundingClientRect().bottom).toBeLessThanOrEqual(within(canvasElement).getByRole('main').getBoundingClientRect().top)
  },
}

// The login page of an app: the logo and the theme button only, which hold on one line at 300 px
// (as wide, for the breakpoints in em, as a phone of 360 px with a text of 20 px).
export const FloatingLogoAndTheme: Story = {
  ...viewport('narrowPhone', 300, 640),
  render: () => ({
    components: { PrNavbar, PrThemeToggle },
    template: `
      <PrNavbar variant="floating" title="Formation" :layout="['brand', 'spacer', 'user']">
        <template #user><PrThemeToggle /></template>
      </PrNavbar>
    `,
  }),
  play: async ({ canvasElement }) => {
    const box = (selector: string) => canvasElement.querySelector(selector)!.getBoundingClientRect()
    await waitFor(() => expect(box('.pr-navbar__logo').width).toBeGreaterThan(100))
    await expect(box('.pr-navbar__user').top).toBeLessThan(box('.pr-navbar__logo').bottom)
    await expect(box('.pr-navbar__user').left).toBeGreaterThanOrEqual(box('.pr-navbar__logo').right)
  },
}
