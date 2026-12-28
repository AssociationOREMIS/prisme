import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { GraduationCap, House } from '@lucide/vue'
import { expect, screen, userEvent, waitFor, within } from 'storybook/test'
import { ref } from 'vue'
import { PrButton } from '../../../../components/atoms/Button'
import { PrInput } from '../../../../components/atoms/Input'
import { PrStack } from '../../../../components/atoms/Stack'
import { PrTextarea } from '../../../../components/atoms/Textarea'
import { PrAppShell } from '../../../../components/layouts/AppShell'
import { PrNavbar } from '../../../../components/layouts/Navbar'
import { PrWorkspace } from '../../../../components/layouts/Workspace'
import { PrSidebar, PrSidebarItem } from '../../../../components/molecules/Sidebar'
import { PrTabs } from '../../../../components/molecules/Tabs'
import '../../../stories.css'

const meta = {
  title: 'Layout/Workspace',
  component: PrWorkspace,
  tags: ['autodocs'],
  parameters: {
    prLayout: 'fullscreen',
  },
  argTypes: {
    ratio: { control: 'inline-radio', options: ['5/7', '1/1', '7/5'] },
    referenceSide: { control: 'inline-radio', options: ['start', 'end'] },
    layout: { control: 'inline-radio', options: ['auto', 'columns', 'single'] },
    sheetSide: { control: 'select', options: ['bottom', 'right', 'left', 'top'] },
  },
  args: {
    referenceLabel: 'Dossier documentaire',
    mainLabel: 'Vos réponses',
    ratio: '5/7',
    referenceSide: 'start',
    layout: 'auto',
    offset: '0px',
    count: 3,
  },
} satisfies Meta<typeof PrWorkspace>

export default meta
type Story = StoryObj<typeof meta>

const heading = 'margin: 0; font-family: var(--pr-font-heading); color: var(--pr-color-heading); font-size: var(--pr-font-size-lg);'
const paragraph = 'margin: 0; line-height: var(--pr-line-height-normal);'

const documents = [
  { value: 'situation', label: 'Situation' },
  { value: 'courriel', label: 'Courriel' },
  { value: 'reglement', label: 'Règlement' },
]

// A case file (three documents in tabs) and the tasks to hand in. Fictitious content.
const caseFile = `
  <PrTabs v-model="tab" :tabs="documents" aria-label="Documents du dossier">
    <template #situation>
      <PrStack :gap="3" style="padding-top: var(--pr-space-4);">
        <h2 style="${heading}">Document 1 : la situation</h2>
        <p style="${paragraph}">
          Léa, 13 ans, est en classe de 4e. Depuis la rentrée, des messages moqueurs circulent sur un groupe
          de discussion de la classe. Elle ne veut plus aller en cours d'éducation physique.
        </p>
        <p style="${paragraph}">
          Sa professeure principale a remarqué qu'elle reste seule pendant les récréations et que ses notes
          baissent depuis trois semaines.
        </p>
        <p v-for="n in 6" :key="n" style="${paragraph} color: var(--pr-color-text-muted);">
          Paragraphe de contexte {{ n }} : le dossier est long, il défile dans son propre volet sans faire
          perdre de vue les questions.
        </p>
      </PrStack>
    </template>
    <template #courriel>
      <PrStack :gap="3" style="padding-top: var(--pr-space-4);">
        <h2 style="${heading}">Document 2 : le courriel de la mère</h2>
        <p style="${paragraph}">
          « Bonjour, ma fille ne dort plus et refuse d'aller au collège le lundi. Elle m'a montré des
          captures d'écran. Je ne sais pas vers qui me tourner. »
        </p>
      </PrStack>
    </template>
    <template #reglement>
      <PrStack :gap="3" style="padding-top: var(--pr-space-4);">
        <h2 style="${heading}">Document 3 : extrait du règlement intérieur</h2>
        <p style="${paragraph}">
          Article 12 : tout propos humiliant envers un élève, y compris en ligne, fait l'objet d'un signalement
          à l'équipe éducative.
        </p>
      </PrStack>
    </template>
  </PrTabs>
`

const tasks = `
  <PrStack :gap="5">
    <h2 style="${heading}">Tâches à rendre</h2>
    <PrTextarea label="1. Quels signes d'alerte relevez-vous dans le dossier ?" :rows="5" />
    <PrTextarea label="2. Quelles premières actions proposez-vous à la famille ?" :rows="5" />
    <PrTextarea label="3. Qui contactez-vous au sein de l'établissement, et pourquoi ?" :rows="5" />
    <PrInput label="4. Numéro d'écoute à transmettre" />
    <div><PrButton type="button">Enregistrer le brouillon</PrButton></div>
  </PrStack>
`

