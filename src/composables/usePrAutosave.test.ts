// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { effectScope, nextTick, ref } from 'vue'
import { usePrAutosave, type PrAutosaveOptions } from './usePrAutosave'

// An in-memory localStorage (Node 25's global one is unusable), a switchable network, fake timers.
let stored: Record<string, string>
let online: boolean

function stubBrowser(storage: 'memory' | 'blocked' = 'memory') {
  stored = {}
  online = true
  const blocked = () => { throw new DOMException('The operation is insecure.', 'SecurityError') }
  vi.stubGlobal('localStorage', storage === 'blocked'
    ? { getItem: blocked, setItem: blocked, removeItem: blocked }
    : {
        getItem: (key: string) => stored[key] ?? null,
        setItem: (key: string, value: string) => { stored[key] = value },
        removeItem: (key: string) => { delete stored[key] },
      })
  vi.spyOn(navigator, 'onLine', 'get').mockImplementation(() => online)
}

function goOffline() {
  online = false
  window.dispatchEvent(new Event('offline'))
}

function goOnline() {
  online = true
  window.dispatchEvent(new Event('online'))
}

/** Runs the composable in a scope, as a component would, so the test can dispose of it. */
function setup<T>(initial: T, options: Partial<PrAutosaveOptions<T>> = {}) {
  const value = ref(initial) as { value: T }
  const save = options.save ?? vi.fn<(value: T) => Promise<unknown>>().mockResolvedValue(undefined)
  const scope = effectScope()
  const autosave = scope.run(() => usePrAutosave(value as never, { storageKey: 'answers', ...options, save }))!

  return { value, save: save as ReturnType<typeof vi.fn>, autosave, scope }
}

