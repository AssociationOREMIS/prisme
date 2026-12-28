import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { Search } from '@lucide/vue'
import { expect, within } from 'storybook/test'
import { ref } from 'vue'
import { PrButton } from '../../../../components/atoms/Button'
import { PrInput } from '../../../../components/atoms/Input'
import { PrNumberInput } from '../../../../components/atoms/NumberInput'
import { PrSwitch } from '../../../../components/atoms/Switch'
import { PrTagInput } from '../../../../components/atoms/TagInput'
import { PrCombobox } from '../../../../components/molecules/Combobox'
import { PrCommand } from '../../../../components/molecules/Command'
import { PrDatePicker } from '../../../../components/molecules/DatePicker'
import { PrEditableTable } from '../../../../components/molecules/EditableTable'
import { PrTextarea } from '../../../../components/atoms/Textarea'
import { PrFileUpload } from '../../../../components/molecules/FileUpload'
import { PrSelect } from '../../../../components/molecules/Select'
import { PrCheckbox } from '../../../../components/atoms/Checkbox'
import { PrRadioGroup } from '../../../../components/molecules/RadioGroup'
import '../../../stories.css'

const meta = {
  title: 'Forms/Input',
  component: PrInput,
  tags: ['autodocs'],
  argTypes: {
    type: {
      control: 'select',
      options: ['text', 'email', 'password', 'number', 'tel', 'url'],
    },
  },
  args: {
    label: 'Adresse e-mail',
    hint: '',
    error: '',
    disabled: false,
    required: false,
    type: 'email',
    placeholder: 'nom@exemple.fr',
  },
} satisfies Meta<typeof PrInput>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: (args) => ({
    components: { PrInput },
    setup() {
      const value = ref('')
      return { args, value }
    },
    template: '<PrInput v-model="value" v-bind="args" />',
  }),
}

export const States: Story = {
  render: () => ({
    components: { PrInput },
    setup() {
      const email = ref('')
      return { email }
    },
    template: `
      <div class="story-column">
        <PrInput v-model="email" label="Adresse e-mail" placeholder="nom@exemple.fr" hint="Utilisee pour les notifications." />
        <PrInput model-value="contact@oremis.fr" label="Champ requis" required />
        <PrInput model-value="erreur" label="Avec erreur" error="Le format attendu n'est pas valide." />
        <PrInput model-value="Lecture seule" label="Desactive" disabled />
      </div>
    `,
  }),
}

export const Playground: Story = {
  render: (args) => ({
    components: { PrInput },
    setup() {
      const value = ref('')
      return { args, value }
    },
    template: '<PrInput v-model="value" v-bind="args" />',
  }),
}

