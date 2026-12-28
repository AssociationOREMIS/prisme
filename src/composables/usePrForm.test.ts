import { nextTick, ref, type Ref } from 'vue'
import { describe, expect, expectTypeOf, it, vi } from 'vitest'
import { fromLaravelErrors, max, min, minLength, required, usePrForm } from './usePrForm'

describe('usePrForm — isDirty / reset with non-primitive fields', () => {
  it('is not dirty right after creation for an array field', () => {
    const form = usePrForm({
      tags: { initialValue: ['a', 'b'] },
    })

    expect(form.isDirty.value).toBe(false)
  })

  it('is not dirty right after creation for an object field', () => {
    const form = usePrForm({
      address: { initialValue: { city: 'Lyon' } },
    })

    expect(form.isDirty.value).toBe(false)
  })

  it('becomes dirty only after an actual mutation, and clean again once reverted', () => {
    const form = usePrForm({
      tags: { initialValue: ['a', 'b'] },
    })

    form.fields.tags.value = [...form.fields.tags.value, 'c']
    expect(form.isDirty.value).toBe(true)

    form.fields.tags.value = ['a', 'b']
    expect(form.isDirty.value).toBe(false)
  })

  it('reset() restores the field without corrupting the schema initial value', () => {
    const form = usePrForm({
      items: { initialValue: [{ name: 'first' }] },
    })

    form.fields.items.value.push({ name: 'second' })
    expect(form.fields.items.value).toHaveLength(2)

    form.reset()

    expect(form.fields.items.value).toEqual([{ name: 'first' }])
    expect(form.isDirty.value).toBe(false)

    // A second round-trip must still start from the original, uncorrupted value.
    form.fields.items.value.push({ name: 'second-again' })
    form.reset()
    expect(form.fields.items.value).toEqual([{ name: 'first' }])
  })
})

describe('fromLaravelErrors', () => {
  it('matches an exact field key', () => {
    const form = usePrForm({ email: { initialValue: '' } })

    const unmatched = fromLaravelErrors(form, { email: ['Adresse invalide'] })

    expect(form.errors.email.value).toBe('Adresse invalide')
    expect(unmatched).toEqual([])
  })

  it('falls back array-item keys to their base field', () => {
    const form = usePrForm({ 'items.name': { initialValue: '' } })

    const unmatched = fromLaravelErrors(form, { 'items.0.name': ['Le nom est requis'] })

    expect(form.errors['items.name'].value).toBe('Le nom est requis')
    expect(unmatched).toEqual([])
  })

  it('returns messages that match no field instead of dropping them', () => {
    const form = usePrForm({ email: { initialValue: '' } })

    const unmatched = fromLaravelErrors(form, { 'items.0.name': ['Le nom est requis'] })

    expect(form.errors.email.value).toBeNull()
    expect(unmatched).toEqual(['Le nom est requis'])
  })
})

describe('usePrForm — handleSubmit', () => {
  it('populates generalErrors from unmatched Laravel 422 errors and returns false', async () => {
    const form = usePrForm({ email: { initialValue: 'test@example.com' } })

    const ok = await form.handleSubmit(() => {
      const error = new Error('Validation failed') as Error & { response: unknown }
      error.response = { status: 422, data: { errors: { 'items.0.name': ['Le nom est requis'] } } }
      throw error
    })

    expect(ok).toBe(false)
    expect(form.generalErrors.value).toEqual(['Le nom est requis'])
  })

  it('rethrows non-422 errors', async () => {
    const form = usePrForm({ email: { initialValue: '' } })

    await expect(form.handleSubmit(() => {
      throw new Error('boom')
    })).rejects.toThrow('boom')
  })

  it('does not call the submit function when validation fails', async () => {
    const form = usePrForm({ email: { initialValue: '', rules: [required()] } })
    let called = false

    const ok = await form.handleSubmit(() => { called = true })

    expect(ok).toBe(false)
    expect(called).toBe(false)
    expect(form.errors.email.value).toBe('Ce champ est requis')
  })

  it('tracks isSubmitting while the callback runs, resetting it whether it succeeds, fails validation, or throws', async () => {
    const form = usePrForm({ email: { initialValue: 'test@example.com' } })
    expect(form.isSubmitting.value).toBe(false)

    let duringSubmit = false
    await form.handleSubmit(async () => {
      duringSubmit = form.isSubmitting.value
      await Promise.resolve()
    })
    expect(duringSubmit).toBe(true)
    expect(form.isSubmitting.value).toBe(false)

    const invalidForm = usePrForm({ email: { initialValue: '', rules: [required()] } })
    await invalidForm.handleSubmit(() => {})
    expect(invalidForm.isSubmitting.value).toBe(false)

    await expect(form.handleSubmit(() => {
      throw new Error('boom')
    })).rejects.toThrow('boom')
    expect(form.isSubmitting.value).toBe(false)
  })
})

