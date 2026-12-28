import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { House } from '@lucide/vue'
import { h, onBeforeUnmount, onMounted } from 'vue'
import { expect, waitFor, within } from 'storybook/test'
import { closeNotice, showNotice } from '../../bladeNotice'
import { PrButton } from '../../components/atoms/Button'
import { PrPageHeader } from '../../components/layouts/PageHeader'
import { PrCard } from '../../components/atoms/Card'
import { PrCheckboxGroup } from '../../components/molecules/CheckboxGroup'
import { PrFileUpload } from '../../components/molecules/FileUpload'
import { PrNumberInput } from '../../components/atoms/NumberInput'
import { PrRadioGroup } from '../../components/molecules/RadioGroup'
import { PrSidebar, PrSidebarItem } from '../../components/molecules/Sidebar'
import { prMessagesFr } from '../../i18n/messages'
import { getPrSkeletonStyles, prSkeletonFor } from '../../skeleton'
import './../stories.css'

// What Prisme draws by itself on a Blade page, without a component: the message shown over a page
// whose form failed (bladeNotice.ts) and the placeholders of components still loading (skeleton.ts).
const meta = {
  title: 'Foundations/Blade pages',
} satisfies Meta

type Story = StoryObj<typeof meta>

// noinspection JSUnusedGlobalSymbols
export default meta

/** The window of the story, applied by the test runner and by the viewport toolbar. */
function viewport(name: string, width: number, height: number) {
  return {
    parameters: {
      prLayout: 'fullscreen',
      viewport: { options: { [name]: { name, styles: { width: `${width}px`, height: `${height}px` }, type: 'other' as const } } },
    },
    globals: { viewport: { value: name } },
  }
}

// A page like those of the apps: a navbar of 60 px, then the content and its back link.
const renderNotice: Story['render'] = () => ({
  components: { PrButton, PrPageHeader },
  setup() {
    onMounted(() => showNotice({
      text: prMessagesFr.navigation.serverError,
      messages: prMessagesFr,
      link: { href: '#error', label: prMessagesFr.navigation.errorPage },
    }))
    onBeforeUnmount(closeNotice)
  },
  template: `
    <div style="height: 60px; background: var(--pr-color-navbar);"></div>
    <div style="padding: 2rem;">
      <PrPageHeader title="Signaler une situation" back-href="#demandes" back-label="Retour aux demandes" />
    </div>
  `,
})

const findNotice = () => within(document.body).findByRole('alert')

// noinspection JSUnusedGlobalSymbols
export const ServerErrorOnComputer: Story = {
  ...viewport('computer', 1360, 860),
  render: renderNotice,
  play: async ({ canvas }) => {
    const notice = await findNotice()
    const back = await canvas.findByRole('link', { name: 'Retour aux demandes' })

    await expect(notice.getBoundingClientRect().bottom).toBeLessThanOrEqual(back.getBoundingClientRect().top)
  },
}

// noinspection JSUnusedGlobalSymbols
export const ServerErrorOnPhone: Story = {
  ...viewport('phone', 390, 844),
  render: renderNotice,
  play: async () => {
    const notice = await findNotice()
    const link = within(notice).getByRole('link')
    const close = within(notice).getByRole('button', { name: 'Fermer' })

    await expect(notice.getBoundingClientRect().height).toBeLessThan(190)
    await expect(link.getBoundingClientRect().top).toBe(close.getBoundingClientRect().top)
    await expect(close.getBoundingClientRect().height).toBeGreaterThanOrEqual(44)
    await expect(notice.scrollWidth).toBeLessThanOrEqual(notice.clientWidth)
  },
}

// noinspection JSUnusedGlobalSymbols
/** Above the form of a dialog narrower than the notice over a page (a popover, a small dialog). */
export const ServerErrorInNarrowDialog: Story = {
  ...viewport('computer', 1360, 860),
  render: () => ({
    setup() {
      onMounted(() => showNotice({
        text: prMessagesFr.navigation.serverError,
        messages: prMessagesFr,
        form: document.querySelector<HTMLFormElement>('#narrow-form')!,
        link: { href: '#error', label: prMessagesFr.navigation.errorPage },
      }))
      onBeforeUnmount(closeNotice)
    },
    template: '<div role="dialog" aria-label="Filtres" style="width: 20rem; max-width: calc(100% - 4rem); margin: 2rem;"><form id="narrow-form">Formulaire</form></div>',
  }),
  play: async ({ canvas }) => {
    const notice = await findNotice()
    await expect(canvas.getByRole('dialog')).toContainElement(notice)

    await expect(notice.scrollWidth).toBeLessThanOrEqual(notice.clientWidth)
    await expect(notice.querySelector('p')!.getBoundingClientRect().right).toBeLessThan(notice.getBoundingClientRect().right)
  },
}

const options = [{ value: 'yes', label: 'Oui' }, { value: 'no', label: 'Non' }]

/** The smallest usual form of each component: its placeholder may not be taller, the page would jump up. */
const loaded = {
  PrNumberInput: h(PrNumberInput, { label: 'Âge' }),
  PrFileUpload: h(PrFileUpload, { label: 'Justificatif' }),
  PrRadioGroup: h(PrRadioGroup, { label: 'Accord', options }),
  PrCheckboxGroup: h(PrCheckboxGroup, { label: 'Accord', options }),
  PrCard: h(PrCard, { title: 'Signature' }, () => 'Une ligne de texte.'),
}

