/**
 * Tries the built package the way an app does: the tests read `src/`, the apps get `dist/`. Packs it,
 * installs it into a small Vite project in a temporary folder, then:
 *
 * 1. builds a Blade-like page (`registerPrisme` over tags) without the optional peer dependencies,
 *    and opens it in Chromium: the components mount, with their styles;
 * 2. imports every path of `exports` in Node;
 * 3. checks the types: no declaration of the package refers to a missing file or name (an app with
 *    `skipLibCheck` gets `any` there without a word), and no public export is `any`.
 *
 * Nothing is downloaded: the dependencies are links to those of this repository, and only the ones
 * package.json declares, so an undeclared import fails here as it would in an app.
 *
 * Usage: `npm run build`, then `npm run check:package`. `--keep` leaves the project on the disk.
 */
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf-8'))
const project = fs.mkdtempSync(path.join(os.tmpdir(), 'prisme-package-'))
const installed = path.join(project, 'node_modules', manifest.name)

const run = (command, args) => execFileSync(command, args, { cwd: project, stdio: ['ignore', 'pipe', 'inherit'], encoding: 'utf-8' })
const write = (file, content) => fs.writeFileSync(path.join(project, file), content)

function link(names) {
  for (const name of names) {
    const target = path.join(project, 'node_modules', name)
    fs.mkdirSync(path.dirname(target), { recursive: true })
    fs.symlinkSync(path.join(root, 'node_modules', name), target, 'junction')
  }
}

function step(label, action) {
  const start = Date.now()
  const result = action()
  const done = () => console.log(`ok  ${label} (${((Date.now() - start) / 1000).toFixed(1)} s)`)
  return result instanceof Promise ? result.then(done) : done()
}

function install() {
  const [{ filename }] = JSON.parse(execFileSync('npm', ['pack', '--json', '--ignore-scripts', '--pack-destination', project], { cwd: root, encoding: 'utf-8' }))
  fs.mkdirSync(installed, { recursive: true })
  execFileSync('tar', ['-xzf', path.join(project, filename), '--strip-components=1', '-C', installed])
  write('package.json', JSON.stringify({ name: 'prisme-package-check', private: true, type: 'module' }))
  link([...Object.keys(manifest.dependencies), 'vue', 'vite'])
}

/** Every importable path of the `exports` map, `*` replaced by the files it matches: `{ specifier, file }`. */
function publicPaths() {
  return Object.entries(manifest.exports).flatMap(([key, target]) => {
    const file = typeof target === 'string' ? target : target.import
    if (!key.includes('*')) return [{ specifier: manifest.name + key.slice(1), file }]

    const [before, after] = file.split('*')
    const matches = fs.readdirSync(path.join(installed, before), { recursive: true })
      .map(name => name.split(path.sep).join('/'))
      .filter(name => name.endsWith(after))
      .map(name => name.slice(0, -after.length))
    if (!matches.length) throw new Error(`${key} of the exports map matches no file`)
    return matches.map(name => ({ specifier: manifest.name + key.slice(1).replace('*', name), file: file.replace('*', name) }))
  })
}

function buildBladePage() {
  write('index.html', `<!doctype html>
<html lang="fr">
  <head><meta charset="utf-8"></head>
  <body>
    <div id="app" v-cloak>
      <pr-button variant="primary">Enregistrer</pr-button>
      <pr-alert title="Demande envoyée"></pr-alert>
      <pr-input label="Prénom" name="first_name"></pr-input>
    </div>
    <script type="module" src="/app.js"></script>
  </body>
</html>
`)
  // PrButton comes with the page, the two others from their own files, on demand.
  write('app.js', `import { createApp } from 'vue'
import { PrButton } from '${manifest.name}'
import { registerPrisme, prSkeletonFor } from '${manifest.name}/blade'
import '${manifest.name}/fonts.css'
import '${manifest.name}/styles.css'

const app = createApp({})
registerPrisme(app, { eager: { PrButton }, loading: prSkeletonFor })
app.mount('#app')
`)
  write('vite.config.js', `export default {
  logLevel: 'warn',
  resolve: { alias: { vue: 'vue/dist/vue.esm-bundler.js' }, dedupe: ['vue'] },
}
`)
  run(process.execPath, ['node_modules/vite/bin/vite.js', 'build'])
}

async function openBladePage() {
  const [{ preview }, { chromium }] = await Promise.all([import('vite'), import('playwright')])
  const server = await preview({ root: project, configFile: false, logLevel: 'error', preview: { port: 0, host: '127.0.0.1' } })
  const browser = await chromium.launch()
  try {
    const page = await browser.newPage()
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    await page.goto(server.resolvedUrls.local[0])
    await page.getByLabel('Prénom').waitFor({ timeout: 15_000 })
    await page.locator('.pr-alert').waitFor({ timeout: 15_000 })
    const background = await page.locator('.pr-button').evaluate(button => getComputedStyle(button).backgroundColor)
    if (errors.length) throw new Error(`The page threw: ${errors.join(', ')}`)
    if (background === 'rgba(0, 0, 0, 0)') throw new Error('PrButton has no background: styles.css is incomplete')
  }
  finally {
    await browser.close()
    await server.close()
  }
}

