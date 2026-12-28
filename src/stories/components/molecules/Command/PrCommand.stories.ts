import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect, fn, userEvent, waitFor, within } from 'storybook/test'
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

// A long list follows the arrows, and a search needs neither accents nor capitals.
export const LongList: Story = {
  args: {
    items: Array.from({ length: 21 }, (_, index) => ({ label: index === 20 ? 'Bénévoles' : `Antenne ${index + 1}`, value: `item-${index}` })),
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const input = canvas.getByRole('combobox', { name: 'Rechercher une action' })
    const list = canvas.getByRole('listbox')
    const expectInView = () => waitFor(() => {
      const box = canvasElement.querySelector('.pr-command__item--highlighted')!.getBoundingClientRect()
      const view = list.getBoundingClientRect()
      expect(box.top).toBeGreaterThanOrEqual(view.top - 1)
      expect(box.bottom).toBeLessThanOrEqual(view.bottom + 1)
    })

    input.focus()
    await userEvent.keyboard('{ArrowDown>14/}')
    await expect(list.scrollTop).toBeGreaterThan(0)
    await expectInView()
    await userEvent.keyboard('{End}')
    await expectInView()
    // The first result of a search, too.
    await userEvent.type(input, 'antenne')
    await expectInView()

    await userEvent.clear(input)
    await userEvent.type(input, 'BENEVOLE')
    await expect(canvas.getAllByRole('option')).toHaveLength(1)
    await expect(canvas.getByRole('option')).toHaveTextContent('Bénévoles')
  },
}

// The mouse rests on the list (a palette opened by a click): the arrows scroll the options under it,
// and the highlight still moves one by one.
export const KeyboardUnderStillMouse: Story = {
  args: { items: Array.from({ length: 21 }, (_, index) => ({ label: `Antenne ${index + 1}`, value: `item-${index}` })) },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const input = canvas.getByRole('combobox', { name: 'Rechercher une action' })
    const options = canvas.getAllByRole('option')

    input.focus()
    await userEvent.hover(options[2])
    await expect(input).toHaveAttribute('aria-activedescendant', options[2].id)
    const { left, top, width, height } = options[2].getBoundingClientRect()
    let under = options[2]
    for (let step = 1; step <= 14; step++) {
      await userEvent.keyboard('{ArrowDown}')
      await waitFor(() => expect(options[2 + step]).toHaveClass('pr-command__item--highlighted'))
      // What the browser does when a scroll brings another option under a mouse that has not moved.
      const now = document.elementFromPoint(left + width / 2, top + height / 2)?.closest<HTMLElement>('[role=option]')
      if (now && now !== under) {
        now.dispatchEvent(new MouseEvent('mouseenter'))
        now.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }))
        under = now
      }
      await expect(input).toHaveAttribute('aria-activedescendant', options[2 + step].id)
    }
    await expect(under).not.toBe(options[2])
  },
}

// The frame cuts what sticks out of it: the focus outline goes around the search row, inside the frame.
export const SearchOutline: Story = {
  play: async ({ canvasElement }) => {
    const input = within(canvasElement).getByRole('combobox', { name: 'Rechercher une action' })
    await userEvent.click(input)
    const outlined = [input, input.closest('.pr-command__search')!].filter(element => getComputedStyle(element).outlineStyle === 'solid')
    await expect(outlined).toHaveLength(1)
    const { outlineOffset, outlineWidth } = getComputedStyle(outlined[0])
    const top = outlined[0].getBoundingClientRect().top - parseFloat(outlineOffset) - parseFloat(outlineWidth)
    await expect(top).toBeGreaterThanOrEqual(canvasElement.querySelector('.pr-command')!.getBoundingClientRect().top)
  },
}
