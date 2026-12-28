import { computed, getCurrentScope, onScopeDispose, readonly, ref, watch, type ComputedRef, type Ref } from 'vue'

/**
 * Where the saving stands. `idle`: nothing sent yet. `saving`: a save is on its way. `saved`: the
 * server has the last value. `offline`: no network, the value waits in this browser and is sent
 * when the network is back. `error`: the save failed, a new try is planned.
 */
export type PrAutosaveStatus = 'idle' | 'saving' | 'saved' | 'offline' | 'error'

export interface PrAutosaveOptions<T> {
  /** Sends the value to the server. A rejected promise is a failure: the save is tried again later. */
  save: (value: T) => Promise<unknown>
  /**
   * Key of the copy kept in localStorage, unique to what is edited (`case-study:42:answers`). The copy
   * survives a reload, a closed tab or a lost connection. Without a key, nothing is kept in the browser.
   */
  storageKey?: string
  /** Pause in typing (ms) before a save. Default 1000. */
  debounce?: number
  /**
   * When the value given by the server was last saved (timestamp in ms, `Date` or ISO string). The copy
   * of this browser replaces it on start only if it is more recent. Without it, the copy replaces the
   * value only if it never reached the server.
   */
  serverSavedAt?: number | string | Date | null
  /** First delay (ms) before trying a failed save again, doubled at each new failure. Default 2000. */
  retryDelay?: number
  /** Longest delay (ms) between two tries. Default 60000. */
  maxRetryDelay?: number
  /**
   * Sends a change still waiting when the component goes away (another screen of the app), instead of
   * dropping it. One try, without a retry. After a call to `stop()`, even once the component is gone,
   * nothing more is sent: it means the value must no longer be saved. Closing the tab does not count, only `storageKey` covers it. Default false.
   */
  flushOnStop?: boolean
}

export interface PrAutosaveReturn {
  status: Readonly<Ref<PrAutosaveStatus>>
  /** When the server last confirmed a save (`serverSavedAt` until then). */
  lastSavedAt: Readonly<Ref<Date | null>>
  /** The error of the last failed save, `null` once a save succeeds. */
  error: Readonly<Ref<unknown>>
  /** The copy of this browser replaced the server value on start. */
  restored: Readonly<Ref<boolean>>
  /** Changes the server does not have yet (to warn before leaving the page, for instance). */
  pending: ComputedRef<boolean>
  /** Sends the value now, without waiting for the pause. Resolves `true` when the server has it. */
  flush: () => Promise<boolean>
  /** Removes the copy kept in this browser (after the value was handed in, for instance). */
  clear: () => void
  /** Stops watching the value and removes timers and listeners, without sending what is left. Called on its own with the component (see `flushOnStop`). */
  stop: () => void
}

/** What is kept in localStorage: the value, when it was changed, and whether the server has it. */
interface StoredCopy<T> {
  value: T
  updatedAt: number
  synced: boolean
}

function toTime(value: PrAutosaveOptions<unknown>['serverSavedAt']): number | null {
  if (value === null || value === undefined) return null
  const time = value instanceof Date ? value.getTime() : typeof value === 'number' ? value : Date.parse(value)

  return Number.isFinite(time) ? time : null
}

function readCopy<T>(key: string | undefined): StoredCopy<T> | null {
  if (!key || typeof window === 'undefined') return null

  try {
    const raw = window.localStorage.getItem(key)
    const parsed: unknown = raw ? JSON.parse(raw) : null
    if (!parsed || typeof parsed !== 'object' || !('value' in parsed) || typeof (parsed as StoredCopy<T>).updatedAt !== 'number') {
      return null
    }

    return parsed as StoredCopy<T>
  } catch {
    // Storage blocked (private browsing, site data refused) or a broken entry: nothing to restore.
    return null
  }
}

function writeCopy<T>(key: string | undefined, copy: StoredCopy<T>): void {
  if (!key || typeof window === 'undefined') return

  try {
    window.localStorage.setItem(key, JSON.stringify(copy))
  } catch {
    // Storage full or blocked: the value is still in the page and is sent to the server.
  }
}

function removeCopy(key: string | undefined): void {
  if (!key || typeof window === 'undefined') return

  try {
    window.localStorage.removeItem(key)
  } catch {
    // Nothing to remove.
  }
}

function isOffline(): boolean {
  return typeof navigator !== 'undefined' && navigator.onLine === false
}

/**
 * Saves `source` on its own, after a pause in typing, with `save(value)`. A copy is kept in this
 * browser (`storageKey`) as soon as the value changes, so a reload, a closed tab or a lost connection
 * loses nothing: it is restored on start when it is more recent than the server's. A failed save is
 * tried again, later and later; without network, the save waits for the `online` event.
 *
 * `source` must hold JSON (strings, numbers, arrays, plain objects): that is what the copy keeps.
 */
