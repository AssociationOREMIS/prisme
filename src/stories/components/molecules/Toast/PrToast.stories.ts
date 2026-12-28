import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { MessageCircleHeart } from '@lucide/vue'
import { expect, screen, userEvent, waitFor, within } from 'storybook/test'
import { onBeforeUnmount, ref } from 'vue'
import { PrButton } from '../../../../components/atoms/Button'
import { PrInput } from '../../../../components/atoms/Input'
import { PrDialog } from '../../../../components/molecules/Dialog'
import { PrFab } from '../../../../components/molecules/Fab'
import { PrQuickExit } from '../../../../components/molecules/QuickExit'
import { PrToast, PrToastProvider, usePrToast } from '../../../../components/molecules/Toast'
import '../../../stories.css'

const meta = {
  title: 'Feedback/Toast',
  component: PrToast,
  tags: ['autodocs'],
  argTypes: {
    variant: {
      control: 'select',
      options: ['neutral', 'info', 'success', 'warning', 'danger'],
    },
  },
  parameters: {
    a11y: {
      // Reka's toast viewport surrounds the toasts with two aria-hidden "focus proxy" spans
      // (tabindex 0) that send keyboard focus into the region and back out: a deliberate
      // pattern (inherited from Radix) that axe flags, not a missing name or hidden control.
      // Only these two spans are left out; aria-hidden-focus still checks everything else.
      context: {
        include: ['body'],
        exclude: ['[role="region"] > span[aria-hidden="true"][tabindex="0"]'],
      },
    },
  },
  args: {
    title: 'Dossier mis a jour',
    description: 'Les changements ont ete sauvegardes.',
    duration: 5000,
  },
} satisfies Meta<typeof PrToast>

type Story = StoryObj<typeof meta>

// noinspection JSUnusedGlobalSymbols
export default meta

// noinspection JSUnusedGlobalSymbols
export const Default: Story = {
  render: (args) => ({
    components: { PrButton, PrToast, PrToastProvider },
    setup() {
      const toasts = ref<Array<{ id: number, open: boolean, title: string, description: string }>>([])
      let id = 0

      const addToast = () => {
        id += 1
        const title = args.title ?? 'Dossier mis a jour'
        const description = args.description ?? 'Les changements ont ete sauvegardes.'
        toasts.value.push({
          id,
          open: true,
          title,
          description: id === 1 ? description : `${description} #${id}`,
        })
      }

      const onOpenChange = (toast: { id: number, open: boolean }, open: boolean) => {
        toast.open = open
        if (!open) {
          window.setTimeout(() => {
            toasts.value = toasts.value.filter((item) => item.id !== toast.id)
          }, 180)
        }
      }

      return { addToast, args, onOpenChange, toasts }
    },
    template: `
      <div class="story-toast-demo">
        <PrToastProvider>
          <PrButton @click="addToast">Afficher</PrButton>
          <PrToast
            v-for="toast in toasts"
            :key="toast.id"
            :open="toast.open"
            :title="toast.title"
            :description="toast.description"
            :duration="args.duration"
            @update:open="onOpenChange(toast, $event)"
          />
        </PrToastProvider>
      </div>
    `,
  }),
}

// noinspection JSUnusedGlobalSymbols
export const Variants: Story = {
  render: () => ({
    components: { PrButton, PrToast, PrToastProvider },
    setup() {
      const VARIANTS = [
        { variant: 'success' as const, title: 'Benevole ajoute', description: 'Jeanne Dupont a ete ajoutee a la liste.' },
        { variant: 'danger' as const, title: 'Benevole supprime', description: 'Jeanne Dupont a ete retiree de la liste.' },
        { variant: 'warning' as const, title: 'Verification requise', description: 'Certains champs meritent une relecture.' },
        { variant: 'info' as const, title: 'Information', description: 'La liste a ete synchronisee.' },
      ]

      const toasts = ref<Array<{ id: number, open: boolean, variant: typeof VARIANTS[number]['variant'], title: string, description: string }>>([])
      let id = 0

      const addToast = (preset: typeof VARIANTS[number]) => {
        id += 1
        toasts.value.push({ id, open: true, ...preset })
      }

      const onOpenChange = (toast: { id: number, open: boolean }, open: boolean) => {
        toast.open = open
        if (!open) {
          window.setTimeout(() => {
            toasts.value = toasts.value.filter((item) => item.id !== toast.id)
          }, 180)
        }
      }

      return { VARIANTS, addToast, onOpenChange, toasts }
    },
    template: `
      <div class="story-toast-demo">
        <PrToastProvider>
          <div style="display: flex; gap: 0.5rem; flex-wrap: wrap;">
            <PrButton v-for="preset in VARIANTS" :key="preset.variant" @click="addToast(preset)">
              {{ preset.variant }}
            </PrButton>
          </div>
          <PrToast
            v-for="toast in toasts"
            :key="toast.id"
            :open="toast.open"
            :variant="toast.variant"
            :title="toast.title"
            :description="toast.description"
            :duration="4000"
            @update:open="onOpenChange(toast, $event)"
          />
        </PrToastProvider>
      </div>
    `,
  }),
}

