import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect, userEvent, waitFor, within } from 'storybook/test'
import { ref } from 'vue'
import { PrInput } from '../../../../components/atoms/Input'
import { PrTabs } from '../../../../components/molecules/Tabs'
import '../../../stories.css'

const tabs = [
  { value: 'overview', label: 'Vue d\'ensemble' },
  { value: 'activity', label: 'Activité' },
  { value: 'documents', label: 'Documents' },
  { value: 'settings', label: 'Paramètres', disabled: true },
]

const meta = {
  title: 'Navigation/Tabs',
  component: PrTabs,
  tags: ['autodocs'],
  args: {
    tabs,
    orientation: 'horizontal',
  },
} satisfies Meta<typeof PrTabs>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: (args) => ({
    components: { PrTabs },
    setup() {
      const active = ref('overview')
      return { args, active }
    },
    template: `
      <PrTabs v-model="active" v-bind="args">
        <template #overview><p style="padding: 1rem 0; margin: 0; color: var(--pr-color-text-muted)">Contenu de la vue d'ensemble.</p></template>
        <template #activity><p style="padding: 1rem 0; margin: 0; color: var(--pr-color-text-muted)">Historique des activités récentes.</p></template>
        <template #documents><p style="padding: 1rem 0; margin: 0; color: var(--pr-color-text-muted)">Liste des documents associés.</p></template>
        <template #settings><p style="padding: 1rem 0; margin: 0; color: var(--pr-color-text-muted)">Paramètres du dossier.</p></template>
      </PrTabs>
    `,
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)

    const overviewTab = canvas.getByRole('tab', { name: 'Vue d\'ensemble' })
    await expect(overviewTab).toHaveAttribute('aria-selected', 'true')
    await expect(canvas.getByText('Contenu de la vue d\'ensemble.')).toBeVisible()

    await userEvent.click(canvas.getByRole('tab', { name: 'Activité' }))
    await expect(canvas.getByRole('tab', { name: 'Activité' })).toHaveAttribute('aria-selected', 'true')
    await expect(overviewTab).toHaveAttribute('aria-selected', 'false')
    await expect(canvas.getByText('Historique des activités récentes.')).toBeVisible()

    // A disabled tab must not steal the active state on click.
    await userEvent.click(canvas.getByRole('tab', { name: 'Paramètres' }))
    await expect(canvas.getByRole('tab', { name: 'Activité' })).toHaveAttribute('aria-selected', 'true')
  },
}

export const Vertical: Story = {
  render: () => ({
    components: { PrTabs },
    setup() {
      const active = ref('overview')
      return { active, tabs }
    },
    template: `
      <PrTabs v-model="active" :tabs="tabs" orientation="vertical" style="min-height: 10rem">
        <template #overview><p style="padding: 0 1rem; margin: 0; color: var(--pr-color-text-muted)">Contenu de la vue d'ensemble.</p></template>
        <template #activity><p style="padding: 0 1rem; margin: 0; color: var(--pr-color-text-muted)">Historique des activités récentes.</p></template>
        <template #documents><p style="padding: 0 1rem; margin: 0; color: var(--pr-color-text-muted)">Liste des documents associés.</p></template>
        <template #settings><p style="padding: 0 1rem; margin: 0; color: var(--pr-color-text-muted)">Paramètres du dossier.</p></template>
      </PrTabs>
    `,
  }),
}

export const Playground: Story = {
  render: (args) => ({
    components: { PrTabs },
    setup() {
      const active = ref('overview')
      return { args, active }
    },
    template: `
      <PrTabs v-model="active" v-bind="args">
        <template #overview><p style="padding: 1rem 0; margin: 0; color: var(--pr-color-text-muted)">Contenu de la vue d'ensemble.</p></template>
        <template #activity><p style="padding: 1rem 0; margin: 0; color: var(--pr-color-text-muted)">Historique des activités récentes.</p></template>
        <template #documents><p style="padding: 1rem 0; margin: 0; color: var(--pr-color-text-muted)">Liste des documents associés.</p></template>
        <template #settings><p style="padding: 1rem 0; margin: 0; color: var(--pr-color-text-muted)">Paramètres du dossier.</p></template>
      </PrTabs>
    `,
  }),
}

