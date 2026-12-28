import type { App, InjectionKey } from 'vue'
import type { PrMessages } from './messages'

/**
 * Texts to replace: a whole pack (`prMessagesEn`) or only a few, section by section
 * (`{ dataTable: { empty: 'Aucun bénévole' } }`). What is left out stays French.
 */
export type PrMessagesOverride = {
  [K in keyof PrMessages]?: PrMessages[K] extends object ? Partial<PrMessages[K]> : PrMessages[K]
}

/**
 * Only the replaced texts: `usePrMessages()` lays them over the French ones. This file never
 * imports those, so mountPrismeIsolated() does not bring every text of Prisme into a small embedded
 * script whose component shows none (the OREMIS chat bubble).
 */
export const prMessagesKey = Symbol('pr-messages') as InjectionKey<PrMessagesOverride>

/** Gives every Prisme component of `app` these texts. */
export function providePrMessages(app: App, override: PrMessagesOverride = {}): void {
  app.provide(prMessagesKey, override)
}