describe('usePrForm, in a page', () => {
  it('takes initial values from a parent\'s ref, and keeps its own copy', () => {
    const parent = ref({ roles: ['volunteer'], people: [{ name: 'Camille' }], since: new Date(0) })
    const form = usePrForm({
      roles: { initialValue: parent.value.roles },
      // A plain array holding reactive objects: a proxy further down.
      people: { initialValue: [...parent.value.people] },
      since: { initialValue: parent.value.since },
    })

    form.fields.roles.value.push('trainer')
    form.fields.people.value[0]!.name = 'Alex'
    expect(parent.value.roles).toEqual(['volunteer'])
    expect(parent.value.people[0]!.name).toBe('Camille')
    expect(form.isDirty.value).toBe(true)
    form.reset()
    expect(form.isDirty.value).toBe(false)
    expect(form.fields.people.value).toEqual([{ name: 'Camille' }])
    expect(form.fields.since.value).toEqual(new Date(0))
  })

  it('submits once when called again during the submit', async () => {
    const form = usePrForm({ name: { initialValue: 'Camille' } })
    let finish!: () => void
    const save = vi.fn(() => new Promise<void>((resolve) => { finish = resolve }))

    const first = form.handleSubmit(save)
    expect(await form.handleSubmit(save)).toBe(false)
    expect(form.isSubmitting.value).toBe(true)
    finish()
    expect(await first).toBe(true)
    expect(save).toHaveBeenCalledTimes(1)
  })

  it('clears an error as soon as the field is right, and checks no field before it has an error', async () => {
    const form = usePrForm({
      name: { initialValue: '', rules: [required(), minLength(3)] },
      roles: { initialValue: [] as string[], rules: [required()] },
    })
    form.fields.name.value = 'C'
    expect(form.errors.name.value).toBeNull()

    await form.handleSubmit(() => {})
    expect(form.errors.name.value).toContain('3')
    form.fields.name.value = 'Camille'
    form.fields.roles.value.push('volunteer')
    expect(form.isValid.value).toBe(true)
    form.fields.name.value = 'C'
    expect(form.errors.name.value).toBeNull()
  })

  it('keeps the errors of a 422 when the submit itself changed the field', async () => {
    const form = usePrForm({ name: { initialValue: ' Camille ', rules: [required()] } })
    await form.handleSubmit(() => {
      form.fields.name.value = 'Camille'
      throw { response: { status: 422, data: { errors: { name: ['Ce nom est déjà pris.'] } } } }
    })
    await nextTick()
    expect(form.errors.name.value).toBe('Ce nom est déjà pris.')
  })

  it('leaves an empty optional number to `required`', () => {
    for (const empty of [null, undefined, ''] as unknown as number[]) {
      expect(min(1)(empty)).toBe(true)
      expect(max(5)(empty)).toBe(true)
    }
    expect(min(1)(0)).not.toBe(true)
    expect(max(5)(6)).not.toBe(true)
  })
})

describe('usePrForm — typing', () => {
  it('takes the typed rules of each field, and types each field from its initial value', () => {
    const form = usePrForm({
      name: { initialValue: '', rules: [required(), minLength(2)] },
      age: { initialValue: 0, rules: [min(18)] },
    })

    expectTypeOf(form.fields.name).toEqualTypeOf<Ref<string>>()
    expectTypeOf(form.fields.age).toEqualTypeOf<Ref<number>>()
    expect(form.validate()).toBe(false)
    expect(form.errors.name.value).toBe('Ce champ est requis')
  })
})
