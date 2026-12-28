import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect, fireEvent, userEvent, waitFor, within } from 'storybook/test'
import { ref } from 'vue'
import { PrCheckbox } from '../../../../components/atoms/Checkbox'
import { PrSwitch } from '../../../../components/atoms/Switch'
import { PrDataTable } from '../../../../components/molecules/DataTable'
import { PrDialog } from '../../../../components/molecules/Dialog'
import { PrFileUpload } from '../../../../components/molecules/FileUpload'
import { PrRadioGroup } from '../../../../components/molecules/RadioGroup'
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

/**
 * The same refusal with the fields above the screen, under a sticky navbar: the page scrolls up to the first
 * one, which must be seen with its label.
 */
export const RequiredLeftEmptyAbove: Story = {
  render: () => ({
    components: { PrCheckbox, PrFileUpload, PrRadioGroup, PrSelect, PrSwitch },
    setup: () => ({ options }),
    template: `
      <div style="position: sticky; top: 0; z-index: 1; height: 64px; background: var(--pr-color-surface-subtle);">Barre du site</div>
      <div style="display: grid; gap: 1500px; padding: 600px 0 1500px;">
        <form data-testid="select" @submit.prevent><PrSelect name="field" required label="Antenne" :options="options" /></form>
        <form data-testid="radio-group" @submit.prevent><PrRadioGroup name="field" required label="Permis" :options="options" /></form>
        <form data-testid="file-upload" @submit.prevent><PrFileUpload name="field" required label="Pièce" /></form>
        <form data-testid="checkbox" @submit.prevent><PrCheckbox name="field" required label="Accord" /></form>
        <form data-testid="switch" @submit.prevent><PrSwitch name="field" required label="Disponible" /></form>
      </div>
    `,
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    document.documentElement.style.scrollPaddingTop = '72px'
    try {
      for (const testId of ['select', 'radio-group', 'file-upload', 'checkbox', 'switch']) {
        const form = canvas.getByTestId<HTMLFormElement>(testId)
        window.scrollTo(0, form.getBoundingClientRect().bottom + window.scrollY + 400)

        form.requestSubmit()

        await expect(document.activeElement).toHaveAttribute('name', 'field')
        // The form starts with the label.
        await waitFor(() => expect(form.getBoundingClientRect().top).toBeLessThan(window.innerHeight))
        await expect(form.getBoundingClientRect().top, testId).toBeGreaterThanOrEqual(64)
      }
    } finally {
      document.documentElement.style.scrollPaddingTop = ''
      ;(document.activeElement as HTMLElement).blur()
      window.scrollTo(0, 0)
    }
  },
}

/** A value on two lines keeps some room above and below; on one line the field is as high as before. */
export const ValueOnTwoLines: Story = {
  render: () => ({
    components: { PrSelect },
    setup: () => ({ options: [{ label: 'Collège Jean Moulin, Saint-Étienne-du-Rouvray', value: 'long' }, { label: 'Lyon', value: 'short' }] }),
    template: `
      <div style="display: grid; gap: 1rem; width: 240px;">
        <PrSelect label="Établissement" default-value="long" :options="options" />
        <PrSelect label="Antenne" default-value="short" :options="options" />
        <PrSelect label="Antenne (grand)" size="lg" default-value="short" :options="options" />
      </div>
    `,
  }),
  play: async ({ canvasElement }) => {
    const [two, one, large] = [...canvasElement.querySelectorAll('.pr-select__trigger')]
    const box = two.getBoundingClientRect()
    const text = two.querySelector('.pr-select__value')!.getBoundingClientRect()
    await expect(text.top - box.top).toBeGreaterThanOrEqual(4)
    await expect(box.bottom - text.bottom).toBeGreaterThanOrEqual(4)
    await expect(one.getBoundingClientRect().height).toBe(38)
    await expect(large.getBoundingClientRect().height).toBe(50)
  },
}

/** Options on several lines keep some room between them. */
export const LongOptions: Story = {
  render: () => ({
    components: { PrSelect },
    setup: () => ({
      options: [
        { label: 'Collège Jean Moulin, 12 rue de la République, Saint-Étienne-du-Rouvray', value: '1' },
        { label: 'Lycée professionnel Marie Curie, 4 avenue des Droits de l\'Homme', value: '2' },
        { label: 'École Pasteur', value: '3' },
      ],
    }),
    // The list as wide as a phone leaves it.
    template: `
      <component :is="'style'">.pr-select__content { max-width: 280px !important; }</component>
      <div style="width: 280px;"><PrSelect label="Établissement" :options="options" /></div>
    `,
  }),
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole('combobox'))
    const items = await within(document.body).findAllByRole('option')
    const [long, , short] = items.map(item => ({
      above: item.querySelector('span')!.getBoundingClientRect().top - item.getBoundingClientRect().top,
      height: item.offsetHeight,
    }))
    await expect(long.height).toBeGreaterThan(40)
    // 8 px, a little less while the list grows in.
    await expect(long.above).toBeGreaterThan(5)
    if (matchMedia('(pointer: fine)').matches) await expect(short.height).toBe(36)
    await userEvent.keyboard('{Escape}')
    await waitFor(() => expect(canvasElement.closest('[aria-hidden="true"]')).toBeNull())
  },
}

