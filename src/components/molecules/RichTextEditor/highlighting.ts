import { common, createLowlight } from 'lowlight'

/** The code coloring and its languages, about 40 KB: only imported on demand, by `codeBlock.ts`. */
export const lowlight = createLowlight(common)
