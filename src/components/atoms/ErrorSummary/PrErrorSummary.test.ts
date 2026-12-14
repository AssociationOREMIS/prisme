// @vitest-environment jsdom
import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { nextTick } from 'vue'
import { PrErrorSummary } from '.'

afterEach(() => {
  document.body.innerHTML = ''
})

describe('PrErrorSummary', () => {
  it('links each field error to its control, found by name', async () => {
    document.body.innerHTML = '<form><input name="email"><input type="hidden" name="role"><button type="button" data-role>Rôle</button></form>'
    const wrapper = mount(PrErrorSummary, {
      attachTo: document.body,
      props: {
        errors: [
          { field: 'email', label: 'Email', message: 'Adresse email invalide' },
          { field: null, message: 'Le serveur ne répond pas' },
        ],
      },
    })

    const links = wrapper.findAll('a.pr-error-summary__link')
    expect(links.map(link => link.text())).toEqual(['Email : Adresse email invalide'])
    expect(links[0].attributes('href')).toBe('#email')
    expect(wrapper.text()).toContain('Le serveur ne répond pas')

    await links[0].trigger('click')
    expect(document.activeElement).toBe(document.querySelector('input[name="email"]'))
    wrapper.unmount()
  })

  it('reads Laravel\'s error bag and finds bracketed names and the control around a hidden input', async () => {
    document.body.innerHTML = `
      <input name="documents[]">
      <div><input type="hidden" name="zone"><button type="button" id="zone-trigger">Zone</button></div>`
    const wrapper = mount(PrErrorSummary, {
      attachTo: document.body,
      props: { errors: { 'documents.0': ['Le document est trop lourd.'], zone: 'Choisissez une zone.' } },
    })

    const links = wrapper.findAll('a')
    expect(links.map(link => link.text())).toEqual(['Le document est trop lourd.', 'Choisissez une zone.'])

    await links[0].trigger('click')
    expect(document.activeElement).toBe(document.querySelector('input[name="documents[]"]'))
    await links[1].trigger('click')
    expect(document.activeElement?.id).toBe('zone-trigger')
    wrapper.unmount()
  })

  it('takes the focus when it appears with focusOnShow', async () => {
    const wrapper = mount(PrErrorSummary, { attachTo: document.body, props: { errors: [], focusOnShow: true } })
    expect(wrapper.find('.pr-error-summary').exists()).toBe(false)

    await wrapper.setProps({ errors: ['Le champ nom est obligatoire.'] })
    await nextTick()
    const summary = wrapper.find('.pr-error-summary')
    expect(summary.attributes('tabindex')).toBe('-1')
    expect(document.activeElement).toBe(summary.element)
    wrapper.unmount()
  })
})
