import { describe, expect, it } from 'vitest'
import { inkBox, removePaper } from './image'

/** Pixels of one grey level each, opaque unless told otherwise. */
const pixels = (levels: number[], alpha = 255) => new Uint8ClampedArray(levels.flatMap(level => [level, level, level, alpha]))
const alphas = (data: Uint8ClampedArray) => [...data].filter((_, index) => index % 4 === 3)

describe('removePaper', () => {
  it('clears the paper, even grey, and keeps the ink', () => {
    const data = pixels([...Array<number>(20).fill(210), 200, 30])
    removePaper(data)

    expect(alphas(data).slice(0, 21).every(alpha => alpha === 0)).toBe(true)
    expect(alphas(data).at(-1)).toBe(255)
  })

  it('leaves an image already on a transparent background alone', () => {
    const data = new Uint8ClampedArray([...pixels(Array<number>(5).fill(0), 0), ...pixels([240, 20])])
    removePaper(data)

    expect(alphas(data)).toEqual([0, 0, 0, 0, 0, 255, 255])
  })
})

describe('inkBox', () => {
  it('finds the smallest box around the ink', () => {
    const data = new Uint8ClampedArray(5 * 4 * 4)
    for (const [x, y] of [[1, 1], [3, 2]]) data[(y * 5 + x) * 4 + 3] = 255

    expect(inkBox(data, 5, 4)).toEqual({ left: 1, top: 1, width: 3, height: 2 })
  })

  it('is null on an empty drawing', () => {
    expect(inkBox(new Uint8ClampedArray(4 * 4), 2, 2)).toBeNull()
  })
})
