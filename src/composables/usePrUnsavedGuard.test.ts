// @vitest-environment jsdom
import { effectScope, ref, type EffectScope } from 'vue'
import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from 'vitest'
import { usePrUnsavedGuard, type PrUnsavedGuardOptions } from './usePrUnsavedGuard'

let scope: EffectScope
let confirm: MockInstance<typeof window.confirm>

const guard = (isDirty: boolean, options?: PrUnsavedGuardOptions) => scope.run(() => usePrUnsavedGuard(ref(isDirty), options))!

/** True when the page may change. */
const navigate = () => document.dispatchEvent(new CustomEvent('prisme:before-navigate', { cancelable: true, detail: { url: '/b', type: 'link' } }))
/** True when the browser asks nothing. */
const unload = () => window.dispatchEvent(new Event('beforeunload', { cancelable: true }))

beforeEach(() => {
  scope = effectScope()
  confirm = vi.spyOn(window, 'confirm').mockReturnValue(false)
})

afterEach(() => {
  scope.stop()
  document.body.innerHTML = ''
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('usePrUnsavedGuard', () => {
  it('asks before a page change without reload and before the tab closes', () => {
    guard(true)

    expect(navigate()).toBe(false)
    expect(confirm).toHaveBeenCalledWith('Vos modifications ne sont pas enregistrées. Quitter cette page quand même ?')
    expect(unload()).toBe(false)
  })

  it('asks nothing without changes, nor once its component is gone', () => {
    guard(false)
    expect(navigate()).toBe(true)
    expect(unload()).toBe(true)

    guard(true)
    scope.stop()
    expect(navigate()).toBe(true)
    expect(unload()).toBe(true)
    expect(confirm).not.toHaveBeenCalled()
  })

  it('does not ask twice when the page agreed to is then loaded by the browser', () => {
    confirm.mockReturnValue(true)
    guard(true)

    expect(navigate()).toBe(true)
    expect(unload()).toBe(true)

    document.dispatchEvent(new Event('input'))
    expect(unload()).toBe(false)
  })

  it('asks one question for two guards on a page', () => {
    confirm.mockReturnValue(true)
    guard(true)
    guard(true)

    expect(navigate()).toBe(true)
    expect(confirm).toHaveBeenCalledOnce()
    expect(unload()).toBe(true)
  })

  it('leaves alone a change another listener already refused', () => {
    const refuse = (event: Event) => event.preventDefault()
    document.addEventListener('prisme:before-navigate', refuse)
    guard(true)

    navigate()
    document.removeEventListener('prisme:before-navigate', refuse)
    expect(confirm).not.toHaveBeenCalled()
  })

  it('lets the saved form go, and is back when the submission fails', () => {
    const { allowLeaving } = guard(true)

    allowLeaving()
    expect(unload()).toBe(true)

    document.dispatchEvent(new CustomEvent('prisme:submit-failed'))
    expect(unload()).toBe(false)
  })

  it('asks nothing while the form is being saved, even if the page is touched, until something is typed', () => {
    const { allowLeaving } = guard(true)

    allowLeaving()
    document.dispatchEvent(new Event('pointerdown'))
    document.dispatchEvent(new Event('keydown'))
    expect(unload()).toBe(true)

    document.dispatchEvent(new Event('input'))
    expect(unload()).toBe(false)
  })

  it('asks again after a page change agreed to that did not happen', () => {
    confirm.mockReturnValue(true)
    guard(true)

    navigate()
    document.dispatchEvent(new Event('pointerdown'))
    expect(unload()).toBe(false)
  })

  it('does not ask for a link that opens another app', () => {
    vi.useFakeTimers()
    document.body.innerHTML = '<a href="tel:3018">3018</a>'
    guard(true)

    document.querySelector('a')!.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }))
    expect(unload()).toBe(true)
    vi.advanceTimersByTime(1000)
    expect(unload()).toBe(false)
  })
})
