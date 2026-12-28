import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { build, type Rollup } from 'vite'

const dirname = path.dirname(fileURLToPath(import.meta.url))

describe('bundle of mountPrismeIsolated', () => {
  // The OREMIS chat bubble is on every page of the website and shows no Prisme component.
  it('leaves out the texts of the components', async () => {
    const [{ output }] = await build({
      configFile: false,
      logLevel: 'silent',
      build: {
        write: false,
        lib: { entry: path.join(dirname, 'mountPrismeIsolated.ts'), formats: ['es'], fileName: 'isolated' },
        rollupOptions: { external: ['vue', 'reka-ui'] },
      },
    }) as Rollup.RollupOutput[]

    expect(output[0].code).toContain('attachShadow')
    expect(output[0].code).not.toContain('Ajouter une ligne')
    expect(Object.keys(output[0].modules).filter(id => id.endsWith('messages.ts'))).toEqual([])
  })
})
