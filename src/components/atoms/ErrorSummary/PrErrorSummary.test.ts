// @vitest-environment jsdom
import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { h, nextTick } from 'vue'
import { PrErrorSummary } from '.'
import { PrCheckbox } from '../Checkbox'
import { PrCheckboxGroup } from '../../molecules/CheckboxGroup'
import { PrCombobox } from '../../molecules/Combobox'
import { PrFileUpload } from '../../molecules/FileUpload'
import { PrRadioGroup } from '../../molecules/RadioGroup'
import { PrSelect } from '../../molecules/Select'
import { PrTagInput } from '../TagInput'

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

  it('moves the focus to the visible control, never to its hidden native twin', async () => {
    const options = [{ label: 'Lyon', value: 'lyon' }, { label: 'Paris', value: 'paris' }]
    const fields: Record<string, string> = {
      category: '.pr-select__trigger',
      branch: '.pr-radio-group__item',
      consent: '.pr-checkbox__control',
      roles: '.pr-checkbox-group .pr-checkbox__control',
      proof: '.pr-file-upload__dropzone',
      cities: '.pr-combobox__input',
      teams: '#with-choice .pr-combobox__input',
      tags: '.pr-tag-input__input',
    }
    const wrapper = mount(() => h('form', [
      h(PrErrorSummary, { errors: Object.fromEntries(Object.keys(fields).map(name => [name, `Erreur ${name}`])) }),
      h(PrSelect, { name: 'category', label: 'Catégorie', required: true, options }),
      h(PrRadioGroup, { name: 'branch', label: 'Antenne', options }),
      h(PrCheckbox, { name: 'consent', label: 'Accord' }),
      h(PrCheckboxGroup, { name: 'roles[]', label: 'Rôles', options }),
      h(PrFileUpload, { name: 'proof', label: 'Pièce' }),
      // Empty, they post nothing; with choices, the first button of the field removes one.
      h(PrCombobox, { name: 'cities[]', label: 'Villes', multiple: true, options }),
      h('div', { id: 'with-choice' }, [h(PrCombobox, { name: 'teams[]', label: 'Équipes', multiple: true, options, defaultValue: ['lyon'] })]),
      h(PrTagInput, { name: 'tags[]', label: 'Mots clés' }),
    ]), { attachTo: document.body })

    for (const [name, selector] of Object.entries(fields)) {
      await wrapper.find(`a[href="#${name}"]`).trigger('click')
      expect(document.activeElement, name).toBe(document.querySelector(selector))
    }
    wrapper.unmount()
  })

  it('finds the field of a repeated row', async () => {
    document.body.innerHTML = `
      <input name="sections[0][title]"><input name="sections[1][title]" id="second-title">
      <input name="docs[]"><input name="docs[]" id="second-doc">
      <input name="rows[1][files][]"><input name="rows[1][files][]" id="second-file">`
    const wrapper = mount(PrErrorSummary, {
      attachTo: document.body,
      props: { errors: { 'sections.1.title': 'Titre', 'docs.1': 'Document', 'rows.1.files.1': 'Fichier' } },
    })

    for (const [index, id] of ['second-title', 'second-doc', 'second-file'].entries()) {
      await wrapper.findAll('a')[index].trigger('click')
      expect(document.activeElement?.id).toBe(id)
    }
    wrapper.unmount()
  })

  it('finds an empty multiple field of a repeated row from the error on the whole field', async () => {
    const wrapper = mount(() => h('form', [
      h(PrErrorSummary, { errors: { 'rows.1.tags': 'Choisissez une étiquette.' } }),
      h(PrCombobox, { name: 'rows[0][tags][]', label: 'Étiquettes 1', multiple: true }),
      h(PrCombobox, { name: 'rows[1][tags][]', label: 'Étiquettes 2', multiple: true }),
    ]), { attachTo: document.body })

    await wrapper.find('a').trigger('click')
    expect(document.activeElement).toBe(document.querySelectorAll('.pr-combobox__input')[1])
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
