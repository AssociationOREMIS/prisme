import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect, userEvent, waitFor, within } from 'storybook/test'
import { onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  Circle,
  CircleCheck,
  CircleDashed,
  CircleOff,
  Timer,
} from '@lucide/vue'
import { PrBadge } from '../../../../components/atoms/Badge'
import { PrDataTable } from '../../../../components/molecules/DataTable'
import { mountPrismeIsolated } from '../../../../composables/mountPrismeIsolated'
import prismeStyles from '../../../../styles/prisme.css?inline'
import '../../../stories.css'

// Requests followed by volunteers: fictional people and situations.
const labels = [
  { value: 'harcelement', label: 'Harcèlement' },
  { value: 'handicap', label: 'Handicap' },
  { value: 'formation', label: 'Formation' },
]

const statuses = [
  { value: 'backlog', label: 'À qualifier', icon: CircleDashed },
  { value: 'todo', label: 'À traiter', icon: Circle },
  { value: 'in progress', label: 'En cours', icon: Timer },
  { value: 'done', label: 'Terminée', icon: CircleCheck },
  { value: 'canceled', label: 'Annulée', icon: CircleOff },
]

const priorities = [
  { value: 'low', label: 'Basse', icon: ArrowDown },
  { value: 'medium', label: 'Normale', icon: ArrowRight },
  { value: 'high', label: 'Haute', icon: ArrowUp },
]

const data = [
  { id: 'DEM-1042', title: 'Accompagner une élève de 5e après des moqueries répétées en récréation', status: 'in progress', label: 'harcelement', priority: 'high' },
  { id: 'DEM-1039', title: 'Préparer la rencontre avec l\'équipe pédagogique du collège Jean Moulin', status: 'todo', label: 'harcelement', priority: 'medium' },
  { id: 'DEM-1037', title: 'Trouver un aménagement d\'examen pour un élève dyslexique', status: 'in progress', label: 'handicap', priority: 'high' },
  { id: 'DEM-1031', title: 'Former trois nouveaux bénévoles de l\'antenne de Lyon', status: 'backlog', label: 'formation', priority: 'medium' },
  { id: 'DEM-1028', title: 'Relancer la famille pour le dossier MDPH', status: 'canceled', label: 'handicap', priority: 'low' },
  { id: 'DEM-1024', title: 'Intervention de sensibilisation en classe de CM2', status: 'done', label: 'harcelement', priority: 'medium' },
  { id: 'DEM-1019', title: 'Mettre en place un tutorat entre élèves pour la rentrée', status: 'done', label: 'handicap', priority: 'medium' },
  { id: 'DEM-1015', title: 'Répondre à un parent inquiet après un message sur un réseau social', status: 'in progress', label: 'harcelement', priority: 'high' },
  { id: 'DEM-1011', title: 'Mettre à jour le module de formation sur l\'écoute active', status: 'todo', label: 'formation', priority: 'low' },
  { id: 'DEM-1008', title: 'Organiser l\'accueil d\'un élève en fauteuil lors d\'une sortie scolaire', status: 'in progress', label: 'handicap', priority: 'high' },
  { id: 'DEM-1003', title: 'Bilan de fin d\'accompagnement avec Camille MARTIN', status: 'done', label: 'harcelement', priority: 'medium' },
  { id: 'DEM-0998', title: 'Réunion d\'équipe des bénévoles formateurs', status: 'backlog', label: 'formation', priority: 'low' },
]

const columns = [
  { key: 'id', label: 'Demande', sortable: true, hideable: false, width: '7rem' },
  { key: 'title', label: 'Objet', sortable: true, filterable: true, class: 'pr:min-w-[24rem]' },
  { key: 'status', label: 'Statut', sortable: true, width: '10rem' },
  { key: 'priority', label: 'Priorité', sortable: true, width: '9rem' },
]

