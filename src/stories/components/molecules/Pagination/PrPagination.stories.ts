import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { ref } from 'vue'
import { expect, userEvent, within } from 'storybook/test'
import { PrPagination } from '../../../../components/molecules/Pagination'
import '../../../stories.css'

const meta = {
  title: 'Navigation/Pagination',
  component: PrPagination,
  tags: ['autodocs'],
  args: {
    pageCount: 5,
    disabled: false,
  },
} satisfies Meta<typeof PrPagination>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: (args) => ({
    components: { PrPagination },
    setup() {
      const page = ref(2)
      return { args, page }
    },
    template: '<PrPagination v-model:page="page" v-bind="args" />',
  }),
  // The current page is filled, not only outlined.
  play: async ({ canvasElement }) => {
    const styleOf = (name: string) => getComputedStyle(within(canvasElement).getByRole('button', { name }))
    await expect(styleOf('Page 2').backgroundColor).toBe(styleOf('Page 2').borderColor)
    await expect(styleOf('Page 2').backgroundColor).not.toBe(styleOf('Page 3').backgroundColor)
    await expect(styleOf('Page 2').color).not.toBe(styleOf('Page 3').color)
  },
}

export const FromTotalRows: Story = {
  render: () => ({
    components: { PrPagination },
    setup() {
      const page = ref(1)
      // pageCount is derived (Math.ceil(132 / 20) = 7) instead of computed by hand —
      // convenient when totalRows/pageSize already come from fromLaravelPaginator.
      return { page }
    },
    template: '<PrPagination v-model:page="page" :total-rows="132" :page-size="20" />',
  }),
}

export const AsLinks: Story = {
  render: () => ({
    components: { PrPagination },
    // Server-paginated list (Laravel in Blade): real links, followed without reloading by Prisme's navigation.
    // Several paginations on one page each need their own aria-label.
    template: `
      <div style="display: flex; flex-direction: column; gap: 1rem;">
        <PrPagination :page="1" :page-count="12" page-param="absent_page" fragment="absent-staff" aria-label="Pages des staffs absents" data-testid="first" />
        <PrPagination :page="3" :page-count="12" page-param="absent_page" fragment="absent-staff" aria-label="Pages des staffs absents, page 3" data-testid="middle" />
        <PrPagination :page="1" :page-count="12" aria-label="Pages en boutons" data-testid="buttons" />
      </div>
    `,
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const first = within(canvas.getByTestId('first'))
    const middle = within(canvas.getByTestId('middle'))

    const previous = first.getByRole('link', { name: 'Page précédente' })
    await expect(previous).not.toHaveAttribute('href')
    await expect(previous).toHaveAttribute('aria-disabled', 'true')

    const next = new URL(first.getByRole('link', { name: 'Page suivante' }).getAttribute('href') ?? '')
    await expect(next.searchParams.get('absent_page')).toBe('2')
    await expect(next.hash).toBe('#absent-staff')

    const current = middle.getByRole('link', { name: 'Page 3' })
    await expect(current).toHaveAttribute('aria-current', 'page')
    await expect(new URL(middle.getByRole('link', { name: 'Page 4' }).getAttribute('href') ?? '').searchParams.get('absent_page')).toBe('4')

    // Same look as the buttons.
    const link = first.getByRole('link', { name: 'Page 2' })
    const button = within(canvas.getByTestId('buttons')).getByRole('button', { name: 'Page 2' })
    await expect(getComputedStyle(link).backgroundColor).toBe(getComputedStyle(button).backgroundColor)
    await expect(getComputedStyle(link).textDecorationLine).toBe('none')
    await expect(link.getBoundingClientRect().height).toBe(button.getBoundingClientRect().height)
  },
}

// On a phone: one line, « Page 10 sur 24 » between the arrows, and « Page suivante » at the same place
// from one page to the next. Up to four pages, which fit, the page buttons stay.
export const Phone: Story = {
  parameters: { viewport: { options: { phone: { name: 'Phone', styles: { width: '360px', height: '640px' } } } } },
  globals: { viewport: { value: 'phone' } },
  render: () => ({
    components: { PrPagination },
    setup: () => ({ page: ref(9) }),
    template: `
      <div style="display: grid; gap: 1rem; width: 288px;">
        <div style="width: 258px;"><PrPagination v-model:page="page" :page-count="24" aria-label="Pages des bénévoles" /></div>
        <PrPagination :page="1" :page-count="3" aria-label="Pages des antennes" />
        <PrPagination :page="1" :page-count="4" aria-label="Pages des formations" />
        <PrPagination :page="1" :page-count="8" aria-label="Pages des sessions" />
      </div>
    `,
  }),
  play: async ({ canvasElement }) => {
    // The web font changes the widths measured below.
    await document.fonts.ready
    const canvas = within(canvasElement)
    const long = canvas.getByRole('navigation', { name: 'Pages des bénévoles' })
    const next = within(long).getByRole('button', { name: 'Page suivante' })
    const left = next.getBoundingClientRect().left
    await expect(long.getBoundingClientRect().height).toBeLessThan(45)
    await expect(within(long).getByText('Page 9 sur 24')).toBeVisible()
    await expect(within(long).queryByRole('button', { name: 'Page 9' })).toBeNull()
    await userEvent.click(next)
    await expect(within(long).getByText('Page 10 sur 24')).toBeVisible()
    await expect(next.getBoundingClientRect().left).toBe(left)

    for (const [name, last] of [['Pages des antennes', 'Page 3'], ['Pages des formations', 'Page 4']]) {
      const short = canvas.getByRole('navigation', { name })
      await expect(within(short).getByRole('button', { name: last })).toBeVisible()
      await expect(short.getBoundingClientRect().height).toBeLessThan(45)
    }
    // Page 1 of 8 shows only four items (1 2 … 8), page 2 shows five: the layout must not change between them.
    await expect(within(canvas.getByRole('navigation', { name: 'Pages des sessions' })).getByText('Page 1 sur 8')).toBeVisible()
  },
}
