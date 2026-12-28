import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect, userEvent, waitFor, within } from 'storybook/test'
import { PrSignaturePad } from '../../../../components/molecules/SignaturePad'
import '../../../stories.css'
import { withMediaRules } from '../../../withMediaRules'

const meta = {
  title: 'Forms/SignaturePad',
  component: PrSignaturePad,
  tags: ['autodocs'],
  args: { defaultName: 'Camille MARTIN', name: 'signature' },
  render: args => ({
    components: { PrSignaturePad },
    setup: () => ({ args }),
    template: '<div class="story-column"><PrSignaturePad v-bind="args" /></div>',
  }),
} satisfies Meta<typeof PrSignaturePad>

export default meta
type Story = StoryObj<typeof meta>

const posted = (root: HTMLElement) => root.querySelector<HTMLInputElement>('input[name="signature"]')!.value

export const Default: Story = {}
export const WithError: Story = { args: { error: 'Signez pour continuer.' } }

export const Drawing: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const pad = canvasElement.querySelector('canvas')!
    const box = pad.getBoundingClientRect()
    const at = (x: number, y: number) => ({ target: pad, coords: { clientX: box.left + box.width * x, clientY: box.top + box.height * y } })
    await userEvent.pointer([{ keys: '[MouseLeft>]', ...at(0.2, 0.5) }, at(0.3, 0.2), at(0.45, 0.8), at(0.6, 0.4), { keys: '[/MouseLeft]', ...at(0.6, 0.4) }])
    await waitFor(() => expect(posted(canvasElement)).toMatch(/^data:image\/png;base64,/))
    await userEvent.click(canvas.getByRole('button', { name: 'Annuler le dernier trait' }))
    await waitFor(() => expect(posted(canvasElement)).toBe(''))
  },
}

export const Typing: Story = {
  args: { modes: ['type', 'draw'] },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await waitFor(() => expect(canvas.getByRole('img', { name: 'Aperçu de votre signature' })).toBeVisible(), { timeout: 5000 })
    const first = posted(canvasElement)
    await userEvent.type(canvas.getByRole('textbox', { name: 'Votre nom' }), ' B')
    await waitFor(() => expect(posted(canvasElement)).not.toBe(first))
    await userEvent.clear(canvas.getByRole('textbox', { name: 'Votre nom' }))
    await waitFor(() => expect(posted(canvasElement)).toBe(''))
  },
}

// A photo of a signature on grey paper: the paper goes, the ink stays.
export const Uploading: Story = {
  args: { modes: ['upload', 'type'] },
  play: async ({ canvasElement }) => {
    const photo = document.createElement('canvas')
    photo.width = 600
    photo.height = 400
    const context = photo.getContext('2d')!
    context.fillStyle = '#d8d6d0'
    context.fillRect(0, 0, 600, 400)
    context.fillStyle = '#20264f'
    context.fillRect(200, 180, 180, 12)
    const blob = await new Promise<Blob>(resolve => photo.toBlob(value => resolve(value!), 'image/png'))
    await userEvent.upload(canvasElement.querySelector<HTMLInputElement>('input[type="file"]')!, new File([blob], 'signature.png', { type: 'image/png' }))
    await waitFor(() => expect(posted(canvasElement)).toMatch(/^data:image\/png/), { timeout: 5000 })
    const image = new Image()
    image.src = posted(canvasElement)
    await image.decode()
    await expect(image.naturalWidth).toBeLessThan(200)
    await expect(image.naturalHeight).toBeLessThan(30)
  },
}

// Windows high contrast replaces backgrounds: dark ink on black, and three tabs that looked the same.
export const ForcedColors: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const adjust = (element: Element) => getComputedStyle(element).getPropertyValue('forced-color-adjust')
    await withMediaRules('(forced-colors: active)', async () => {
      await expect(adjust(canvasElement.querySelector('canvas')!)).toBe('none')
      await expect(adjust(canvas.getByRole('tab', { name: 'Dessiner' }))).toBe('none')
      await expect(adjust(canvas.getByRole('tab', { name: 'Écrire' }))).toBe('auto')

      await userEvent.click(canvas.getByRole('tab', { name: 'Écrire' }))
      const preview = await canvas.findByRole('img', { name: 'Aperçu de votre signature' }, { timeout: 5000 })
      await expect(adjust(preview.parentElement!)).toBe('none')
    })
  },
}