const meta = {
  title: 'Data Display/DataTable',
  component: PrDataTable,
  tags: ['autodocs'],
  args: {
    caption: 'Demandes d\'accompagnement',
    columns,
    rows: data,
    selectable: true,
    pageSize: 10,
    filterKey: 'title',
    filterPlaceholder: 'Filtrer les demandes...',
    showSelectedRowsCount: true,
    rowActions: [{ label: 'Modifier' }, { label: 'Supprimer', tone: 'danger' as const }],
  },
} satisfies Meta<typeof PrDataTable>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: (args) => ({
    components: { PrBadge, PrDataTable },
    setup() {
      return { args, labels, priorities, statuses }
    },
    template: `
      <PrDataTable v-bind="args">
        <template #cell-title="{ value, row }">
          <div class="pr:flex pr:items-center pr:gap-[var(--pr-space-2)]">
            <PrBadge variant="neutral">{{ labels.find((label) => label.value === row.label)?.label }}</PrBadge>
            <span class="pr:block pr:max-w-[32rem] pr:truncate pr:font-semibold">{{ value }}</span>
          </div>
        </template>

        <template #cell-status="{ value }">
          <div class="pr:flex pr:w-[8rem] pr:items-center">
            <component :is="statuses.find((status) => status.value === value)?.icon" class="pr:mr-[var(--pr-space-2)] pr:size-4 pr:text-[color:var(--pr-color-text-muted)]" aria-hidden="true" />
            <span>{{ statuses.find((status) => status.value === value)?.label }}</span>
          </div>
        </template>

        <template #cell-priority="{ value }">
          <div class="pr:flex pr:items-center">
            <component :is="priorities.find((priority) => priority.value === value)?.icon" class="pr:mr-[var(--pr-space-2)] pr:size-4 pr:text-[color:var(--pr-color-text-muted)]" aria-hidden="true" />
            <span>{{ priorities.find((priority) => priority.value === value)?.label }}</span>
          </div>
        </template>
      </PrDataTable>
    `,
  }),
}

export const Loading: Story = {
  args: {
    loading: true,
  },
  render: Default.render,
  // Placeholders of the size of what they replace: the table does not shrink when the rows arrive.
  play: async ({ canvasElement }) => {
    const [checkbox, ...cells] = Array.from(canvasElement.querySelectorAll('tbody tr:first-child .pr-skeleton')).map(item => item.getBoundingClientRect())
    const action = cells.pop()!
    await expect([checkbox.width, checkbox.height]).toEqual([16, 16])
    await expect(cells.map(cell => cell.height)).toEqual(cells.map(() => 24))
    await expect([action.width, action.height]).toEqual([32, 32])
    await expect(canvasElement.querySelector('tbody tr')!.getBoundingClientRect().height).toBeLessThan(70)
  },
}

export const Empty: Story = {
  args: {
    rows: [],
  },
  render: Default.render,
}

export const ServerSide: Story = {
  args: {
    serverSide: true,
  },
  render: (args) => ({
    components: { PrDataTable },
    setup() {
      // Simulates a Laravel `Model::paginate()` endpoint: sorting, filtering
      // and pagination all happen "server-side" instead of in the browser.
      const state = reactive({
        rows: [] as typeof data,
        page: 1,
        pageSize: args.pageSize ?? 10,
        totalRows: 0,
        sort: null as { key: string, direction: 'asc' | 'desc' } | null,
        filter: '',
        isLoading: false,
      })

      async function fetchPage() {
        state.isLoading = true
        await new Promise((resolve) => setTimeout(resolve, 300))

        let rows = args.filterKey && state.filter
          ? data.filter((row) => String(row[args.filterKey as keyof typeof row]).toLocaleLowerCase().includes(state.filter.toLocaleLowerCase()))
          : [...data]

        if (state.sort) {
          const { key, direction } = state.sort
          rows = rows.sort((a, b) => {
            const result = String(a[key as keyof typeof a]).localeCompare(String(b[key as keyof typeof b]))
            return direction === 'asc' ? result : -result
          })
        }

        state.totalRows = rows.length
        const start = (state.page - 1) * state.pageSize
        state.rows = rows.slice(start, start + state.pageSize)
        state.isLoading = false
      }

      // One watch rather than a request in each event: a filter may also change the page.
      watch(() => [state.page, state.pageSize, state.sort, state.filter], fetchPage, { immediate: true })

      return { args, state }
    },
    template: `
      <PrDataTable
        v-bind="args"
        :rows="state.rows"
        :total-rows="state.totalRows"
        v-model:page="state.page"
        v-model:page-size="state.pageSize"
        v-model:sort="state.sort"
        v-model:filter="state.filter"
        :loading="state.isLoading"
      />
    `,
  }),
}

// A page size outside the offered options is added to them: the select shows it, not its placeholder.
// noinspection JSUnusedGlobalSymbols
export const PageSizeOutsideOptions: Story = {
  args: {
    pageSize: 25,
  },
  render: Default.render,
  play: async ({ canvasElement }) => {
    const select = within(canvasElement).getByRole('combobox', { name: 'Lignes par page' })
    await expect(select).toHaveTextContent('25')
    await expect(select).not.toHaveTextContent('Sélectionner')
  },
}

