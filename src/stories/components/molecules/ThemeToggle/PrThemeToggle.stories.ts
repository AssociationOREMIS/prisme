import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect, userEvent, waitFor, within } from 'storybook/test'
import { PR_THEME_STORAGE_KEY } from '../../../../composables/usePrTheme'
import { PrThemeToggle } from '../../../../components/molecules/ThemeToggle'
import '../../../stories.css'

const meta = {
  title: 'Actions/ThemeToggle',
  component: PrThemeToggle,
  tags: ['autodocs'],
  args: {
    ariaLabel: 'Theme',
  },
} satisfies Meta<typeof PrThemeToggle>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: args => ({
    components: { PrThemeToggle },
    setup() {
      return { args }
    },
    template: '<PrThemeToggle v-bind="args" />',
  }),
  play: async ({ canvasElement }) => {
    const button = within(canvasElement).getByRole('button', { name: 'Theme' })
    const root = document.documentElement
    const initialTheme = root.dataset.prTheme
    const otherTheme = initialTheme === 'dark' ? 'light' : 'dark'
    const storedTheme = localStorage.getItem(PR_THEME_STORAGE_KEY)
    // The icon announces the theme it switches to: a moon in light, a sun in dark.
    const iconClass = (theme: string | undefined) => (theme === 'dark' ? 'lucide-sun' : 'lucide-moon')

    try {
      await expect(button).toHaveAttribute('title', 'Theme')
      await expect(button.querySelector('svg')).toHaveClass(iconClass(initialTheme))

      // Keyboard: Tab, then Enter and Space both switch the theme on <html> and remember it.
      await userEvent.tab()
      await expect(button).toHaveFocus()
      await userEvent.keyboard('{Enter}')
      await waitFor(() => expect(root.dataset.prTheme).toBe(otherTheme))
      await expect(root.style.colorScheme).toBe(otherTheme)
      await expect(localStorage.getItem(PR_THEME_STORAGE_KEY)).toBe(otherTheme)
      await waitFor(() => expect(button.querySelector('svg')).toHaveClass(iconClass(otherTheme)))
      await expect(button).toHaveFocus()

      await userEvent.keyboard(' ')
      await waitFor(() => expect(root.dataset.prTheme).toBe(initialTheme))

      // Mouse: a click switches it too.
      await userEvent.click(button)
      await waitFor(() => expect(root.dataset.prTheme).toBe(otherTheme))
      await userEvent.click(button)
      await waitFor(() => expect(root.dataset.prTheme).toBe(initialTheme))
    }
    finally {
      // Leave the theme as found so the following stories are not affected.
      if (root.dataset.prTheme !== initialTheme) await userEvent.click(button)
      if (storedTheme === null) localStorage.removeItem(PR_THEME_STORAGE_KEY)
      else localStorage.setItem(PR_THEME_STORAGE_KEY, storedTheme)
    }
  },
}