// noinspection JSUnusedGlobalSymbols
export const WithAction: Story = {
  render: () => ({
    components: { PrButton, PrToast, PrToastProvider },
    setup() {
      const toasts = ref<Array<{ id: number, open: boolean }>>([{ id: 1, open: true }])
      let id = 1

      const addToast = () => {
        id += 1
        toasts.value.push({ id, open: true })
      }

      const onOpenChange = (toast: { id: number, open: boolean }, open: boolean) => {
        toast.open = open
        if (!open) {
          window.setTimeout(() => {
            toasts.value = toasts.value.filter((item) => item.id !== toast.id)
          }, 180)
        }
      }

      return { addToast, onOpenChange, toasts }
    },
    template: `
      <div class="story-toast-demo">
        <PrToastProvider>
          <PrButton @click="addToast">Afficher</PrButton>
          <PrToast
            v-for="toast in toasts"
            :key="toast.id"
            :open="toast.open"
            title="Validation requise"
            description="Une verification manuelle est necessaire."
            action-label="Voir"
            @update:open="onOpenChange(toast, $event)"
          />
        </PrToastProvider>
      </div>
    `,
  }),
}

// The bar follows Reka's close timer: it stops while the toast is hovered or focused, then resumes.
// noinspection JSUnusedGlobalSymbols
export const PausesWithTimer: Story = {
  args: {
    duration: 60000,
  },
  render: (args) => ({
    components: { PrToast },
    setup() {
      return { args }
    },
    template: `
      <div class="story-toast-demo">
        <PrToast default-open variant="success" :title="args.title" :description="args.description" :duration="args.duration" />
      </div>
    `,
  }),
  play: async () => {
    const toast = await waitFor(() => {
      const element = document.querySelector<HTMLElement>('.pr-toast')
      expect(element).not.toBeNull()
      return element as HTMLElement
    })
    const bar = toast.querySelector<HTMLElement>('.pr-toast__progress') as HTMLElement
    const playState = () => getComputedStyle(bar).animationPlayState

    // Reka also pauses while the window is in the background, which the test browser may be:
    // start from a focused window.
    window.dispatchEvent(new FocusEvent('focus'))
    await waitFor(() => expect(playState()).toBe('running'))

    await userEvent.hover(toast)
    await waitFor(() => expect(playState()).toBe('paused'))

    await userEvent.unhover(toast)
    await waitFor(() => expect(playState()).toBe('running'))

    // Clicking in the toast focuses it: still paused once the pointer has left, as Reka's timer.
    await userEvent.click(toast.querySelector('.pr-toast__title') as HTMLElement)
    await userEvent.unhover(toast)
    await waitFor(() => expect(playState()).toBe('paused'))

    ;(document.activeElement as HTMLElement | null)?.blur()
    await waitFor(() => expect(playState()).toBe('running'))
  },
}

