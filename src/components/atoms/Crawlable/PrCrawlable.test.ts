// @vitest-environment jsdom
import { mount } from '@vue/test-utils'
import { createApp, defineComponent, h } from 'vue'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { PrCrawlable } from '.'
import { registerPrisme } from '../../../blade'

afterEach(() => {
  document.body.innerHTML = ''
  vi.restoreAllMocks()
})

/** Stands for a Prisme component that draws its title from a prop, as PrHero does. */
const PropHero = defineComponent({
  props: { title: { type: String, required: true } },
  setup: props => () => h('h1', { class: 'drawn' }, props.title),
})

describe('PrCrawlable', () => {
  it('renders nothing, and never renders its content', () => {
    const content = vi.fn(() => h('h1', 'Copie'))
    const wrapper = mount(PrCrawlable, { slots: { default: content }, attrs: { class: 'copy' } })

    expect(wrapper.html()).toBe('')
    expect(wrapper.element.nodeType).toBe(Node.COMMENT_NODE)
    expect(content).not.toHaveBeenCalled()
  })

  // A Blade page as the browser gets it: the copy is in the HTML until Vue mounts the page over it.
  it('drops the server copy of a Blade page once Vue mounts, so each title and link is there once', () => {
    document.body.innerHTML = `<div id="app" v-cloak>
      <pr-crawlable><div v-pre><h1>Agir contre le harcèlement {{ 6 * 7 }}</h1><p>Écoute et aide</p><a href="/don">Faire un don</a></div></pr-crawlable>
      <prop-hero title="Agir contre le harcèlement"></prop-hero>
    </div>`
    expect(document.querySelectorAll('h1')).toHaveLength(1)
    expect(document.querySelector('a[href="/don"]')).not.toBeNull()

    const app = createApp({})
    app.component('PropHero', PropHero)
    registerPrisme(app, { prefetch: false, preload: false, transitions: false, measure: false, navigation: false })
    app.mount('#app')

    expect([...document.querySelectorAll('h1')].map(heading => heading.className)).toEqual(['drawn'])
    expect(document.querySelector('a[href="/don"]')).toBeNull()
    expect(document.body.textContent).not.toContain('Écoute et aide')
    expect(document.querySelector('pr-crawlable')).toBeNull()
    app.unmount()
  })

  // Vue never renders the copy but compiles it with the page: `{{ a b }}` typed by someone outside
  // `v-pre` is a syntax error that leaves the whole page empty.
  it('keeps the page when the copy holds {{ }} typed by someone, inside v-pre', () => {
    document.body.innerHTML = '<div id="app"><pr-crawlable><h1 v-pre>Atelier {{ a b }}</h1></pr-crawlable><p id="page">Page</p></div>'

    const app = createApp({})
    registerPrisme(app, { prefetch: false, preload: false, transitions: false, measure: false, navigation: false })
    app.mount('#app')

    expect(document.getElementById('page')?.textContent).toBe('Page')
    expect(document.querySelector('h1')).toBeNull()
    app.unmount()
  })
})