// The active tab is underlined, not only colored (its indicator stayed 0 px wide), and a tab
// list can be named.
export const ActiveIndicator: Story = {
  render: (args) => ({
    components: { PrTabs },
    setup() {
      return { args }
    },
    template: `
      <PrTabs v-bind="args" aria-label="Sections du dossier" default-value="activity">
        <template #overview>Vue d'ensemble</template>
        <template #activity>Activité</template>
        <template #documents>Documents</template>
      </PrTabs>
    `,
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByRole('tablist', { name: 'Sections du dossier' })).toBeTruthy()
    const active = canvas.getByRole('tab', { name: 'Activité' })
    // reka measures the active tab after mounting, then sizes the indicator.
    await waitFor(() => {
      const indicator = canvasElement.querySelector<HTMLElement>('.pr-tabs__indicator')
      expect(indicator).not.toBeNull()
      expect(Math.round(indicator!.getBoundingClientRect().width)).toBe(Math.round(active.getBoundingClientRect().width))
      expect(Math.round(indicator!.getBoundingClientRect().left)).toBe(Math.round(active.getBoundingClientRect().left))
    })
    // No grey browser button face behind the tab (1.93:1 in the dark theme).
    await expect(getComputedStyle(active).backgroundColor).toBe('rgba(0, 0, 0, 0)')
  },
}

// A filter above a list: a group of buttons, the active one filled. Wraps on a narrow screen.
export const Pills: Story = {
  render: (args) => ({
    components: { PrTabs },
    setup() {
      return { args }
    },
    template: `
      <PrTabs v-bind="args" variant="pills" aria-label="Type de mise à jour" default-value="all">
        <template #all>Toutes les mises à jour</template>
        <template #articles>Articles</template>
        <template #software>Logiciels</template>
      </PrTabs>
    `,
  }),
  args: {
    tabs: [
      { value: 'all', label: 'Toutes les mises à jour' },
      { value: 'articles', label: 'Articles' },
      { value: 'software', label: 'Logiciels' },
    ],
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvasElement.querySelector('.pr-tabs__indicator')).toBeNull()
    const active = canvas.getByRole('tab', { name: 'Toutes les mises à jour' })
    await expect(getComputedStyle(active).backgroundColor).not.toBe('rgba(0, 0, 0, 0)')
    await userEvent.click(canvas.getByRole('tab', { name: 'Articles' }))
    await expect(canvas.getByRole('tab', { name: 'Articles' }).getAttribute('data-state')).toBe('active')
  },
}

const manyTabs = ['Identité', 'Coordonnées', 'Formations', 'Missions', 'Documents', 'Historique'].map(label => ({ value: label, label }))

/** Whether the whole `item` shows in the row that scrolls. */
function isInView(item: HTMLElement, row: HTMLElement): boolean {
  const box = row.getBoundingClientRect()
  const { left, right } = item.getBoundingClientRect()
  return left >= box.left - 1 && right <= box.right + 1
}

// On a phone, the page may open on a tab at the end of the row: the row scrolls to it, the page does not move.
export const ActiveTabInView: Story = {
  render: () => ({
    components: { PrTabs },
    setup: () => ({ active: ref('Historique'), manyTabs }),
    template: `
      <div style="width: 20rem; max-width: 100%;">
        <button type="button" @click="active = 'Identité'">Revenir au début</button>
        <PrTabs v-model="active" :tabs="manyTabs" aria-label="Fiche du bénévole" />
        <PrTabs default-value="Identité" :tabs="manyTabs" aria-label="Sans v-model" />
      </div>
    `,
  }),
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement)
    const [list, uncontrolled] = canvas.getAllByRole('tablist')

    await step('The last tab, active at first, is visible', async () => {
      await document.fonts.ready
      await expect(list.scrollWidth).toBeGreaterThan(list.clientWidth)
      await expect(isInView(within(list).getByRole('tab', { name: 'Historique' }), list)).toBe(true)
      await expect(window.scrollY).toBe(0)
      // Already visible: nothing moves.
      await expect(uncontrolled.scrollLeft).toBe(0)
    })

    await step('It follows a change made by the page', async () => {
      await userEvent.click(canvas.getByRole('button', { name: 'Revenir au début' }))
      await waitFor(() => expect(isInView(within(list).getByRole('tab', { name: 'Identité' }), list)).toBe(true))
    })

    await step('A tab cut by the edge shows whole once chosen, without v-model too', async () => {
      const cut = within(uncontrolled).getAllByRole('tab').find(tab => !isInView(tab, uncontrolled))!
      await userEvent.click(cut)
      await waitFor(() => expect(isInView(cut, uncontrolled)).toBe(true))
    })
  },
}

