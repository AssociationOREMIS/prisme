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
  /** Stops watching the value and removes timers and listeners. Called on its own with the component. */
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

  function clearTimers(): void {
    clearTimeout(debounceTimer)
    clearTimeout(retryTimer)
    debounceTimer = undefined
    retryTimer = undefined
  }

  function keepCopy(synced: boolean, updatedAt = Date.now()): void {
    writeCopy<T>(options.storageKey, { value: source.value, updatedAt, synced })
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
    failures += 1
    clearTimeout(retryTimer)
    retryTimer = setTimeout(() => void send(), Math.min(retryDelay * 2 ** (failures - 1), maxRetryDelay))
  }

  async function attempt(): Promise<boolean> {
    const sending = version.value
    status.value = 'saving'

    try {
      await options.save(source.value)
    } catch (reason) {
      onFailure(reason)

      return false
    }

    savedVersion.value = Math.max(savedVersion.value, sending)
    failures = 0
    error.value = null
    lastSavedAt.value = new Date()
    status.value = 'saved'
    if (!pending.value) keepCopy(true)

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

  function stop(): void {
    if (stopped) return
    stopped = true
    stopWatch()
    clearTimers()
    if (typeof window !== 'undefined') {
      window.removeEventListener('online', onOnline)
      window.removeEventListener('offline', onOffline)
    }
  }

  if (getCurrentScope()) onScopeDispose(stop)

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