const copy = () => JSON.parse(stored.answers ?? 'null')

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date('2026-12-18T10:00:00Z'))
  stubBrowser()
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('usePrAutosave', () => {
  it('saves once after a pause in typing, and keeps a copy at once', async () => {
    const { value, save, autosave } = setup<string>('')

    value.value = 'B'
    await vi.advanceTimersByTimeAsync(500)
    value.value = 'Bo'
    await vi.advanceTimersByTimeAsync(500)
    value.value = 'Bon'

    // The copy follows each keystroke, before any save.
    expect(copy()).toEqual({ value: 'Bon', updatedAt: Date.now(), synced: false })
    expect(save).not.toHaveBeenCalled()
    expect(autosave.pending.value).toBe(true)

    await vi.advanceTimersByTimeAsync(1000)

    expect(save).toHaveBeenCalledTimes(1)
    expect(save).toHaveBeenCalledWith('Bon')
    expect(autosave.status.value).toBe('saved')
    expect(autosave.lastSavedAt.value).toEqual(new Date())
    expect(autosave.pending.value).toBe(false)
    expect(copy().synced).toBe(true)
  })

  it('follows changes deep inside an object', async () => {
    const { value, save } = setup<{ answers: string[] }>({ answers: [] }, { debounce: 200 })

    value.value.answers.push('a')
    await vi.advanceTimersByTimeAsync(200)

    expect(save).toHaveBeenCalledWith({ answers: ['a'] })
  })

  it('shows the saving while the server answers', async () => {
    let resolve: () => void = () => {}
    const { value, autosave } = setup<string>('', { save: vi.fn(() => new Promise<void>((done) => { resolve = done })) })

    value.value = 'x'
    await vi.advanceTimersByTimeAsync(1000)
    expect(autosave.status.value).toBe('saving')

    resolve()
    await vi.advanceTimersByTimeAsync(0)
    expect(autosave.status.value).toBe('saved')
  })

  it('sends a change made during a save once the save is over', async () => {
    let resolve: () => void = () => {}
    const save = vi.fn(() => new Promise<void>((done) => { resolve = done }))
    const { value, autosave } = setup<string>('', { save })

    value.value = 'a'
    await vi.advanceTimersByTimeAsync(1000)
    value.value = 'ab'
    resolve()
    await vi.advanceTimersByTimeAsync(0)

    expect(autosave.pending.value).toBe(true)
    await vi.advanceTimersByTimeAsync(1000)
    expect(save).toHaveBeenCalledTimes(2)
    expect(save).toHaveBeenLastCalledWith('ab')
    resolve()
    await vi.advanceTimersByTimeAsync(0)
    expect(autosave.pending.value).toBe(false)
  })

  it('tries a failed save again, later and later, then recovers', async () => {
    const save = vi.fn()
      .mockRejectedValueOnce(new Error('500'))
      .mockRejectedValueOnce(new Error('500'))
      .mockResolvedValue(undefined)
    const { value, autosave } = setup<string>('', { save, retryDelay: 1000 })

    value.value = 'x'
    await vi.advanceTimersByTimeAsync(1000)
    expect(save).toHaveBeenCalledTimes(1)
    expect(autosave.status.value).toBe('error')
    expect(autosave.error.value).toEqual(new Error('500'))

    await vi.advanceTimersByTimeAsync(999)
    expect(save).toHaveBeenCalledTimes(1)
    await vi.advanceTimersByTimeAsync(1)
    expect(save).toHaveBeenCalledTimes(2)

    // The second delay is twice as long.
    await vi.advanceTimersByTimeAsync(1999)
    expect(save).toHaveBeenCalledTimes(2)
    await vi.advanceTimersByTimeAsync(1)
    expect(save).toHaveBeenCalledTimes(3)
    expect(autosave.status.value).toBe('saved')
    expect(autosave.error.value).toBeNull()
  })

  it('never waits longer than maxRetryDelay', async () => {
    const save = vi.fn().mockRejectedValue(new Error('500'))
    const { value } = setup<string>('', { save, retryDelay: 1000, maxRetryDelay: 3000 })

    value.value = 'x'
    await vi.advanceTimersByTimeAsync(1000 + 1000 + 2000)
    expect(save).toHaveBeenCalledTimes(3)
    await vi.advanceTimersByTimeAsync(3000)
    expect(save).toHaveBeenCalledTimes(4)
    await vi.advanceTimersByTimeAsync(3000)
    expect(save).toHaveBeenCalledTimes(5)
  })

  it('waits for the network without trying, then sends as soon as it is back', async () => {
    const { value, save, autosave } = setup<string>('')

    goOffline()
    value.value = 'hors ligne'
    await vi.advanceTimersByTimeAsync(60_000)

    expect(save).not.toHaveBeenCalled()
    expect(autosave.status.value).toBe('offline')
    expect(copy().value).toBe('hors ligne')

    goOnline()
    await vi.advanceTimersByTimeAsync(0)
    expect(save).toHaveBeenCalledWith('hors ligne')
    expect(autosave.status.value).toBe('saved')
  })

  it('is offline, not in error, when a save fails because the network dropped', async () => {
    const save = vi.fn().mockImplementationOnce(() => {
      online = false

      return Promise.reject(new TypeError('Failed to fetch'))
    }).mockResolvedValue(undefined)
    const { value, autosave } = setup<string>('', { save })

    value.value = 'x'
    await vi.advanceTimersByTimeAsync(1000)
    expect(autosave.status.value).toBe('offline')

    // No retry timer meanwhile: only the return of the network sends it.
    await vi.advanceTimersByTimeAsync(120_000)
    expect(save).toHaveBeenCalledTimes(1)
    goOnline()
    await vi.advanceTimersByTimeAsync(0)
    expect(save).toHaveBeenCalledTimes(2)
    expect(autosave.status.value).toBe('saved')
  })

  it('flush sends at once, and resolves whether the server has the value', async () => {
    const { value, save, autosave } = setup<string>('')

    expect(await autosave.flush()).toBe(true)
    expect(save).not.toHaveBeenCalled()

    value.value = 'copie rendue'
    const done = autosave.flush()
    await vi.advanceTimersByTimeAsync(0)

    expect(await done).toBe(true)
    expect(save).toHaveBeenCalledTimes(1)
    // The pending debounce was dropped: no second save.
    await vi.advanceTimersByTimeAsync(5000)
    expect(save).toHaveBeenCalledTimes(1)
  })

  it('flush resolves false when the save fails', async () => {
    const { value, autosave } = setup<string>('', { save: vi.fn().mockRejectedValue(new Error('500')) })

    value.value = 'x'
    expect(await autosave.flush()).toBe(false)
    expect(autosave.status.value).toBe('error')
  })

  it('restores the copy of this browser when it is more recent than the server value, and sends it', async () => {
    stored.answers = JSON.stringify({ value: 'copie locale', updatedAt: Date.parse('2026-12-18T09:59:00Z'), synced: false })
    const { value, save, autosave } = setup<string>('valeur serveur', { serverSavedAt: '2026-12-18T09:50:00Z' })

    expect(value.value).toBe('copie locale')
    expect(autosave.restored.value).toBe(true)
    expect(autosave.lastSavedAt.value).toEqual(new Date('2026-12-18T09:50:00Z'))

    await vi.advanceTimersByTimeAsync(1000)
    expect(save).toHaveBeenCalledWith('copie locale')
  })

  it('keeps the server value when it is more recent than the copy', async () => {
    stored.answers = JSON.stringify({ value: 'ancienne copie', updatedAt: Date.parse('2026-12-18T09:00:00Z'), synced: false })
    const { value, save, autosave } = setup<string>('valeur serveur', { serverSavedAt: new Date('2026-12-18T09:50:00Z') })

    expect(value.value).toBe('valeur serveur')
    expect(autosave.restored.value).toBe(false)
    await vi.advanceTimersByTimeAsync(5000)
    expect(save).not.toHaveBeenCalled()
    expect(autosave.status.value).toBe('idle')
  })

  it('without serverSavedAt, restores only a copy that never reached the server', () => {
    stored.answers = JSON.stringify({ value: 'deja envoyee', updatedAt: Date.now(), synced: true })
    expect(setup<string>('serveur').value.value).toBe('serveur')

    stored.answers = JSON.stringify({ value: 'jamais envoyee', updatedAt: Date.now(), synced: false })
    expect(setup<string>('serveur').value.value).toBe('jamais envoyee')
  })

  it('never restores a synced copy, even dated after the server value', () => {
    // The confirmation is dated by this device's clock, a little after the server's own time.
    stored.answers = JSON.stringify({ value: 'deja envoyee', updatedAt: Date.parse('2026-12-18T09:50:02Z'), synced: true })
    const { value, autosave } = setup<string>('valeur serveur', { serverSavedAt: '2026-12-18T09:50:00Z' })

    expect(value.value).toBe('valeur serveur')
    expect(autosave.restored.value).toBe(false)
  })

  it('ignores a broken copy', () => {
    stored.answers = '{not json'
    expect(setup<string>('serveur').value.value).toBe('serveur')

    stored.answers = JSON.stringify({ something: 'else' })
    expect(setup<string>('serveur').value.value).toBe('serveur')
  })

  it('clear removes the copy', async () => {
    const { value, autosave } = setup<string>('')

    value.value = 'x'
    expect(stored.answers).toBeDefined()
    autosave.clear()
    expect(stored.answers).toBeUndefined()
  })

  it('still saves when localStorage is unavailable (private browsing)', async () => {
    stubBrowser('blocked')
    const { value, save, autosave } = setup<string>('serveur', { serverSavedAt: 0 })

    expect(value.value).toBe('serveur')
    value.value = 'x'
    await vi.advanceTimersByTimeAsync(1000)

    expect(save).toHaveBeenCalledWith('x')
    expect(autosave.status.value).toBe('saved')
    expect(() => autosave.clear()).not.toThrow()
  })

  it('keeps nothing in the browser without storageKey', async () => {
    const { value } = setup<string>('', { storageKey: undefined })

    value.value = 'x'
    expect(Object.keys(stored)).toEqual([])
  })

  it('stops watching, timers and listeners with its scope', async () => {
    const removeListener = vi.spyOn(window, 'removeEventListener')
    const { value, save, scope } = setup<string>('')

    value.value = 'x'
    scope.stop()
    await vi.advanceTimersByTimeAsync(5000)
    value.value = 'y'
    await nextTick()
    goOnline()
    await vi.advanceTimersByTimeAsync(5000)

    expect(save).not.toHaveBeenCalled()
    expect(removeListener).toHaveBeenCalledWith('online', expect.any(Function))
    expect(removeListener).toHaveBeenCalledWith('offline', expect.any(Function))
  })

  describe('flushOnStop', () => {
    it('sends the last change at once when the component goes away', async () => {
      const { value, save, scope, autosave } = setup<string>('', { flushOnStop: true })

      value.value = 'derniere phrase'
      await vi.advanceTimersByTimeAsync(50)
      scope.stop()

      expect(save).toHaveBeenCalledExactlyOnceWith('derniere phrase')
      await vi.advanceTimersByTimeAsync(5000)
      expect(save).toHaveBeenCalledTimes(1)
      expect(autosave.pending.value).toBe(false)
      expect(copy()).toMatchObject({ value: 'derniere phrase', synced: true })
    })

    it('sends nothing when the server has everything, or after a stop() of the app', async () => {
      const unchanged = setup<string>('', { flushOnStop: true })
      unchanged.scope.stop()

      const stoppedByApp = setup<string>('', { flushOnStop: true })
      stoppedByApp.value.value = 'copie perimee'
      stoppedByApp.autosave.stop()
      stoppedByApp.scope.stop()
      await vi.advanceTimersByTimeAsync(5000)

      expect(unchanged.save).not.toHaveBeenCalled()
      expect(stoppedByApp.save).not.toHaveBeenCalled()
    })

    it('waits for the save on its way, then sends the value of the moment it left', async () => {
      const resolvers: (() => void)[] = []
      const save = vi.fn(() => new Promise<void>((done) => { resolvers.push(done) }))
      const { value, scope } = setup<string>('', { save, flushOnStop: true })

      value.value = 'a'
      await vi.advanceTimersByTimeAsync(1000)
      value.value = 'ab'
      scope.stop()
      value.value = 'autre ecran'
      expect(save).toHaveBeenCalledTimes(1)

      resolvers[0]!()
      await vi.advanceTimersByTimeAsync(0)
      expect(save).toHaveBeenCalledTimes(2)
      expect(save).toHaveBeenLastCalledWith('ab')
    })

    it('does not send twice when the save on its way already has the last value', async () => {
      let resolve: () => void = () => {}
      const save = vi.fn(() => new Promise<void>((done) => { resolve = done }))
      const { value, scope } = setup<string>('', { save, flushOnStop: true })

      value.value = 'a'
      await vi.advanceTimersByTimeAsync(1000)
      scope.stop()
      resolve()
      await vi.advanceTimersByTimeAsync(5000)

      expect(save).toHaveBeenCalledTimes(1)
    })

    describe('with a save on its way when the component goes away', () => {
      async function leaveDuringSave(lastValue: string) {
        const rejecters: ((reason: Error) => void)[] = []
        const save = vi.fn(() => new Promise<void>((_, fail) => { rejecters.push(fail) }))
        const { value, scope, autosave } = setup<string>('', { save, flushOnStop: true })

        value.value = 'a'
        await vi.advanceTimersByTimeAsync(1000)
        value.value = lastValue
        scope.stop()

        return { save, autosave, reject: () => rejecters[0]!(new Error('failed')) }
      }

      it('still sends a newer change when that save fails', async () => {
        const { save, reject } = await leaveDuringSave('ab')
        reject()
        await vi.advanceTimersByTimeAsync(0)

        expect(save).toHaveBeenCalledTimes(2)
        expect(save).toHaveBeenLastCalledWith('ab')
      })

      it('sends nothing more when the app calls stop() on its reply', async () => {
        const { save, autosave, reject } = await leaveDuringSave('ab')
        autosave.stop()
        reject()
        await vi.advanceTimersByTimeAsync(120_000)

        expect(save).toHaveBeenCalledTimes(1)
      })

      it('sends nothing more when the network dropped meanwhile', async () => {
        const { save, reject } = await leaveDuringSave('ab')
        goOffline()
        reject()
        await vi.advanceTimersByTimeAsync(120_000)

        expect(save).toHaveBeenCalledTimes(1)
        expect(copy()).toMatchObject({ value: 'ab', synced: false })
      })

      it('does not try the same value again when that save fails', async () => {
        const { save, reject } = await leaveDuringSave('a')
        reject()
        await vi.advanceTimersByTimeAsync(120_000)

        expect(save).toHaveBeenCalledTimes(1)
        expect(copy()).toMatchObject({ value: 'a', synced: false })
      })
    })

    it('tries only once, and keeps the copy to send when it fails or offline', async () => {
      const save = vi.fn().mockRejectedValue(new Error('500'))
      const failing = setup<string>('', { save, flushOnStop: true })
      failing.value.value = 'x'
      failing.scope.stop()
      await vi.advanceTimersByTimeAsync(120_000)
      expect(save).toHaveBeenCalledTimes(1)
      expect(copy()).toMatchObject({ value: 'x', synced: false })
      expect(vi.getTimerCount()).toBe(0)

      goOffline()
      const offline = setup<string>('', { flushOnStop: true })
      offline.value.value = 'y'
      offline.scope.stop()
      expect(offline.save).not.toHaveBeenCalled()
      expect(copy()).toMatchObject({ value: 'y', synced: false })
    })

    it('leaves alone the newer copy of the same screen opened again', async () => {
      let resolve: () => void = () => {}
      const first = setup<string>('', { save: vi.fn(() => new Promise<void>((done) => { resolve = done })), flushOnStop: true })
      first.value.value = 'avant'
      first.scope.stop()

      await vi.advanceTimersByTimeAsync(100)
      const second = setup<string>('')
      second.value.value = 'apres'
      resolve()
      await vi.advanceTimersByTimeAsync(0)

      expect(copy()).toMatchObject({ value: 'apres', synced: false })
      second.scope.stop()
    })
  })
})
