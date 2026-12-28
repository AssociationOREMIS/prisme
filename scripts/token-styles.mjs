import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const stylesDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../src/styles')

/**
 * `tokens.css` + `themes.css`, in a layer: `editor-content.css` imported after `styles.css` (Formation)
 * otherwise declared the tokens a second time, last, and took back the larger radii of `corners.css`:
 * its cards had smaller corners than the other apps. In a layer, they are only values by default.
 */
export function tokenStyles() {
  const [tokens, themes] = ['tokens.css', 'themes.css'].map(file => fs.readFileSync(path.join(stylesDir, file), 'utf-8'))
  return `@layer prisme-tokens {\n${tokens}\n${themes}\n}\n`
}
