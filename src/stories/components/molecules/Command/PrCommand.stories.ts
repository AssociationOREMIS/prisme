import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect, fn, userEvent, within } from 'storybook/test'
import { PrCommand } from '../../../../components/molecules/Command'
import '../../../stories.css'

const items = [
  { label: 'Creer un dossier', value: 'create', description: 'Nouvelle entree operationnelle' },
  { label: 'Importer', value: 'import', description: 'Ajouter depuis un fichier' },
  { label: 'Exporter', value: 'export', description: 'Telecharger les donnees' },
]

const meta = {
  title: 'Actions/Command',
  component: PrCommand,
  tags: ['autodocs'],
  args: {
    items,
    placeholder: 'Rechercher une action',
    onSelect: fn(),
  },
} satisfies Meta<typeof PrCommand>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement)
    const input = canvas.getByRole('combobox', { name: 'Rechercher une action' })
    const option = (name: string) => canvas.getByRole('option', { name: new RegExp(name) })
    // The focus stays in the field: the highlighted option is announced through aria-activedescendant.
    const expectHighlighted = async (name: string) => {
      const target = option(name)
      await expect(input).toHaveAttribute('aria-activedescendant', target.id)
      await expect(target).toHaveAttribute('aria-selected', 'true')
      await expect(canvas.getAllByRole('option').filter(item => item.getAttribute('aria-selected') === 'true')).toHaveLength(1)
    }

    await userEvent.tab()
    await expect(input).toHaveFocus()
    await expect(input).toHaveAttribute('aria-controls', canvas.getByRole('listbox').id)
    await expectHighlighted('Creer un dossier')

    // Arrows move the highlight and wrap around, Home and End jump to the ends.
    await userEvent.keyboard('{ArrowDown}')
    await expectHighlighted('Importer')
    // Its background too, not only its outline.
    await expect(getComputedStyle(option('Importer')).backgroundColor).not.toBe('rgba(0, 0, 0, 0)')
    await userEvent.keyboard('{End}')
    await expectHighlighted('Exporter')
    await userEvent.keyboard('{ArrowDown}')
    await expectHighlighted('Creer un dossier')
    await userEvent.keyboard('{ArrowUp}')
    await expectHighlighted('Exporter')
    await userEvent.keyboard('{Home}')
    await expectHighlighted('Creer un dossier')

    // Typing filters on the label and the description, and highlights the first result.
    await userEvent.type(input, 'fichier')
    await expect(canvas.getAllByRole('option')).toHaveLength(1)
    await expectHighlighted('Importer')
    await userEvent.keyboard('{Enter}')
    await expect(args.onSelect).toHaveBeenCalledTimes(1)
    await expect(args.onSelect).toHaveBeenLastCalledWith(expect.objectContaining({ value: 'import' }))
    await expect(input).toHaveFocus()

    // A search without a match announces the empty text instead of an empty listbox.
    await userEvent.clear(input)
    await userEvent.type(input, 'zzz')
    await expect(canvas.queryByRole('listbox')).not.toBeInTheDocument()
    await expect(canvas.getByRole('status')).toHaveTextContent(/\S/)
    await expect(input).not.toHaveAttribute('aria-activedescendant')
    await userEvent.keyboard('{Enter}')
    await expect(args.onSelect).toHaveBeenCalledTimes(1)

    // Mouse: hovering highlights an option, clicking selects it.
    await userEvent.clear(input)
    await userEvent.hover(option('Exporter'))
    await expectHighlighted('Exporter')
    await userEvent.click(option('Exporter'))
    await expect(args.onSelect).toHaveBeenLastCalledWith(expect.objectContaining({ value: 'export' }))
  },
}

export const DisabledItem: Story = {
  render: () => ({
    components: { PrCommand },
    setup() {
      const itemsWithDisabled = items.map(item => item.value === 'export' ? { ...item, disabled: true } : item)
      return { itemsWithDisabled }
    },
    template: '<PrCommand :items="itemsWithDisabled" placeholder="Rechercher une action" />',
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const input = canvas.getByRole('combobox', { name: 'Rechercher une action' })
    const exportOption = canvas.getByRole('option', { name: /Exporter/ })
    const createOption = canvas.getByRole('option', { name: /Creer un dossier/ })

    await expect(exportOption).toBeDisabled()

    // The arrows skip the disabled option: from the last enabled one, they wrap to the first.
    await userEvent.tab()
    await expect(input).toHaveFocus()
    await userEvent.keyboard('{End}')
    await expect(input).toHaveAttribute('aria-activedescendant', canvas.getByRole('option', { name: /Importer/ }).id)
    await userEvent.keyboard('{ArrowDown}')
    await expect(input).toHaveAttribute('aria-activedescendant', createOption.id)

    // Hovering the disabled option does not highlight it.
    await userEvent.hover(exportOption)
    await expect(exportOption).not.toHaveAttribute('aria-selected')
    await expect(input).toHaveAttribute('aria-activedescendant', createOption.id)
  },
}

export const NoResults: Story = {
  render: () => ({
    components: { PrCommand },
    template: '<PrCommand :items="[]" placeholder="Rechercher une action" empty-text="Aucune action ne correspond a cette recherche." />',
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByRole('status')).toHaveTextContent('Aucune action ne correspond a cette recherche.')
    await expect(canvas.queryByRole('listbox')).not.toBeInTheDocument()
  },
}
