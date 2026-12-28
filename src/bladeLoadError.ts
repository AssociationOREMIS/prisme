import { defineComponent, getCurrentInstance, h, onBeforeUnmount, onMounted, ref, shallowRef, type Component } from 'vue'
import { usePrMessages } from './i18n/context'

/** Delays before a component's file is asked for again, then the message is shown. */
export const LOAD_RETRY_DELAYS = [500, 2000]

/** Components that show nothing until they open, unless they draw their own button (`trigger` slot). */
const OVERLAYS = new Set(['PrDialog', 'PrAlertDialog', 'PrSheet', 'PrPopover', 'PrDropdownMenu', 'PrHoverCard', 'PrToast'])

const isOn = (value: unknown): boolean => value === true || value === '' || value === 'true'

/** In one place so the tests can see it: jsdom cannot reload. */
export const pageReloader = { reload: (): void => location.reload() }

const BOX = {
  display: 'inline-flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.5rem', boxSizing: 'border-box', maxWidth: '100%',
  padding: '0.5rem 0.75rem', border: '1px dashed var(--pr-color-danger-border)', borderRadius: 'var(--pr-radius-md)',
  color: 'var(--pr-color-danger)', background: 'var(--pr-color-danger-soft)', fontSize: '0.875rem', lineHeight: '1.4',
} as const

const BUTTON = {
  minHeight: '2.75rem', padding: '0.25rem 0.75rem', border: '1px solid currentColor', borderRadius: 'var(--pr-radius-md)',
  background: 'transparent', color: 'inherit', font: 'inherit', fontWeight: '600', cursor: 'pointer',
} as const

/**
 * Stands in for a component whose file did not load: says so, and tries again on a button or when the
 * network is back. Once loaded, the real component takes its place with the same props and slots, so
 * nothing typed elsewhere on the page is lost.
 */
export function loadErrorFor(name: string, loader: () => Promise<Component>, onFailure: (error: unknown) => void): Component {
  // Shared by every use of the component on the page: one success brings them all back.
  const loaded = shallowRef<Component>()

  return defineComponent({
    name: 'PrLoadError',
    inheritAttrs: false,
    setup(_, { attrs }) {
      const messages = usePrMessages()
      // Vue's async wrapper: it holds the slots written for the component.
      const wrapper = getCurrentInstance()?.parent
      const isTrying = ref(false)
      const hasFailedAgain = ref(false)

      const retry = async (): Promise<void> => {
        if (isTrying.value || loaded.value) return
        isTrying.value = true
        try {
          loaded.value = await loader()
        } catch (error) {
          hasFailedAgain.value = true
          onFailure(error)
        }
        isTrying.value = false
      }

      onMounted(() => window.addEventListener('online', retry))
      onBeforeUnmount(() => window.removeEventListener('online', retry))

      const isInvisible = (): boolean => {
        if (name === 'PrToastProvider') return !wrapper?.slots.default
        return OVERLAYS.has(name) && !wrapper?.slots.trigger && !isOn(attrs.open) && !isOn(attrs.defaultOpen ?? attrs['default-open'])
      }

      return () => {
        if (loaded.value) {
          // Vue gives this component the failure as `error`: a field would take it for its own message.
          const { error, ...given } = attrs
          return h(loaded.value, error instanceof Error ? given : attrs, wrapper?.vnode.children as never)
        }
        if (isInvisible()) return null

        const { element, retry: retryLabel, reload, reloadWarning } = messages.loadFailed
        const label = typeof attrs.label === 'string' && attrs.label ? attrs.label : undefined
        return h('span', { role: 'status', 'data-prisme': 'load-error', style: BOX }, [
          h('span', element(label)),
          h('button', { type: 'button', style: BUTTON, 'aria-disabled': isTrying.value || undefined, onClick: retry }, retryLabel),
          ...(hasFailedAgain.value
            ? [
                h('button', { type: 'button', style: BUTTON, onClick: () => pageReloader.reload() }, reload),
                h('span', reloadWarning),
              ]
            : []),
        ])
      }
    },
  })
}
