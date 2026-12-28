import type { Meta, StoryObj } from '@storybook/vue3-vite'
import axe from 'axe-core'
import { expect, userEvent, waitFor, within } from 'storybook/test'
import { History, LogOut, MapPin } from '@lucide/vue'
import { PrNavbar, PrNavbarUserMenu } from '../../../../index'
import '../../navigation.stories.css'
import { IDENTICON, PHOTO } from '../../atoms/Avatar/avatarSamples'

const meta = {
  title: 'Navigation/NavbarUserMenu',
  component: PrNavbarUserMenu,
  tags: ['autodocs'],
  parameters: {
    prLayout: 'fullscreen',
  },
  args: {
    name: 'Jean Dupont',
    identifier: 'CIB1234',
    email: 'jean.dupont@oremis.fr',
    roles: ['Bénévole', 'Coordinateur'],
  },
} satisfies Meta<typeof PrNavbarUserMenu>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: (args) => ({
    components: { History, LogOut, PrNavbar, PrNavbarUserMenu },
    setup() {
      return { args }
    },
    template: `
      <div class="nav-story-navbar-frame">
        <PrNavbar brand-label="OREMIS">
          <template #user>
            <PrNavbarUserMenu v-bind="args">
              <template #default="{ item, separator, itemClass, dangerItemClass, separatorClass }">
                <component :is="item" :class="itemClass">
                  <History :size="16" aria-hidden="true" />
                  Mes demandes
                </component>
                <component :is="separator" :class="separatorClass" />
                <component :is="item" :class="dangerItemClass">
                  <LogOut :size="16" aria-hidden="true" />
                  Déconnexion
                </component>
              </template>
            </PrNavbarUserMenu>
          </template>
        </PrNavbar>
      </div>
    `,
  }),
  // The header (name, email, roles) is no menu item: axe checks the open menu's ARIA (required children,
  // allowed roles and attributes), then the menu is closed for the page check, which a modal menu's
  // aria-hidden page would fail.
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole('button', { name: /Jean Dupont/ }))
    const menu = await waitFor(() => within(document.body).getByRole('menu'))
    const header = document.getElementById(menu.getAttribute('aria-describedby') ?? '')
    await expect(header).toHaveTextContent('jean.dupont@oremis.fr')
    await expect(within(menu).getAllByRole('menuitem').map(item => item.textContent?.trim())).toEqual(['Mes demandes', 'Déconnexion'])

    const results = await axe.run(menu, { runOnly: { type: 'tag', values: ['cat.aria', 'wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'] } })
    await expect(results.violations.map(violation => violation.id)).toEqual([])

    await userEvent.keyboard('{Escape}')
    await waitFor(() => expect(within(document.body).queryByRole('menu')).toBeNull())
  },
}

export const WithExtraItem: Story = {
  render: (args) => ({
    components: { History, LogOut, MapPin, PrNavbar, PrNavbarUserMenu },
    setup() {
      return { args }
    },
    template: `
      <div class="nav-story-navbar-frame">
        <PrNavbar brand-label="OREMIS">
          <template #user>
            <PrNavbarUserMenu v-bind="args">
              <template #default="{ item, separator, itemClass, dangerItemClass, separatorClass }">
                <component :is="item" :class="itemClass">
                  <MapPin :size="16" aria-hidden="true" />
                  Mes villes
                </component>
                <component :is="item" :class="itemClass">
                  <History :size="16" aria-hidden="true" />
                  Mes demandes
                </component>
                <component :is="separator" :class="separatorClass" />
                <component :is="item" :class="dangerItemClass">
                  <LogOut :size="16" aria-hidden="true" />
                  Déconnexion
                </component>
              </template>
            </PrNavbarUserMenu>
          </template>
        </PrNavbar>
      </div>
    `,
  }),
}

export const WithoutIdentifier: Story = {
  args: {
    identifier: undefined,
    roles: [],
  },
  render: (args) => ({
    components: { History, LogOut, PrNavbar, PrNavbarUserMenu },
    setup() {
      return { args }
    },
    template: `
      <div class="nav-story-navbar-frame">
        <PrNavbar brand-label="OREMIS">
          <template #user>
            <PrNavbarUserMenu v-bind="args">
              <template #default="{ item, dangerItemClass }">
                <component :is="item" :class="dangerItemClass">
                  <LogOut :size="16" aria-hidden="true" />
                  Déconnexion
                </component>
              </template>
            </PrNavbarUserMenu>
          </template>
        </PrNavbar>
      </div>
    `,
  }),
}

const logoutOnly = `
  <div class="nav-story-navbar-frame">
    <PrNavbar brand-label="OREMIS">
      <template #user>
        <PrNavbarUserMenu v-bind="args">
          <template #default="{ item, dangerItemClass }">
            <component :is="item" :class="dangerItemClass">
              <LogOut :size="16" aria-hidden="true" />
              Déconnexion
            </component>
          </template>
        </PrNavbarUserMenu>
      </template>
    </PrNavbar>
  </div>
`

export const WithPhoto: Story = {
  args: {
    avatarUrl: PHOTO,
  },
  render: (args) => ({
    components: { LogOut, PrNavbar, PrNavbarUserMenu },
    setup() {
      return { args }
    },
    template: logoutOnly,
  }),
}

export const WithIdenticon: Story = {
  args: {
    name: 'Camille MARTIN',
    identifier: 'CM1234',
    email: 'camille.martin@oremis.fr',
    avatarUrl: IDENTICON,
  },
  render: (args) => ({
    components: { LogOut, PrNavbar, PrNavbarUserMenu },
    setup() {
      return { args }
    },
    template: logoutOnly,
  }),
}

// On the light bar of a public site, the menu takes the colors of the page (it was white on white).
export const OnFloatingBar: Story = {
  args: {
    name: 'Camille MARTIN',
  },
  render: (args) => ({
    components: { LogOut, PrNavbar, PrNavbarUserMenu },
    setup() {
      return { args }
    },
    template: logoutOnly.replace('<PrNavbar ', '<PrNavbar variant="floating" '),
  }),
  play: async ({ canvasElement }) => {
    const bar = canvasElement.querySelector('.pr-navbar__inner')!
    await expect(getComputedStyle(within(canvasElement).getByRole('button', { name: /Camille MARTIN/ })).color).toBe(getComputedStyle(bar).color)
  },
}