const components = { PrButton, PrInput, PrStack, PrTabs, PrTextarea, PrWorkspace }

function setup(args: unknown) {
  return () => ({ args, tab: ref('situation'), documents })
}

// Wide screen: the case file on the left, the tasks on the right, each pane scrolling on its own.
export const Default: Story = {
  render: args => ({
    components,
    setup: setup(args),
    template: `
      <div style="padding: var(--pr-space-4);">
        <PrWorkspace v-bind="args">
          <template #reference>${caseFile}</template>
          ${tasks}
        </PrWorkspace>
      </div>
    `,
  }),
}

// The case file on the right: the DOM follows, so the keyboard reaches the tasks first.
export const ReferenceOnTheRight: Story = {
  args: { referenceSide: 'end', ratio: '1/1' },
  render: Default.render,
}

// A separator moves with the pointer or the arrow keys (Home and End for the limits); the width is
// kept in the browser under `storage-key`.
export const Resizable: Story = {
  args: { resizable: true, storageKey: 'prisme-story:workspace' },
  render: Default.render,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const separator = canvas.getByRole('separator', { name: 'Largeur du volet Dossier documentaire' })
    separator.focus()
    await userEvent.keyboard('{Home}')
    await expect(separator).toHaveAttribute('aria-valuenow', '20')
    await userEvent.keyboard('{ArrowRight}')
    await expect(separator).toHaveAttribute('aria-valuenow', '25')
    await expect(localStorage.getItem('prisme-story:workspace')).toBe('25')
    localStorage.removeItem('prisme-story:workspace')
  },
}

// Phone: only the tasks; the button at the bottom opens the case file in a sheet.
export const Phone: Story = {
  globals: { viewport: { value: 'mobile2', isRotated: false } },
  render: Default.render,
}