// The row scrolls sideways, which cuts what sticks out of it: the focus ring is drawn inside the tab.
export const FocusRing: Story = {
  render: () => ({
    components: { PrTabs },
    setup: () => ({ tabs }),
    template: '<PrTabs :tabs="tabs" default-value="overview" aria-label="Sections du dossier" />',
  }),
  play: async ({ canvasElement }) => {
    await userEvent.tab()
    const tab = within(canvasElement).getByRole('tab', { name: 'Vue d\'ensemble' })
    await expect(tab).toHaveFocus()
    const { outlineOffset, outlineWidth } = getComputedStyle(tab)
    await expect(parseFloat(outlineOffset) + parseFloat(outlineWidth)).toBeLessThanOrEqual(0)
  },
}

// The page re-renders with a new array of the same tabs: the row stays where the person scrolled it.
export const KeepsManualScroll: Story = {
  render: () => ({
    components: { PrTabs },
    setup: () => ({ count: ref(0), labels: ['Informations', 'Coordonnées', 'Documents', 'Disponibilités', 'Validation', 'Confirmation'] }),
    template: `
      <div style="width: 18rem; max-width: 100%;">
        <button type="button" @click="count++">Compteur {{ count }}</button>
        <PrTabs model-value="Informations" :tabs="labels.map(label => ({ value: label, label }))" aria-label="Fiche" />
      </div>
    `,
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const row = canvas.getByRole('tablist', { name: 'Fiche' })
    await document.fonts.ready
    row.scrollLeft = 80
    await expect(row.scrollLeft).toBe(80)
    await userEvent.click(canvas.getByRole('button', { name: 'Compteur 0' }))
    await expect(canvas.getByRole('button', { name: 'Compteur 1' })).toBeVisible()
    await expect(row.scrollLeft).toBe(80)
  },
}

// `keep-mounted`: a form split into tabs keeps what was typed in a hidden tab, and submits all of it.
export const FormInTabs: Story = {
  render: () => ({
    components: { PrInput, PrTabs },
    setup: () => ({ formTabs: [{ value: 'identity', label: 'Informations' }, { value: 'contact', label: 'Coordonnées' }] }),
    template: `
      <form>
        <PrTabs :tabs="formTabs" default-value="identity" keep-mounted aria-label="Fiche du bénévole">
          <template #identity><PrInput name="first_name" label="Prénom" /></template>
          <template #contact><PrInput name="phone" label="Téléphone" /></template>
        </PrTabs>
      </form>
    `,
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const firstName = canvas.getByRole('textbox', { name: 'Prénom' })
    await userEvent.type(firstName, 'Camille')
    await userEvent.click(canvas.getByRole('tab', { name: 'Coordonnées' }))
    await expect(canvas.getByRole('textbox', { name: 'Téléphone' })).toBeVisible()
    await expect(firstName).not.toBeVisible()
    await expect(Object.fromEntries(new FormData(canvasElement.querySelector('form')!))).toEqual({ first_name: 'Camille', phone: '' })
    await userEvent.click(canvas.getByRole('tab', { name: 'Informations' }))
    await expect(canvas.getByRole('textbox', { name: 'Prénom' })).toHaveValue('Camille')
  },
}
