import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect, userEvent, waitFor, within } from 'storybook/test'
import { ref } from 'vue'
import { PrInput } from '../../../../components/atoms/Input'
import { PrCombobox } from '../../../../components/molecules/Combobox'
import '../../../stories.css'

const options = [
  { label: 'France', value: 'fr' },
  { label: 'Belgique', value: 'be' },
  { label: 'Suisse', value: 'ch' },
  { label: 'Canada', value: 'ca' },
  { label: 'Luxembourg', value: 'lu' },
  { label: 'Maroc', value: 'ma' },
  { label: 'Tunisie', value: 'tn', disabled: true },
]

const meta = {
  title: 'Forms/Combobox',
  component: PrCombobox,
  tags: ['autodocs'],
  args: {
    label: 'Pays',
    placeholder: 'Sélectionner un pays',
    hint: '',
    error: '',
    options,
    disabled: false,
    required: false,
    multiple: false,
  },
} satisfies Meta<typeof PrCombobox>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: (args) => ({
    components: { PrCombobox },
    setup() {
      const value = ref('fr')
      return { args, value }
    },
    template: '<div class="story-column"><PrCombobox v-model="value" v-bind="args" /></div>',
  }),
}

export const Multiple: Story = {
  render: () => ({
    components: { PrCombobox },
    setup() {
      const value = ref(['fr', 'be'])
      return { value, options }
    },
    template: `
      <div class="story-column">
        <PrCombobox v-model="value" :options="options" label="Pays (multi)" multiple placeholder="Sélectionner des pays" />
      </div>
    `,
  }),
}

export const States: Story = {
  render: () => ({
    components: { PrCombobox },
    setup() {
      return { options }
    },
    template: `
      <div class="story-column">
        <PrCombobox label="Par défaut" :options="options" placeholder="Sélectionner" />
        <PrCombobox label="Avec erreur" model-value="fr" error="Ce pays n'est pas éligible." :options="options" />
        <PrCombobox label="Désactivé" model-value="be" disabled :options="options" />
      </div>
    `,
  }),
}

export const Playground: Story = {
  render: (args) => ({
    components: { PrCombobox },
    setup() {
      const value = ref('')
      return { args, value }
    },
    template: '<div class="story-column"><PrCombobox v-model="value" v-bind="args" /></div>',
  }),
}

const volunteers = [
  { label: 'Camille MARTIN', value: 'u1' },
  { label: 'Alex DURAND', value: 'u2' },
  { label: 'Camille BERNARD', value: 'u3' },
]

