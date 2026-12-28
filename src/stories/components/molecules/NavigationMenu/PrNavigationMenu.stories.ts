import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect, userEvent, waitFor, within } from 'storybook/test'
import { PrNavigationMenu } from '../../../../components/molecules/NavigationMenu'
import '../../../stories.css'

const items = [
  { label: 'Vue generale', href: '#overview', active: true },
  { label: 'Activite', href: '#activity' },
  { label: 'Parametres', href: '#settings' },
]

const meta = {
  title: 'Navigation/NavigationMenu',
  component: PrNavigationMenu,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: 'Les liens d\'une navigation avec detection d\'etat actif, sur un niveau, ou deux avec `children` : un groupe ouvre un menu sur grand ecran et devient une liste titree dans le menu d\'un telephone.',
      },
    },
  },
  args: {
    items,
  },
} satisfies Meta<typeof PrNavigationMenu>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

// Plain text links for a site header; the active one in the primary color and underlined.
export const Subtle: Story = {
  args: { variant: 'subtle' },
}

// One link per line, the whole width, large touch targets: the menu of a phone. Inside a
// PrNavbarMenu the links are vertical without asking.
export const Vertical: Story = {
  args: { orientation: 'vertical', variant: 'subtle' },
  render: args => ({
    components: { PrNavigationMenu },
    setup: () => ({ args }),
    template: '<div style="max-width: 20rem;"><PrNavigationMenu v-bind="args" /></div>',
  }),
  play: async ({ canvasElement }) => {
    for (const link of within(canvasElement).getAllByRole('link')) {
      await expect(link.getBoundingClientRect().height).toBeGreaterThanOrEqual(44)
    }
  },
}

const groups = [
  { label: 'Accueil', href: '#accueil' },
  { label: 'Qui sommes-nous ?', children: [{ label: 'L\'association', href: '#association' }, { label: 'L\'equipe', href: '#equipe' }] },
  { label: 'S\'informer', children: [{ label: 'Le harcelement scolaire', href: '#harcelement' }, { label: 'Les handicaps', href: '#handicaps' }] },
  { label: 'Contact', href: '#contact' },
]

// Groups (children): a button opens their links on a wide screen, the menu of a public site. The
// mouse resting on a group opens it, one at a time; a click pins it; the keyboard opens it as before.
export const WithGroups: Story = {
  args: { items: groups, variant: 'subtle' },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const page = within(document.body)
    const about = canvas.getByRole('button', { name: 'Qui sommes-nous ?' })
    const inform = canvas.getByRole('button', { name: "S'informer" })
    const before = document.activeElement

    // The mouse opens it without taking the focus, and the menu stays open under the mouse.
    await userEvent.hover(about)
    await waitFor(() => expect(about.getAttribute('aria-expanded')).toBe('true'))
    await expect(document.activeElement).toBe(before)
    await userEvent.hover(page.getByRole('menuitem', { name: "L'association" }))
    await new Promise(resolve => setTimeout(resolve, 400))
    await expect(about.getAttribute('aria-expanded')).toBe('true')

    // The next group: the first one closes at once.
    await userEvent.hover(inform)
    await waitFor(() => expect(inform.getAttribute('aria-expanded')).toBe('true'))
    await expect(about.getAttribute('aria-expanded')).toBe('false')

    // A click pins it: leaving no longer closes it.
    await userEvent.click(inform)
    await expect(inform.getAttribute('aria-expanded')).toBe('true')
    await userEvent.unhover(inform)
    await new Promise(resolve => setTimeout(resolve, 400))
    await expect(inform.getAttribute('aria-expanded')).toBe('true')
    await userEvent.keyboard('{Escape}')
    await waitFor(() => expect(inform.getAttribute('aria-expanded')).toBe('false'))

    // Left alone, a menu the mouse opened closes.
    await userEvent.hover(about)
    await waitFor(() => expect(about.getAttribute('aria-expanded')).toBe('true'))
    await userEvent.unhover(about)
    await waitFor(() => expect(about.getAttribute('aria-expanded')).toBe('false'))
    await waitFor(() => expect(page.queryByRole('menu')).toBeNull())

    // The keyboard on a menu the mouse opened: the down arrow moves into it.
    about.focus()
    await userEvent.hover(about)
    await waitFor(() => expect(about.getAttribute('aria-expanded')).toBe('true'))
    await expect(document.activeElement).toBe(about)
    await userEvent.keyboard('{ArrowDown}')
    await waitFor(() => expect(document.activeElement?.closest('[role=menu]')).not.toBeNull())
    await userEvent.keyboard('{Escape}')
    await waitFor(() => expect(document.activeElement).toBe(about))
    await userEvent.unhover(about)
    await waitFor(() => expect(page.queryByRole('menu')).toBeNull())

    // The keyboard as before: Enter opens it and moves into it, Escape gives the focus back.
    await userEvent.keyboard('{Enter}')
    await waitFor(() => expect(document.activeElement?.closest('[role=menu]')).not.toBeNull())
    await userEvent.keyboard('{Escape}')
    await waitFor(() => expect(document.activeElement).toBe(about))
  },
}

// The same groups in the menu of a phone: each one titled, every link visible.
export const WithGroupsVertical: Story = {
  args: { items: groups, variant: 'subtle', orientation: 'vertical' },
}
