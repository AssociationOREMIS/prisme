/**
 * Where a component looks for its own elements: the document, or the shadow root it is mounted in
 * (`mountPrismeIsolated`), which `document.getElementById` and `document.activeElement` do not see.
 */
export function rootOf(element: Element | null | undefined): Document | ShadowRoot {
  const root = element?.getRootNode()
  // Not `instanceof`: the component may live in the document of an iframe.
  return root && 'activeElement' in root ? root as Document | ShadowRoot : document
}