// « Page suivante » pressed on the second to last page keeps the focus on the last one (it is
// aria-disabled, not disabled), and the new page is announced. The table has a caption and scopes.
export const KeyboardPagination: Story = {
  render: (args) => ({
    components: { PrDataTable },
    setup() {
      return { args }
    },
    template: '<PrDataTable v-bind="args" />',
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByRole('table', { name: 'Demandes d\'accompagnement' })).toBeTruthy()
    await expect(canvasElement.querySelectorAll('thead th:not([scope="col"])')).toHaveLength(0)

    const next = canvas.getByRole('button', { name: 'Page suivante' })
    next.focus()
    await userEvent.keyboard('{Enter}')

    await waitFor(() => expect(next).toHaveAttribute('aria-disabled', 'true'))
    await expect(next).toHaveFocus()
    await waitFor(() => expect(canvasElement.querySelector('[role="status"]')).toHaveTextContent('Page 2 sur 2'))
  },
}

const manyRows = Array.from({ length: 60 }, (_, index) => ({ id: index + 1, title: `Demande ${index + 1}`, status: 'En cours' }))
const manyColumns = [{ key: 'title', label: 'Objet' }, { key: 'status', label: 'Statut' }]

/** Where the first row starts, from the top of the window. */
const firstRowTop = (table: Element) => table.querySelector('tbody tr')!.getBoundingClientRect().top

// « Page suivante » at the bottom of a long page: the new page shows from its first row, in the page
// as in a panel that scrolls. Nothing moves with `keep-scroll-position`, nor when the top already shows.
export const PageChangeShowsTop: Story = {
  render: () => ({
    components: { PrDataTable },
    setup: () => ({ manyColumns, manyRows }),
    template: `
      <div style="display: flex; flex-direction: column; gap: 2rem;">
        <div data-testid="panel" style="height: 20rem; overflow-y: auto;">
          <PrDataTable caption="Dans un panneau" :columns="manyColumns" :rows="manyRows" :page-size="25" />
        </div>
        <PrDataTable data-testid="page" caption="Dans la page" :columns="manyColumns" :rows="manyRows" :page-size="25" />
        <PrDataTable data-testid="kept" caption="Sans remonter" :columns="manyColumns" :rows="manyRows" :page-size="25" keep-scroll-position />
      </div>
    `,
  }),
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement)
    const next = (id: string) => within(canvas.getByTestId(id)).getByRole('button', { name: 'Page suivante' })
    // `click()` leaves the focus where it is, like a finger: no visible focus to keep in sight.
    const turnPage = async (id: string) => {
      next(id).click()
      await waitFor(() => expect(canvas.getByTestId(id)).toHaveTextContent('Page 2 sur 3'))
    }

    await step('In the page', async () => {
      next('page').scrollIntoView({ block: 'end' })
      await expect(firstRowTop(canvas.getByTestId('page'))).toBeLessThan(0)
      await turnPage('page')
      await waitFor(() => expect(firstRowTop(canvas.getByTestId('page'))).toBeGreaterThanOrEqual(0))
      await expect(firstRowTop(canvas.getByTestId('page'))).toBeLessThan(200)
    })

    await step('Off with keep-scroll-position', async () => {
      next('kept').scrollIntoView({ block: 'end' })
      const before = window.scrollY
      await turnPage('kept')
      await expect(window.scrollY).toBe(before)
    })

    await step('In a panel, without moving the page around it', async () => {
      window.scrollTo(0, 0)
      const panel = canvas.getByTestId('panel')
      panel.scrollTop = panel.scrollHeight
      await turnPage('panel')
      await waitFor(() => expect(firstRowTop(panel)).toBeGreaterThanOrEqual(panel.getBoundingClientRect().top))
      await expect(firstRowTop(panel)).toBeLessThan(panel.getBoundingClientRect().top + 200)
      await expect(window.scrollY).toBe(0)

      const before = panel.scrollTop
      within(panel).getByRole('button', { name: 'Page précédente' }).click()
      await waitFor(() => expect(panel).toHaveTextContent('Page 1 sur 3'))
      await expect(panel.scrollTop).toBe(before)
    })
  },
}