// Laravel's errors for a field are an array: the field shows the first message.
// noinspection JSUnusedGlobalSymbols
export const LaravelErrorArray: Story = {
  render: () => ({
    components: { PrInput },
    template: `<PrInput label="Nom" name="name" :error="['Le nom est obligatoire.', 'Le nom est trop court.']" />`,
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const input = canvas.getByLabelText('Nom')
    await expect(input).toHaveAttribute('aria-invalid', 'true')
    await expect(input).toHaveAccessibleDescription('Le nom est obligatoire.')
    await expect(canvas.queryByText('Le nom est trop court.')).toBeNull()
  },
}

// A compact form on one line: the label is kept for screen readers only.
// noinspection JSUnusedGlobalSymbols
export const HiddenLabel: Story = {
  render: () => ({
    components: { PrInput },
    template: `<PrInput label="Rechercher un bénévole" hide-label placeholder="Nom ou CIB" name="q" />`,
  }),
  play: async ({ canvasElement }) => {
    const input = within(canvasElement).getByRole('textbox', { name: 'Rechercher un bénévole' })
    const label = canvasElement.querySelector('label')!
    await expect(label.getBoundingClientRect().width).toBeLessThanOrEqual(1)
    // The field starts at the top: no room left for the hidden label.
    await expect(input.getBoundingClientRect().top - canvasElement.querySelector('.pr-input')!.getBoundingClientRect().top).toBeLessThan(2)
  },
}

/**
 * Side by side in a form grid, one with a hint: the grid row takes the height of the taller field, and the other one
 * must not stretch its control to fill it. Every field root keeps its rows at the top (`align-content: start`).
 */
export const InAFormGrid: Story = {
  render: () => ({
    components: { PrInput, PrSelect, PrTextarea },
    template: `
      <div class="story-column" style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1rem; max-width: 40rem;">
        <PrInput label="Site" type="url" placeholder="https://" />
        <PrInput label="SIRET" hint="14 chiffres." />
        <PrSelect label="Type" :options="[{ value: 'a', label: 'Entreprise' }]" default-value="a" />
        <PrInput label="Adresse" hint="Numéro, rue et ville, sur une seule ligne." />
        <PrTextarea label="Notes" :rows="2" />
        <PrInput label="Code postal" hint="5 chiffres." error="Ce code postal n'existe pas." />
      </div>
    `,
  }),
  play: async ({ canvasElement }) => {
    const height = (selector: string) => canvasElement.querySelector(selector)!.getBoundingClientRect().height
    const site = canvasElement.querySelectorAll('input')[0]!.getBoundingClientRect().height
    const siret = canvasElement.querySelectorAll('input')[1]!.getBoundingClientRect().height

    await expect(site).toBe(siret)
    await expect(height('.pr-select [role="combobox"]')).toBe(siret)
    await expect(Math.round(height('textarea'))).toBeLessThan(Math.round(height('.pr-textarea')))
  },
}

// A search field: the magnifying glass inside the field, the label kept for screen readers.
export const WithIcon: Story = {
  render: () => ({
    components: { PrInput },
    setup() {
      return { Search }
    },
    template: '<PrInput :icon="Search" type="search" label="Rechercher une mise à jour" hide-label placeholder="Rechercher une mise à jour" />',
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const field = canvas.getByRole('searchbox', { name: 'Rechercher une mise à jour' })
    const icon = canvasElement.querySelector('.pr-input__icon')!
    await expect(icon.getAttribute('aria-hidden')).toBe('true')
    // The text starts after the icon.
    await expect(parseFloat(getComputedStyle(field).paddingInlineStart)).toBeGreaterThan(30)
  },
}

// The larger fields of a public site's form (size="lg"): 50 px high, 17 px text, 16 px labels, for
// people who may write on a phone, upset, or with a visual impairment.
export const LargeForPublicSites: Story = {
  render: () => ({
    components: { PrCheckbox, PrInput, PrRadioGroup, PrSelect, PrTextarea },
    setup: () => ({ choices: [{ label: 'Oui', value: 'oui' }, { label: 'Non', value: 'non' }] }),
    template: `
      <div style="display: grid; gap: 1.5rem; max-width: 36rem">
        <PrInput size="lg" label="Nom" required />
        <PrSelect size="lg" label="Objet" :options="[{ label: 'Une question', value: 'question' }]" />
        <PrRadioGroup size="lg" label="Souhaitez-vous être contacté ?" :options="choices" orientation="horizontal" />
        <PrTextarea size="lg" label="Message" :rows="5" />
        <PrCheckbox size="lg" label="J'accepte qu'OREMIS utilise ces informations pour répondre à ma demande." />
      </div>
    `,
  }),
  play: async ({ canvasElement }) => {
    const input = canvasElement.querySelector('input')!
    const select = canvasElement.querySelector('.pr-select [role="combobox"]')!
    await expect(input.getBoundingClientRect().height).toBe(50)
    await expect(select.getBoundingClientRect().height).toBe(50)
    await expect(getComputedStyle(input).fontSize).toBe('17px')
    await expect(getComputedStyle(canvasElement.querySelector('.pr-input__label')!).fontSize).toBe('16px')
  },
}

/** The other fields of the same form: as high, and as easy to read and to touch. */
export const LargeFieldsMatch: Story = {
  render: () => ({
    components: { PrCombobox, PrDatePicker, PrFileUpload, PrInput, PrNumberInput, PrSwitch, PrTagInput },
    setup: () => ({ cities: [{ label: 'Lyon', value: 'lyon' }, { label: 'Paris', value: 'paris' }] }),
    template: `
      <div style="display: grid; gap: 1.5rem; max-width: 36rem">
        <div v-for="size in ['lg', undefined]" :key="size" :data-testid="size ?? 'default'" style="display: grid; gap: 1.5rem;">
          <PrInput :size="size" label="Nom" model-value="Camille MARTIN" />
          <PrCombobox :size="size" label="Ville" default-value="lyon" :options="cities" />
          <PrCombobox :size="size" label="Villes" multiple :default-value="['lyon']" :options="cities" />
          <PrDatePicker :size="size" label="Date de naissance" default-value="2008-03-12" />
          <PrNumberInput :size="size" label="Âge" :default-value="17" />
          <PrTagInput :size="size" label="Mots clés" :default-value="['écoute']" />
          <PrSwitch :size="size" label="Recevoir une copie" />
          <PrFileUpload :size="size" label="Pièce jointe" />
        </div>
      </div>
    `,
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const boxes = '.pr-input__control, .pr-combobox__anchor, .pr-number-input__control, .pr-tag-input__field'
    const texts = '.pr-input__control, .pr-combobox__input, .pr-number-input__field'
    const labels = '.pr-input__label, .pr-label, .pr-number-input__label, .pr-tag-input__label, .pr-switch__label'
    const heights = (testId: string) => [...canvas.getByTestId(testId).querySelectorAll(boxes)].map(box => box.getBoundingClientRect().height)
    const fonts = (testId: string, selector: string) => [...new Set([...canvas.getByTestId(testId).querySelectorAll(selector)].map(element => getComputedStyle(element).fontSize))]

    await expect(heights('lg')).toEqual([50, 50, 50, 50, 50, 50])
    await expect(fonts('lg', `${texts}, .pr-tag-input__input`)).toEqual(['17px'])
    await expect(fonts('lg', labels)).toEqual(['16px'])
    // The - and + buttons grow with the field.
    await expect(canvas.getByTestId('lg').querySelector('.pr-number-input__btn')!.getBoundingClientRect().width).toBeGreaterThanOrEqual(50)

    // Without `size`, as before.
    await expect(heights('default').slice(0, 5)).toEqual([38, 38, 38, 38, 38])
    await expect(fonts('default', texts)).toEqual(['15px'])
    await expect(fonts('default', labels)).toEqual(['14px'])
  },
}

/** A value to copy (`readonly`) does not look like a field to fill in, nor like a disabled one: its text stays dark. */
export const ReadOnly: Story = {
  render: () => ({
    components: { PrInput, PrTextarea },
    template: `
      <div style="display: grid; gap: 1.5rem; max-width: 24rem">
        <PrInput label="À remplir" model-value="Camille MARTIN" />
        <PrInput label="Lien à copier" model-value="https://exemple.org/depot/4f2a" readonly />
        <PrInput label="Désactivé" model-value="https://exemple.org/depot/4f2a" disabled />
        <PrTextarea label="Message à remplir" model-value="Bonjour" />
        <PrTextarea label="Message à copier" model-value="Bonjour" readonly />
      </div>
    `,
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const look = (label: string) => {
      const { backgroundColor, color } = getComputedStyle(canvas.getByLabelText(label))
      return { backgroundColor, color }
    }
    await expect(look('Lien à copier').backgroundColor).not.toBe(look('À remplir').backgroundColor)
    await expect(look('Lien à copier').color).toBe(look('À remplir').color)
    await expect(look('Lien à copier').color).not.toBe(look('Désactivé').color)
    await expect(look('Message à copier')).toEqual(look('Lien à copier'))
    await expect(look('Message à remplir')).toEqual(look('À remplir'))
  },
}

/** A button beside the field (`append` slot): it lines up with the input, whatever the hint or the error below. */
export const WithAppendedButton: Story = {
  render: () => ({
    components: { PrButton, PrCombobox, PrInput, PrSelect },
    template: `
      <div style="display: grid; gap: 1.5rem; max-width: 40rem;">
        <PrInput name="name" label="Nom de l'annexe" hint="Pour un seul document, ou une annexe à fournir plus tard." placeholder="Ex : Budget 2027">
          <template #append><PrButton type="submit" data-testid="input-button">Ajouter</PrButton></template>
        </PrInput>
        <PrSelect name="zone" label="Zone" error="Choisissez une zone." :options="[{ value: 'a', label: 'Zone A' }]">
          <template #append><PrButton variant="secondary" data-testid="select-button">Filtrer</PrButton></template>
        </PrSelect>
        <PrCombobox name="department" label="Département" hint="Nom ou numéro" :options="[{ value: '75', label: 'Paris' }]">
          <template #append><PrButton variant="secondary" data-testid="combobox-button">Filtrer</PrButton></template>
        </PrCombobox>
      </div>
    `,
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const pairs: Array<[string, Element | null]> = [
      ['input-button', canvasElement.querySelector('.pr-input__control')],
      ['select-button', canvasElement.querySelector('.pr-select__trigger')],
      ['combobox-button', canvasElement.querySelector('.pr-combobox__anchor')],
    ]
    for (const [testId, control] of pairs) {
      const button = canvas.getByTestId(testId).getBoundingClientRect()
      const box = control!.getBoundingClientRect()
      // Centered on the control's line, not pushed down by the hint or the error.
      await expect(Math.abs((button.top + button.bottom) / 2 - (box.top + box.bottom) / 2)).toBeLessThan(1)
    }
  },
}

/** An input, a select and a single-value combobox on one row of filters: the same height. */
export const SameHeightInARow: Story = {
  render: () => ({
    components: { PrCombobox, PrInput, PrSelect },
    template: `
      <div style="display: grid; grid-template-columns: repeat(3, minmax(0, 12rem)); gap: 1rem; align-items: end;">
        <PrInput name="search" label="Recherche" />
        <PrSelect name="region" label="Région" :options="[{ value: 'idf', label: 'Île-de-France' }]" />
        <PrCombobox name="department" label="Département" placeholder="Tous" default-value="75" :options="[{ value: '75', label: 'Paris' }]" />
      </div>
    `,
  }),
  play: async ({ canvasElement }) => {
    const heights = ['.pr-input__control', '.pr-select__trigger', '.pr-combobox__anchor']
      .map(selector => Math.round(canvasElement.querySelector(selector)!.getBoundingClientRect().height))
    await expect(new Set(heights).size).toBe(1)
  },
}

/** Under a finger the text of the fields is 16 px, or Safari zooms the page into each of them; their height stays. */
export const TouchTextSize: Story = {
  render: () => ({
    components: { PrCombobox, PrCommand, PrDatePicker, PrEditableTable, PrInput, PrNumberInput, PrSelect, PrTagInput, PrTextarea },
    setup: () => ({ columns: [{ key: 'name', label: 'Nom' }], rows: [{ name: 'Camille MARTIN' }] }),
    template: `
      <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(10rem, 1fr)); gap: 1rem; align-items: start;">
        <PrInput label="Nom" model-value="Camille" />
        <PrSelect label="Région" model-value="idf" :options="[{ value: 'idf', label: 'Paris' }]" />
        <PrCombobox label="Ville" default-value="75" :options="[{ value: '75', label: 'Paris' }]" />
        <PrDatePicker label="Date" model-value="2026-12-28" />
        <PrNumberInput label="Nombre" :model-value="12" />
        <PrTagInput label="Mots-clés" />
        <PrTextarea label="Message" model-value="Bonjour" />
        <PrCommand :items="[{ label: 'Accueil', value: 'home' }]" />
        <PrEditableTable label="Personnes" :columns="columns" :model-value="rows" />
      </div>
    `,
  }),
  play: async ({ canvasElement }) => {
    const texts = '.pr-input__control, .pr-select__trigger, .pr-combobox__input, .pr-number-input__field, .pr-tag-input__input, .pr-textarea__control, .pr-command__input, .pr-editable-table__control'
    const boxes = ['.pr-input__control', '.pr-select__trigger', '.pr-combobox__anchor', '[type="date"]', '.pr-number-input__control', '.pr-tag-input__field']
    const sizes = () => Array.from(canvasElement.querySelectorAll(texts)).map(element => Number.parseFloat(getComputedStyle(element).fontSize))
    const heights = () => boxes.map(selector => Math.round(canvasElement.querySelector(selector)!.getBoundingClientRect().height))
    await expect(sizes().length).toBeGreaterThanOrEqual(9)
    await expect(Math.max(...sizes())).toBeLessThan(16)

    // The test browser has a mouse: the rules written for a finger are applied to it for a moment.
    const coarse: CSSMediaRule[] = []
    const collect = (rules: CSSRuleList) => {
      for (const rule of Array.from(rules)) {
        if (rule instanceof CSSMediaRule && rule.conditionText === '(pointer: coarse)') coarse.push(rule)
        if ('cssRules' in rule) collect(rule.cssRules as CSSRuleList)
      }
    }
    for (const sheet of Array.from(document.styleSheets)) collect(sheet.cssRules)
    try {
      for (const rule of coarse) rule.media.mediaText = 'all'
      await expect(Math.min(...sizes())).toBeGreaterThanOrEqual(16)
      await expect(heights()).toEqual(boxes.map(() => 38))
    } finally {
      for (const rule of coarse) rule.media.mediaText = '(pointer: coarse)'
    }
  },
}
