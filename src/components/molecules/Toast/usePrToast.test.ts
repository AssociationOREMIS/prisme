// @vitest-environment jsdom
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { defineComponent, ref } from 'vue'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { PrToastProvider, usePrToast } from '.'
import { toastQueue } from './queue'

const mounted: VueWrapper[] = []

afterEach(() => {
  mounted.splice(0).forEach(wrapper => wrapper.unmount())
  toastQueue.value = []
  document.body.innerHTML = ''
  vi.useRealTimers()
})

const toastTitles = () => [...document.querySelectorAll('.pr-toast')].map(toast => toast.textContent ?? '')

describe('usePrToast', () => {
  it('shows a toast in the page provider, from code', async () => {
    mounted.push(mount(PrToastProvider, { attachTo: document.body }))
    usePrToast().toast({ title: 'Bénévole ajouté', variant: 'success' })
    await flushPromises()

    expect(toastTitles().some(text => text.includes('Bénévole ajouté'))).toBe(true)
  })

  it('keeps four toasts on screen at most, the oldest leave first', async () => {
    vi.useFakeTimers()
    const { toast } = usePrToast()
    for (let index = 1; index <= 5; index++) toast({ title: `Message ${index}` })

    expect(toastQueue.value.filter(item => item.open).map(item => item.title)).toEqual(['Message 2', 'Message 3', 'Message 4', 'Message 5'])
    vi.advanceTimersByTime(250)
    expect(toastQueue.value).toHaveLength(4)
  })

  it('shows the queue in one provider only', async () => {
    const Page = defineComponent({
      components: { PrToastProvider },
      template: '<PrToastProvider /><PrToastProvider />',
    })
    mounted.push(mount(Page, { attachTo: document.body }))
    usePrToast().toast({ title: 'Une seule fois' })
    await flushPromises()

    expect(toastTitles().filter(text => text.includes('Une seule fois'))).toHaveLength(1)
  })

  it('hands the queue over to the next provider when the first one goes', async () => {
    const first = ref(true)
    const Page = defineComponent({
      components: { PrToastProvider },
      setup: () => ({ first }),
      template: '<PrToastProvider v-if="first" /><PrToastProvider />',
    })
    mounted.push(mount(Page, { attachTo: document.body }))
    first.value = false
    await flushPromises()
    usePrToast().toast({ title: 'Toujours là' })
    await flushPromises()

    expect(toastTitles().filter(text => text.includes('Toujours là'))).toHaveLength(1)
  })

  it('closes after the duration of the provider, except an error or a toast with its own', async () => {
    mounted.push(mount(PrToastProvider, { props: { duration: 10_000 }, attachTo: document.body }))
    const { toast } = usePrToast()
    toast({ title: 'Durée du provider' })
    toast({ title: 'Sa propre durée', duration: 2000 })
    toast({ title: 'Erreur', variant: 'danger' })
    await flushPromises()

    const bar = (title: string) => [...document.querySelectorAll('.pr-toast')]
      .find(element => element.textContent?.includes(title))!.querySelector<HTMLElement>('.pr-toast__progress')
    expect(bar('Durée du provider')?.style.animationDuration).toBe('10000ms')
    expect(bar('Sa propre durée')?.style.animationDuration).toBe('2000ms')
    expect(bar('Erreur')).toBeNull()
  })

  it('has a 44 px close target on a touch screen', async () => {
    mounted.push(mount(PrToastProvider, { attachTo: document.body }))
    usePrToast().toast({ title: 'Bénévole ajouté' })
    await flushPromises()

    expect(document.querySelector('.pr-toast__close')!.classList).toContain('pr:pointer-coarse:after:-inset-1.5')
  })
})
