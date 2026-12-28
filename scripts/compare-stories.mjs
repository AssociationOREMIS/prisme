/**
 * Shows what a change does to the look of the components: takes the same pictures of about twenty
 * stories in a git ref and in the working tree (light and dark, phone and desktop) and writes the
 * ones that differ to a folder, with a page to look at them. To run by hand after touching a token or
 * a shared style. No reference pictures are kept: both sides are drawn here, with the same fonts.
 *
 * Usage: `npm run compare:stories -- [ref] [output folder]`, by default `main` and
 * `.cache/compare-stories`. The ref is built with the dependencies installed now.
 */
import { execFile, execFileSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'
import { chromium } from 'playwright'
import { preview } from 'vite'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const ref = process.argv[2] ?? 'main'
const output = path.resolve(root, process.argv[3] ?? '.cache/compare-stories')

/** Stories that always draw the same picture: no clock, no video, no network. */
const STORIES = [
  'actions-button--variants',
  'actions-button--sizes',
  'actions-button--states',
  'forms-input--states',
  'forms-input--same-height-in-a-row',
  'forms-textarea--states',
  'forms-select--states',
  'forms-combobox--states',
  'forms-checkbox--states',
  'forms-radiogroup--states',
  'feedback-alert--variants',
  'data-display-badge--variants',
  'data-display-card--with-header',
  'data-display-table--default',
  'data-display-datatable--default',
  'navigation-tabs--default',
  'navigation-pagination--default',
  'navigation-navbar--with-children',
  'navigation-sidebar--complete-example',
  'layout-pageheader--default',
  'overlays-dialog--large-text-on-phone',
  'foundations-reflow--narrow-column',
]
const VIEWS = ['light', 'dark'].flatMap(theme => [{ theme, width: 390, height: 844 }, { theme, width: 1280, height: 800 }])

/** Fewer pixels than this, or a smaller step of a color channel, is noise of the text rendering. */
const MIN_PIXELS = 10
const MIN_STEP = 4

async function buildStorybook(source, target) {
  const options = { cwd: source, maxBuffer: 1e8, env: { ...process.env, STORYBOOK_DISABLE_TELEMETRY: '1' } }
  await promisify(execFile)(process.execPath, ['scripts/generate-component-paths.mjs'], options)
  await promisify(execFile)(process.execPath, ['node_modules/storybook/dist/bin/dispatcher.js', 'build', '--quiet', '-o', target], options)
}

/** The files of the ref, without touching the working tree or the worktrees of git. */
function checkoutRef(folder) {
  fs.mkdirSync(folder)
  const archive = `${folder}.tar`
  execFileSync('git', ['archive', '--format=tar', '-o', archive, '--end-of-options', ref], { cwd: root })
  execFileSync('tar', ['-xf', archive, '-C', folder])
  fs.symlinkSync(path.join(root, 'node_modules'), path.join(folder, 'node_modules'), 'junction')
}

function serve(folder) {
  return preview({ root: folder, configFile: false, logLevel: 'error', build: { outDir: folder }, preview: { port: 0, host: '127.0.0.1' } })
}

async function shoot(page, base, story, theme) {
  await page.goto(`${base}iframe.html?viewMode=story&id=${story}&globals=prTheme:${theme};a11y.manual:!true`)
  // Until its interactions are over: a picture in the middle of one is never twice the same.
  await page.waitForFunction(() => ['finished', 'errored'].includes(window.__STORYBOOK_PREVIEW__?.currentRender?.phase), undefined, { timeout: 20_000 })
  await page.evaluate(() => document.fonts.ready)
  return page.screenshot({ fullPage: true, animations: 'disabled' })
}

/** Runs in the page: the number of pixels that differ, and the picture that shows them in red. */
async function diffInPage({ before, after, minStep }) {
  const [a, b] = await Promise.all([before, after].map(async data => createImageBitmap(await (await fetch(`data:image/png;base64,${data}`)).blob())))
  const width = Math.max(a.width, b.width)
  const height = Math.max(a.height, b.height)
  const pixels = (image) => {
    const context = new OffscreenCanvas(width, height).getContext('2d')
    context.drawImage(image, 0, 0)
    return context.getImageData(0, 0, width, height)
  }
  const old = pixels(a).data
  const result = pixels(b)
  const data = result.data
  let count = 0
  for (let i = 0; i < data.length; i += 4) {
    const changed = [0, 1, 2, 3].some(channel => Math.abs(old[i + channel] - data[i + channel]) > minStep)
    if (changed) count++
    data.set(changed ? [230, 0, 60, 255] : [data[i], data[i + 1], data[i + 2], data[i + 3] * 0.25], i)
  }
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  canvas.getContext('2d').putImageData(result, 0, 0)
  return { count, picture: canvas.toDataURL('image/png').split(',')[1] }
}

async function compareView(browser, { theme, width, height }, stories, bases) {
  const context = await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce' })
  // Logos and photos of other sites: a slow answer would be a false difference.
  await context.route(url => url.hostname !== '127.0.0.1' && url.protocol.startsWith('http'), route => route.abort())
  const page = await context.newPage()
  const blank = await context.newPage()
  const changes = []
  for (const story of stories) {
    const before = await shoot(page, bases.before, story, theme)
    const after = await shoot(page, bases.after, story, theme)
    if (before.equals(after)) continue
    const { count, picture } = await blank.evaluate(diffInPage, { before: before.toString('base64'), after: after.toString('base64'), minStep: MIN_STEP })
    if (count < MIN_PIXELS) continue

    const name = `${story}-${theme}-${width}`
    fs.writeFileSync(path.join(output, `${name}-avant.png`), before)
    fs.writeFileSync(path.join(output, `${name}-apres.png`), after)
    fs.writeFileSync(path.join(output, `${name}-ecart.png`), Buffer.from(picture, 'base64'))
    changes.push({ name, story, theme, width, count })
  }
  await context.close()
  return changes
}

function report(changes, compared, skipped) {
  const escape = text => text.replace(/[&<>"]/g, character => `&#${character.charCodeAt(0)};`)
  const figure = (name, kind, label) => `<figure><figcaption>${label}</figcaption><a href="${name}-${kind}.png"><img src="${name}-${kind}.png" alt="${label}" loading="lazy"></a></figure>`
  return `<!doctype html>
<html lang="fr">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width">
<title>Comparaison des stories</title>
<style>
  body { margin: 2rem; font-family: system-ui, sans-serif; color: #1c1e2b; background: #f4f5f8; }
  section > div { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(20rem, 100%), 1fr)); gap: 1rem; }
  figure { margin: 0; } figcaption { margin-bottom: 0.25rem; }
  /* A short story leaves an empty screen under it. */
  figure a { display: block; max-height: 40rem; overflow: auto; }
  img { max-width: 100%; border: 1px solid #b9bccb; background: #fff; }
</style>
<h1>Comparaison des stories</h1>
<p>Avant : ${escape(ref)}. Après : le dossier de travail. ${changes.length} image(s) différente(s) sur ${compared}.</p>
${skipped.length ? `<p>Stories absentes d'un des deux côtés : ${skipped.join(', ')}.</p>` : ''}
${changes.map(({ name, story, theme, width, count }) => `<section>
<h2>${story}, ${theme === 'dark' ? 'sombre' : 'clair'}, ${width} px</h2>
<p>${count} pixels différents</p>
<div>${figure(name, 'avant', 'Avant')}${figure(name, 'apres', 'Après')}${figure(name, 'ecart', 'Écart, en rouge')}</div>
</section>`).join('\n')}
</html>
`
}

const temporary = fs.mkdtempSync(path.join(os.tmpdir(), 'prisme-compare-'))
const servers = []
let browser
try {
  const builds = { before: path.join(temporary, 'before'), after: path.join(temporary, 'after') }
  checkoutRef(path.join(temporary, 'ref'))
  console.log(`Construction des deux Storybook (${ref} et le dossier de travail)...`)
  await Promise.all([buildStorybook(path.join(temporary, 'ref'), builds.before), buildStorybook(root, builds.after)])

  const start = Date.now()
  const ids = Object.values(builds).map(folder => Object.keys(JSON.parse(fs.readFileSync(path.join(folder, 'index.json'), 'utf-8')).entries))
  const stories = STORIES.filter(story => ids.every(list => list.includes(story)))
  const skipped = STORIES.filter(story => !stories.includes(story))
  const bases = {}
  for (const [side, folder] of Object.entries(builds)) {
    const server = await serve(folder)
    servers.push(server)
    bases[side] = server.resolvedUrls.local[0]
  }

  // Only the files of an earlier run: the folder may be one of the user's.
  fs.mkdirSync(output, { recursive: true })
  for (const file of fs.readdirSync(output)) if (/-(avant|apres|ecart)\.png$/.test(file)) fs.rmSync(path.join(output, file))

  browser = await chromium.launch()
  const changes = (await Promise.all(VIEWS.map(view => compareView(browser, view, stories, bases)))).flat()
    .sort((a, b) => STORIES.indexOf(a.story) - STORIES.indexOf(b.story))
  fs.writeFileSync(path.join(output, 'index.html'), report(changes, stories.length * VIEWS.length, skipped))
  if (skipped.length) console.log(`Stories absentes d'un des deux côtés : ${skipped.join(', ')}`)
  console.log(`${changes.length} image(s) différente(s) sur ${stories.length * VIEWS.length}, en ${Math.round((Date.now() - start) / 1000)} s : ${path.join(output, 'index.html')}`)
}
finally {
  await browser?.close()
  await Promise.all(servers.map(server => server.close()))
  fs.rmSync(temporary, { recursive: true, force: true })
}
