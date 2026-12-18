// @vitest-environment jsdom
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { PrBadge } from '.'

describe('PrBadge', () => {
  it('draws the purple category with its own tokens, as a pill and as a tag', () => {
    const pill = mount(PrBadge, { props: { variant: 'purple' }, slots: { default: 'Étude de cas' } })
    const tag = mount(PrBadge, { props: { variant: 'purple', shape: 'tag' }, slots: { default: 'Étude de cas' } })

    expect(pill.text()).toBe('Étude de cas')
    expect(pill.classes()).toEqual(expect.arrayContaining([
      'pr:bg-[var(--pr-color-purple-soft)]',
      'pr:text-[color:var(--pr-color-purple)]',
      'pr:border-[var(--pr-color-purple-border)]',
    ]))
    expect(tag.classes()).toContain('pr:text-[color:var(--pr-color-purple)]')
    expect(tag.classes()).not.toContain('pr:border-[var(--pr-color-purple-border)]')
  })
})