/**
 * Options with a `group`: under the group's name, which a screen reader says with them. Those without one
 * (« Aucune ») stay outside any group. The form posts the value, as without groups.
 */
export const Groups: Story = {
  render: () => ({
    components: { PrSelect },
    setup: () => ({
      value: ref('ecoute'),
      options: [
        { label: 'Aucune', value: '' },
        { label: 'Accueillir la parole', value: 'ecoute', group: 'Écoute' },
        { label: 'Reconnaître le harcèlement', value: 'reperer', group: 'Repérage' },
        { label: 'Écouter un témoin', value: 'temoin', group: 'Écoute' },
        { label: 'Session complète', value: 'complete', group: 'Repérage', disabled: true },
      ],
    }),
    template: `
      <form data-testid="form" style="max-width: 20rem; min-height: 22rem;" @submit.prevent>
        <PrSelect v-model="value" name="formation" label="Formation" :options="options" />
        <PrSelect name="native" label="Sans option vide" default-value="reperer" :options="options.slice(1)" />
      </form>
    `,
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const form = canvas.getByTestId<HTMLFormElement>('form')
    const field = canvas.getByLabelText('Formation')
    await expect(field).toHaveTextContent('Accueillir la parole')
    await expect(Object.fromEntries(new FormData(form))).toEqual({ formation: 'ecoute', native: 'reperer' })

    await userEvent.click(field)
    const list = within(await within(document.body).findByRole('listbox'))
    const names = (group: string) => within(list.getByRole('group', { name: group })).getAllByRole('option').map(option => option.textContent?.trim())
    await expect(names('Écoute')).toEqual(['Accueillir la parole', 'Écouter un témoin'])
    await expect(names('Repérage')).toEqual(['Reconnaître le harcèlement', 'Session complète'])
    await expect(list.getByRole('option', { name: 'Aucune' }).closest('[role="group"]')).toBeNull()
    // The names of the groups are not options.
    await expect(list.getAllByRole('option')).toHaveLength(5)

    // The arrows go from one group to the next.
    await waitFor(() => expect(document.activeElement).toHaveTextContent('Accueillir la parole'))
    await userEvent.keyboard('{ArrowDown}{ArrowDown}')
    await waitFor(() => expect(document.activeElement).toHaveTextContent('Reconnaître le harcèlement'))
    await userEvent.keyboard('{Enter}')
    await waitFor(() => expect(field).toHaveTextContent('Reconnaître le harcèlement'))
    await expect(new FormData(form).get('formation')).toBe('reperer')

    await waitFor(() => expect(document.querySelector('[role="listbox"]')).toBeNull())
    await waitFor(() => expect(canvasElement.closest('[aria-hidden="true"]')).toBeNull())
  },
}

const longGroups = Array.from({ length: 20 }, (_, index) => ({ label: `Option ${index}`, value: `o${index}`, group: `Groupe ${Math.floor(index / 5)}` }))

/** The name of a group is not a choice, and comes back in sight with the first option of its group. */
export const GroupNames: Story = {
  render: () => ({
    components: { PrSelect },
    setup: () => ({ options: longGroups, value: ref('') }),
    template: '<div style="max-width: 20rem; min-height: 24rem;"><PrSelect v-model="value" label="Formation" :options="options" /></div>',
  }),
  play: async ({ canvasElement }) => {
    const field = within(canvasElement).getByLabelText('Formation')
    await userEvent.click(field)
    const list = await within(document.body).findByRole('listbox')
    await waitFor(() => expect(document.activeElement).toHaveTextContent('Option 0'))
    const name = within(list).getByText('Groupe 0')

    // Without a handled mousedown, a tap on the name goes to the option next to it.
    await expect(fireEvent.mouseDown(name)).toBe(false)
    await userEvent.click(name)
    await waitFor(() => expect(list).toBeVisible())
    await expect(field).toHaveTextContent('Sélectionner')

    await userEvent.keyboard('{ArrowDown>14/}')
    await waitFor(() => expect(document.activeElement).toHaveTextContent('Option 14'))
    const viewport = list.querySelector<HTMLElement>('.pr-select__viewport')!
    await waitFor(() => expect(viewport.scrollTop).toBeGreaterThan(100))
    await userEvent.keyboard('{ArrowUp>14/}')
    await waitFor(() => expect(document.activeElement).toHaveTextContent('Option 0'))
    await waitFor(() => expect(name.getBoundingClientRect().top).toBeGreaterThanOrEqual(viewport.getBoundingClientRect().top))

    await userEvent.keyboard('{Escape}')
    await waitFor(() => expect(document.querySelector('[role="listbox"]')).toBeNull())
    await waitFor(() => expect(canvasElement.closest('[aria-hidden="true"]')).toBeNull())
  },
}
