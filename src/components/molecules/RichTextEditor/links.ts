const LABEL = '[\\p{L}\\p{N}](?:[\\p{L}\\p{N}-]*[\\p{L}\\p{N}])?'
const DOMAIN = `(?:${LABEL}\\.)+(?:\\p{L}{2,}|xn--[a-z0-9-]+)`
const EMAIL = new RegExp(`^[^\\s@:/?#]+@${DOMAIN}(?:\\?.*)?$`, 'iu')
const WEB_ADDRESS = new RegExp(`^(${DOMAIN})(?::\\d{1,5})?(?:[/?#].*)?$`, 'iu')
/** « reglement.pdf » is a file next to the page, not a website. */
const FILE_NAME = /\.(?:html?|php|aspx?|pdf|docx?|xlsx?|pptx?|od[tsp]|rtf|txt|csv|json|xml|zip|md|jpe?g|png|gif|webp|svg|mp[34])$/i

/**
 * The `href` of an address as people type it: `https://` before « www.oremis.fr », `mailto:` before
 * an e-mail address. Only what clearly looks like one is completed: « /page », « #ancre »,
 * « tel:... », « dossier/page » and any full address stay as typed.
 */
export function completeHref(typed: string): string {
  const address = typed.trim()
  if (EMAIL.test(address)) return `mailto:${address}`

  const domain = WEB_ADDRESS.exec(address)?.[1]
  if (domain && (/^www\./i.test(domain) || !FILE_NAME.test(domain))) return `https://${address}`

  return address
}
