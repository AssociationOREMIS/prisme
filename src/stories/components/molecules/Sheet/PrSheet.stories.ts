import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect, screen, userEvent, waitFor, within } from 'storybook/test'
import { PrButton } from '../../../../components/atoms/Button'
import { PrSwitch } from '../../../../components/atoms/Switch'
import { PrDialog } from '../../../../components/molecules/Dialog'
import { PrSelect } from '../../../../components/molecules/Select'
import { PrSheet } from '../../../../components/molecules/Sheet'
import { ref } from 'vue'
import '../../../stories.css'

/**
 * Whether `element`, once its opening animation is over, is what is painted where it overlaps
 * `under` (or at its center): the middle of the part they share is hit tested. The hit test ignores
 * `pointer-events: none`, which reka puts on what lies under the top layer: it is lifted for the time
 * of the test, so the test sees what is painted, not what can be clicked.
 */
async function paintsOnTop(element: Element, under?: Element): Promise<boolean> {
  await Promise.all(element.getAnimations().map((animation) => animation.finished))
  const box = element.getBoundingClientRect()
  const other = under?.getBoundingClientRect() ?? box
  const left = Math.max(box.left, other.left)
  const right = Math.min(box.right, other.right)
  const top = Math.max(box.top, other.top)
  const bottom = Math.min(box.bottom, other.bottom)
  if (left >= right || top >= bottom) throw new Error('The two elements do not overlap.')

  const style = document.createElement('style')
  style.textContent = '* { pointer-events: auto !important; }'
  document.head.append(style)
  try {
    const hit = document.elementFromPoint((left + right) / 2, (top + bottom) / 2)
    return !!hit && element.contains(hit)
  } finally {
    style.remove()
  }
}

const meta = {
  title: 'Overlays/Sheet',
  component: PrSheet,
  tags: ['autodocs'],
  argTypes: {
    side: {
      control: 'select',
      options: ['left', 'right', 'top', 'bottom'],
    },
    size: {
      control: 'select',
      options: ['sm', 'md', 'lg', 'xl'],
    },
  },
  args: {
    side: 'right',
    size: 'md',
    title: 'Parametres',
    description: 'Ajustez les preferences de ce module.',
  },
} satisfies Meta<typeof PrSheet>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: (args) => ({
    components: { PrButton, PrSheet, PrSwitch },
    setup() {
      return { args }
    },
    template: `
      <PrSheet v-bind="args">
        <template #trigger>
          <PrButton variant="secondary">Ouvrir</PrButton>
        </template>
        <div class="story-column">
          <PrSwitch label="Notifications" default-checked />
          <PrSwitch label="Mode automatique" />
        </div>
        <template #footer>
          <PrButton>Appliquer</PrButton>
        </template>
      </PrSheet>
    `,
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await userEvent.click(canvas.getByRole('button', { name: 'Ouvrir' }))

    const dialog = await screen.findByRole('dialog')
    await expect(within(dialog).getByText('Parametres')).toBeInTheDocument()

    await userEvent.click(within(dialog).getByRole('button', { name: 'Fermer' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  },
}

// A dialog opened from a sheet shows above it, and the list of a select in that dialog above both,
// whatever the order of the DOM. Here the dialog comes first in the page, so its portal is mounted
// before the sheet's, as when PrWorkspace moves its reference (and its PrImageViewer) into its sheet
// on a phone: with the sheet and the dialog on the same level, the image opened behind the sheet.
// noinspection JSUnusedGlobalSymbols
export const DialogFromSheet: Story = {
  render: (args) => ({
    components: { PrButton, PrDialog, PrSelect, PrSheet },
    setup() {
      const dialogOpen = ref(false)
      const options = [
        { value: 'plan', label: 'Plan du college' },
        { value: 'photo', label: 'Photo de la cour' },
      ]
      return { args, dialogOpen, options }
    },
    template: `
      <PrDialog v-model:open="dialogOpen" title="Plan du college" size="sm">
        <PrSelect label="Document" :options="options" model-value="plan" />
      </PrDialog>
      <PrSheet v-bind="args" title="Dossier" description="Les documents de l'etude de cas.">
        <template #trigger>
          <PrButton variant="secondary">Voir le dossier</PrButton>
        </template>
        <PrButton @click="dialogOpen = true">Agrandir le plan</PrButton>
      </PrSheet>
    `,
  }),
  args: { side: 'right', size: 'xl' },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await userEvent.click(canvas.getByRole('button', { name: 'Voir le dossier' }))
    const sheet = await screen.findByRole('dialog', { name: 'Dossier' })
    await expect(await paintsOnTop(sheet), 'the sheet over the page').toBe(true)
    await userEvent.click(within(sheet).getByRole('button', { name: 'Agrandir le plan' }))

    const dialog = await screen.findByRole('dialog', { name: 'Plan du college' })
    await expect(await paintsOnTop(dialog, sheet), 'the dialog above the sheet').toBe(true)

    await userEvent.click(within(dialog).getByLabelText('Document'))
    const listbox = await screen.findByRole('listbox')
    await expect(await paintsOnTop(listbox, dialog), 'the list of the select above the dialog').toBe(true)
    await userEvent.click(within(listbox).getByRole('option', { name: 'Photo de la cour' }))
    await waitFor(() => expect(screen.queryByRole('listbox')).not.toBeInTheDocument())

    await userEvent.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Plan du college' })).not.toBeInTheDocument())
    await expect(await paintsOnTop(sheet), 'the sheet back on top once the dialog is closed').toBe(true)
    await userEvent.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  },
}
