import { inject } from 'vue'
import { prMessagesFr, type PrMessages } from './messages'
import { prMessagesKey, type PrMessagesOverride } from './provide'

/** The French texts with `override` laid over them, section by section. */
export function resolvePrMessages(override: PrMessagesOverride = {}): PrMessages {
  const messages = { ...prMessagesFr } as Record<string, unknown>

  for (const [key, value] of Object.entries(override)) {
    if (value === undefined) continue
    const base = messages[key]
    messages[key] = typeof value === 'object' && typeof base === 'object' ? { ...base, ...value } : value
  }

  return messages as unknown as PrMessages
}

/** One merge per app, not one per component. */
const resolved = new WeakMap<PrMessagesOverride, PrMessages>()

/** The texts of the app (French unless it set others), for a component's own labels. */
export function usePrMessages(): PrMessages {
  const override = inject(prMessagesKey, undefined)
  if (!override) return prMessagesFr

  let messages = resolved.get(override)
  if (!messages) {
    messages = resolvePrMessages(override)
    resolved.set(override, messages)
  }
  return messages
}