function importInNode(paths) {
  const missing = paths.filter(({ file }) => !fs.existsSync(path.join(installed, file)))
  if (missing.length) throw new Error(`Missing files: ${missing.map(({ file }) => file).join(', ')}`)

  // One run for all: each path is still resolved through the exports map.
  write('import-all.js', `const failures = []
for (const specifier of ${JSON.stringify(paths.filter(({ file }) => file.endsWith('.js')).map(({ specifier }) => specifier))}) {
  try {
    if (!Object.keys(await import(specifier)).length) failures.push(specifier + ': exports nothing')
  } catch (error) {
    failures.push(specifier + ': ' + error.message)
  }
}
if (failures.length) {
  console.error(failures.join('\\n'))
  process.exit(1)
}
process.exit(0)
`)
  run(process.execPath, ['import-all.js'])
}

// A module or a name that does not exist (TypeScript has one code per variant of the message).
const LOST_REFERENCE = /error TS(2304|2305|2307|2459|2460|2552|2614|2694|2724|7016):/

function checkTypes(paths) {
  const modules = paths.filter(({ file }) => file.endsWith('.js')).map(({ specifier }) => specifier)
  // `any` answers yes to every question, also to an impossible one. The error names an export typed
  // `any`; for one whose declaration is missing it only says `${any}`, and LOST_REFERENCE names the file.
  write('types.ts', `import type { PrButtonProps, PrDataTableProps, PrSelectOption } from '${manifest.name}'
import type { RegisterPrismeOptions } from '${manifest.name}/blade'
${modules.map((specifier, index) => `import * as m${index} from '${specifier}'`).join('\n')}

type IsAny<T> = 0 extends 1 & T ? true : false
type AnyKeys<T> = { [K in keyof T]-?: IsAny<T[K]> extends true ? K : never }[keyof T] & string
type NoAny<Name extends string, T> = [AnyKeys<T>] extends [never] ? true : \`\${Name}: \${AnyKeys<T>} is any\`

${modules.map((specifier, index) => `export const c${index}: NoAny<'${specifier}', typeof m${index}> = true`).join('\n')}
export const props: NoAny<'props', {
  PrButtonProps: PrButtonProps
  variant: PrButtonProps['variant']
  PrDataTableProps: PrDataTableProps
  PrSelectOption: PrSelectOption
  RegisterPrismeOptions: RegisterPrismeOptions
  component: InstanceType<typeof m0.PrButton>['$props']['variant']
}> = true
`)
  write('tsconfig.json', JSON.stringify({
    compilerOptions: {
      target: 'ESNext', module: 'ESNext', moduleResolution: 'bundler', lib: ['ESNext', 'DOM', 'DOM.Iterable'],
      strict: true, noEmit: true, skipLibCheck: false, types: [],
    },
    files: ['types.ts'],
  }))

  let output = ''
  try {
    run(process.execPath, ['node_modules/vue-tsc/bin/vue-tsc.js', '-p', '.', '--pretty', 'false'])
  }
  catch (error) {
    output = error.stdout
    if (!output.includes('error TS')) throw error
  }
  // The other errors inside declarations come from the dependencies, or do not lose a type: apps skip them.
  const errors = output.split('\n').filter(line => line.startsWith('types.ts(')
    || (line.startsWith(`node_modules/${manifest.name}/`) && LOST_REFERENCE.test(line)))
  if (errors.length) throw new Error(errors.join('\n'))
}

try {
  step('pack and install', install)
  const paths = publicPaths()
  step('build a Blade page, without the optional packages', buildBladePage)
  await step('open it in Chromium', openBladePage)
  link([...Object.keys(manifest.peerDependencies).filter(name => name !== 'vue'), 'typescript', 'vue-tsc'])
  step(`import the ${paths.length} public paths in Node`, () => importInNode(paths))
  // Not declared by the package, but npm installs it with extension-task-item (its peer dependency),
  // and the declaration of AccessibleTaskItem names it.
  link(['@tiptap/extension-list'])
  step('no lost reference in the declarations, no public export is any', () => checkTypes(paths))
}
catch (error) {
  // The output of a failed command says why, its message only which one.
  console.error(`\nThe package does not work in an app.\n${error.stdout || ''}${error.message}`)
  process.exitCode = 1
}
finally {
  if (process.argv.includes('--keep')) console.log(project)
  else fs.rmSync(project, { recursive: true, force: true })
}