// Narrow screen: open the case file, change tab, close it. The focus returns to the button, and the
// tab chosen is still open the next time: the case file is rendered once, moved between the pane and
// the sheet.
export const Interaction: Story = {
  globals: { viewport: { value: 'mobile2', isRotated: false } },
  render: Default.render,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.queryByRole('region', { name: 'Dossier documentaire' })).not.toBeInTheDocument()
    await expect(canvas.getByRole('region', { name: 'Vos réponses' })).toBeVisible()

    const button = canvas.getByRole('button', { name: /Voir le dossier/ })
    await expect(button).toHaveAccessibleName(/^Voir le dossier\s*\(3 documents\)$/)
    await userEvent.click(button)

    const dialog = await screen.findByRole('dialog', { name: 'Dossier documentaire' })
    await userEvent.click(within(dialog).getByRole('tab', { name: 'Courriel' }))
    await expect(within(dialog).getByText(/ma fille ne dort plus/)).toBeVisible()

    await userEvent.click(within(dialog).getByRole('button', { name: 'Fermer' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    await expect(button).toHaveFocus()

    await userEvent.keyboard('{Enter}')
    const reopened = await screen.findByRole('dialog', { name: 'Dossier documentaire' })
    await expect(within(reopened).getByRole('tab', { name: 'Courriel' })).toHaveAttribute('aria-selected', 'true')
    await userEvent.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    await expect(button).toHaveFocus()
  },
}

// Phone, in the middle of a long page: the case file is read, closed and opened again. The page stays
// where the candidate was writing, and the case file where the reading stopped.
export const KeepsPlaces: Story = {
  globals: { viewport: { value: 'mobile2', isRotated: false } },
  render: args => ({
    components,
    setup: setup(args),
    template: `
      <div style="padding: var(--pr-space-4);">
        <PrWorkspace v-bind="args">
          <template #reference>
            <p v-for="n in 30" :key="n" style="${paragraph} padding-bottom: var(--pr-space-4);">Paragraphe {{ n }} du dossier : une situation longue, lue en plusieurs fois.</p>
          </template>
          ${tasks}
          <div style="height: 1200px;" />
        </PrWorkspace>
      </div>
    `,
  }),
  play: async ({ canvasElement }) => {
    const button = within(canvasElement).getByRole('button', { name: /Voir le dossier/ })
    window.scrollTo(0, 120)
    // Focused first: unlike a real tap, user-event's click calls focus(), which scrolls the page itself.
    button.focus({ preventScroll: true })
    await userEvent.click(button)
    await expect(window.scrollY).toBe(120)
    const dialog = await screen.findByRole('dialog', { name: 'Dossier documentaire' })
    const body = dialog.querySelector('.pr-sheet__body')!
    await waitFor(() => expect(body.scrollHeight).toBeGreaterThan(body.clientHeight + 300))
    body.scrollTop = 300
    await new Promise(resolve => body.addEventListener('scroll', resolve, { once: true }))
    await userEvent.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    await waitFor(() => expect(button).toHaveFocus())
    await expect(window.scrollY).toBe(120)

    await userEvent.click(button)
    const reopened = await screen.findByRole('dialog', { name: 'Dossier documentaire' })
    await waitFor(() => expect(reopened.querySelector('.pr-sheet__body')!.scrollTop).toBe(300))
    await userEvent.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    window.scrollTo(0, 0)
  },
}

// Opened by a button of the work pane (`v-model:open`): the focus goes back to that button, also when
// the workspace gets wide enough for two columns while the sheet is open.
export const OpenedFromTheWork: Story = {
  render: args => ({
    components,
    setup: () => ({ args, open: ref(false) }),
    template: `
      <div data-testid="column" style="width: 500px;">
        <PrWorkspace v-bind="args" v-model:open="open">
          <template #reference><p style="${paragraph}">Le courriel de la famille.</p></template>
          <PrButton type="button" @click="open = true">Relire le courriel</PrButton>
        </PrWorkspace>
      </div>
    `,
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const column = canvas.getByTestId('column')
    const link = canvas.getByRole('button', { name: 'Relire le courriel' })
    link.focus()
    await userEvent.keyboard('{Enter}')
    const dialog = await screen.findByRole('dialog', { name: 'Dossier documentaire' })
    await waitFor(() => expect(dialog).toContainElement(document.activeElement as HTMLElement))
    await userEvent.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    await waitFor(() => expect(link).toHaveFocus())

    await userEvent.keyboard('{Enter}')
    const reopened = await screen.findByRole('dialog', { name: 'Dossier documentaire' })
    await waitFor(() => expect(reopened).toContainElement(document.activeElement as HTMLElement))
    column.style.width = '900px'
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    await waitFor(() => expect(link).toHaveFocus())

    // Opened by its own button, which leaves with the narrow layout: the focus follows the case file.
    column.style.width = '500px'
    const toggle = await canvas.findByRole('button', { name: /Voir le dossier/ })
    toggle.focus()
    await userEvent.keyboard('{Enter}')
    const last = await screen.findByRole('dialog', { name: 'Dossier documentaire' })
    await waitFor(() => expect(last).toContainElement(document.activeElement as HTMLElement))
    column.style.width = '900px'
    await waitFor(() => expect(canvas.getByRole('region', { name: 'Dossier documentaire' })).toHaveFocus())
    // And stays there, once the sheet is gone for good.
    await new Promise(resolve => setTimeout(resolve, 400))
    await expect(canvas.getByRole('region', { name: 'Dossier documentaire' })).toHaveFocus()
  },
}

// A browser set to a text of 24px (150 %): two panes of 18rem would not fit in 800px, the workspace
// stays on one column instead of making the page scroll sideways.
export const LargeText: Story = {
  beforeEach: () => {
    document.documentElement.style.fontSize = '24px'
    return () => {
      document.documentElement.style.fontSize = ''
    }
  },
  render: args => ({
    components,
    setup: setup(args),
    template: `
      <div data-testid="column" style="width: 800px;">
        <PrWorkspace v-bind="args">
          <template #reference>${caseFile}</template>
          ${tasks}
        </PrWorkspace>
      </div>
    `,
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const column = canvas.getByTestId('column')
    await expect(canvas.getByRole('button', { name: /Voir le dossier/ })).toBeVisible()
    await expect(column.scrollWidth).toBeLessThanOrEqual(column.clientWidth)

    // Back to a normal text size, the two panes return.
    document.documentElement.style.fontSize = ''
    await waitFor(() => expect(canvas.getByRole('region', { name: 'Dossier documentaire' })).toBeVisible())
  },
}

// In PrAppShell: the panes take the height left under the navbar (the default `offset`).
export const InAppShell: Story = {
  args: { offset: undefined },
  render: args => ({
    components: { ...components, PrAppShell, PrNavbar, PrSidebar, PrSidebarItem },
    setup: () => ({ ...setup(args)(), House, GraduationCap }),
    template: `
      <PrAppShell>
        <template #navbar><PrNavbar title="Formation" /></template>
        <template #sidebar>
          <PrSidebar>
            <PrSidebarItem :icon="House" label="Accueil" href="#" />
            <PrSidebarItem :icon="GraduationCap" label="Épreuves" href="#" active />
          </PrSidebar>
        </template>
        <PrWorkspace v-bind="args">
          <template #reference>${caseFile}</template>
          ${tasks}
        </PrWorkspace>
      </PrAppShell>
    `,
  }),
}