export function usePrAutosave<T>(source: Ref<T>, options: PrAutosaveOptions<T>): PrAutosaveReturn {
  const debounce = options.debounce ?? 1000
  const retryDelay = options.retryDelay ?? 2000
  const maxRetryDelay = options.maxRetryDelay ?? 60_000
  const serverTime = toTime(options.serverSavedAt)

  const status = ref<PrAutosaveStatus>('idle')
  const lastSavedAt = ref<Date | null>(serverTime === null ? null : new Date(serverTime))
  const error = ref<unknown>(null)
  const restored = ref(false)

  // Each change bumps `version`; `savedVersion` is the last one the server confirmed.
  const version = ref(0)
  const savedVersion = ref(0)
  const pending = computed(() => version.value !== savedVersion.value)

  let debounceTimer: ReturnType<typeof setTimeout> | undefined
  let retryTimer: ReturnType<typeof setTimeout> | undefined
  let inFlight: Promise<boolean> | null = null
  let failures = 0
  let stopped = false
  // `stop()` was called by the app, not only by the component going away: nothing may be sent anymore.
  let cancelled = false
  // Version of the last value given to `save`, whether it reached the server or not.
  let sentVersion = 0
  // Date of the last copy written or restored here, to recognise it once stopped.
  let copiedAt: number | null = null

  function clearTimers(): void {
    clearTimeout(debounceTimer)
    clearTimeout(retryTimer)
    debounceTimer = undefined
    retryTimer = undefined
  }

  function keepCopy(synced: boolean): void {
    copiedAt = Date.now()
    writeCopy<T>(options.storageKey, { value: source.value, updatedAt: copiedAt, synced })
  }

  /** The server has the last value: the copy no longer has to be sent. */
  function markCopySynced(): void {
    if (!stopped) {
      keepCopy(true)

      return
    }

    // The screen may have been opened again meanwhile, with newer changes under the same key.
    const kept = readCopy<T>(options.storageKey)
    if (kept && kept.updatedAt === copiedAt) writeCopy<T>(options.storageKey, { ...kept, synced: true })
  }

  function schedule(delay = debounce): void {
    if (stopped) return
    clearTimeout(debounceTimer)
    debounceTimer = setTimeout(() => void send(), delay)
  }

  function onFailure(reason: unknown): void {
    error.value = reason

    if (isOffline()) {
      // The `online` listener sends it again: no timer meanwhile.
      status.value = 'offline'

      return
    }

    status.value = 'error'
    if (stopped) return

    failures += 1
    clearTimeout(retryTimer)
    retryTimer = setTimeout(() => void send(), Math.min(retryDelay * 2 ** (failures - 1), maxRetryDelay))
  }

  async function attempt(value = source.value): Promise<boolean> {
    const sending = version.value
    sentVersion = sending
    status.value = 'saving'

    try {
      await options.save(value)
    } catch (reason) {
      onFailure(reason)

      return false
    }

    savedVersion.value = Math.max(savedVersion.value, sending)
    failures = 0
    error.value = null
    lastSavedAt.value = new Date()
    status.value = 'saved'
    if (!pending.value) markCopySynced()

    return true
  }

  async function send(): Promise<boolean> {
    if (stopped) return !pending.value
    clearTimers()

    // One save at a time: a change made during a save is sent once it is over.
    if (inFlight) {
      await inFlight

      return send()
    }

    if (!pending.value) return true

    if (isOffline()) {
      status.value = 'offline'

      return false
    }

    inFlight = attempt()
    const ok = await inFlight
    inFlight = null

    if (ok && pending.value) schedule()

    return ok && !pending.value
  }

  // A copy more recent than the server's value (or never sent, without `serverSavedAt`) wins.
  const copy = readCopy<T>(options.storageKey)
  // Only a copy the server never got: a synced one is dated by this device's clock at the
  // confirmation, later than the server's own time, and would be restored on every reload (or,
  // with a clock ahead, override newer work saved from another device).
  if (copy && !copy.synced && (serverTime === null || copy.updatedAt > serverTime)) {
    source.value = copy.value
    copiedAt = copy.updatedAt
    restored.value = true
    if (!copy.synced) {
      version.value += 1
      schedule()
    }
  }

  // Synchronous: the copy is written before a reload that would follow the keystroke.
  const stopWatch = watch(source, () => {
    version.value += 1
    keepCopy(false)
    schedule()
  }, { deep: true, flush: 'sync' })

  function onOnline(): void {
    if (pending.value) void send()
  }

  function onOffline(): void {
    if (pending.value && !inFlight) status.value = 'offline'
  }

  if (typeof window !== 'undefined') {
    window.addEventListener('online', onOnline)
    window.addEventListener('offline', onOffline)
  }

  function tearDown(): void {
    if (stopped) return
    stopped = true
    stopWatch()
    clearTimers()
    if (typeof window !== 'undefined') {
      window.removeEventListener('online', onOnline)
      window.removeEventListener('offline', onOffline)
    }
  }

  function stop(): void {
    cancelled = true
    tearDown()
  }

  async function sendLast(): Promise<void> {
    if (inFlight) {
      // `source` may hold something else once this save is over: what is sent is its value now.
      const { value } = JSON.parse(JSON.stringify({ value: source.value })) as { value: T }
      await inFlight
      // Meanwhile the app may have called `stop()` (a refused save) or the network dropped. A value
      // that was already sent and failed is not tried again.
      if (!cancelled && !isOffline() && version.value !== sentVersion) await attempt(value)

      return
    }

    await attempt()
  }

  function onDispose(): void {
    // Before `tearDown()`, so the save starts from a live state; not after a `stop()` of the app.
    if (options.flushOnStop && !stopped && pending.value && !isOffline()) void sendLast()
    tearDown()
  }

  if (getCurrentScope()) onScopeDispose(onDispose)

  return {
    status: readonly(status),
    lastSavedAt: readonly(lastSavedAt),
    error: readonly(error),
    restored: readonly(restored),
    pending,
    flush: send,
    clear: () => removeCopy(options.storageKey),
    stop,
  }
}