// Server-side search: `search` returns the options for what is typed, after a pause in typing and from
// `min-chars` characters; the previous request is cancelled. From Blade, `search-url` does the same.
// noinspection JSUnusedGlobalSymbols
export const ServerSearch: Story = {
  render: () => ({
    components: { PrCombobox },
    setup() {
      const queries = ref<string[]>([])
      const search = async (query: string, signal: AbortSignal) => {
        queries.value.push(query)
        await new Promise(resolve => setTimeout(resolve, 100))
        if (signal.aborted) return []
        return volunteers.filter(volunteer => volunteer.label.toLowerCase().includes(query.toLowerCase()))
      }
      return { search, queries }
    },
    template: `
      <form class="story-column">
        <PrCombobox label="Bénévole" name="user_id" :search="search" :debounce="150" placeholder="Nom du bénévole" />
        <p data-testid="queries">{{ queries.join(',') }}</p>
      </form>
    `,
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const body = within(document.body)
    const input = canvas.getByRole('combobox', { name: 'Bénévole' })

    // Opened by a press, the list says what to type, without a request.
    await userEvent.click(input)
    await waitFor(() => expect(body.getByText('Tapez au moins 2 caractères', { selector: '.pr-combobox__status' })).toBeVisible())
    await expect(canvas.getByTestId('queries')).toHaveTextContent(/^$/)

    await userEvent.type(input, 'c')
    await waitFor(() => expect(body.getAllByRole('status')[0]).toHaveTextContent('Tapez au moins 2 caractères'))

    await userEvent.type(input, 'am')
    await waitFor(() => expect(body.getByRole('option', { name: 'Camille MARTIN' })).toBeTruthy())
    await expect(body.getByRole('option', { name: 'Camille BERNARD' })).toBeTruthy()
    await expect(body.queryByRole('option', { name: 'Alex DURAND' })).toBeNull()
    // Typed quickly: one request, for the whole word.
    await expect(canvas.getByTestId('queries')).toHaveTextContent(/^cam$/)

    await userEvent.click(body.getByRole('option', { name: 'Camille MARTIN' }))
    await expect(new FormData(canvasElement.querySelector('form')!).get('user_id')).toBe('u1')
    await expect(input).toHaveValue('Camille MARTIN')
  },
}

// `search-url` from Blade: GET ?q=..., a Laravel resource collection in return.
// noinspection JSUnusedGlobalSymbols
export const SearchUrl: Story = {
  render: () => ({
    components: { PrCombobox },
    setup() {
      const requests: string[] = []
      ;(window as Window & { __requests?: string[] }).__requests = requests
      const realFetch = window.fetch.bind(window)
      window.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = new URL(String(input), window.location.href)
        if (!url.pathname.endsWith('/benevoles/recherche')) return realFetch(input, init)
        requests.push(url.search)
        const query = (url.searchParams.get('q') ?? '').toLowerCase()
        const data = volunteers.filter(volunteer => volunteer.label.toLowerCase().includes(query))
        return new Response(JSON.stringify({ data }), { headers: { 'content-type': 'application/json' } })
      }) as typeof fetch
      // An initial value (old('user_id')): its label comes from `options`.
      return { initial: [{ label: 'Alex DURAND', value: 'u2' }] }
    },
    template: `<div class="story-column"><PrCombobox label="Responsable" name="owner_id" search-url="/benevoles/recherche" :options="initial" default-value="u2" :debounce="50" /></div>`,
  }),
  play: async ({ canvasElement }) => {
    const input = within(canvasElement).getByRole('combobox', { name: 'Responsable' })
    await expect(input).toHaveValue('Alex DURAND')

    await userEvent.clear(input)
    await userEvent.type(input, 'bern')
    await waitFor(() => expect(within(document.body).getByRole('option', { name: 'Camille BERNARD' })).toBeTruthy())
    await expect((window as Window & { __requests?: string[] }).__requests?.at(-1)).toBe('?q=bern')
  },
}

