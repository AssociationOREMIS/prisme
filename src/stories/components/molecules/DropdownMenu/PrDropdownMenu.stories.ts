import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect, userEvent, waitFor, within } from 'storybook/test'
import { Check, MoreHorizontal } from '@lucide/vue'
import { ref } from 'vue'
import { PrButton } from '../../../../components/atoms/Button'
import { PrDropdownMenu } from '../../../../components/molecules/DropdownMenu'
import '../../../stories.css'

const meta = {
  title: 'Overlays/DropdownMenu',
  component: PrDropdownMenu,
  tags: ['autodocs'],
  argTypes: {
    side: {
      control: 'select',
      options: ['top', 'right', 'bottom', 'left'],
    },
    align: {
      control: 'select',
      options: ['start', 'center', 'end'],
    },
  },
  args: {
    side: 'bottom',
    align: 'end',
    label: 'Actions',
  },
} satisfies Meta<typeof PrDropdownMenu>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: (args) => ({
    components: { MoreHorizontal, PrButton, PrDropdownMenu },
    setup() {
      return { args }
    },
    template: `
      <div class="story-panel">
        <PrDropdownMenu v-bind="args">
          <template #trigger>
            <PrButton variant="secondary">
              Actions
              <MoreHorizontal :size="16" aria-hidden="true" />
            </PrButton>
          </template>
          <template #default="{ item, separator, itemClass, dangerItemClass, separatorClass }">
            <component :is="item" :class="itemClass">Modifier</component>
            <component :is="item" :class="itemClass">Dupliquer</component>
            <component :is="separator" :class="separatorClass" />
            <component :is="item" :class="dangerItemClass">
              Supprimer
            </component>
          </template>
        </PrDropdownMenu>
      </div>
    `,
  }),
}

export const WithCheckboxItems: Story = {
  render: () => ({
    components: { Check, MoreHorizontal, PrButton, PrDropdownMenu },
    setup() {
      const showArchived = ref(false)
      const showDrafts = ref(true)
      return { showArchived, showDrafts }
    },
    template: `
      <div class="story-panel">
        <PrDropdownMenu label="Affichage">
          <template #trigger>
            <PrButton variant="secondary">
              Filtres
              <MoreHorizontal :size="16" aria-hidden="true" />
            </PrButton>
          </template>
          <template #default="{ checkboxItem, itemIndicator, checkboxItemClass }">
            <component :is="checkboxItem" v-model="showArchived" :class="checkboxItemClass">
              <component :is="itemIndicator" class="pr:absolute pr:left-[var(--pr-space-3)] pr:inline-flex">
                <Check :size="14" aria-hidden="true" />
              </component>
              Afficher les archives
            </component>
            <component :is="checkboxItem" v-model="showDrafts" :class="checkboxItemClass">
              <component :is="itemIndicator" class="pr:absolute pr:left-[var(--pr-space-3)] pr:inline-flex">
                <Check :size="14" aria-hidden="true" />
              </component>
              Afficher les brouillons
            </component>
          </template>
        </PrDropdownMenu>
      </div>
    `,
  }),
}

// Keyboard use: Enter opens on the first item, arrows move, Escape closes and gives the focus back.
export const Keyboard: Story = {
  render: () => ({
    components: { PrButton, PrDropdownMenu },
    template: `
      <PrDropdownMenu label="Actions">
        <template #trigger><PrButton variant="secondary">Actions</PrButton></template>
        <template #default="{ item, itemClass }">
          <component :is="item" :class="itemClass">Modifier</component>
          <component :is="item" :class="itemClass">Dupliquer</component>
        </template>
      </PrDropdownMenu>
    `,
  }),
  play: async ({ canvasElement }) => {
    const body = within(document.body)
    const trigger = within(canvasElement).getByRole('button', { name: 'Actions' })

    trigger.focus()
    await userEvent.keyboard('{Enter}')
    await waitFor(() => expect(body.getByRole('menuitem', { name: 'Modifier' })).toHaveFocus())
    await userEvent.keyboard('{ArrowDown}')
    await waitFor(() => expect(body.getByRole('menuitem', { name: 'Dupliquer' })).toHaveFocus())
    // The focused item shows Prisme's focus ring (outline-none used to set it to none).
    const ring = getComputedStyle(body.getByRole('menuitem', { name: 'Dupliquer' }))
    await expect(ring.outlineStyle).toBe('solid')
    await expect(ring.outlineWidth).toBe('2px')

    await userEvent.keyboard('{Escape}')
    await waitFor(() => expect(body.queryByRole('menu')).toBeNull())
    await waitFor(() => expect(trigger).toHaveFocus())
  },
}

// More entries than the screen holds: the menu stops at its edge and scrolls, with the keyboard too.
export const LongMenuOnPhone: Story = {
  parameters: { viewport: { options: { phone: { name: 'Phone', styles: { width: '390px', height: '664px' } } } } },
  globals: { viewport: { value: 'phone' } },
  render: () => ({
    components: { PrButton, PrDropdownMenu },
    template: `
      <PrDropdownMenu label="Modèles de réponse">
        <template #trigger><PrButton variant="secondary">Modèles</PrButton></template>
        <template #default="{ item, itemClass }">
          <component :is="item" v-for="n in 30" :key="n" :class="itemClass">Modèle {{ n }}</component>
        </template>
      </PrDropdownMenu>
    `,
  }),
  play: async ({ canvasElement }) => {
    within(canvasElement).getByRole('button', { name: 'Modèles' }).focus()
    await userEvent.keyboard('{Enter}')
    const menu = await within(document.body).findByRole('menu')
    await waitFor(() => expect(within(menu).getByRole('menuitem', { name: 'Modèle 1' })).toHaveFocus())
    await waitFor(() => expect(menu.getBoundingClientRect().bottom).toBeLessThanOrEqual(window.innerHeight))

    await userEvent.keyboard('{End}')
    const last = within(menu).getByRole('menuitem', { name: 'Modèle 30' })
    await waitFor(() => expect(last).toHaveFocus())
    await waitFor(() => expect(last.getBoundingClientRect().bottom).toBeLessThanOrEqual(menu.getBoundingClientRect().bottom))

    await userEvent.keyboard('{Escape}')
    await waitFor(() => expect(within(document.body).queryByRole('menu')).toBeNull())
  },
}
