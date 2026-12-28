import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect, waitFor } from 'storybook/test'
import { defineComponent, h, onBeforeUnmount, onMounted, ref, type PropType } from 'vue'
import { PrButton } from '../../components/atoms/Button'
import { mountPrismeIsolated, type PrIsolatedTheme } from '../../composables/mountPrismeIsolated'
import prismeStyles from '../../styles/prisme.css?inline'

const IsolatedDemo = defineComponent({
  setup: () => () =>
    h('div', { style: 'display: flex; gap: var(--pr-space-3); padding: var(--pr-space-4); background: var(--pr-color-surface)' }, [
      h(PrButton, null, () => 'Devenir bénévole'),
      h(PrButton, { variant: 'secondary' }, () => 'Voir les missions'),
    ]),
})

/**
 * Mounts `IsolatedDemo` with mountPrismeIsolated() inside a blank iframe:
 * Storybook's own page loads Prisme's CSS globally, and custom properties
 * inherit through a shadow boundary, so a shadow root mounted directly in
 * this page would get the tokens from the page even if `styles` didn't
 * define them on `:host`. The iframe's document has no Prisme CSS at all.
 */
const IsolatedFrame = defineComponent({
  props: {
    theme: { type: String as PropType<PrIsolatedTheme>, required: true },
    /** CSS of the host page. */
    pageCss: { type: String, default: '' },
  },
  setup(props) {
    const iframe = ref<HTMLIFrameElement>()
    let unmount: (() => void) | undefined

    onMounted(() => {
      iframe.value!.addEventListener('load', () => {
        const frameDocument = iframe.value!.contentDocument!
        const host = frameDocument.createElement('div')
        host.dataset.testid = 'isolated-host'
        frameDocument.body.appendChild(host)
        unmount = mountPrismeIsolated(IsolatedDemo, host, { styles: prismeStyles, theme: props.theme }).unmount
      }, { once: true })
      iframe.value!.srcdoc = `<!doctype html><html><head><style>body { margin: 0 } ${props.pageCss}</style></head><body></body></html>`
    })
    onBeforeUnmount(() => unmount?.())

    return () =>
      h('iframe', {
        ref: iframe,
        title: `Thème ${props.theme}`,
        style: 'width: min(22rem, 100%); height: 5rem; border: 1px dashed var(--pr-color-border)',
      })
  },
})

const meta = {
  title: 'Composables/mountPrismeIsolated',
  component: IsolatedFrame,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          "Monte un composant Prisme dans un shadow DOM, isolé du CSS de la page hôte. Les tokens sont déclarés sur `:host` et l'option `theme` pose `data-pr-theme` sur l'élément hôte.",
      },
    },
  },
} satisfies Meta<typeof IsolatedFrame>

export default meta
type Story = StoryObj<typeof meta>

function findShadowButton(canvasElement: HTMLElement) {
  const frame = canvasElement.querySelector('iframe')
  const host = frame?.contentDocument?.querySelector<HTMLElement>('[data-testid="isolated-host"]')
  const button = host?.shadowRoot?.querySelector('button')
  if (!host || !button) throw new Error('Isolated component not mounted yet')
  return { host, button, view: frame!.contentWindow! }
}

export const Light: Story = {
  args: { theme: 'light' },
  play: async ({ canvasElement }) => {
    const { host, button, view } = await waitFor(() => findShadowButton(canvasElement))
    const hostStyle = view.getComputedStyle(host)

    await expect(host).toHaveAttribute('data-pr-theme', 'light')
    // Primitive tokens (tokens.css) and semantic ones (themes.css) both resolve on :host.
    await expect(hostStyle.getPropertyValue('--pr-space-4').trim()).not.toBe('')
    await expect(hostStyle.getPropertyValue('--pr-color-primary').trim()).toBe('#08619f')
    // ...and actually reach the components: the primary button is painted.
    await expect(view.getComputedStyle(button).backgroundColor).toBe('rgb(8, 97, 159)')
    // Tailwind's @property defaults work in the shadow root too: the secondary button keeps its
    // border (border-style came out empty, so no border, before they were copied to the document).
    const secondary = host.shadowRoot!.querySelectorAll('button')[1]
    await expect(view.getComputedStyle(secondary).borderTopStyle).toBe('solid')
    await expect(view.getComputedStyle(secondary).borderTopWidth).toBe('1px')
  },
}

/** A page whose own text settings are far from Prisme's: none of them reaches the component. */
export const PageWithItsOwnTextStyles: Story = {
  args: {
    theme: 'light',
    pageCss: 'body { font: italic 700 1.6rem serif; letter-spacing: 3px; word-spacing: 5px; text-align: center; text-indent: 20px; text-transform: uppercase; white-space: pre; cursor: help }',
  },
  play: async ({ canvasElement }) => {
    const { host, button, view } = await waitFor(() => findShadowButton(canvasElement))
    // The text of the component, in the first element of the shadow root after the styles.
    const inside = view.getComputedStyle(host.shadowRoot!.querySelector('div > div')!)

    await expect(inside.fontSize).toBe('16px')
    await expect(inside.fontWeight).toBe('400')
    await expect(inside.fontStyle).toBe('normal')
    await expect(inside.letterSpacing).toBe('normal')
    await expect(inside.wordSpacing).toBe('0px')
    await expect(inside.textAlign).toBe('start')
    await expect(inside.textIndent).toBe('0px')
    await expect(inside.textTransform).toBe('none')
    await expect(inside.whiteSpace).toBe('normal')
    await expect(view.getComputedStyle(button).textTransform).toBe('none')
    // Left to the page, which may hide the component (`visibility`) or show it as waiting.
    await expect(inside.cursor).toBe('help')
  },
}

/** `rem` follows the page's <html>, but plain text keeps the reader's own size. */
export const PageWithSmallRem: Story = {
  args: { theme: 'light', pageCss: 'html { font-size: 62.5% }' },
  play: async ({ canvasElement }) => {
    const { host, view } = await waitFor(() => findShadowButton(canvasElement))

    await expect(view.getComputedStyle(host.shadowRoot!.querySelector('div > div')!).fontSize).toBe('16px')
  },
}

export const Dark: Story = {
  args: { theme: 'dark' },
  play: async ({ canvasElement }) => {
    const { host, button, view } = await waitFor(() => findShadowButton(canvasElement))

    await expect(host).toHaveAttribute('data-pr-theme', 'dark')
    await expect(view.getComputedStyle(host).getPropertyValue('--pr-color-primary').trim()).toBe('#fafaff')
    await expect(view.getComputedStyle(button).backgroundColor).toBe('rgb(250, 250, 255)')
  },
}
