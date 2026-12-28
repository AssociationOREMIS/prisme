import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect, userEvent, waitFor, within } from 'storybook/test'
import { ref } from 'vue'
import { PrCheckbox } from '../../../../components/atoms/Checkbox'
import { PrDataTable } from '../../../../components/molecules/DataTable'
import { PrDialog } from '../../../../components/molecules/Dialog'
import { PrScrollArea } from '../../../../components/molecules/ScrollArea'
import { PrSelect } from '../../../../components/molecules/Select'
import { PrTable } from '../../../../components/atoms/Table'
import '../../../stories.css'

const options = [
  { label: 'Brouillon', value: 'draft' },
  { label: 'En revue', value: 'review' },
  { label: 'Publie', value: 'published' },
  { label: 'Archive', value: 'archived', disabled: true },
]

const meta = {
  title: 'Forms/Select',
  component: PrSelect,
  tags: ['autodocs'],
  args: {
    label: 'Statut',
    placeholder: 'Choisir un statut',
    hint: '',
    error: '',
    options,
    disabled: false,
    required: false,
  },
} satisfies Meta<typeof PrSelect>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: (args) => ({
    components: { PrSelect },
    setup() {
      const value = ref('review')
      return { args, value }
    },
    template: '<PrSelect v-model="value" v-bind="args" />',
  }),
}

export const States: Story = {
  render: () => ({
    components: { PrSelect },
    setup() {
      return { options }
    },
    template: `
      <div class="story-column">
        <PrSelect label="Statut" placeholder="Choisir" :options="options" />
        <PrSelect label="Avec erreur" model-value="draft" error="Ce statut n'est plus disponible." :options="options" />
        <PrSelect label="Desactive" model-value="review" disabled :options="options" />
      </div>
    `,
  }),
}

export const Playground: Story = {
  render: (args) => ({
    components: { PrSelect },
    setup() {
      const value = ref('')
      return { args, value }
    },
    template: '<PrSelect v-model="value" v-bind="args" />',
  }),
}

