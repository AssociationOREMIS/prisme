import { injectTooltipRootContext } from 'reka-ui'
import { defineComponent, onMounted, onUpdated, type PropType } from 'vue'

/**
 * The link between an icon-only PrButton and its tooltip, mounted at the first hover or focus only: a
 * tooltip makes a dozen components, and a table has dozens of these buttons. Stands for the button in
 * PrTooltip and draws nothing: the button stays the same element, so it keeps the focus.
 */
export const ButtonTooltipTrigger = defineComponent({
  name: 'ButtonTooltipTrigger',
  inheritAttrs: false,
  props: {
    element: { type: Object as PropType<HTMLElement>, required: true },
    /** The hover or focus that mounted the tooltip, which it came too late to hear. */
    event: { type: Object as PropType<Event>, required: true },
  },
  emits: {
    /** What the tooltip puts on its trigger: listeners, `aria-describedby`, `data-state`. */
    bind: (attrs: Record<string, unknown>) => Boolean(attrs),
  },
  setup(props, { attrs, emit }) {
    const root = injectTooltipRootContext()
    const bind = () => emit('bind', { ...attrs })
    onUpdated(bind)
    onMounted(() => {
      bind()
      // Closes the bubble when the pointer leaves the button, or when the page scrolls.
      root.onTriggerChange(props.element)
      const { element, event } = props
      if (event.type !== 'focus') (attrs.onPointermove as ((event: Event) => void) | undefined)?.(event)
      // The focus may have gone on already (a script moving it): nothing would close the bubble.
      else if (element.matches(':focus')) (attrs.onFocus as ((event: Event) => void) | undefined)?.(event)
    })

    return () => null
  },
})
