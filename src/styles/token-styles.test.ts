import postcss from 'postcss'
import { describe, expect, it } from 'vitest'
// @ts-expect-error: a build script, without types.
import { tokenStyles } from '../../scripts/token-styles.mjs'

describe('tokens.css and the head of editor-content.css', () => {
  const root = postcss.parse(tokenStyles() as string)

  // Outside a layer, a second copy of the tokens loaded after styles.css won over it: the corners of
  // Formation went back to their small radius.
  it('declares every token in a layer, weaker than styles.css', () => {
    expect(root.nodes.filter(node => node.type !== 'comment').map(node => node.toString().split(' {')[0])).toEqual(['@layer prisme-tokens'])
  })

  it('holds the variables and both themes, in a page and in a shadow root', () => {
    const css = root.toString()
    for (const expected of ['--pr-space-4:', '--pr-color-primary:', '[data-pr-theme="dark"]', ':host(:not([data-pr-theme]))']) {
      expect(css).toContain(expected)
    }
    expect(css).not.toMatch(/\.pr[-\\]|@import/)
  })
})