// Icon, action and close button are each optional: every combination stays on one line, and a
// short text sits right after the icon instead of being pushed to the right.
// noinspection JSUnusedGlobalSymbols
export const LayoutCombinations: Story = {
  render: () => ({
    components: { PrToast, PrToastProvider },
    template: `
      <div class="story-toast-demo">
        <PrToastProvider>
          <PrToast default-open :duration="60000" variant="success" description="Note ajoutee." />
          <PrToast default-open :duration="60000" variant="success" description="Note ajoutee." action-label="Voir" />
          <PrToast default-open :duration="60000" description="Note ajoutee." action-label="Voir" />
          <PrToast default-open :duration="60000" description="Note ajoutee." />
        </PrToastProvider>
      </div>
    `,
  }),
  play: async () => {
    const toasts = await waitFor(() => {
      const elements = [...document.querySelectorAll<HTMLElement>('.pr-toast')]
      expect(elements).toHaveLength(4)
      return elements
    })

    for (const toast of toasts) {
      const box = (selector: string) => toast.querySelector(selector)?.getBoundingClientRect()
      const content = box('.pr-toast__content') as DOMRect
      const close = box('.pr-toast__close') as DOMRect
      const icon = box('.pr-toast__icon')
      const action = box('.pr-toast__action')

      // One line: nothing wraps under the text.
      await expect(close.top).toBeLessThan(content.bottom)
      if (action) await expect(action.top).toBeLessThan(content.bottom)
      if (icon) {
        await expect(icon.top).toBeLessThan(content.bottom)
        await expect(content.left - icon.right).toBeLessThanOrEqual(16)
      }
      await expect(close.right).toBeGreaterThan(content.right)
    }
  },
}

// An app's Tailwind generates the same class names as Prisme (top-0, w-full, flex-col...), in its
// `utilities` layer: they must not move the toasts, which stay at the bottom right on a wide screen
// (0.17.0 put Prisme in a lower layer for a while, and they jumped to the top, full width).
// noinspection JSUnusedGlobalSymbols
export const WithAppUtilities: Story = {
  render: (args) => ({
    components: { PrToast },
    setup() {
      const style = document.createElement('style')
      style.textContent = '@layer utilities { .top-0 { top: 0 } .left-0 { left: 0 } .right-0 { right: 0 } .w-full { width: 100% } .flex-col { flex-direction: column } }'
      document.head.append(style)
      return { args }
    },
    template: `<PrToast default-open variant="success" title="Enregistré" :duration="60000" />`,
  }),
  play: async () => {
    const viewport = await waitFor(() => {
      const element = document.querySelector<HTMLElement>('.pr-toast__viewport')
      expect(element?.querySelector('.pr-toast')).toBeTruthy()
      return element as HTMLElement
    })
    if (window.innerWidth < 640) return
    const box = viewport.getBoundingClientRect()
    await expect(box.bottom).toBeCloseTo(window.innerHeight, -1)
    // At most 26.25rem wide, not the full width (half the screen failed on a 640 to 840 px window).
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize)
    await expect(box.width).toBeLessThanOrEqual(26.25 * rem + 1)
    await expect(box.width).toBeLessThan(window.innerWidth)
  },
}

/** The toast showing `title`, once it is on the page. */
const toastWith = (title: string) => waitFor(() => {
  const toast = [...document.querySelectorAll<HTMLElement>('.pr-toast')].find(element => element.textContent?.includes(title))
  expect(toast).toBeTruthy()
  return toast!
})
const phone = {
  parameters: { viewport: { options: { phone: { name: 'Phone', styles: { width: '390px', height: '664px' } } } } },
  globals: { viewport: { value: 'phone' } },
}
/** Whether a click at the center of `element` reaches it. */
function isReachable(element: Element) {
  const box = element.getBoundingClientRect()
  return element.contains(document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2))
}

