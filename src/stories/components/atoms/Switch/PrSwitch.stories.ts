import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect, userEvent, within } from 'storybook/test'
import { ref } from 'vue'
import { PrSwitch } from '../../../../components/atoms/Switch'
import '../../../stories.css'

const meta = {
  title: 'Forms/Switch',
  component: PrSwitch,
  tags: ['autodocs'],
  args: {
    label: 'Mode automatique',
    description: 'Active les regles configurees pour ce dossier.',
    modelValue: false,
    disabled: false,
  },
} satisfies Meta<typeof PrSwitch>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: (args) => ({
    components: { PrSwitch },
    setup() {
      const checked = ref(false)
      return { args, checked }
    },
    template: '<PrSwitch v-model="checked" v-bind="args" />',
  }),
}

export const States: Story = {
  render: () => ({
    components: { PrSwitch },
    template: `
      <div class="story-column">
        <PrSwitch label="Inactif" />
        <PrSwitch default-checked label="Actif" />
        <PrSwitch disabled label="Desactive" />
      </div>
    `,
  }),
}

// With `unchecked-value`, the form sends a value when the switch is off too ("0"), so the server can turn
// the option off; when on, the switch's own value comes last and wins (Laravel keeps the last one).
// noinspection JSUnusedGlobalSymbols
export const UncheckedValue: Story = {
  render: () => ({
    components: { PrSwitch },
    template: `<form><PrSwitch label="Actif" name="active" value="1" unchecked-value="0" /><PrSwitch label="Archive" name="archived" value="1" unchecked-value="0" disabled /></form>`,
  }),
  play: async ({ canvasElement }) => {
    const form = canvasElement.querySelector('form')!
    await expect(new FormData(form).getAll('active')).toEqual(['0'])
    await expect(new FormData(form).has('archived')).toBe(false)

    await userEvent.click(within(canvasElement).getByRole('switch', { name: 'Actif' }))
    await expect(new FormData(form).getAll('active').at(-1)).toBe('1')
  },
}

/**
 * A required field left empty at the bottom of a long page: the browser refuses to send, focuses the native
 * input and shows its message on it. It must be on the field, and the page must not jump.
 */
export const RequiredLeftEmpty: Story = {
  render: () => ({
    components: { PrSwitch },
    template: `
      <form data-testid="form" style="padding-top: 1500px;" @submit.prevent>
        <PrSwitch name="field" required label="Je suis disponible" />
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
    const control = canvasElement.querySelector('.pr-switch__control')!.getBoundingClientRect()
    await expect(input.top).toBeGreaterThanOrEqual(control.top)
    await expect(input.bottom).toBeLessThanOrEqual(control.bottom + 2)
    await expect(input.left).toBeGreaterThanOrEqual(control.left)
    await expect(input.right).toBeLessThanOrEqual(control.right)
    ;(document.activeElement as HTMLElement).blur()
    window.scrollTo(0, 0)
  },
}
