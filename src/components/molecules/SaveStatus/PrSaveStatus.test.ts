// @vitest-environment jsdom
import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import Prisme from '../../../plugin'
import { prMessagesEn } from '../../../i18n/en'
import { PrSaveStatus } from '.'

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date('2026-12-18T10:00:00Z'))
})

afterEach(() => {
  vi.useRealTimers()
})

const text = (wrapper: ReturnType<typeof mount>) => wrapper.find('.pr-save-status__text').text()
const live = (wrapper: ReturnType<typeof mount>) => wrapper.find('[role="status"]').text()

describe('PrSaveStatus', () => {
  it('says when it was saved, refreshed in steps without being read out', async () => {
    const wrapper = mount(PrSaveStatus, { props: { status: 'saved', savedAt: new Date() } })
    expect(text(wrapper)).toBe('Enregistré à l\'instant')

    await vi.advanceTimersByTimeAsync(5000)
    expect(text(wrapper)).toBe('Enregistré il y a 5 s')
    await vi.advanceTimersByTimeAsync(10_000)
    expect(text(wrapper)).toBe('Enregistré il y a 15 s')
    await vi.advanceTimersByTimeAsync(120_000)
    expect(text(wrapper)).toBe('Enregistré il y a 2 min')
    expect(live(wrapper)).toBe('')
  })

  it('gives the time of the save beyond an hour', () => {
    const wrapper = mount(PrSaveStatus, { props: { status: 'idle', savedAt: Date.now() - 2 * 3600_000 } })

    expect(text(wrapper)).toMatch(/^Enregistré à \d{2}:\d{2}$/)
  })

  it('shows nothing before a first save', () => {
    const wrapper = mount(PrSaveStatus)

    expect(wrapper.find('.pr-save-status__text').exists()).toBe(false)
    // The live region is there from the start, empty, so its later texts are read.
    expect(wrapper.find('[role="status"]').exists()).toBe(true)
  })

  it('pairs each state with an icon and a text', async () => {
    const wrapper = mount(PrSaveStatus, { props: { status: 'saving' } })
    expect(text(wrapper)).toBe('Enregistrement…')
    expect(wrapper.find('.pr-save-status__icon').classes()).toEqual(expect.arrayContaining(['pr:animate-spin', 'pr:motion-reduce:animate-none']))
    expect(wrapper.find('.pr-save-status__icon').attributes('aria-hidden')).toBe('true')

    await wrapper.setProps({ status: 'offline' })
    expect(text(wrapper)).toBe('Hors ligne : enregistré sur cet appareil')

    await wrapper.setProps({ status: 'error' })
    expect(text(wrapper)).toBe('Échec de l\'enregistrement, nouvel essai…')
  })

  it('reads out the changes that matter only: offline, failure, back to normal', async () => {
    const wrapper = mount(PrSaveStatus, { props: { status: 'idle' } })

    await wrapper.setProps({ status: 'saving' })
    await wrapper.setProps({ status: 'saved', savedAt: new Date() })
    await vi.advanceTimersByTimeAsync(200)
    expect(live(wrapper)).toBe('')

    await wrapper.setProps({ status: 'offline' })
    await vi.advanceTimersByTimeAsync(200)
    expect(live(wrapper)).toBe('Hors ligne : enregistré sur cet appareil')

    await wrapper.setProps({ status: 'saving' })
    await wrapper.setProps({ status: 'error' })
    await vi.advanceTimersByTimeAsync(200)
    expect(live(wrapper)).toBe('Échec de l\'enregistrement, nouvel essai…')

    await wrapper.setProps({ status: 'saving' })
    await wrapper.setProps({ status: 'saved' })
    await vi.advanceTimersByTimeAsync(200)
    expect(live(wrapper)).toBe('Vos modifications sont de nouveau enregistrées.')
  })

  it('offers a retry button after a failure when asked', async () => {
    const wrapper = mount(PrSaveStatus, { props: { status: 'error', retryable: true } })

    await wrapper.find('.pr-save-status__retry').trigger('click')
    expect(wrapper.emitted('retry')).toHaveLength(1)

    await wrapper.setProps({ status: 'saved' })
    expect(wrapper.find('.pr-save-status__retry').exists()).toBe(false)

    await wrapper.setProps({ status: 'error', retryable: false })
    expect(wrapper.find('.pr-save-status__retry').exists()).toBe(false)
  })

  it('stops refreshing once removed', async () => {
    const clear = vi.spyOn(globalThis, 'clearInterval')
    const wrapper = mount(PrSaveStatus, { props: { status: 'saved', savedAt: new Date() } })

    wrapper.unmount()

    expect(clear).toHaveBeenCalled()
    expect(vi.getTimerCount()).toBe(0)
  })

  it('writes the texts of the app', () => {
    const wrapper = mount(PrSaveStatus, {
      props: { status: 'error', retryable: true },
      global: { plugins: [[Prisme, { messages: prMessagesEn }]] },
    })

    expect(text(wrapper)).toBe('Saving failed, trying again…')
    expect(wrapper.find('.pr-save-status__retry').text()).toBe('Try again')
  })
})