// noinspection JSUnusedGlobalSymbols
export const Placeholders: Story = {
  render: () => () => h('div', [
    h('style', getPrSkeletonStyles()),
    ...Object.entries(loaded).map(([name, component]) => h('div', { 'key': name, 'data-name': name, 'style': 'display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); align-items: start; gap: 2rem; margin-bottom: 2rem;' }, [
      h('div', { 'data-placeholder': '' }, [h(prSkeletonFor(name)!)]),
      h('div', { 'data-loaded': '' }, [component]),
    ])),
  ]),
  play: async ({ canvasElement }) => {
    await waitFor(() => expect(canvasElement.querySelectorAll('[data-loaded] > *')).toHaveLength(5))

    for (const row of canvasElement.querySelectorAll<HTMLElement>('[data-name]')) {
      const height = (selector: string) => row.querySelector(selector)!.getBoundingClientRect().height
      const missing = height('[data-loaded]') - height('[data-placeholder]')
      await expect(missing, `${row.dataset.name}: placeholder of ${height('[data-placeholder]')} px`).toBeGreaterThanOrEqual(-4)
      await expect(missing, `${row.dataset.name}: placeholder of ${height('[data-placeholder]')} px`).toBeLessThan(40)
    }
  },
}

// noinspection JSUnusedGlobalSymbols
/** A narrow column (two groups side by side on a phone): the placeholders keep inside it. */
export const PlaceholdersInNarrowColumn: Story = {
  render: () => () => h('div', [
    h('style', getPrSkeletonStyles()),
    ...['PrRadioGroup', 'PrCheckboxGroup', 'PrSwitch', 'PrCheckbox', 'PrSelect', 'PrDialog'].map(name => (
      h('div', { 'key': name, 'data-column': name, 'style': 'width: 7rem; margin-bottom: 1.5rem;' }, [h(prSkeletonFor(name)!)])
    )),
  ]),
  play: async ({ canvasElement }) => {
    for (const column of canvasElement.querySelectorAll<HTMLElement>('[data-column]')) {
      const right = column.getBoundingClientRect().right
      const bones = [...column.querySelectorAll('.pr-sk')].map(bone => bone.getBoundingClientRect())
      await expect(Math.max(...bones.map(bone => bone.right)), column.dataset.column).toBeLessThanOrEqual(right)
      await expect(Math.min(...bones.map(bone => bone.width)), column.dataset.column).toBeGreaterThan(10)
    }
  },
}

const skeletonIcons = () => Array.from({ length: 3 }, () => h('div', { class: 'pr-sk-row' }, [h('span', { class: 'pr-sk pr-sk--icon' })]))

/** The page skeleton, as Blade writes it after `#app`, then the menu that takes its place. */
function renderPageSkeleton(modifier: string, sidebar: Record<string, unknown>): Story['render'] {
  return () => () => h('div', [
    h('style', getPrSkeletonStyles()),
    h('div', { 'id': 'app', 'v-cloak': '' }),
    h('div', { class: 'pr-sk-page' }, [
      h('div', { class: 'pr-sk-page__navbar' }),
      h('div', { class: ['pr-sk-page__sidebar', modifier] }, skeletonIcons()),
      h('div', { class: 'pr-sk-page__content' }, [h('span', { class: 'pr-sk pr-sk--title' })]),
    ]),
    h(PrSidebar, sidebar, () => ['Accueil', 'Dossiers', 'Agenda'].map(label => h(PrSidebarItem, { icon: House, label, href: '#' }))),
  ])
}

/** How far each icon is from the top of its menu: the same before and after, or the page jumps. */
const expectSameIcons = (count = 3): Story['play'] => async ({ canvasElement }) => {
  const tops = (menu: string, icon: string) => {
    const element = canvasElement.querySelector(menu)!
    return [...element.querySelectorAll(icon)].map(found => found.getBoundingClientRect().top - element.getBoundingClientRect().top)
  }
  await waitFor(() => expect(tops('.pr-sidebar', '.pr-sidebar-item__icon-box')).toHaveLength(3))

  const loaded = tops('.pr-sidebar', '.pr-sidebar-item__icon-box')
  const drawn = tops('.pr-sk-page__sidebar', '.pr-sk--icon')
  for (const [index, top] of drawn.slice(0, count).entries()) {
    await expect(Math.abs(top - loaded[index]!), `icon ${index}: drawn at ${top} px, loaded at ${loaded[index]} px`).toBeLessThanOrEqual(8)
  }
}

// noinspection JSUnusedGlobalSymbols
/** On a phone, the menu starts with its « Menu » button: the skeleton keeps its place. */
export const PageSkeletonOnPhone: Story = {
  ...viewport('phone', 390, 844),
  render: renderPageSkeleton('', {}),
  play: expectSameIcons(),
}

// noinspection JSUnusedGlobalSymbols
/** A menu without that button (`collapsible` off). */
export const PageSkeletonWithoutMenuButton: Story = {
  ...viewport('phone', 390, 844),
  render: renderPageSkeleton('pr-sk-page__sidebar--no-menu-button', { collapsible: false }),
  play: expectSameIcons(),
}

// noinspection JSUnusedGlobalSymbols
/** On a computer, that button is at the bottom of the menu: nothing above the icons. */
export const PageSkeletonOnComputer: Story = {
  ...viewport('computer', 1360, 860),
  render: renderPageSkeleton('', {}),
  // The first one only: on a computer, the height of an entry depends on its description.
  play: expectSameIcons(1),
}
