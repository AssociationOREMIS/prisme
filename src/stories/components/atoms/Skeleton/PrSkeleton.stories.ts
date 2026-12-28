import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect, within } from 'storybook/test'
import { PrSkeleton } from '../../../../components/atoms/Skeleton'
import '../../../stories.css'

const meta = {
  title: 'Feedback/Skeleton',
  component: PrSkeleton,
  tags: ['autodocs'],
  argTypes: {
    variant: {
      control: 'select',
      options: ['text', 'block', 'circle'],
    },
  },
  args: {
    variant: 'block',
  },
} satisfies Meta<typeof PrSkeleton>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

export const CardLoading: Story = {
  render: () => ({
    components: { PrSkeleton },
    template: `
      <div class="story-panel">
        <div class="story-stack">
          <PrSkeleton variant="circle" style="width: 2.5rem; height: 2.5rem;" />
          <PrSkeleton variant="text" style="width: 12rem;" />
          <PrSkeleton variant="text" style="width: 18rem;" />
          <PrSkeleton style="width: 100%; height: 8rem;" />
        </div>
      </div>
    `,
  }),
}

// A class gives the placeholder another size: one of Prisme, or one of the app, whose Tailwind utilities are in a layer.
export const SizedByClass: Story = {
  render: () => ({
    components: { PrSkeleton },
    template: `
      <component is="style">@layer utilities { .app-h-10 { height: 2.5rem; } }</component>
      <PrSkeleton data-testid="default" />
      <PrSkeleton data-testid="prisme" class="pr:size-8 pr:rounded-[var(--pr-radius-sm)]" />
      <PrSkeleton data-testid="app" class="app-h-10" />
      <PrSkeleton data-testid="circle" variant="circle" />
    `,
  }),
  play: async ({ canvasElement }) => {
    const styleOf = (id: string) => getComputedStyle(within(canvasElement).getByTestId(id))
    await expect(styleOf('default').height).toBe('64px')
    await expect([styleOf('prisme').width, styleOf('prisme').height]).toEqual(['32px', '32px'])
    await expect(styleOf('app').height).toBe('40px')
    await expect([styleOf('circle').width, styleOf('circle').height]).toEqual(['32px', '32px'])
  },
}
