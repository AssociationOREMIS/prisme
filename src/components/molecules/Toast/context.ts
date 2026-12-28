import type { InjectionKey, Ref } from 'vue'

export const prToastProviderKey = Symbol('pr-toast-provider') as InjectionKey<boolean>

/** `duration` of the provider, for the toasts that have none of their own. */
export const prToastDurationKey = Symbol('pr-toast-duration') as InjectionKey<Ref<number>>