// A toast shown while a dialog is open: read by screen readers, and F8 leads to its button from the dialog.
// noinspection JSUnusedGlobalSymbols
export const OverDialog: Story = {
  render: () => ({
    components: { PrButton, PrDialog, PrToastProvider },
    setup() {
      const { toast } = usePrToast()
      const retried = ref(0)
      const send = () => toast({ title: 'Envoi impossible', variant: 'danger', actionLabel: 'Reessayer', onAction: () => { retried.value += 1 } })
      return { retried, send }
    },
    template: `
      <div>
        <output>{{ retried }}</output>
        <PrDialog default-open title="Inviter un benevole">
          <PrButton @click="send">Envoyer</PrButton>
        </PrDialog>
        <PrToastProvider />
      </div>
    `,
  }),
  play: async ({ canvasElement }) => {
    const dialog = await screen.findByRole('dialog')
    // Once the page behind is hidden from screen readers.
    await waitFor(() => expect(canvasElement.querySelector('output')!.closest('[aria-hidden="true"]')).not.toBeNull())
    const send = within(dialog).getByRole('button', { name: 'Envoyer' })
    await userEvent.click(send)
    const toast = await toastWith('Envoi impossible')
    const announcement = await waitFor(() => {
      const element = document.querySelector('[role="alert"][aria-live="assertive"]')
      expect(element).not.toBeNull()
      return element!
    })
    await expect(announcement.closest('[aria-hidden="true"]')).toBeNull()
    await expect(toast.closest('[aria-hidden="true"]')).toBeNull()

    await expect(send).toHaveFocus()
    await userEvent.keyboard('{F8}{Tab}')
    await expect(toast).toHaveFocus()
    await userEvent.keyboard('{Tab}')
    await expect(within(toast).getByRole('button', { name: 'Reessayer' })).toHaveFocus()
    await userEvent.keyboard('{Enter}')
    await waitFor(() => expect(canvasElement.querySelector('output')).toHaveTextContent('1'))
    await expect(dialog).toHaveAttribute('data-state', 'open')

    // Closing the toast leads back to where the person was, never to the page behind the dialog.
    await waitFor(() => expect(document.querySelector('.pr-toast')).toBeNull())
    await waitFor(() => expect(send).toHaveFocus())
    await userEvent.keyboard('{Tab}')
    await waitFor(() => expect(dialog).toContainElement(document.activeElement as HTMLElement))
  },
}

/** Someone writes in a dialog when a toast arrives: closing it does not lose the place in the text. */
export const TypingInDialog: Story = {
  render: () => ({
    components: { PrDialog, PrInput, PrToastProvider },
    setup: () => usePrToast(),
    template: `
      <div>
        <PrDialog default-open title="Repondre"><PrInput label="Message" @keydown.enter="toast({ title: 'Nouveau visiteur', variant: 'danger' })" /></PrDialog>
        <PrToastProvider />
      </div>
    `,
  }),
  play: async () => {
    const field = within(await screen.findByRole('dialog')).getByRole<HTMLInputElement>('textbox', { name: 'Message' })
    const gone = () => waitFor(() => expect(document.querySelector('.pr-toast')).toBeNull())
    await userEvent.click(field)

    await userEvent.keyboard('abc{Enter}')
    const toast = await toastWith('Nouveau visiteur')
    await userEvent.click(within(toast).getByText('Nouveau visiteur'))
    await userEvent.keyboard('d')
    await userEvent.click(within(toast).getByRole('button', { name: 'Fermer' }))
    await userEvent.keyboard('e')
    await gone()
    await userEvent.keyboard('f')
    await expect(field).toHaveValue('abcdef')

    // From the keyboard: with its cross, then with Escape.
    for (const [keys, letter] of [['{F8}{Tab}{Tab}{Enter}', 'g'], ['{F8}{Tab}{Escape}', 'h']]) {
      await userEvent.keyboard('{Enter}')
      await toastWith('Nouveau visiteur')
      await userEvent.keyboard(keys)
      await gone()
      await waitFor(() => expect(field).toHaveFocus())
      await userEvent.keyboard(letter)
    }
    await expect(field).toHaveValue('abcdefgh')
  },
}

