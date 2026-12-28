import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect, userEvent, within } from 'storybook/test'
import { ref } from 'vue'
import { PrCheckbox } from '../../../../components/atoms/Checkbox'
import '../../../stories.css'

const meta = {
  title: 'Forms/Checkbox',
  component: PrCheckbox,
  tags: ['autodocs'],
  args: {
    label: 'Recevoir les notifications',
    description: 'Les alertes importantes restent toujours envoyees.',
    modelValue: false,
    disabled: false,
    required: false,
  },
} satisfies Meta<typeof PrCheckbox>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: (args) => ({
    components: { PrCheckbox },
    setup() {
      const checked = ref(false)
      return { args, checked }
    },
    template: '<PrCheckbox v-model="checked" v-bind="args" />',
  }),
}

export const States: Story = {
  render: () => ({
    components: { PrCheckbox },
    template: `
      <div class="story-column">
        <PrCheckbox label="Non coche" />
        <PrCheckbox default-checked label="Coche" />
        <PrCheckbox default-checked="indeterminate" label="Indetermine" />
        <PrCheckbox disabled label="Desactive" />
      </div>
    `,
  }),
}

// With `unchecked-value`, the form sends a value when the checkbox is off too ("0"), so the server can turn
// the option off; when on, the checkbox's own value comes last and wins (Laravel keeps the last one).
// noinspection JSUnusedGlobalSymbols
export const UncheckedValue: Story = {
  render: () => ({
    components: { PrCheckbox },
    template: `<form><PrCheckbox label="Actif" name="active" value="1" unchecked-value="0" /><PrCheckbox label="Archive" name="archived" value="1" unchecked-value="0" disabled /></form>`,
  }),
  play: async ({ canvasElement }) => {
    const form = canvasElement.querySelector('form')!
    await expect(new FormData(form).getAll('active')).toEqual(['0'])
    await expect(new FormData(form).has('archived')).toBe(false)

    await userEvent.click(within(canvasElement).getByRole('checkbox', { name: 'Actif' }))
    await expect(new FormData(form).getAll('active').at(-1)).toBe('1')
  },
}

/**
 * A required field left empty at the bottom of a long page: the browser refuses to send, focuses the native
 * input and shows its message on it. It must be on the field, and the page must not jump.
 */
export const RequiredLeftEmpty: Story = {
  render: () => ({
    components: { PrCheckbox },
    template: `
      <form data-testid="form" style="padding-top: 1500px;" @submit.prevent>
        <PrCheckbox name="field" required label="J'accepte les conditions de l'association" />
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
    const control = canvasElement.querySelector('.pr-checkbox__control')!.getBoundingClientRect()
    await expect(input.top).toBeGreaterThanOrEqual(control.top)
    await expect(input.bottom).toBeLessThanOrEqual(control.bottom + 2)
    await expect(input.left).toBeGreaterThanOrEqual(control.left)
    await expect(input.right).toBeLessThanOrEqual(control.right)
    ;(document.activeElement as HTMLElement).blur()
    window.scrollTo(0, 0)
  },
}
