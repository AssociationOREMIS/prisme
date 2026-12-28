import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect } from 'storybook/test'
import { PrCheckbox } from '../../components/atoms/Checkbox'
import { PrInput } from '../../components/atoms/Input'
import { PrNumberInput } from '../../components/atoms/NumberInput'
import { PrSwitch } from '../../components/atoms/Switch'
import { PrTagInput } from '../../components/atoms/TagInput'
import { PrTextarea } from '../../components/atoms/Textarea'
import { PrCheckboxGroup } from '../../components/molecules/CheckboxGroup'
import { PrCombobox } from '../../components/molecules/Combobox'
import { PrCommand } from '../../components/molecules/Command'
import { PrEditableTable } from '../../components/molecules/EditableTable'
import { PrFileUpload } from '../../components/molecules/FileUpload'
import { PrListItem } from '../../components/molecules/ListItem'
import { PrRadioGroup } from '../../components/molecules/RadioGroup'
import { PrRubric } from '../../components/molecules/Rubric'
import { PrSelect } from '../../components/molecules/Select'
import { PrStepper } from '../../components/molecules/Stepper'
import { PrToggleGroup } from '../../components/molecules/ToggleGroup'
import './../stories.css'

// Hints, errors and descriptions are sentences that wrap: their lines are 1.5 apart, a dyslexic
// reader jumps from one line to the other when they are closer. Labels, badges and buttons, on one
// line, stay tight.
const meta = {
  title: 'Foundations/Readable text',
} satisfies Meta

// noinspection JSUnusedGlobalSymbols
export default meta
type Story = StoryObj<typeof meta>

const text = 'Décrivez la situation avec vos mots, sans donner le nom de l\'élève : la référente vous rappelle dans la journée.'

// noinspection JSUnusedGlobalSymbols
export const HintsErrorsAndDescriptions: Story = {
  render: () => ({
    components: { PrCheckbox, PrCheckboxGroup, PrCombobox, PrCommand, PrEditableTable, PrFileUpload, PrInput, PrListItem, PrNumberInput, PrRadioGroup, PrRubric, PrSelect, PrStepper, PrSwitch, PrTagInput, PrTextarea, PrToggleGroup },
    setup: () => ({
      fields: [{ hint: text }, { error: text }],
      text,
      options: [{ value: 'a', label: 'Accueil', description: text }, { value: 'b', label: 'Suivi' }],
      columns: [{ key: 'name', label: 'Nom' }],
      criteria: [{ id: 'listen', label: 'Écoute active', description: text, points: 4, descriptors: { acquired: text } }],
    }),
    template: `
      <div style="display: grid; gap: 1.5rem; width: 320px; max-width: 100%;">
        <!-- An error may replace the hint: each field is shown once with each. -->
        <template v-for="(field, index) in fields" :key="index">
          <PrInput label="Objet" v-bind="field" />
          <PrTextarea label="Message" v-bind="field" />
          <PrNumberInput label="Âge" v-bind="field" />
          <PrTagInput label="Mots-clés" v-bind="field" />
          <PrSelect label="Pôle" :options="options" v-bind="field" />
          <PrCombobox label="Bénévole" :options="options" v-bind="field" />
          <PrRadioGroup label="Mission" :options="options" v-bind="field" />
          <PrCheckboxGroup label="Créneaux" :options="options" v-bind="field" />
          <PrToggleGroup aria-label="Vue" :options="options" v-bind="field" />
          <PrCheckbox label="Je suis d'accord" :description="text" v-bind="field" />
          <PrSwitch label="Rappels" :description="text" v-bind="field" />
          <PrFileUpload label="Document" v-bind="field" />
        </template>
        <PrEditableTable aria-label="Participants" :columns="columns" :model-value="[{ name: '' }]" :errors="{ '0.name': text }" />
        <PrListItem title="Dossier" :description="text" />
        <PrCommand :items="[{ value: 'a', label: 'Accueil', description: text }]" />
        <PrStepper orientation="vertical" :steps="[{ label: 'Informations', description: text }]" />
        <PrRubric label="Grille" :criteria="criteria" />
      </div>
    `,
  }),
  play: async ({ canvas, canvasElement }) => {
    const ratio = (element: Element) => {
      const { lineHeight, fontSize } = getComputedStyle(element)
      return parseFloat(lineHeight) / parseFloat(fontSize)
    }
    const sentences = Array.from(canvasElement.querySelectorAll('*'))
      .filter(element => !element.closest('.pr\\:sr-only') && Array.from(element.childNodes).some(node => node.nodeType === Node.TEXT_NODE && node.textContent!.includes(text)))
    // A hint or an error per field, and the descriptions of the choices, steps, items and criteria.
    await expect(sentences.length).toBeGreaterThanOrEqual(38)
    const tight = sentences.filter(element => ratio(element) < 1.49).map(element => element.className.split(' ')[0])
    await expect(tight).toEqual([])
    await expect(ratio(canvas.getAllByText('Objet')[0])).toBeCloseTo(1.25)
  },
}
