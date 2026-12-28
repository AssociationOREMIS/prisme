import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect } from 'storybook/test'
import { onBeforeUnmount } from 'vue'

// The reset of native fields and buttons must stay weaker than the Tailwind utilities of the apps,
// which are in `@layer utilities`: outside any layer it removed the border, the background and the
// text size of their own buttons (the keys of a PIN pad, the active option of a list of mentions).
const appUtilities = `@layer utilities {
  .app-key { border: 1px solid rgb(8, 97, 159); background-color: rgb(8, 97, 159); color: white; font-size: 30px; font-weight: 700; }
}`

const meta = {
  title: 'Foundations/Reset',
} satisfies Meta

// noinspection JSUnusedGlobalSymbols
export default meta
type Story = StoryObj<typeof meta>

// noinspection JSUnusedGlobalSymbols
export const NativeControls: Story = {
  render: () => ({
    setup() {
      const style = document.createElement('style')
      style.textContent = appUtilities
      document.head.append(style)
      onBeforeUnmount(() => style.remove())
    },
    template: `
      <div style="display: flex; gap: 1rem; align-items: center;">
        <button type="button">Sans style</button>
        <button type="button" class="app-key">1</button>
        <input class="app-key" aria-label="Code" value="42" size="4">
      </div>
    `,
  }),
  play: async ({ canvas }) => {
    const plain = getComputedStyle(canvas.getByRole('button', { name: 'Sans style' }))
    await expect(plain.borderTopWidth).toBe('0px')
    await expect(plain.backgroundColor).toBe('rgba(0, 0, 0, 0)')
    await expect(plain.fontFamily).toContain('Nunito Sans')

    for (const control of [canvas.getByRole('button', { name: '1' }), canvas.getByRole('textbox')]) {
      const styled = getComputedStyle(control)
      await expect(styled.borderTopWidth).toBe('1px')
      await expect(styled.backgroundColor).toBe('rgb(8, 97, 159)')
      await expect(styled.fontSize).toBe('30px')
      await expect(styled.fontWeight).toBe('700')
    }
  },
}