// Turned with the keyboard, the page of the table does not take the focused button out of sight.
export const KeyboardPageChangeKeepsFocusInSight: Story = {
  render: () => ({
    components: { PrDataTable },
    setup: () => ({ manyColumns, manyRows }),
    template: '<PrDataTable caption="Demandes" :columns="manyColumns" :rows="manyRows" :page-size="25" />',
  }),
  play: async ({ canvasElement }) => {
    const next = within(canvasElement).getByRole('button', { name: 'Page suivante' })
    next.focus()
    await userEvent.keyboard('{Enter}')
    await waitFor(() => expect(canvasElement).toHaveTextContent('Page 2 sur 3'))
    await new Promise(resolve => setTimeout(resolve, 50))
    const { top, bottom } = next.getBoundingClientRect()
    await expect(top).toBeGreaterThanOrEqual(0)
    await expect(bottom).toBeLessThanOrEqual(window.innerHeight)
  },
}

// Same in a shadow root, where `document.activeElement` is only the host of the table.
export const KeyboardPageChangeInShadowRoot: Story = {
  render: () => ({
    setup() {
      const host = ref<HTMLElement>()
      let unmount: (() => void) | undefined
      onMounted(() => {
        unmount = mountPrismeIsolated(PrDataTable, host.value!, {
          styles: prismeStyles,
          theme: 'light',
          props: { caption: 'Demandes', columns: manyColumns, rows: manyRows, pageSize: 25 },
        }).unmount
      })
      onBeforeUnmount(() => unmount?.())
      return { host }
    },
    template: '<div ref="host" data-testid="host" style="background: #fff;"></div>',
  }),
  play: async ({ canvasElement }) => {
    const root = within(canvasElement).getByTestId('host').shadowRoot!
    const table = root.querySelector<HTMLElement>('.pr-data-table')!
    const next = within(table).getByRole('button', { name: 'Page suivante' })
    next.focus()
    await expect(next.matches(':focus-visible')).toBe(true)
    await expect(firstRowTop(table)).toBeLessThan(0)
    const before = window.scrollY
    await userEvent.keyboard('{Enter}')
    await waitFor(() => expect(table).toHaveTextContent('Page 2 sur 3'))
    await new Promise(resolve => setTimeout(resolve, 50))
    await expect(root.activeElement).toBe(next)
    await expect(window.scrollY).toBe(before)
  },
}

// « Masquer » removes the column together with the button that had the focus: it goes to the button
// that shows the column again, or to the nearest header, and the change is announced.
export const HideColumnKeepsFocus: Story = {
  render: () => ({
    components: { PrDataTable },
    setup: () => ({ manyColumns, manyRows }),
    template: `
      <div style="display: grid; grid-template-columns: minmax(0, 1fr); gap: 2rem;">
        <PrDataTable data-testid="view" caption="Avec le bouton Colonnes" :columns="manyColumns" :rows="manyRows" :page-size="2" />
        <PrDataTable data-testid="no-view" caption="Sans le bouton Colonnes" :columns="manyColumns" :rows="manyRows" :page-size="2" selectable hide-view-options />
      </div>
    `,
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const body = within(canvasElement.ownerDocument.body)
    async function hideStatus(id: string) {
      const table = within(canvas.getByTestId(id))
      table.getByRole('button', { name: 'Statut' }).focus()
      await userEvent.keyboard('{Enter}')
      const item = await body.findByRole('menuitem', { name: 'Masquer' })
      item.focus()
      await userEvent.keyboard('{Enter}')
      await waitFor(() => expect(table.queryByRole('columnheader', { name: 'Statut' })).toBeNull())
      // The menu gives the focus back a little later.
      await new Promise(resolve => setTimeout(resolve, 200))
      return table
    }

    const table = await hideStatus('view')
    await expect(table.getByRole('button', { name: 'Colonnes' })).toHaveFocus()
    await expect(table.getByRole('status')).toHaveTextContent('Colonne Statut masquée')

    await expect((await hideStatus('no-view')).getByRole('button', { name: 'Objet' })).toHaveFocus()
  },
}

// On a 390 px phone (358 px between the margins), the search field and « Colonnes » share one line.
export const ToolbarOnPhone: Story = {
  render: () => ({
    components: { PrDataTable },
    setup: () => ({ manyColumns, manyRows }),
    template: '<div style="width: 358px; max-width: 100%;"><PrDataTable caption="Demandes" :columns="manyColumns" :rows="manyRows" /></div>',
  }),
  play: async ({ canvasElement }) => {
    await document.fonts.ready
    const field = canvasElement.querySelector('.pr-data-table__toolbar input')!.getBoundingClientRect()
    const button = within(canvasElement).getByRole('button', { name: 'Colonnes' }).getBoundingClientRect()
    await expect(button.top).toBeLessThan(field.bottom)
    await expect(button.left).toBeGreaterThan(field.right)
  },
}
