import { afterEach, expect, it, vi } from 'vitest'

const getDocument = vi.hoisted(() => vi.fn(() => ({})))
vi.mock('pdfjs-dist', () => ({ GlobalWorkerOptions: { workerSrc: '' }, getDocument }))

import { configurePrPdf, openPdf } from './pdfjs'

afterEach(() => vi.unstubAllGlobals())

it('gives PDF.js its worker only once it can be reached', async () => {
  const fetchMock = vi.fn()
    .mockRejectedValueOnce(new TypeError('Failed to fetch'))
    .mockResolvedValueOnce(new Response('', { status: 503 }))
    .mockResolvedValue(new Response('worker'))
  vi.stubGlobal('fetch', fetchMock)
  configurePrPdf({ workerSrc: '/build/pdf.worker.mjs' })

  await expect(openPdf('/a.pdf')).rejects.toThrow('Failed to fetch')
  await expect(openPdf('/a.pdf')).rejects.toThrow('503')
  expect(getDocument).not.toHaveBeenCalled()

  await openPdf('/a.pdf')
  await openPdf('/b.pdf')
  expect(getDocument).toHaveBeenCalledTimes(2)
  // Reached once is enough.
  expect(fetchMock).toHaveBeenCalledTimes(3)
})
