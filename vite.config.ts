import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import vue from '@vitejs/plugin-vue'
import { storybookTest } from '@storybook/addon-vitest/vitest-plugin'
import { playwright } from '@vitest/browser-playwright'
import { defineConfig } from 'vite'
import type { Plugin } from 'vite'
import type { TestProjectInlineConfiguration } from 'vitest/config'

const dirname = path.dirname(fileURLToPath(import.meta.url))

/** `npm run test:firefox` and `test:webkit`; Chromium otherwise. */
const testBrowser = (process.env.PRISME_TEST_BROWSER || 'chromium') as 'chromium' | 'firefox' | 'webkit'

/**
 * Stories with a `template` string use Vue's runtime compiler. Storybook points `vue` to
 * its bundler build, whose compiler-core the browser tests' dependency optimizer took in its
 * Node build: every story warned "decodeEntities option is passed but will be ignored".
 * The browser build carries its own compiler. After Storybook's alias, which it replaces.
 */
const vueBrowserBuild: Plugin = {
  name: 'prisme:vue-browser-build',
  enforce: 'post',
  config: () => ({ resolve: { alias: { vue: path.join(dirname, 'node_modules/vue/dist/vue.esm-browser.js') } } }),
}

/**
 * The browser tests of the stories (play functions and axe on each story). `theme` forces the Prisme
 * theme of every story (.storybook/preview.ts reads `__PRISME_TEST_THEME__`).
 */
function storybookProject(name: string, theme?: 'light' | 'dark'): TestProjectInlineConfiguration {
  return {
    extends: true,
    plugins: [
      storybookTest({
        configDir: path.join(dirname, '.storybook'),
      }),
      vueBrowserBuild,
      {
        // The PDF.js worker (over 1 MB, already built) went through every Vite plugin: up to 9 s on a busy
        // machine, and the PDF stories timed out. Served as it is on the disk, before them.
        name: 'prisme:raw-pdf-worker',
        configureServer(server) {
          const file = 'node_modules/pdfjs-dist/build/pdf.worker.min.mjs'
          server.middlewares.use((request, response, next) => {
            // The import of its address (`?url`) stays with Vite.
            const [url, query = ''] = (request.url ?? '').split('?')
            if (url !== `/${file}` || /(^|&)(url|import)(&|=|$)/.test(query)) return next()
            readFile(path.join(dirname, file)).then((source) => {
              response.setHeader('Content-Type', 'text/javascript')
              response.setHeader('Cache-Control', 'max-age=3600')
              response.end(source)
            }, next)
          })
        },
      },
    ],
    define: theme ? { __PRISME_TEST_THEME__: JSON.stringify(theme) } : {},
    test: {
      name,
      // Above the 20 s the PDF stories may wait for a page to be drawn.
      testTimeout: 30_000,
      browser: {
        enabled: true,
        headless: true,
        provider: playwright({}),
        instances: [{ browser: testBrowser }],
      },
    },
  }
}

/**
 * Every story shown on a phone, at both widths: the page never scrolls sideways
 * (src/stories/phoneWidth.browser.ts).
 */
const phoneWidthProject: TestProjectInlineConfiguration = {
  extends: true,
  plugins: [vueBrowserBuild],
  test: {
    name: 'phone-width',
    include: ['src/stories/phoneWidth.browser.ts'],
    browser: {
      enabled: true,
      headless: true,
      screenshotFailures: false,
      provider: playwright({}),
      instances: [320, 390].map(width => ({
        browser: testBrowser,
        name: `phone-width-${width}`,
        viewport: { width, height: 844 },
      })),
    },
  },
}

export default defineConfig({
  plugins: [tailwindcss(), vue()],
  resolve: {
    dedupe: ['vue'],
  },
  build: {
    copyPublicDir: false,
    lib: {
      entry: {
        prisme: path.resolve(dirname, 'src/index.ts'),
        registry: path.resolve(dirname, 'src/registry.ts'),
      },
      name: 'Prisme',
      formats: ['es'],
      fileName: (_format, entryName) => `${entryName}.js`,
      cssFileName: 'styles',
    },
    rollupOptions: {
      // `vue` and every tiptap package `PrRichTextEditor`/`src/tiptap/callout.ts`
      // import are peerDependencies (see package.json), not bundled dependencies —
      // externalizing them keeps consumer apps that don't use the rich text
      // editor from paying for ~15 tiptap packages inside `dist/prisme.js`, and
      // (more importantly) avoids a second, non-deduped copy of ProseMirror
      // shipping inside Prisme's own bundle for apps that *do* already depend on
      // tiptap directly — two copies of `@tiptap/pm` in one page break tiptap's
      // internal `instanceof` checks.
      //
      // reka-ui and @lucide/vue are regular dependencies, installed with Prisme: bundling
      // them too gave every app a second copy (and every component file its own one).
      external: id => id === 'vue'
        || id === 'reka-ui' || id.startsWith('reka-ui/')
        || id === '@lucide/vue' || id.startsWith('@lucide/vue/')
        || id === 'pdfjs-dist' || id.startsWith('pdfjs-dist/')
        || id.startsWith('@tiptap/') || id === 'lowlight' || id === 'tiptap-extension-resize-image',
      output: {
        globals: {
          vue: 'Vue',
        },
      },
    },
  },
  // @lucide/vue is pre-bundled into one file: left out, its barrel import fetched ~1900 icon
  // modules one by one, in each story's iframe. Over 75,000 requests per test run made Chrome
  // drop some imports ("Failed to fetch dynamically imported module") or close the page in CI.
  optimizeDeps: {
    include: ['aria-query', 'lz-string', 'pretty-format', 'reka-ui', '@lucide/vue', 'pdfjs-dist'],
  },
  test: {
    deps: {
      optimizer: {
        web: {
          include: ['aria-query', 'lz-string', 'pretty-format', 'reka-ui', '@lucide/vue', 'pdfjs-dist'],
        },
      },
    },
    projects: [
      {
        extends: true,
        test: {
          name: 'unit',
          environment: 'node',
          include: ['src/**/*.test.ts'],
          setupFiles: ['src/vitest.setup.ts'],
          // Node 25 has its own localStorage, which shadows jsdom's and warns without a storage file.
          execArgv: ['--no-experimental-webstorage'],
        },
      },
      storybookProject('storybook'),
      // The same stories in the dark theme: its contrast failures went unseen otherwise.
      storybookProject('storybook-dark', 'dark'),
      phoneWidthProject,
    ],
  },
})
