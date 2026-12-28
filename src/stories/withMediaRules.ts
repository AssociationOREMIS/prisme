/**
 * Runs `check` with the rules of a media query applied: the test browser has a mouse and no forced
 * colors, so the rules written for `(pointer: coarse)` or `(forced-colors: active)` never apply to it.
 */
export async function withMediaRules(condition: string, check: () => Promise<void>): Promise<void> {
  const found: CSSMediaRule[] = []
  const collect = (rules: CSSRuleList) => {
    for (const rule of Array.from(rules)) {
      if (rule instanceof CSSMediaRule && rule.conditionText === condition) found.push(rule)
      if ('cssRules' in rule) collect(rule.cssRules as CSSRuleList)
    }
  }
  for (const sheet of Array.from(document.styleSheets)) collect(sheet.cssRules)
  try {
    for (const rule of found) rule.media.mediaText = 'all'
    await check()
  } finally {
    for (const rule of found) rule.media.mediaText = condition
  }
}
