import { h, type Component, type FunctionalComponent } from 'vue'

export interface PrOptionSection<T> {
  key: string
  /** Name of the group; without it, options outside any group. */
  group?: string
  options: T[]
}

/**
 * The options as listed: those of a `group` together, where its first one is; those without one stay in
 * their place, outside any group.
 */
export function groupOptions<T extends { group?: string }>(options: T[]): PrOptionSection<T>[] {
  const sections: PrOptionSection<T>[] = []
  const groups = new Map<string, PrOptionSection<T>>()
  for (const option of options) {
    const group = option.group || undefined
    let section = group ? groups.get(group) : sections.at(-1)
    if (!section || section.group !== group) {
      section = { key: group ? `group-${group}` : `options-${sections.length}`, group, options: [] }
      sections.push(section)
      if (group) groups.set(group, section)
    }
    section.options.push(option)
  }
  return sections
}

const labelClass = 'pr:px-[var(--pr-space-3)] pr:pt-[var(--pr-space-3)] pr:pb-[var(--pr-space-1)] pr:text-[length:var(--pr-font-size-xs)] pr:font-semibold pr:leading-[var(--pr-line-height-tight)] pr:text-[color:var(--pr-color-text-muted)] pr:wrap-anywhere'
  // The first option of the group scrolls into view with this name above it: no key reaches the name itself.
  + ' pr:[&+[role=option]]:scroll-mt-[2.5rem]'

/**
 * A press on the name does nothing: it took the focus from the search field. Listened to on the name itself,
 * or a touch browser gives the tap to the nearest thing that answers one, the option below.
 */
const ignorePress = (event: MouseEvent) => event.preventDefault()

/** A section of the list, with reka-ui's group and label of that list; its options alone without a name. */
export function optionSection(Group: Component, Label: Component, name: string): FunctionalComponent<{ group?: string }> {
  const Section: FunctionalComponent<{ group?: string }> = (props, { slots }) => (props.group
    ? h(Group, { class: `${name}__group` }, () => [h(Label, { class: [`${name}__group-label`, labelClass], onMousedown: ignorePress }, () => props.group), slots.default?.()])
    : slots.default?.())
  Section.props = ['group']
  return Section
}
