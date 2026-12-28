import { describe, expect, it } from 'vitest'
import { completeHref } from './links'

describe('completeHref', () => {
  it.each([
    ['www.oremis.fr', 'https://www.oremis.fr'],
    [' oremis.fr ', 'https://oremis.fr'],
    ['oremis.fr/agir?x=1#don', 'https://oremis.fr/agir?x=1#don'],
    ['oremis.fr:8080/page', 'https://oremis.fr:8080/page'],
    ['école-inclusive.fr', 'https://école-inclusive.fr'],
    ['camille@oremis.fr', 'mailto:camille@oremis.fr'],
    ['camille.martin+ca@asso.oremis.fr?subject=Bonjour', 'mailto:camille.martin+ca@asso.oremis.fr?subject=Bonjour'],
  ])('completes %s', (typed, href) => {
    expect(completeHref(typed)).toBe(href)
  })

  it.each([
    'https://oremis.fr', 'http://oremis.fr', 'mailto:camille@oremis.fr', 'tel:+33102030405', '//cdn.oremis.fr/a.png',
    '/page', '/docs/reglement.pdf', '#ancre', '?page=2', './page', '../page', 'dossier/page.html', 'reglement.pdf',
    'page.html#don', 'contact', 'notre site', 'v1.2', 'localhost:8000', 'https://medium.com/@camille', 'javascript:alert(1)',
  ])('leaves %s as typed', (typed) => {
    expect(completeHref(typed)).toBe(typed)
  })
})