// Only what the person types is searched, never the label of the choice: this server does not find
// « Paris (75001) », and the list opened on « Aucun résultat » under a valid choice.
export const ServerSearchWithValue: Story = {
  render: () => ({
    components: { PrCombobox },
    setup() {
      const cities = [
        { name: 'Paris', label: 'Paris (75001)', value: '1' },
        { name: 'Parthenay', label: 'Parthenay (79200)', value: '2' },
      ]
      const queries = ref<string[]>([])
      const search = async (query: string) => {
        queries.value.push(query)
        return cities.filter(city => city.name.toLowerCase().includes(query.toLowerCase()))
      }
      return { search, queries, initial: [{ label: 'Paris (75001)', value: '1' }] }
    },
    template: `
      <div class="story-column">
        <PrCombobox label="Ville" :search="search" :options="initial" default-value="1" :debounce="20" />
        <output data-testid="queries">{{ queries.join(',') }}</output>
      </div>
    `,
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const body = within(document.body)
    const input = canvas.getByRole('combobox', { name: 'Ville' })
    const queries = canvas.getByTestId('queries')
    const pause = () => new Promise(resolve => setTimeout(resolve, 100))
    const helpShown = () => waitFor(() => expect(body.getByText('Tapez au moins 2 caractères', { selector: '.pr-combobox__status' })).toBeVisible())

    await expect(input).toHaveValue('Paris (75001)')
    await pause()
    await expect(queries).toHaveTextContent(/^$/)
    await userEvent.click(input)
    await helpShown()

    await userEvent.keyboard('part')
    await userEvent.click(await body.findByRole('option', { name: 'Parthenay (79200)' }))
    await waitFor(() => expect(body.queryByRole('listbox')).toBeNull())
    await expect(input).toHaveValue('Parthenay (79200)')
    await pause()
    await userEvent.click(input)
    await helpShown()
    await expect(queries).toHaveTextContent(/^part$/)

    // Typed while the list is closed, the text opens it and is searched.
    await userEvent.keyboard('{Escape}')
    await waitFor(() => expect(body.queryByRole('listbox')).toBeNull())
    await expect(input).toHaveFocus()
    await expect(input).toHaveAttribute('aria-expanded', 'false')
    ;(input as HTMLInputElement).select()
    await userEvent.paste('paris')
    await body.findByRole('option', { name: 'Paris (75001)' })
    await expect(queries).toHaveTextContent(/^part,paris$/)
  },
}

// `placeholder` at rest, `search-placeholder` once the field has the focus, to say what to type.
export const SearchPlaceholder: Story = {
  render: () => ({
    components: { PrCombobox },
    setup() {
      return { options }
    },
    template: '<PrCombobox label="Pays" :options="options" placeholder="Sélectionner un pays" search-placeholder="Rechercher un pays" />',
  }),
  play: async ({ canvasElement }) => {
    const input = within(canvasElement).getByRole('combobox', { name: 'Pays' })
    await expect(input).toHaveAttribute('placeholder', 'Sélectionner un pays')

    await userEvent.click(input)
    await waitFor(() => expect(input).toHaveAttribute('placeholder', 'Rechercher un pays'))

    await userEvent.tab()
    await waitFor(() => expect(input).toHaveAttribute('placeholder', 'Sélectionner un pays'))
  },
}

// Removing a chip with its button: the focus goes to the next chip, then to the field, never to
// <body>, and the removal is announced.
export const RemoveChipsWithKeyboard: Story = {
  render: () => ({
    components: { PrCombobox },
    setup() {
      const value = ref(['fr', 'be'])
      return { value, options }
    },
    template: `
      <div class="story-column">
        <PrCombobox v-model="value" :options="options" label="Pays d'intervention" multiple />
      </div>
    `,
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    canvas.getByRole('button', { name: 'Retirer France' }).focus()
    await userEvent.keyboard('{Enter}')
    await waitFor(() => expect(canvas.getByRole('button', { name: 'Retirer Belgique' })).toHaveFocus())
    await waitFor(() => expect(canvas.getAllByRole('status').some(region => region.textContent?.includes('France retiré'))).toBe(true))

    await userEvent.keyboard('{Enter}')
    await waitFor(() => expect(canvas.getByRole('combobox', { name: 'Pays d\'intervention' })).toHaveFocus())
  },
}

// The field and its arrow open the list at the first press, like a PrSelect; the Tab key does not. The
// label of the choice is selected, so that typing replaces it instead of searching « FranceCan ».
export const OpensOnPress: Story = {
  render: () => ({
    components: { PrCombobox },
    setup() {
      const value = ref('fr')
      return { value, options }
    },
    template: `
      <div class="story-column">
        <PrCombobox v-model="value" :options="options" label="Pays" />
        <output data-testid="value">{{ value }}</output>
      </div>
    `,
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const body = within(document.body)
    const input = canvas.getByRole<HTMLInputElement>('combobox', { name: 'Pays' })
    const arrow = canvasElement.querySelector<HTMLElement>('.pr-combobox__trigger')!
    const closed = () => waitFor(() => expect(body.queryByRole('listbox')).toBeNull())

    await userEvent.tab()
    await expect(input).toHaveFocus()
    await expect(input).toHaveAttribute('aria-expanded', 'false')

    // Every option, not only those matching the current label.
    await userEvent.click(input)
    await waitFor(() => expect(body.getAllByRole('option')).toHaveLength(options.length))
    await userEvent.keyboard('Can')
    await expect(input).toHaveValue('Can')
    await userEvent.click(await body.findByRole('option', { name: 'Canada' }))
    await expect(canvas.getByTestId('value')).toHaveTextContent('ca')
    await closed()

    // Again without leaving the field, from the arrow this time. It is not a stop of the Tab key.
    await expect(arrow).toHaveAttribute('tabindex', '-1')
    await userEvent.click(arrow)
    await waitFor(() => expect(body.getAllByRole('option')).toHaveLength(options.length))
    await expect(input).toHaveFocus()
    await userEvent.keyboard('Bel')
    await expect(input).toHaveValue('Bel')
    // The arrow closes it too, the label of the choice comes back.
    await userEvent.click(arrow)
    await closed()
    await expect(input).toHaveFocus()
    await waitFor(() => expect(input).toHaveValue('Canada'))
  },
}

// Emptying the text by hand removes the choice, as the clear button does; not in a required field.
export const EmptiedByHand: Story = {
  render: () => ({
    components: { PrCombobox },
    setup() {
      return { options }
    },
    template: `
      <form class="story-column" @submit.prevent>
        <PrCombobox label="Filtre" name="filter" default-value="fr" :options="options" />
        <PrCombobox label="Pays" name="country" default-value="be" required :options="options" />
        <button type="submit">Filtrer</button>
      </form>
    `,
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const data = () => Object.fromEntries(new FormData(canvasElement.querySelector('form')!))
    const filter = canvas.getByRole('combobox', { name: 'Filtre' })
    const country = canvas.getByRole('combobox', { name: 'Pays' })

    await userEvent.clear(filter)
    await waitFor(() => expect(data()).toEqual({ filter: '', country: 'be' }))
    await userEvent.clear(country)
    await userEvent.click(canvas.getByRole('button', { name: 'Filtrer' }))
    await waitFor(() => expect(country).toHaveValue('Belgique'))
    await expect(filter).toHaveValue('')
    await expect(data()).toEqual({ filter: '', country: 'be' })
  },
}

/** In a narrow column the first choice does not make the field grow, and the arrow stays at its end. */
export const TagsInNarrowColumn: Story = {
  render: () => ({
    components: { PrCombobox },
    setup: () => ({
      options: [...options, { label: 'camille.martin.antenne-de-lyon@oremis.example', value: 'long' }],
      value: ref(['fr']),
      several: ref(['fr', 'be', 'long']),
    }),
    template: `
      <div style="display: grid; gap: 1rem; width: 281px;">
        <PrCombobox label="Vide" multiple :options="options" />
        <PrCombobox v-model="value" label="Une ville" multiple :options="options" />
        <PrCombobox v-model="several" label="Plusieurs" multiple :options="options" />
        <PrCombobox v-model="several" label="Verrouillé" multiple disabled :options="options" />
      </div>
    `,
  }),
  play: async ({ canvasElement }) => {
    const boxes = [...canvasElement.querySelectorAll<HTMLElement>('.pr-combobox__anchor')]
    const [empty, one, several] = boxes.map(box => box.getBoundingClientRect())
    await expect(Math.abs(one.height - empty.height)).toBeLessThanOrEqual(1)
    await expect(several.height).toBeGreaterThan(one.height)
    for (const box of boxes) {
      const { right } = box.getBoundingClientRect()
      await expect(right - box.querySelector('.pr-combobox__trigger')!.getBoundingClientRect().right).toBeLessThan(12)
      for (const tag of box.querySelectorAll('.pr-combobox__tag')) {
        await expect(tag.getBoundingClientRect().right).toBeLessThan(right)
      }
    }
  },
}

/** Locked, the field looks like a locked text field. */
export const Disabled: Story = {
  render: () => ({
    components: { PrCombobox, PrInput },
    setup: () => ({ options }),
    template: `
      <div class="story-column">
        <PrInput label="Ville" model-value="Bruxelles" disabled />
        <PrCombobox label="Pays" model-value="be" disabled :options="options" />
      </div>
    `,
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const text = getComputedStyle(canvas.getByLabelText('Ville'))
    const combobox = canvas.getByLabelText('Pays')
    await expect(getComputedStyle(combobox).color).toBe(text.color)
    await expect(getComputedStyle(combobox.closest('.pr-combobox__anchor')!).backgroundColor).toBe(text.backgroundColor)
  },
}

/** Options on several lines keep some room between them. */
export const LongOptions: Story = {
  render: () => ({
    components: { PrCombobox },
    setup: () => ({
      options: [
        { label: 'Collège Jean Moulin, 12 rue de la République, Saint-Étienne-du-Rouvray', value: '1' },
        { label: 'Lycée professionnel Marie Curie, 4 avenue des Droits de l\'Homme', value: '2' },
        { label: 'École Pasteur', value: '3' },
      ],
    }),
    template: '<div style="width: 280px;"><PrCombobox label="Établissement" :options="options" /></div>',
  }),
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole('combobox'))
    const items = await within(document.body).findAllByRole('option')
    const heights = items.map((item) => {
      const range = document.createRange()
      range.selectNodeContents(item)
      const text = range.getBoundingClientRect()
      return { above: text.top - item.getBoundingClientRect().top, box: item.offsetHeight }
    })
    await expect(heights[0].box).toBeGreaterThan(40)
    // 8 px, a little less while the list grows in.
    await expect(heights[0].above).toBeGreaterThan(5)
    // One line: as high as before.
    if (matchMedia('(pointer: fine)').matches) await expect(heights[2].box).toBe(36)
  },
}

const people = Array.from({ length: 1500 }, (_, index) => ({ label: `Bénévole ${index + 1}`, value: `v${index + 1}` }))

/** A very long list: its first options only, the choice always among them, and every option found by typing. */
export const LongList: Story = {
  render: () => ({
    components: { PrCombobox },
    setup: () => ({ people, value: ref('v1200') }),
    template: '<div class="story-column"><PrCombobox v-model="value" label="Bénévole" :options="people" /><p data-testid="value">{{ value }}</p></div>',
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const input = canvas.getByRole<HTMLInputElement>('combobox', { name: 'Bénévole' })
    const shown = () => [...document.querySelectorAll('[role="option"]')].map(option => option.textContent?.trim())

    await userEvent.click(input)
    await waitFor(() => expect(shown()).toHaveLength(201))
    await expect(shown()[0]).toBe('Bénévole 1200')
    await expect(document.querySelector('.pr-combobox__more')).toHaveTextContent('Seuls les 200 premiers choix sont affichés')
    await waitFor(() => expect(canvas.getAllByRole('status')[0]).toHaveTextContent('Seuls les 200 premiers choix'))

    await userEvent.keyboard('benevole 149')
    // « Bénévole 149 », then 1490 to 1499, without the accents.
    await waitFor(() => expect(shown()).toHaveLength(11))
    await expect(document.querySelector('.pr-combobox__more')).toBeNull()
    await waitFor(() => expect(canvas.getAllByRole('status')[0]).toHaveTextContent('11 résultats'), { timeout: 2000 })
    await userEvent.keyboard('{ArrowDown}{Enter}')
    await expect(canvas.getByTestId('value')).toHaveTextContent('v1490')
    await waitFor(() => expect(input).toHaveValue('Bénévole 1490'))
    await waitFor(() => expect(document.querySelector('[role="listbox"]')).toBeNull())

    // Closed, the first letter opens the list and already counts.
    input.setSelectionRange(0, input.value.length)
    await userEvent.keyboard('7')
    await waitFor(() => expect(shown()[0]).toBe('Bénévole 7'))
    await userEvent.keyboard('77{Enter}')
    await expect(canvas.getByTestId('value')).toHaveTextContent('v777')
  },
}

/** Several choices in a long list: typing and unticking act on the option the person sees. */
export const LongListMultiple: Story = {
  render: () => ({
    components: { PrCombobox },
    setup: () => ({ people, value: ref(['v1200']) }),
    template: '<div class="story-column"><PrCombobox v-model="value" multiple label="Bénévoles" :options="people" /><p data-testid="value">{{ value.join(",") }}</p></div>',
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const input = canvas.getByRole<HTMLInputElement>('combobox', { name: 'Bénévoles' })
    const value = canvas.getByTestId('value')
    const options = () => [...document.querySelectorAll<HTMLElement>('[role="option"]')]
    const firstOption = () => options()[0]?.textContent?.trim()
    const highlighted = () => document.querySelector('[role="option"][data-highlighted]')?.textContent?.trim()

    // The choice comes first on opening, and stays there once unticked: a second click ticks it again.
    await userEvent.click(input)
    await waitFor(() => expect(firstOption()).toBe('Bénévole 1200'))
    await userEvent.click(options()[0])
    await waitFor(() => expect(value).toBeEmptyDOMElement())
    await expect(firstOption()).toBe('Bénévole 1200')
    await expect(highlighted()).toBe('Bénévole 1200')
    await userEvent.click(options()[0])
    await waitFor(() => expect(value).toHaveTextContent(/^v1200$/))

    // A broad search shows its results only: Enter adds the first one, the choice stays.
    input.focus()
    await userEvent.keyboard('bene')
    await waitFor(() => expect(firstOption()).toBe('Bénévole 1'))
    await expect(options()).toHaveLength(200)
    await waitFor(() => expect(highlighted()).toBe('Bénévole 1'))
    await userEvent.keyboard('{Enter}')
    await waitFor(() => expect(value).toHaveTextContent(/^v1200,v1$/))
  },
}

/** The options arrive while the person types: what they typed still filters them. */
export const LongListLoadedLate: Story = {
  render: () => ({
    components: { PrCombobox },
    setup: () => {
      const options = ref<typeof people>([])
      return { options, value: ref(''), load: () => { options.value = people } }
    },
    template: '<div class="story-column"><PrCombobox v-model="value" label="Bénévole" :options="options" /><button type="button" data-testid="load" @click="load">Charger</button><p data-testid="value">{{ value }}</p></div>',
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await userEvent.click(canvas.getByRole('combobox', { name: 'Bénévole' }))
    await userEvent.keyboard('149')
    canvas.getByTestId<HTMLButtonElement>('load').click()
    await waitFor(() => expect(document.querySelectorAll('[role="option"]')).toHaveLength(12))
    await waitFor(() => expect(document.querySelector('[role="option"][data-highlighted]')).toHaveTextContent('Bénévole 149'))
    await userEvent.keyboard('{Enter}')
    await expect(canvas.getByTestId('value')).toHaveTextContent('v149')
  },
}

/** Options with a `group`, under its name: a search hides the groups with no result. */
export const Groups: Story = {
  render: () => ({
    components: { PrCombobox },
    setup: () => ({
      value: ref(''),
      options: [
        { label: 'Toutes les antennes', value: 'all' },
        { label: 'Lyon', value: 'lyon', group: 'Auvergne-Rhône-Alpes' },
        { label: 'Rennes', value: 'rennes', group: 'Bretagne' },
        { label: 'Grenoble', value: 'grenoble', group: 'Auvergne-Rhône-Alpes' },
        { label: 'Brest', value: 'brest', group: 'Bretagne' },
      ],
    }),
    template: `
      <form data-testid="form" class="story-column" style="min-height: 22rem;" @submit.prevent>
        <PrCombobox v-model="value" name="branch" label="Antenne" :options="options" />
      </form>
    `,
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await userEvent.click(canvas.getByRole('combobox', { name: 'Antenne' }))
    const list = within(await within(document.body).findByRole('listbox'))
    const names = (group: string) => within(list.getByRole('group', { name: group })).getAllByRole('option').map(option => option.textContent?.trim())
    await expect(names('Auvergne-Rhône-Alpes')).toEqual(['Lyon', 'Grenoble'])
    await expect(names('Bretagne')).toEqual(['Rennes', 'Brest'])
    await expect(list.getByRole('option', { name: 'Toutes les antennes' }).closest('[role="group"]')).toBeNull()

    await userEvent.keyboard('bres')
    await waitFor(() => expect(list.getAllByRole('option').map(option => option.textContent?.trim())).toEqual(['Brest']))
    await expect(list.getAllByRole('group').filter(group => group.getBoundingClientRect().height > 0)).toHaveLength(1)
    await userEvent.keyboard('{Enter}')
    await waitFor(() => expect(canvas.getByRole('combobox', { name: 'Antenne' })).toHaveValue('Brest'))
    await expect(new FormData(canvas.getByTestId<HTMLFormElement>('form')).get('branch')).toBe('brest')
  },
}

const longGroups = Array.from({ length: 20 }, (_, index) => ({ label: `Option ${index}`, value: `o${index}`, group: `Groupe ${Math.floor(index / 5)}` }))

/** The name of a group is not a choice, and comes back in sight with the first option of its group. */
export const GroupNames: Story = {
  render: () => ({
    components: { PrCombobox },
    setup: () => ({ options: longGroups, value: ref('') }),
    template: '<div class="story-column" style="min-height: 24rem;"><PrCombobox v-model="value" label="Antenne" :options="options" /></div>',
  }),
  play: async ({ canvasElement }) => {
    const input = within(canvasElement).getByRole('combobox', { name: 'Antenne' })
    await userEvent.click(input)
    const list = await within(document.body).findByRole('listbox')
    const highlighted = () => list.querySelector('[role="option"][data-highlighted]')
    const name = within(list).getByText('Groupe 0')
    await waitFor(() => expect(highlighted()).toHaveTextContent('Option 0'))

    await userEvent.keyboard('{ArrowDown>14/}')
    await waitFor(() => expect(highlighted()).toHaveTextContent('Option 14'))
    const viewport = list.querySelector<HTMLElement>('.pr-combobox__viewport')!
    await waitFor(() => expect(viewport.scrollTop).toBeGreaterThan(100))
    await userEvent.keyboard('{ArrowUp>14/}')
    await waitFor(() => expect(highlighted()).toHaveTextContent('Option 0'))
    await waitFor(() => expect(name.getBoundingClientRect().top).toBeGreaterThanOrEqual(viewport.getBoundingClientRect().top))

    // A click on the name chooses nothing and leaves the focus in the search field.
    await userEvent.click(name)
    await waitFor(() => expect(list).toBeVisible())
    await expect(input).toHaveFocus()
    await userEvent.keyboard('19')
    await waitFor(() => expect(within(list).getAllByRole('option')).toHaveLength(1))
    await userEvent.keyboard('{Enter}')
    await waitFor(() => expect(input).toHaveValue('Option 19'))
  },
}