const severalSources: Story['render'] = () => ({
  components: { PrToast, PrToastProvider },
  setup() {
    const { toast, dismiss } = usePrToast()
    const id = toast({ title: 'Module deplace', duration: 60000 })
    // The queue outlives the story: the next one would show this toast too.
    onBeforeUnmount(() => dismiss(id))
  },
  template: `
    <div>
      <PrToastProvider />
      <PrToast default-open variant="danger" title="Couverture refusee" description="L'image depasse 5 Mo." />
      <PrToast default-open variant="success" title="Formation enregistree" :duration="60000" />
    </div>
  `,
})
const severalSourcesPlay: Story['play'] = async () => {
  const toasts = await Promise.all(['Module deplace', 'Couverture refusee', 'Formation enregistree'].map(toastWith))
  await waitFor(() => {
    const boxes = toasts.map(toast => toast.getBoundingClientRect()).sort((a, b) => a.top - b.top)
    expect(boxes[0].top).toBeGreaterThanOrEqual(0)
    expect(boxes[1].top).toBeGreaterThanOrEqual(boxes[0].bottom)
    expect(boxes[2].top).toBeGreaterThanOrEqual(boxes[1].bottom)
    expect(boxes[2].bottom).toBeLessThanOrEqual(window.innerHeight)
    // Close together, as within one provider.
    expect(boxes[2].top - boxes[1].bottom).toBeLessThanOrEqual(20)
  })
  for (const toast of toasts) await expect(isReachable(toast.querySelector('.pr-toast__close')!)).toBe(true)

  // One closed, the others take its place.
  await userEvent.click(toasts[2].querySelector('.pr-toast__close')!)
  await waitFor(() => {
    const boxes = toasts.slice(0, 2).map(toast => toast.getBoundingClientRect())
    const edge = window.innerWidth < 640 ? Math.min(...boxes.map(box => box.top)) : window.innerHeight - Math.max(...boxes.map(box => box.bottom))
    expect(edge).toBeCloseTo(16, 0)
  })
}

// Messages of the page (one PrToast each) and toasts from code: they stack instead of covering one another.
// noinspection JSUnusedGlobalSymbols
export const SeveralSources: Story = { render: severalSources, play: severalSourcesPlay }
// noinspection JSUnusedGlobalSymbols
export const SeveralSourcesOnPhone: Story = { ...phone, render: severalSources, play: severalSourcesPlay }

const withButtons: Story['render'] = () => ({
  components: { PrFab, PrQuickExit, PrToast },
  setup: () => ({ MessageCircleHeart }),
  template: `
    <div>
      <div style="position: fixed; top: 0.5rem; right: 0.5rem;"><PrQuickExit :shortcut="false" /></div>
      <PrFab :icon="MessageCircleHeart" label="Discuter avec un benevole" />
      <PrToast default-open variant="success" title="Message envoye" :duration="60000" />
    </div>
  `,
})
const withButtonsPlay: Story['play'] = async () => {
  await toastWith('Message envoye')
  await waitFor(() => {
    expect(isReachable(document.querySelector('.pr-fab__button')!)).toBe(true)
    expect(isReachable(document.querySelector('.pr-quick-exit__button')!)).toBe(true)
  })
}

// The floating button (wide screen) and « Quitter vite » (phone) stay within reach.
// noinspection JSUnusedGlobalSymbols
export const ClearOfButtons: Story = { render: withButtons, play: withButtonsPlay }
// noinspection JSUnusedGlobalSymbols
export const ClearOfButtonsOnPhone: Story = { ...phone, render: withButtons, play: withButtonsPlay }

// `position="top-right"`: for a page whose bottom right corner is in use, such as the send button of a
// chat. Under the navbar, or at the distance given by `--pr-toast-offset-top`.
// noinspection JSUnusedGlobalSymbols
export const TopRight: Story = {
  render: () => ({
    components: { PrButton, PrToast, PrToastProvider },
    template: `
      <div>
        <PrToastProvider position="top-right">
          <PrToast default-open title="Un visiteur attend une reponse" action-label="Voir" :duration="60000" />
        </PrToastProvider>
        <div style="position: fixed; right: 1rem; bottom: 1rem;"><PrButton>Envoyer</PrButton></div>
      </div>
    `,
  }),
  play: async ({ canvasElement }) => {
    const toast = await toastWith('Un visiteur attend')
    // It comes down from the top edge, not up from over the toast below it.
    await expect(getComputedStyle(toast).getPropertyValue('--pr-toast-enter-y')).toBe('-100%')
    const navbar = 3.75 * Number.parseFloat(getComputedStyle(document.documentElement).fontSize)
    await waitFor(() => expect(toast.getBoundingClientRect().top).toBeCloseTo(navbar + 16, 0))
    await expect(isReachable(within(canvasElement).getByRole('button', { name: 'Envoyer' }))).toBe(true)
  },
}
