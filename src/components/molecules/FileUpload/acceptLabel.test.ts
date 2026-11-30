import { describe, expect, it } from 'vitest'
import { acceptLabel } from './acceptLabel'

const wildcards = { image: 'Images', video: 'Vidéos', audio: 'Sons' }

describe('acceptLabel', () => {
  it('names the types by their extension, once each', () => {
    expect(acceptLabel('image/jpeg,image/png, image/webp,image/gif', wildcards)).toBe('JPG, PNG, WebP, GIF')
    expect(acceptLabel('application/pdf', wildcards)).toBe('PDF')
    expect(acceptLabel('.jpg,.jpeg,image/jpeg,.PDF', wildcards)).toBe('JPG, PDF')
  })

  it('says a wildcard in words and keeps the end of an unknown type', () => {
    expect(acceptLabel('image/*,video/*', wildcards)).toBe('Images, Vidéos')
    expect(acceptLabel('application/x-tar', wildcards)).toBe('TAR')
  })
})
