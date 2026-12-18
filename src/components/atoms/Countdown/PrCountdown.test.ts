// @vitest-environment jsdom
import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import Prisme from '../../../plugin'
import { prMessagesEn } from '../../../i18n/en'
import { PrCountdown } from '.'

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date('2026-12-18T10:00:00Z'))
})

afterEach(() => {
  vi.useRealTimers()
  document.body.innerHTML = ''
})

const time = (wrapper: ReturnType<typeof mount>) => wrapper.find('[role="timer"] [aria-hidden="true"]').text()
const spoken = (wrapper: ReturnType<typeof mount>) => wrapper.find('[role="timer"] .pr\\:sr-only').text()
const live = (wrapper: ReturnType<typeof mount>) => wrapper.find('[role="status"]').text()

describe('PrCountdown', () => {
  it('shows mm:ss, h:mm:ss beyond an hour, and says it in words', () => {
    const short = mount(PrCountdown, { props: { remainingSeconds: 125 } })
    expect(time(short)).toBe('02:05')
    expect(spoken(short)).toBe('2 minutes 5 secondes')
    expect(short.find('.pr-countdown__label').text()).toBe('Temps restant')

    const long = mount(PrCountdown, { props: { remainingSeconds: 3600 + 5 * 60 + 3, label: 'Étude de cas' } })
    expect(time(long)).toBe('1:05:03')
    expect(spoken(long)).toBe('1 heure 5 minutes 3 secondes')
    // The timer is named by its visible label and is not a live region.
    const timer = long.find('[role="timer"]')
    expect(long.find(`#${timer.attributes('aria-labelledby')}`).text()).toBe('Étude de cas')
    expect(timer.attributes('aria-live')).toBeUndefined()
  })

  it('counts from the clock, not from the ticks: a throttled tab still ends on time', async () => {
    const wrapper = mount(PrCountdown, { props: { remainingSeconds: 300 } })

    // The next tick, due in a second, was held back (background tab) for two minutes.
    vi.setSystemTime(Date.now() + 119_000)
    await vi.advanceTimersByTimeAsync(1000)

    expect(time(wrapper)).toBe('03:00')
  })

  it('wakes up when the tab is shown again', async () => {
    const wrapper = mount(PrCountdown, { props: { remainingSeconds: 300 } })

    vi.setSystemTime(Date.now() + 60_000)
    document.dispatchEvent(new Event('visibilitychange'))
    await wrapper.vm.$nextTick()

    expect(time(wrapper)).toBe('04:00')
  })

  it('emits tick each second with the seconds left', async () => {
    const wrapper = mount(PrCountdown, { props: { remainingSeconds: 10 } })

    await vi.advanceTimersByTimeAsync(3000)

    expect(wrapper.emitted('tick')).toEqual([[9], [8], [7]])
  })

  it('reads the reminders calmly, once each, and skips those already past', async () => {
    const wrapper = mount(PrCountdown, { props: { remainingSeconds: 6 * 60, reminders: [600, 300, 60] } })

    await vi.advanceTimersByTimeAsync(60_000 + 200)
    expect(live(wrapper)).toBe('Il reste 5 minutes.')

    await vi.advanceTimersByTimeAsync(10_000)
    expect(live(wrapper)).toBe('Il reste 5 minutes.')

    await vi.advanceTimersByTimeAsync(4 * 60_000 - 10_000)
    expect(live(wrapper)).toBe('Il reste 1 minute.')
  })

  it('reads only the last reminder passed during a long sleep', async () => {
    const wrapper = mount(PrCountdown, { props: { remainingSeconds: 11 * 60 } })

    vi.setSystemTime(Date.now() + 9 * 60_000)
    await vi.advanceTimersToNextTimerAsync()
    await vi.advanceTimersByTimeAsync(200)

    expect(live(wrapper)).toBe('Il reste 5 minutes.')
  })

  it('shows warning and danger in words and with another icon, not by colour alone', async () => {
    const wrapper = mount(PrCountdown, { props: { remainingSeconds: 601, warningAt: 600, dangerAt: 60 } })
    const root = wrapper.find('.pr-countdown')
    expect(root.attributes('data-tone')).toBe('normal')
    expect(wrapper.find('.pr-countdown__state').exists()).toBe(false)
    const normalIcon = wrapper.find('.pr-countdown__icon').html()

    await vi.advanceTimersByTimeAsync(1000)
    expect(root.attributes('data-tone')).toBe('warning')
    expect(wrapper.find('.pr-countdown__state').text()).toBe('Moins de 10 minutes')
    expect(wrapper.find('.pr-countdown__icon').html()).not.toBe(normalIcon)

    await wrapper.setProps({ remainingSeconds: 60 })
    expect(root.attributes('data-tone')).toBe('danger')
    expect(wrapper.find('.pr-countdown__state').text()).toBe('Moins de 1 minute')
    expect(wrapper.find('.pr-countdown__icon').classes()).toContain('pr:motion-reduce:animate-none')
  })

  it('expires once, submits the form, and says so', async () => {
    document.body.innerHTML = '<form id="exam"></form>'
    const form = document.getElementById('exam') as HTMLFormElement
    const requestSubmit = vi.fn()
    form.requestSubmit = requestSubmit

    const wrapper = mount(PrCountdown, { props: { remainingSeconds: 2, form: 'exam' } })
    await vi.advanceTimersByTimeAsync(2000)
    await vi.advanceTimersByTimeAsync(10_000)
    await wrapper.setProps({ remainingSeconds: 0 })
    await vi.advanceTimersByTimeAsync(200)

    expect(wrapper.emitted('expire')).toHaveLength(1)
    expect(requestSubmit).toHaveBeenCalledTimes(1)
    expect(time(wrapper)).toBe('00:00')
    expect(wrapper.find('.pr-countdown').attributes('data-tone')).toBe('expired')
    expect(wrapper.find('.pr-countdown__state').text()).toBe('Temps écoulé')
    expect(live(wrapper)).toBe('Le temps est écoulé : vos réponses sont envoyées.')
  })

  it('submits the form at the end even with an empty required field', async () => {
    document.body.innerHTML = '<form id="exam"><input name="answer" required></form>'
    const form = document.getElementById('exam') as HTMLFormElement
    form.requestSubmit = vi.fn()

    mount(PrCountdown, { props: { remainingSeconds: 1, form: 'exam' } })
    await vi.advanceTimersByTimeAsync(1000)

    expect(form.noValidate).toBe(true)
    expect(form.requestSubmit).toHaveBeenCalledTimes(1)
  })

  it('runs again, and can expire again, when time is added after the end', async () => {
    const wrapper = mount(PrCountdown, { props: { remainingSeconds: 1 } })
    await vi.advanceTimersByTimeAsync(1000)
    expect(wrapper.emitted('expire')).toHaveLength(1)

    await wrapper.setProps({ remainingSeconds: 120 })
    expect(time(wrapper)).toBe('02:00')
    expect(wrapper.find('.pr-countdown').attributes('data-tone')).not.toBe('expired')
    await vi.advanceTimersByTimeAsync(120_000)
    expect(wrapper.emitted('expire')).toHaveLength(2)
  })

  it('expires at once when the time is already over', async () => {
    const wrapper = mount(PrCountdown, { props: { remainingSeconds: 0 } })

    expect(wrapper.emitted('expire')).toHaveLength(1)
  })

  it('stops while paused and starts again from where it was', async () => {
    const wrapper = mount(PrCountdown, { props: { remainingSeconds: 100 } })

    await vi.advanceTimersByTimeAsync(10_000)
    expect(time(wrapper)).toBe('01:30')

    await wrapper.setProps({ paused: true })
    expect(wrapper.find('.pr-countdown__state').text()).toBe('En pause')
    await vi.advanceTimersByTimeAsync(60_000)
    expect(time(wrapper)).toBe('01:30')

    await wrapper.setProps({ paused: false })
    await vi.advanceTimersByTimeAsync(10_000)
    expect(time(wrapper)).toBe('01:20')
  })

  it('takes a new time from the server', async () => {
    const wrapper = mount(PrCountdown, { props: { remainingSeconds: 100 } })

    await wrapper.setProps({ remainingSeconds: 400 })
    expect(time(wrapper)).toBe('06:40')
    await vi.advanceTimersByTimeAsync(1000)
    expect(time(wrapper)).toBe('06:39')
  })

  it('clears its timer when removed', async () => {
    const wrapper = mount(PrCountdown, { props: { remainingSeconds: 3 } })

    wrapper.unmount()
    await vi.advanceTimersByTimeAsync(5000)

    expect(wrapper.emitted('expire')).toBeUndefined()
  })

  it('writes the texts of the app', () => {
    const wrapper = mount(PrCountdown, {
      props: { remainingSeconds: 61 },
      global: { plugins: [[Prisme, { messages: prMessagesEn }]] },
    })

    expect(wrapper.find('.pr-countdown__label').text()).toBe('Time left')
    expect(spoken(wrapper)).toBe('1 minute 1 second')
  })
})