// An empty value ("Aucun") works as any other option: v-model and the form both get ''.
// noinspection JSUnusedGlobalSymbols
export const EmptyOption: Story = {
  render: () => ({
    components: { PrSelect },
    setup() {
      const value = ref('a')
      const options = [
        { label: 'Aucun type', value: '' },
        { label: 'Retard', value: 'a' },
      ]
      return { options, value }
    },
    template: `
      <form data-testid="form" style="max-width: 20rem;" @submit.prevent>
        <PrSelect v-model="value" name="type" label="Type" :options="options" />
        <output data-testid="value">[{{ value }}]</output>
      </form>
    `,
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const form = canvas.getByTestId('form') as HTMLFormElement
    await expect(new FormData(form).get('type')).toBe('a')

    await userEvent.click(canvas.getByLabelText('Type'))
    await userEvent.click(await within(document.body).findByRole('option', { name: 'Aucun type' }))

    await waitFor(() => expect(canvas.getByTestId('value')).toHaveTextContent('[]'))
    await expect(new FormData(form).get('type')).toBe('')
    await expect(canvas.getByLabelText('Type')).toHaveTextContent('Aucun type')

    // Let the list finish closing: until then reka keeps the page aria-hidden.
    await waitFor(() => expect(document.querySelector('[role="listbox"]')).toBeNull())
    await waitFor(() => expect(canvasElement.closest('[aria-hidden="true"]')).toBeNull())
  },
}

// A Blade form gives the server's value as an attribute, without v-model: `model-value` is only a
// starting point, a choice must stick (it snapped back to the attribute up to rc.20).
// noinspection JSUnusedGlobalSymbols
export const WithoutVModel: Story = {
  render: () => ({
    components: { PrSelect },
    setup() {
      return { options }
    },
    template: `
      <form data-testid="form" style="max-width: 20rem;" @submit.prevent>
        <PrSelect name="status" label="Statut" model-value="draft" :options="options" />
      </form>
    `,
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const form = canvas.getByTestId('form') as HTMLFormElement
    await expect(canvas.getByLabelText('Statut')).toHaveTextContent('Brouillon')

    await userEvent.click(canvas.getByLabelText('Statut'))
    await userEvent.click(await within(document.body).findByRole('option', { name: 'Publie' }))

    await waitFor(() => expect(canvas.getByLabelText('Statut')).toHaveTextContent('Publie'))
    await expect(new FormData(form).get('status')).toBe('published')

    await waitFor(() => expect(document.querySelector('[role="listbox"]')).toBeNull())
    await waitFor(() => expect(canvasElement.closest('[aria-hidden="true"]')).toBeNull())
  },
}

/**
 * A required field left empty at the bottom of a long page: the browser refuses to send, focuses the native
 * input and shows its message on it. It must be on the field, and the page must not jump.
 */
export const RequiredLeftEmpty: Story = {
  render: () => ({
    components: { PrSelect },
    setup: () => ({ options: [{ label: 'Oui', value: 'yes' }, { label: 'Non', value: 'no' }] }),
    template: `
      <form data-testid="form" style="padding-top: 1500px;" @submit.prevent>
        <PrSelect name="field" required label="Permis de conduire" hint="Pour les maraudes." :options="options" />
        <button type="submit" style="display: block; margin-top: 1rem;">Envoyer</button>
      </form>
    `,
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    canvas.getByRole('button', { name: 'Envoyer' }).scrollIntoView({ block: 'end' })
    const scrolled = window.scrollY
    await expect(scrolled).toBeGreaterThan(500)

    ;(canvas.getByTestId('form') as HTMLFormElement).requestSubmit()

    await expect(document.activeElement).toHaveAttribute('name', 'field')
    await expect(Math.abs(window.scrollY - scrolled)).toBeLessThan(2)
    const input = document.activeElement!.getBoundingClientRect()
    const control = canvasElement.querySelector('.pr-select__trigger')!.getBoundingClientRect()
    await expect(input.top).toBeGreaterThanOrEqual(control.top)
    await expect(input.bottom).toBeLessThanOrEqual(control.bottom + 2)
    await expect(input.left).toBeGreaterThanOrEqual(control.left)
    await expect(input.right).toBeLessThanOrEqual(control.right)
    ;(document.activeElement as HTMLElement).blur()
    window.scrollTo(0, 0)
  },
}

/** The same refusal inside what scrolls or clips: a table, a data table, a dialog, a scroll area. */
export const RequiredLeftEmptyInContainers: Story = {
  render: () => ({
    components: { PrCheckbox, PrDataTable, PrDialog, PrScrollArea, PrSelect, PrTable },
    setup: () => ({
      options,
      columns: [{ key: 'name', label: 'Nom' }, { key: 'status', label: 'Statut' }],
      rows: [{ id: 1, name: 'Camille Martin', status: '' }],
    }),
    template: `
      <form data-testid="table" style="padding-top: 1200px;" @submit.prevent>
        <PrTable aria-label="Maraudes">
          <thead><tr><th scope="col">Nom</th><th scope="col">Statut</th></tr></thead>
          <tbody><tr><td>Camille Martin</td><td><PrSelect name="field" required aria-label="Statut (tableau)" :options="options" /></td></tr></tbody>
        </PrTable>
      </form>
      <form data-testid="data-table" @submit.prevent>
        <PrDataTable :columns="columns" :rows="rows" aria-label="Bénévoles">
          <template #cell-status><PrCheckbox name="field" required aria-label="Statut (liste)" /></template>
        </PrDataTable>
      </form>
      <form data-testid="scroll-area" @submit.prevent>
        <PrScrollArea style="height: 160px;">
          <div style="padding-top: 600px;"><PrSelect name="field" required label="Statut (zone)" :options="options" /></div>
        </PrScrollArea>
      </form>
      <PrDialog default-open title="Nouvelle maraude">
        <form data-testid="dialog" @submit.prevent>
          <div style="height: 1200px;"></div>
          <PrSelect name="field" required label="Statut (fenêtre)" :options="options" />
        </form>
      </PrDialog>
    `,
  }),
  play: async () => {
    const body = within(document.body)
    for (const testId of ['dialog', 'table', 'data-table', 'scroll-area']) {
      const form = await body.findByTestId(testId) as HTMLFormElement
      if (testId === 'table') {
        await userEvent.keyboard('{Escape}')
        await waitFor(() => expect(document.querySelector('[role="dialog"]')).toBeNull())
      }
      const control = form.querySelector('.pr-select__trigger, .pr-checkbox__control')!
      control.scrollIntoView({ block: 'center' })
      const before = control.getBoundingClientRect()

      form.requestSubmit()

      await expect(form.contains(document.activeElement)).toBe(true)
      await expect(document.activeElement).toHaveAttribute('name', 'field')
      // Nothing scrolled, neither the page nor the container.
      await expect(Math.abs(control.getBoundingClientRect().top - before.top)).toBeLessThan(2)
      const input = document.activeElement!.getBoundingClientRect()
      await expect(input.top).toBeGreaterThanOrEqual(before.top - 2)
      await expect(input.bottom).toBeLessThanOrEqual(before.bottom + 2)
      ;(document.activeElement as HTMLElement).blur()
    }
    window.scrollTo(0, 0)
  },
}
