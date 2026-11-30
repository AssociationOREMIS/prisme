import type { Meta, StoryObj } from '@storybook/vue3-vite'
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
}

const groups = [
  { label: 'Accueil', href: '#accueil' },
  { label: 'Qui sommes-nous ?', children: [{ label: 'L\'association', href: '#association' }, { label: 'L\'equipe', href: '#equipe' }] },
  { label: 'S\'informer', children: [{ label: 'Le harcelement scolaire', href: '#harcelement' }, { label: 'Les handicaps', href: '#handicaps' }] },
  { label: 'Contact', href: '#contact' },
]

// Groups (children): a button opens their links on a wide screen, the menu of a public site.
export const WithGroups: Story = {
  args: { items: groups, variant: 'subtle' },
}

// The same groups in the menu of a phone: each one titled, every link visible.
export const WithGroupsVertical: Story = {
  args: { items: groups, variant: 'subtle', orientation: 'vertical' },
}
