/** Whether the attributes of a link open it in a new tab or window. */
export function opensNewTab(target: unknown): boolean {
  return target === '_blank'
}

/**
 * A name given by `aria-label` replaces the text of the link, « (nouvel onglet) » included: the
 * words go at its end then, once.
 */
export function withNewTab(name: string | undefined, newTab: string): string | undefined {
  if (!name) return name
  return name.includes(newTab) ? name : `${name} ${newTab}`
}
