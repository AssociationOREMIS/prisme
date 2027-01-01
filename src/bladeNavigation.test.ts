// @vitest-environment jsdom
import { createApp, defineComponent, h, nextTick, ref, type App } from 'vue'
import { afterEach, beforeEach, describe, expect, it, onTestFinished, vi, type MockInstance } from 'vitest'
import { registerPrisme } from './blade'
import PrButton from './components/atoms/Button/PrButton.vue'
import PrLink from './components/atoms/Link/PrLink.vue'
import PrCheckboxGroup from './components/molecules/CheckboxGroup/PrCheckboxGroup.vue'
import { documentLoader } from './bladeNavigation'

// navigation: 'swap' (the default) replaces the page's #app without reloading: the shell keeps its components
// (and their state), the main content is rebuilt, and anything unusual falls back to a page load.

let mountedShells = 0
let mountedApp: App | null = null
// jsdom can neither scroll nor leave its document: both are watched instead.
let scrollTo: MockInstance<typeof window.scrollTo>
let loads: MockInstance<typeof documentLoader.assign>

/** Stands for the sidebar: counts its mounts and keeps a local state. */
const ShellCounter = defineComponent({
  props: { active: { type: String, default: '' } },
  setup(props) {
    mountedShells++
    const clicks = ref(0)
    return () => h('button', { class: 'shell', 'data-active': props.active, onClick: () => clicks.value++ }, String(clicks.value))
  },
})

function pageHtml(title: string, content: string, extra = ''): string {
  return `<!doctype html><html><head><title>${title}</title></head><body>
    <div id="app" v-cloak><div class="pr-shell-grid">
      <shell-counter active="${title}"></shell-counter>
      <main class="pr-shell-grid__content">${content}</main>
    </div></div>${extra}</body></html>`
}

function stubServer(pages: Record<string, { html: string, type?: string }>) {
  const fetchMock = vi.fn(async (url: string) => {
    const page = pages[new URL(url, location.href).pathname]
    return new Response(page?.html ?? 'not found', { status: page ? 200 : 404, headers: { 'content-type': page?.type ?? 'text/html' } })
  })
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

function mountFirstPage(content: string) {
  document.title = 'Accueil'
  document.body.innerHTML = new DOMParser().parseFromString(pageHtml('Accueil', content), 'text/html').body.innerHTML
  const app = createApp({})
  app.component('ShellCounter', ShellCounter)
  registerPrisme(app, { navigation: 'swap', prefetch: false, preload: false, transitions: false, measure: false })
  app.mount('#app')
  mountedApp = app
  return app
}

function click(selector: string, init: MouseEventInit = {}) {
  const event = new MouseEvent('click', { bubbles: true, cancelable: true, button: 0, ...init })
  document.querySelector(selector)!.dispatchEvent(event)
  return event
}

async function settle() {
  for (let i = 0; i < 5; i++) {
    await new Promise(resolve => setTimeout(resolve, 0))
    await nextTick()
  }
}

beforeEach(() => {
  mountedShells = 0
  history.replaceState(null, '', '/')
  vi.spyOn(console, 'debug').mockImplementation(() => undefined)
  vi.stubGlobal('matchMedia', () => ({ matches: false }))
  scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined)
  loads = vi.spyOn(documentLoader, 'assign').mockImplementation(() => undefined)
  vi.spyOn(documentLoader, 'replace').mockImplementation(() => undefined)
})

afterEach(() => {
  mountedApp?.unmount()
  mountedApp = null
  document.body.innerHTML = ''
  sessionStorage.clear()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe("registerPrisme navigation: 'swap'", () => {
  it('shows the next page without reloading, keeping the shell and its state', async () => {
    stubServer({ '/users': { html: pageHtml('Benevoles', '<h1>Liste</h1>') } })
    mountFirstPage('<h1>Accueil</h1><a id="to-users" href="/users">Benevoles</a>')

    document.querySelector<HTMLButtonElement>('.shell')!.click()
    await nextTick()
    const event = click('#to-users')
    await settle()

    expect(event.defaultPrevented).toBe(true)
    expect(document.querySelector('main h1')?.textContent).toBe('Liste')
    expect(document.title).toBe('Benevoles')
    expect(location.pathname).toBe('/users')
    expect(mountedShells).toBe(1)
    expect(document.querySelector('.shell')?.textContent).toBe('1')
    expect(scrollTo).toHaveBeenLastCalledWith(0, 0)
    expect(document.querySelector('.shell')?.getAttribute('data-active')).toBe('Benevoles')
  })

  it('lands on the element named by the anchor of the link, like a pagination link back to its list', async () => {
    const scrollIntoView = vi.fn()
    Object.defineProperty(Element.prototype, 'scrollIntoView', { value: scrollIntoView, configurable: true })
    stubServer({ '/staff': { html: pageHtml('Staff', '<h1>Staff</h1><section id="inactive">Page 2</section>') } })
    mountFirstPage('<h1>Staff</h1><section id="inactive"><a id="next" href="/staff?inactive_page=2#inactive">2</a></section>')

    try {
      click('#next')
      await settle()

      expect(location.search).toBe('?inactive_page=2')
      expect(location.hash).toBe('#inactive')
      expect(scrollIntoView).toHaveBeenCalledOnce()
      expect(scrollIntoView.mock.contexts[0]).toBe(document.getElementById('inactive'))
      expect(scrollTo).not.toHaveBeenCalled()
    } finally {
      delete (Element.prototype as Partial<Element>).scrollIntoView
    }
  })

  it('rebuilds the main content, so a component there never keeps the previous page state', async () => {
    let mountedFields = 0
    stubServer({ '/next': { html: pageHtml('Suite', '<page-field></page-field>') } })
    document.body.innerHTML = new DOMParser().parseFromString(pageHtml('Accueil', '<page-field></page-field><a id="next" href="/next">Suite</a>'), 'text/html').body.innerHTML
    const app = createApp({})
    app.component('ShellCounter', ShellCounter)
    app.component('PageField', defineComponent({ setup: () => { mountedFields++; return () => h('input') } }))
    registerPrisme(app, { navigation: 'swap', prefetch: false, preload: false, transitions: false, measure: false })
    app.mount('#app')
    mountedApp = app

    click('#next')
    await settle()

    expect(mountedFields).toBe(2)
    expect(mountedShells).toBe(1)
  })

  it('goes back to the previous page with the back button', async () => {
    stubServer({
      '/': { html: pageHtml('Accueil', '<h1>Accueil</h1><a id="to-users" href="/users">Benevoles</a>') },
      '/users': { html: pageHtml('Benevoles', '<h1>Liste</h1>') },
    })
    mountFirstPage('<h1>Accueil</h1><a id="to-users" href="/users">Benevoles</a>')

    click('#to-users')
    await settle()
    history.back()
    await settle()

    expect(location.pathname).toBe('/')
    expect(document.querySelector('main h1')?.textContent).toBe('Accueil')
    expect(mountedShells).toBe(1)
  })

  it('leaves external, download, new tab, opted-out and modified clicks to the browser', () => {
    const fetchMock = stubServer({})
    mountFirstPage(`
      <a id="external" href="https://example.org/">Ailleurs</a>
      <a id="download" href="/export.csv" download>Export</a>
      <a id="blank" href="/users" target="_blank">Nouvel onglet</a>
      <a id="reload" href="/map" data-prisme-reload>Carte</a>
      <a id="logout" href="/logout">Quitter</a>
      <a id="plain" href="/users">Benevoles</a>`)

    for (const id of ['external', 'download', 'blank', 'reload', 'logout']) {
      const event = click(`#${id}`)
      expect(event.defaultPrevented, id).toBe(false)
      event.preventDefault()
    }
    const withCtrl = click('#plain', { ctrlKey: true })
    expect(withCtrl.defaultPrevented).toBe(false)
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('loads the page normally when it brings other scripts, or is not HTML', async () => {
    stubServer({
      '/map': { html: pageHtml('Carte', '<h1>Carte</h1>', '<script src="/map.js"></script>') },
      '/report': { html: 'a,b', type: 'text/csv' },
    })
    mountFirstPage('<h1>Accueil</h1><a id="map" href="/map">Carte</a><a id="report" href="/report">Rapport</a>')

    click('#map')
    await settle()
    click('#report')
    await settle()

    expect(loads.mock.calls.map(([url]) => new URL(url).pathname)).toEqual(['/map', '/report'])
    expect(location.pathname).toBe('/')
  })

  it('ignores the scripts Cloudflare adds to every response, different each time', async () => {
    const cloudflare = (ray: string) =>
      `<script src="/cdn-cgi/scripts/7d0fa10a/cloudflare-static/rocket-loader.min.js" data-cf-settings="${ray}-|49" defer></script>`
      + `<script>(function(){var d="window.__CF$cv$params={r:'${ray}'};a.src='/cdn-cgi/challenge-platform/scripts/jsd/main.js'"})();</script>`
    stubServer({ '/regions': { html: pageHtml('Regions', '<h1>Regions</h1>', cloudflare('a46dfa28ce96e244')) } })
    mountFirstPage('<h1>Accueil</h1><a id="regions" href="/regions">Regions</a>')
    document.body.insertAdjacentHTML('beforeend', cloudflare('a46dfa27d93de15a'))

    click('#regions')
    await settle()

    expect(document.querySelector('main h1')?.textContent).toBe('Regions')
    expect(location.pathname).toBe('/regions')
  })

  it('swaps the pages of a public site, whose JSON-LD and noscript styles differ from page to page', async () => {
    const head = (title: string, description: string) => `<title>${title}</title>`
      + `<meta name="description" content="${description}">`
      + `<link rel="canonical" href="https://oremis.fr/${title.toLowerCase()}/">`
      + `<meta property="og:title" content="${title}">`
      + `<script type="application/ld+json">{"@type":"WebPage","name":"${title}"}</script>`
      + '<noscript><style>[v-cloak] { display: block; }</style></noscript>'
    const page = (title: string, description: string, content: string) => `<!doctype html><html><head>${head(title, description)}</head><body>
      <div id="app" v-cloak><shell-counter active="${title}"></shell-counter><main>${content}</main></div></body></html>`
    stubServer({ '/association': { html: page('Association', 'Qui sommes-nous', '<h1>Association</h1>') } })
    mountFirstPage('<h1>Accueil</h1><a id="association" href="/association">Association</a>')
    document.head.innerHTML = head('Accueil', 'Bienvenue')

    click('#association')
    await settle()

    expect(loads).not.toHaveBeenCalled()
    expect(location.pathname).toBe('/association')
    expect(document.querySelector('meta[name="description"]')?.getAttribute('content')).toBe('Qui sommes-nous')
    expect(document.querySelector('link[rel="canonical"]')?.getAttribute('href')).toBe('https://oremis.fr/association/')
    expect(document.querySelector('meta[property="og:title"]')?.getAttribute('content')).toBe('Association')
    expect(document.querySelectorAll('script[type="application/ld+json"]')).toHaveLength(1)
    expect(document.querySelector('script[type="application/ld+json"]')?.textContent).toContain('"name":"Association"')
  })

  it('is on by default, and can be turned off in one browser through localStorage', async () => {
    const mountWithoutOption = () => {
      document.body.innerHTML = new DOMParser().parseFromString(pageHtml('Accueil', '<a id="to-users" href="/users">Benevoles</a>'), 'text/html').body.innerHTML
      const app = createApp({})
      app.component('ShellCounter', ShellCounter)
      registerPrisme(app, { prefetch: false, preload: false, transitions: false, measure: false })
      app.mount('#app')
      mountedApp = app
    }
    stubServer({ '/users': { html: pageHtml('Benevoles', '<h1>Liste</h1>') } })

    mountWithoutOption()
    expect(click('#to-users').defaultPrevented).toBe(true)
    await settle()
    expect(document.querySelector('main h1')?.textContent).toBe('Liste')

    mountedApp?.unmount()
    window.localStorage.setItem('prisme:navigation', 'off')
    onTestFinished(() => window.localStorage.removeItem('prisme:navigation'))
    mountWithoutOption()
    const event = click('#to-users')
    expect(event.defaultPrevented).toBe(false)
    event.preventDefault()
  })

  it('leaves out the crawlable copy of the next page, as on the first one', async () => {
    const copy = (title: string) => `<pr-crawlable><div v-pre><h1>${title}</h1><a href="/don">Faire un don</a></div></pr-crawlable>`
    stubServer({ '/association': { html: pageHtml('Association', `${copy('Association')}<h1 class="drawn">Association</h1>`) } })
    mountFirstPage(`${copy('Accueil')}<h1 class="drawn">Accueil</h1><a id="association" href="/association">Association</a>`)
    expect(document.querySelectorAll('h1')).toHaveLength(1)

    click('#association')
    await settle()

    expect(loads).not.toHaveBeenCalled()
    expect([...document.querySelectorAll('h1')].map(heading => heading.outerHTML)).toEqual(['<h1 class="drawn">Association</h1>'])
    expect(document.querySelector('a[href="/don"]')).toBeNull()
    expect(document.querySelector('pr-crawlable')).toBeNull()
  })

  it('rebuilds the first element Vue renders when a layout without <main> opens on a crawlable copy', async () => {
    let mountedFields = 0
    const layout = (content: string) => `<!doctype html><html><head><title>Forge</title></head><body>
      <div id="app"><pr-crawlable><nav v-pre><a href="/">Accueil</a></nav></pr-crawlable>
      <div class="page">${content}</div></div></body></html>`
    stubServer({ '/next': { html: layout('<page-field></page-field>') } })
    document.body.innerHTML = new DOMParser().parseFromString(layout('<page-field></page-field><a id="next" href="/next">Suite</a>'), 'text/html').body.innerHTML
    const app = createApp({})
    app.component('PageField', defineComponent({ setup: () => { mountedFields++; return () => h('input') } }))
    registerPrisme(app, { navigation: 'swap', prefetch: false, preload: false, transitions: false, measure: false })
    app.mount('#app')
    mountedApp = app

    click('#next')
    await settle()

    expect(mountedFields).toBe(2)
    expect(document.activeElement).toBe(document.querySelector('.page'))
  })

  it('rebuilds the content of a layout whose content is not a <main>', async () => {
    let mountedFields = 0
    const layout = (content: string) => `<!doctype html><html><head><title>Forge</title></head><body>
      <div id="app"><div class="pr-shell-grid"><shell-counter></shell-counter>
      <div class="pr-shell-grid__content">${content}</div></div></div></body></html>`
    stubServer({ '/next': { html: layout('<page-field></page-field>') } })
    document.body.innerHTML = new DOMParser().parseFromString(layout('<page-field></page-field><a id="next" href="/next">Suite</a>'), 'text/html').body.innerHTML
    const app = createApp({})
    app.component('ShellCounter', ShellCounter)
    app.component('PageField', defineComponent({ setup: () => { mountedFields++; return () => h('input') } }))
    registerPrisme(app, { navigation: 'swap', prefetch: false, preload: false, transitions: false, measure: false })
    app.mount('#app')
    mountedApp = app

    click('#next')
    await settle()

    expect(mountedFields).toBe(2)
    expect(mountedShells).toBe(1)
  })

  it('keeps the header of a public site and rebuilds its <main>, even with an admin bar before it', async () => {
    let mountedHeaders = 0
    let mountedFields = 0
    const SiteHeader = defineComponent({
      setup() {
        mountedHeaders++
        return () => h('nav', [
          h(PrLink, { href: '/', currentDetection: true, id: 'home' }, () => 'Accueil'),
          h(PrLink, { href: '/contact/', currentDetection: true, id: 'contact' }, () => 'Contact'),
        ])
      },
    })
    const layout = (title: string, content: string) => `<!doctype html><html><head><title>${title}</title></head><body>
      <div id="app"><div class="admin-bar">Back-office</div><site-header></site-header>
      <main>${content}</main></div></body></html>`
    stubServer({
      '/': { html: layout('Accueil', '<page-field></page-field><a id="next" href="/contact/">Contact</a>') },
      '/contact/': { html: layout('Contact', '<page-field></page-field>') },
    })
    document.body.innerHTML = new DOMParser().parseFromString(layout('Accueil', '<page-field></page-field><a id="next" href="/contact/">Contact</a>'), 'text/html').body.innerHTML
    const app = createApp({})
    app.component('SiteHeader', SiteHeader)
    app.component('PageField', defineComponent({ setup: () => { mountedFields++; return () => h('input') } }))
    registerPrisme(app, { navigation: 'swap', prefetch: false, preload: false, transitions: false, measure: false })
    app.mount('#app')
    mountedApp = app
    expect(document.querySelector('#home')?.getAttribute('aria-current')).toBe('page')

    click('#next')
    await settle()

    expect(mountedFields).toBe(2)
    expect(mountedHeaders).toBe(1)
    expect(document.querySelector('#home')?.getAttribute('aria-current')).toBeNull()
    expect(document.querySelector('#contact')?.getAttribute('aria-current')).toBe('page')
    expect(document.activeElement).toBe(document.querySelector('main'))

    history.back()
    await settle()

    expect(location.pathname).toBe('/')
    expect(document.querySelector('#home')?.getAttribute('aria-current')).toBe('page')
  })

  it('announces the new page and moves focus to its content', async () => {
    stubServer({ '/users': { html: pageHtml('Benevoles', '<h1>Liste</h1>') } })
    mountFirstPage('<a id="to-users" href="/users">Benevoles</a>')

    // There and empty before the first change of page: a region inserted with its text is not read.
    const region = document.querySelector('[data-prisme="announcer"]')
    expect(region?.textContent).toBe('')

    click('#to-users')
    await settle()

    expect(document.activeElement).toBe(document.querySelector('main'))
    await vi.waitFor(() => expect(region?.textContent).toBe('Benevoles'))
    expect(document.querySelectorAll('[data-prisme="announcer"]')).toHaveLength(1)
  })

  it('announces the same title again, a change after the region was emptied', async () => {
    stubServer({ '/users': { html: pageHtml('Benevoles', '<a id="again" href="/users?page=2">Page 2</a>') } })
    mountFirstPage('<a id="to-users" href="/users">Benevoles</a>')
    const region = document.querySelector('[data-prisme="announcer"]')

    click('#to-users')
    await vi.waitFor(() => expect(region?.textContent).toBe('Benevoles'))
    click('#again')
    await vi.waitFor(() => expect(region?.textContent).toBe(''))
    await vi.waitFor(() => expect(region?.textContent).toBe('Benevoles'))
  })
})

// Forms: sent with fetch the browser's way, the page Laravel redirects to swapped in like a link.

interface Answer { html?: string, type?: string, status?: number, redirectTo?: string, headers?: Record<string, string> }

/** A server that answers by method and path, following redirects like fetch does. */
function stubFormServer(routes: Record<string, Answer>) {
  const fetchMock = vi.fn(async (url: string, init: RequestInit = {}) => {
    const method = init.method ?? 'GET'
    let path = new URL(url, location.href).pathname
    let answer = routes[`${method} ${path}`]
    let redirected = false
    while (answer?.redirectTo) {
      path = answer.redirectTo
      answer = routes[`GET ${path}`]
      redirected = true
    }
    const response = new Response(answer?.html ?? 'not found', {
      status: answer?.status ?? (answer ? 200 : 404),
      headers: { 'content-type': answer?.type ?? 'text/html', ...answer?.headers },
    })
    const finalUrl = redirected ? new URL(path, location.href).href : new URL(url, location.href).href
    Object.defineProperty(response, 'url', { value: finalUrl })
    Object.defineProperty(response, 'redirected', { value: redirected })
    return response
  })
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

function submit(selector: string) {
  const button = document.querySelector<HTMLButtonElement>(selector)!
  button.form!.requestSubmit(button)
}

const regionForm = `<h1>Nouvelle region</h1>
  <form method="POST" action="/regions">
    <input type="hidden" name="_token" value="csrf-1">
    <input name="name" value="Bretagne">
    <button id="save" name="intent" value="save">Enregistrer</button>
  </form>`

describe("registerPrisme navigation: 'swap', forms", () => {
  it('sends the form and shows the page it redirects to, keeping the shell', async () => {
    const fetchMock = stubFormServer({
      'POST /regions': { redirectTo: '/regions/1' },
      'GET /regions/1': { html: pageHtml('Bretagne', '<h1>Bretagne</h1><p class="toast">Region creee</p>') },
    })
    mountFirstPage(regionForm)
    document.querySelector<HTMLButtonElement>('.shell')!.click()
    history.replaceState(history.state, '', '/regions/create')

    submit('#save')
    await settle()

    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit]
    expect(init.method).toBe('POST')
    const body = init.body as FormData
    expect(Object.fromEntries(body)).toEqual({ _token: 'csrf-1', name: 'Bretagne', intent: 'save' })
    expect(document.querySelector('main h1')?.textContent).toBe('Bretagne')
    expect(document.querySelector('.toast')?.textContent).toBe('Region creee')
    expect(location.pathname).toBe('/regions/1')
    expect(document.title).toBe('Bretagne')
    expect(mountedShells).toBe(1)
    expect(document.querySelector('.shell')?.textContent).toBe('1')
  })

  it('shows the errors of a failed validation on the same page, without a new history entry', async () => {
    stubFormServer({
      'POST /regions': { redirectTo: '/regions/create' },
      'GET /regions/create': { html: pageHtml('Nouvelle region', '<h1>Nouvelle region</h1><input id="name" aria-invalid="true" value=""><p>Le nom est obligatoire.</p>') },
    })
    history.replaceState(null, '', '/regions/create')
    mountFirstPage(regionForm)
    const entries = history.length

    submit('#save')
    await settle()

    expect(document.querySelector('main p')?.textContent).toBe('Le nom est obligatoire.')
    expect(location.pathname).toBe('/regions/create')
    expect(history.length).toBe(entries)
    expect(document.activeElement?.id).toBe('name')
  })

  it('sends a GET form as a link to its address with the fields in the query', async () => {
    const fetchMock = stubFormServer({ 'GET /users': { html: pageHtml('Utilisateurs', '<h1>Resultats</h1>') } })
    mountFirstPage('<form action="/users?page=3"><input name="q" value="camille martin"><input name="role" value="admin"><button id="search">Chercher</button></form>')

    submit('#search')
    await settle()

    expect(fetchMock.mock.calls[0][0]).toBe(`${location.origin}/users?q=camille+martin&role=admin`)
    expect(document.querySelector('main h1')?.textContent).toBe('Resultats')
    expect(location.search).toBe('?q=camille+martin&role=admin')
  })

  it('sends a form only once on a double click', async () => {
    const fetchMock = stubFormServer({
      'POST /regions': { redirectTo: '/regions/1' },
      'GET /regions/1': { html: pageHtml('Bretagne', '<h1>Bretagne</h1>') },
    })
    mountFirstPage(regionForm)

    submit('#save')
    submit('#save')
    await settle()

    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('leaves to the browser the forms prevented, opted out, opened elsewhere or sent to another site', () => {
    const fetchMock = stubFormServer({})
    mountFirstPage(`
      <form id="refused" method="POST" action="/regions/1" onsubmit="return false"><button>Supprimer</button></form>
      <form id="opted-out" method="POST" action="/regions" data-prisme-reload><button>Envoyer</button></form>
      <form id="blank" method="POST" action="/export" target="_blank"><button>Exporter</button></form>
      <form id="external" method="POST" action="https://sso.example.org/login"><button>SSO</button></form>
      <form id="logout" method="POST" action="/logout"><button>Se deconnecter</button></form>`)

    for (const id of ['opted-out', 'blank', 'external', 'logout']) {
      const event = new SubmitEvent('submit', { bubbles: true, cancelable: true })
      document.getElementById(id)!.dispatchEvent(event)
      expect(event.defaultPrevented, id).toBe(false)
    }
    // Its own handler refused it: Prisme does not send it either.
    document.querySelector<HTMLButtonElement>('#refused button')!.click()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('saves a file the form answers with, without leaving the page', async () => {
    stubFormServer({
      'POST /export': { html: 'nom\nBretagne', type: 'text/csv', headers: { 'content-disposition': 'attachment; filename="regions.csv"' } },
    })
    const createObjectURL = vi.fn(() => 'blob:regions')
    vi.stubGlobal('URL', Object.assign(URL, { createObjectURL, revokeObjectURL: vi.fn() }))
    const saved: string[] = []
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) { saved.push(this.download) })
    mountFirstPage('<h1>Regions</h1><form method="POST" action="/export"><button id="export">Exporter</button></form>')

    submit('#export')
    await settle()

    expect(saved).toEqual(['regions.csv'])
    expect(document.querySelector('main h1')?.textContent).toBe('Regions')
    expect(location.pathname).toBe('/')
  })

  it('shows as it came a page of another layout answering the form, and Back loads the form again', async () => {
    const fetchMock = stubFormServer({
      'POST /regions': { html: '<!doctype html><html><head><title>Recu</title></head><body><h1>Recu</h1></body></html>' },
    })
    const reload = vi.spyOn(documentLoader, 'reload').mockImplementation(() => undefined)
    mountFirstPage(regionForm)
    const entries = history.length

    submit('#save')
    await settle()

    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(document.title).toBe('Recu')
    expect(history.length).toBe(entries + 1)

    history.back()
    await settle()
    expect(reload).toHaveBeenCalledOnce()
  })
})

const notice = () => document.querySelector<HTMLElement>('[data-prisme="notice"]')
const nameField = () => document.querySelector<HTMLInputElement>('input[name="name"]')!

/** A page of the app itself, menu included, as formation shows its errors. */
const appError = (message: string) => pageHtml('Erreur', `<h1>Accès refusé</h1><p>${message}</p><a href="/">Retour</a>`)
const laravelError = (code: number, message: string) => `<!doctype html><html><head><title>${message}</title></head><body><h1>${code}</h1><div>${message}</div></body></html>`

describe("registerPrisme navigation: 'swap', a form the server refuses", () => {
  it.each([
    ['a bare error page', laravelError(500, 'Server Error')],
    ['an error page in the layout of the app', appError('Oups')],
  ])('keeps the filled form and Back working after a 500 with %s', async (_, html) => {
    vi.stubGlobal('URL', Object.assign(URL, { createObjectURL: vi.fn(() => 'blob:error'), revokeObjectURL: vi.fn() }))
    const fetchMock = stubFormServer({
      'POST /regions': { status: 500, html },
      'GET /': { html: pageHtml('Accueil', '<h1>Accueil</h1>') },
      'GET /create': { html: pageHtml('Nouvelle region', regionForm) },
    })
    mountFirstPage('<a id="create" href="/create">Creer</a>')
    click('#create')
    await settle()
    nameField().value = 'mon long texte'
    const failed = vi.fn()
    document.addEventListener('prisme:submit-failed', failed, { once: true })

    submit('#save')
    await settle()

    expect(fetchMock.mock.calls.filter(([, init]) => init?.method === 'POST')).toHaveLength(1)
    expect(nameField().value).toBe('mon long texte')
    expect(notice()?.getAttribute('role')).toBe('alert')
    expect(notice()?.textContent).toContain('Vérifiez si l\'envoi a été pris en compte')
    expect(notice()?.querySelector('a')?.getAttribute('href')).toBe('blob:error')
    expect(document.activeElement).toBe(notice())
    expect(document.getElementById('save')!.hasAttribute('aria-disabled')).toBe(false)
    expect(failed.mock.calls[0][0].detail.status).toBe(500)

    history.back()
    await settle()
    expect(document.querySelector('main h1')?.textContent).toBe('Accueil')
    expect(notice()).toBeNull()
  })

  it.each([
    [403, appError('Cet arrêté est signé.')],
    [409, laravelError(409, 'Cet arrêté est signé.')],
  ])('shows what the server says with a %i, without its menu, code or buttons', async (status, html) => {
    stubFormServer({ 'POST /regions': { status, html } })
    mountFirstPage(regionForm)

    submit('#save')
    await settle()

    const text = notice()!.querySelector('p')!.textContent!
    expect(text).toContain('Cet arrêté est signé.')
    expect(text).toContain('toujours là')
    expect(text).not.toMatch(/Retour|409/)
    expect(nameField().value).toBe('Bretagne')
  })

  it.each([
    [413, '<html><body><center><h1>413 Request Entity Too Large</h1></center><hr><center>nginx/1.27.0</center></body></html>', 'trop lourd'],
    [413, '<html><body><center><h1>413 Request Entity Too Large</h1></center><hr><center>cloudflare</center></body></html>', 'trop lourd'],
    [429, laravelError(429, 'Too Many Requests'), 'Attendez un peu'],
    [403, laravelError(403, 'Forbidden'), 'a refusé cet envoi'],
  ])('says it in French when a %i only has a default English text', async (status, html, expected) => {
    vi.stubGlobal('URL', Object.assign(URL, { createObjectURL: vi.fn(() => 'blob:error'), revokeObjectURL: vi.fn() }))
    stubFormServer({ 'POST /regions': { status, html } })
    mountFirstPage(regionForm)

    submit('#save')
    await settle()

    const text = notice()!.querySelector('p')!.textContent!
    expect(text).toContain(expected)
    expect(text).not.toMatch(/nginx|cloudflare|Too|Forbidden/)
  })

  it.each([
    [413, laravelError(413, 'Charge utile trop grande'), 'L\'envoi est trop lourd.'],
    [429, laravelError(429, 'Trop de requêtes'), 'Trop d\'envois en peu de temps.'],
    [403, laravelError(403, 'Interdit'), 'Le serveur a refusé cet envoi.'],
    [403, laravelError(403, 'Cette action n’est pas autorisée.'), 'Le serveur a refusé cet envoi.'],
    // Laravel has no page of its own for a 409 or a 413: Symfony's comes, in English.
    [413, '<html><body><h1>Oops! An Error Occurred</h1><h2>The server returned a "413 Payload Too Large".</h2><p>Something is broken. Please let us know what you were doing when this error occurred.</p></body></html>', 'L\'envoi est trop lourd.'],
  ])('replaces the default text of a %i translated by Laravel, or shown by Symfony', async (status, html, expected) => {
    vi.stubGlobal('URL', Object.assign(URL, { createObjectURL: vi.fn(() => 'blob:error'), revokeObjectURL: vi.fn() }))
    stubFormServer({ 'POST /regions': { status, html } })
    mountFirstPage(regionForm)

    submit('#save')
    await settle()

    expect(notice()!.querySelector('p')!.textContent!.startsWith(expected)).toBe(true)
  })

  /** The page of Cloudflare's firewall, cut down. */
  const cloudflareBlock = '<html><body><div id="cf-wrapper"><div id="cookie-alert">Please enable cookies.</div><div id="cf-error-details"><h1>Sorry, you have been blocked</h1><p>This website is using a security service to protect itself from online attacks.</p><p><span class="cf-footer-item">Cloudflare Ray ID: <strong>a73119c7cc0fe1ba</strong></span></p></div></div></body></html>'

  it.each([
    ['the header', cloudflareBlock.replace('a73119c7cc0fe1ba', 'other'), { 'cf-ray': 'a73119c7cc0fe1ba-MRS' }, 'technique : a73119c7cc0fe1ba'],
    ['the page', cloudflareBlock, {}, 'technique : a73119c7cc0fe1ba'],
    ['nowhere', cloudflareBlock.replace('a73119c7cc0fe1ba', ''), {}, 'Prévenez l\'équipe technique.'],
    ['the header of a challenge', '<html><body>Just a moment...</body></html>', { 'cf-mitigated': 'challenge', 'cf-ray': 'a73119c7cc0fe1ba-MRS' }, 'technique : a73119c7cc0fe1ba'],
  ])('says Cloudflare blocked the form, with its code from %s', async (_, html, headers, expected) => {
    stubFormServer({ 'POST /regions': { status: 403, html, headers } })
    mountFirstPage(regionForm)

    submit('#save')
    await settle()

    const text = notice()!.querySelector('p')!.textContent!
    expect(text).toContain('La protection du site a bloqué cet envoi.')
    expect(text).toContain('toujours là')
    expect(text.endsWith(expected)).toBe(true)
    expect(text).not.toMatch(/Sorry|cookies|moment|MRS/)
    expect(nameField().value).toBe('Bretagne')
  })

  it('still shows the reason of the app behind Cloudflare', async () => {
    stubFormServer({ 'POST /regions': { status: 403, html: appError('Cet arrêté est signé.'), headers: { 'cf-ray': 'a73119c7cc0fe1ba-MRS' } } })
    mountFirstPage(regionForm)

    submit('#save')
    await settle()

    expect(notice()?.textContent).toContain('Cet arrêté est signé.')
    expect(notice()?.textContent).not.toContain('La protection du site')
  })

  it('keeps a reason of the app that starts with a number', async () => {
    stubFormServer({ 'POST /regions': { status: 409, html: laravelError(409, '120 signatures ont déjà été reçues.') } })
    mountFirstPage(regionForm)

    submit('#save')
    await settle()

    expect(notice()?.textContent).toContain('120 signatures ont déjà été reçues.')
  })

  it.each([
    [404, laravelError(404, 'Not Found')],
    [403, appError('Vous ne pouvez pas ouvrir cette page.')],
    [500, laravelError(500, 'Server Error')],
  ])('does not say the form was refused when the page it redirects to answers %i', async (status, html) => {
    const fetchMock = stubFormServer({ 'POST /regions': { redirectTo: '/regions/1' }, 'GET /regions/1': { status, html } })
    mountFirstPage(regionForm)
    const failed = vi.fn()
    document.addEventListener('prisme:submit-failed', failed, { once: true })

    submit('#save')
    await settle()

    const text = notice()!.querySelector('p')!.textContent!
    expect(text).toContain('L\'envoi est parti')
    expect(text).toContain('Vérifiez')
    expect(text).not.toMatch(/refusé|Vous ne pouvez pas/)
    expect(new URL(notice()!.querySelector('a')!.href).pathname).toBe('/regions/1')
    expect(nameField().value).toBe('Bretagne')
    expect(failed.mock.calls[0][0].detail).toMatchObject({ status, redirected: true })
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('does not save an error without a page as a file', async () => {
    stubFormServer({ 'POST /regions': { status: 502, html: 'bad gateway', type: 'text/plain' } })
    const saved = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined)
    mountFirstPage(regionForm)

    submit('#save')
    await settle()

    expect(saved).not.toHaveBeenCalled()
    expect(notice()?.textContent).toContain('répondu par une erreur')
  })

  it('still shows a form returned with its errors in a 422', async () => {
    stubFormServer({ 'POST /regions': { status: 422, html: pageHtml('Nouvelle region', '<p class="error">Le nom est obligatoire.</p>') } })
    mountFirstPage(regionForm)

    submit('#save')
    await settle()

    expect(document.querySelector('.error')).not.toBeNull()
    expect(notice()).toBeNull()
  })

  it('gives an expired form (419) a new token, and lets the person send it again', async () => {
    const routes: Record<string, Answer> = {
      'POST /regions': { status: 419, html: laravelError(419, 'Page Expired') },
      'GET /': { html: pageHtml('Nouvelle region', regionForm.replace('csrf-1', 'csrf-2')) },
    }
    const fetchMock = stubFormServer(routes)
    mountFirstPage(regionForm)
    nameField().value = 'mon long texte'

    submit('#save')
    await settle()

    expect(fetchMock.mock.calls.filter(([, init]) => init?.method === 'POST')).toHaveLength(1)
    expect(notice()?.textContent).toContain('vous pouvez renvoyer')
    expect(nameField().value).toBe('mon long texte')
    const token = document.querySelector<HTMLInputElement>('input[name="_token"]')!
    expect(token.value).toBe('csrf-2')

    // A Vue component rendering again writes its old token back.
    token.value = 'csrf-1'
    routes['POST /regions'] = { html: pageHtml('Bretagne', '<h1>Bretagne</h1>') }
    submit('#save')
    await settle()

    const body = fetchMock.mock.calls.at(-1)![1]!.body as FormData
    expect(Object.fromEntries(body)).toMatchObject({ _token: 'csrf-2', name: 'mon long texte' })
    expect(document.querySelector('main h1')?.textContent).toBe('Bretagne')
    expect(notice()).toBeNull()
  })

  it('sends someone signed out to a new tab, and renews the form when they come back', async () => {
    const routes: Record<string, Answer> = {
      'POST /regions': { status: 419, html: laravelError(419, 'Page Expired') },
      'GET /': { redirectTo: '/login' },
      'GET /login': { html: pageHtml('Connexion', '<form><input type="hidden" name="_token" value="guest"></form>') },
    }
    stubFormServer(routes)
    mountFirstPage(regionForm)

    submit('#save')
    await settle()

    const link = notice()!.querySelector('a')!
    expect(link.textContent).toBe('Se reconnecter dans un nouvel onglet')
    expect(link.target).toBe('_blank')
    const token = document.querySelector<HTMLInputElement>('input[name="_token"]')!
    expect(token.value).toBe('csrf-1')

    routes['GET /'] = { html: pageHtml('Nouvelle region', regionForm.replace('csrf-1', 'csrf-2')) }
    window.dispatchEvent(new Event('focus'))
    await settle()

    expect(token.value).toBe('csrf-2')
    expect(notice()?.textContent).toContain('vous pouvez renvoyer')
  })

  it('says to copy the text when the renewed form expires again', async () => {
    stubFormServer({
      'POST /regions': { status: 419, html: laravelError(419, 'Page Expired') },
      'GET /': { html: pageHtml('Nouvelle region', regionForm.replace('csrf-1', 'csrf-2')) },
    })
    mountFirstPage(regionForm)

    submit('#save')
    await settle()
    submit('#save')
    await settle()

    expect(notice()?.textContent).toContain('Copiez ce que vous avez saisi')
  })

  it('renews the form again when its token changed a second time, and offers to sign in once signed out', async () => {
    const page = (token: string): Answer => ({ html: pageHtml('Nouvelle region', regionForm.replace('csrf-1', token)) })
    const routes: Record<string, Answer> = {
      'POST /regions': { status: 419, html: laravelError(419, 'Page Expired') },
      'GET /': page('csrf-2'),
      'GET /login': { html: pageHtml('Connexion', '') },
    }
    stubFormServer(routes)
    mountFirstPage(regionForm)
    submit('#save')
    await settle()

    routes['GET /'] = page('csrf-3')
    submit('#save')
    await settle()

    expect(notice()?.textContent).toContain('vous pouvez renvoyer')
    expect(document.querySelector<HTMLInputElement>('input[name="_token"]')!.value).toBe('csrf-3')

    routes['GET /'] = { redirectTo: '/login' }
    submit('#save')
    await settle()

    expect(notice()?.querySelector('a')?.textContent).toBe('Se reconnecter dans un nouvel onglet')
  })

  it('shows the message inside the dialog the form is in, the rest of the page being out of reach', async () => {
    stubFormServer({ 'POST /regions': { status: 409, html: laravelError(409, 'Deja pris.') } })
    mountFirstPage(`<div role="dialog">${regionForm}</div>`)

    submit('#save')
    await settle()

    expect(notice()?.nextElementSibling).toBe(document.querySelector('form'))
  })
})

describe("registerPrisme navigation: 'swap', offline", () => {
  let online: boolean
  beforeEach(() => {
    online = false
    vi.spyOn(navigator, 'onLine', 'get').mockImplementation(() => online)
  })

  it('keeps the page and the form, and sends nothing', async () => {
    const fetchMock = vi.fn(async () => { throw new TypeError('Failed to fetch') })
    vi.stubGlobal('fetch', fetchMock)
    const native = vi.spyOn(HTMLFormElement.prototype, 'submit').mockImplementation(() => undefined)
    mountFirstPage(regionForm)

    submit('#save')
    await settle()

    expect(fetchMock).not.toHaveBeenCalled()
    expect(native).not.toHaveBeenCalled()
    expect(notice()?.textContent).toContain('rien n\'a été envoyé')
    expect(document.getElementById('save')!.hasAttribute('data-prisme-submitting')).toBe(false)
  })

  it('does not say nothing was sent when the network went during the submission', async () => {
    online = true
    vi.stubGlobal('fetch', vi.fn(async () => { online = false; throw new TypeError('Failed to fetch') }))
    const native = vi.spyOn(HTMLFormElement.prototype, 'submit').mockImplementation(() => undefined)
    mountFirstPage(regionForm)

    submit('#save')
    await settle()

    expect(native).not.toHaveBeenCalled()
    expect(notice()?.textContent).toContain('Vérifiez si l\'envoi a été pris en compte')
  })

  it('leaves the form to the browser when the network is there but the answer cannot be read (SSO)', async () => {
    online = true
    vi.stubGlobal('fetch', vi.fn(async () => { throw new TypeError('Failed to fetch') }))
    const native = vi.spyOn(HTMLFormElement.prototype, 'submit').mockImplementation(() => undefined)
    mountFirstPage(regionForm)

    submit('#save')
    await settle()

    expect(native).toHaveBeenCalledOnce()
    expect(notice()).toBeNull()
  })

  it('keeps the page when a link cannot be opened, and its address after Back', async () => {
    online = true
    stubServer({ '/users': { html: pageHtml('Benevoles', '<h1>Liste</h1><a id="next" href="/next">Suite</a>') } })
    mountFirstPage('<a id="to-users" href="/users">Benevoles</a>')
    click('#to-users')
    await settle()

    online = false
    vi.stubGlobal('fetch', vi.fn(async () => { throw new TypeError('Failed to fetch') }))
    click('#next')
    await settle()
    expect(loads).not.toHaveBeenCalled()
    expect(notice()?.textContent).toContain('la page ne peut pas s\'ouvrir')

    history.back()
    await settle()
    expect(documentLoader.replace).not.toHaveBeenCalled()
    expect(location.pathname).toBe('/users')
    expect(document.querySelector('main h1')?.textContent).toBe('Liste')
  })
})

describe("registerPrisme navigation: 'swap', events around a page change", () => {
  function listenOnce(name: 'prisme:before-navigate' | 'prisme:navigated', listener: (event: CustomEvent) => void) {
    document.addEventListener(name, listener as EventListener)
    onTestFinished(() => document.removeEventListener(name, listener as EventListener))
  }

  it('asks before following a link or a GET form, and stays when a listener refuses', async () => {
    const fetchMock = stubServer({ '/users': { html: pageHtml('Benevoles', '<h1>Liste</h1>') } })
    const asked: unknown[] = []
    listenOnce('prisme:before-navigate', (event) => { asked.push(event.detail); event.preventDefault() })
    mountFirstPage('<a id="to-users" href="/users">Benevoles</a><form action="/users"><button id="search">Chercher</button></form>')

    const event = click('#to-users')
    submit('#search')
    await settle()

    expect(event.defaultPrevented).toBe(true)
    expect(asked).toEqual([{ url: `${location.origin}/users`, type: 'link' }, { url: `${location.origin}/users`, type: 'form' }])
    expect(fetchMock).not.toHaveBeenCalled()
    expect(location.pathname).toBe('/')
  })

  it('puts the address back when Back is refused, and tells when a page is shown', async () => {
    stubServer({
      '/': { html: pageHtml('Accueil', '<h1>Accueil</h1>') },
      '/users': { html: pageHtml('Benevoles', '<h1>Liste</h1>') },
    })
    const shown = vi.fn()
    let refuses = false
    listenOnce('prisme:navigated', event => shown(event.detail.url))
    listenOnce('prisme:before-navigate', (event) => { if (refuses && event.detail.type === 'history') event.preventDefault() })
    mountFirstPage('<a id="to-users" href="/users">Benevoles</a>')
    click('#to-users')
    await settle()
    expect(shown.mock.calls).toEqual([[`${location.origin}/users`]])

    refuses = true
    history.back()
    await settle()
    expect(location.pathname).toBe('/users')
    expect(document.querySelector('main h1')?.textContent).toBe('Liste')

    refuses = false
    history.back()
    await settle()
    expect(location.pathname).toBe('/')
    expect(document.querySelector('main h1')?.textContent).toBe('Accueil')
  })

  it('leaves alone a link in a text being edited, not one in a text only shown', async () => {
    const fetchMock = stubServer({ '/users': { html: pageHtml('Benevoles', '<h1>Liste</h1>') } })
    mountFirstPage('<div contenteditable="true"><p><a id="edited" href="/users">Benevoles</a></p></div><div contenteditable="false"><a id="shown" href="/users">Benevoles</a></div>')

    const event = click('#edited')
    expect(event.defaultPrevented).toBe(false)
    event.preventDefault()
    expect(fetchMock).not.toHaveBeenCalled()

    expect(click('#shown').defaultPrevented).toBe(true)
    await settle()
  })

  it('keeps the page shown after Back then Forward, before the previous page came', async () => {
    let answerHome!: (response: Response) => void
    vi.stubGlobal('fetch', vi.fn((url: string, init: RequestInit) => new URL(url).pathname === '/users'
      ? Promise.resolve(new Response(pageHtml('Benevoles', '<h1>Liste</h1>'), { headers: { 'content-type': 'text/html' } }))
      : new Promise<Response>((resolve, reject) => {
          answerHome = resolve
          init.signal?.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')))
        })))
    mountFirstPage('<a id="to-users" href="/users">Benevoles</a>')
    click('#to-users')
    await settle()

    history.back()
    await settle()
    history.forward()
    await settle()
    answerHome(new Response(pageHtml('Accueil', '<h1>Accueil</h1>'), { headers: { 'content-type': 'text/html' } }))
    await settle()

    expect(location.pathname).toBe('/users')
    expect(document.querySelector('main h1')?.textContent).toBe('Liste')
    expect(document.title).toBe('Benevoles')
  })
})

describe("registerPrisme navigation: 'swap', feedback and touch", () => {
  it('marks the button of a form being sent, until its answer is handled', async () => {
    let answer!: (response: Response) => void
    vi.stubGlobal('fetch', vi.fn(() => new Promise<Response>((resolve) => { answer = resolve })))
    vi.stubGlobal('URL', Object.assign(URL, { createObjectURL: vi.fn(() => 'blob:x'), revokeObjectURL: vi.fn() }))
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined)
    mountFirstPage('<form method="POST" action="/export"><button id="export">Exporter</button><button id="other">Autre</button></form>')

    submit('#export')
    await settle()
    const button = document.getElementById('export')!
    expect(button.hasAttribute('data-prisme-submitting')).toBe(true)
    expect(button.getAttribute('aria-disabled')).toBe('true')
    expect(document.getElementById('other')!.hasAttribute('data-prisme-submitting')).toBe(false)

    answer(new Response('a,b', { headers: { 'content-type': 'text/csv' } }))
    await settle()
    expect(button.hasAttribute('data-prisme-submitting')).toBe(false)
    expect(button.hasAttribute('aria-disabled')).toBe(false)
  })

  it('keeps the form busy while the browser loads a page that cannot be swapped, until it comes back', async () => {
    const fetchMock = stubFormServer({
      'POST /regions': { redirectTo: '/map' },
      'GET /map': { html: pageHtml('Carte', '<h1>Carte</h1>', '<script src="/map.js"></script>') },
    })
    mountFirstPage(regionForm)

    submit('#save')
    await settle()
    const button = document.getElementById('save')!
    expect(loads).toHaveBeenCalledOnce()
    expect(button.getAttribute('aria-disabled')).toBe('true')
    expect(document.querySelector('form')!.getAttribute('aria-busy')).toBe('true')
    submit('#save')
    await settle()
    expect(fetchMock).toHaveBeenCalledTimes(1)

    window.dispatchEvent(Object.assign(new Event('pageshow'), { persisted: true }))
    expect(button.hasAttribute('aria-disabled')).toBe(false)
    expect(document.querySelector('form')!.hasAttribute('aria-busy')).toBe(false)
  })
})

describe("registerPrisme navigation: 'swap', pages fetched ahead", () => {
  function mountWithPrefetch(content: string) {
    document.body.innerHTML = new DOMParser().parseFromString(pageHtml('Accueil', content), 'text/html').body.innerHTML
    const app = createApp({})
    app.component('ShellCounter', ShellCounter)
    registerPrisme(app, { navigation: 'swap', prefetch: 'prefetch', preload: false, transitions: false, measure: false })
    app.mount('#app')
    mountedApp = app
  }

  function pointer(type: string, selector: string, pointerType: string, clientY = 0) {
    const event = Object.assign(new Event(type, { bubbles: true }), { pointerType, clientX: 0, clientY })
    document.querySelector(selector)!.dispatchEvent(event)
  }

  const wait = (delay: number) => new Promise(resolve => setTimeout(resolve, delay))
  const regionsLink = '<a id="regions" href="/regions">Regions</a>'
  const regions = { '/regions': { html: pageHtml('Regions', '<h1>Regions</h1>') } }

  it('fetches a link a finger stays on, not on a mouse press', async () => {
    const fetchMock = stubServer(regions)
    mountWithPrefetch(regionsLink)

    pointer('pointerdown', '#regions', 'mouse')
    await wait(100)
    expect(fetchMock).not.toHaveBeenCalled()
    pointer('pointerdown', '#regions', 'touch')
    // A finger is never quite still.
    pointer('pointermove', '#regions', 'touch', 2)
    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1))

    click('#regions')
    await settle()
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(document.querySelector('main h1')?.textContent).toBe('Regions')
  })

  it('fetches nothing when the finger scrolls the page from a link', async () => {
    const fetchMock = stubServer(regions)
    mountWithPrefetch(regionsLink)

    pointer('pointerover', '#regions', 'touch')
    pointer('pointerdown', '#regions', 'touch')
    await wait(30)
    pointer('pointermove', '#regions', 'touch', -10)
    // The browser only takes the gesture over later (measured: 50 to 130 ms after the press).
    await wait(100)
    pointer('pointercancel', '#regions', 'touch')
    await wait(50)

    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('asks once for a link clicked before the hover delay', async () => {
    // Still on its way when the delay ends.
    const fetchMock = vi.fn(() => new Promise<Response>(() => undefined))
    vi.stubGlobal('fetch', fetchMock)
    mountWithPrefetch(regionsLink)

    pointer('pointerover', '#regions', 'mouse')
    click('#regions')
    await wait(120)

    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('tells the server a page is fetched ahead, not one that is opened', async () => {
    const fetchMock = stubServer({ ...regions, '/users': { html: pageHtml('Benevoles', '') } })
    mountWithPrefetch(`${regionsLink}<a id="users" href="/users">Benevoles</a>`)

    pointer('pointerover', '#regions', 'mouse')
    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1))
    click('#users')
    await settle()

    const purposes = (fetchMock.mock.calls as unknown as Array<[string, RequestInit]>).map(([, init]) => (init.headers as Record<string, string>).Purpose)
    expect(purposes).toEqual(['prefetch', undefined])
  })

  it('fetches nothing ahead with Save-Data', async () => {
    Object.defineProperty(navigator, 'connection', { value: { saveData: true }, configurable: true })
    onTestFinished(() => { delete (navigator as { connection?: unknown }).connection })
    const fetchMock = stubServer(regions)
    mountWithPrefetch(regionsLink)

    pointer('pointerover', '#regions', 'mouse')
    await wait(120)

    expect(fetchMock).not.toHaveBeenCalled()
  })

  it.each([
    '/formations/12/export', '/formations/12/export?any_size=1', '/receipts/4/pdf/download', '/documents/3/recu.PDF', '/import-guide/formation.json',
  ])('leaves the file %s to the browser, which asks for it once', async (href) => {
    const fetchMock = stubServer({})
    mountWithPrefetch(`<a id="file" href="${href}">Fichier</a>`)

    pointer('pointerover', '#file', 'mouse')
    await wait(120)
    const event = click('#file')
    expect(event.defaultPrevented).toBe(false)
    event.preventDefault()

    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('still opens without reloading a page whose address only looks like a file', async () => {
    const fetchMock = stubServer({ '/exports': { html: pageHtml('Exports', '<h1>Exports</h1>') } })
    mountWithPrefetch('<a id="exports" href="/exports">Exports</a>')

    expect(click('#exports').defaultPrevented).toBe(true)
    await settle()
    expect(fetchMock).toHaveBeenCalledOnce()
    expect(document.querySelector('main h1')?.textContent).toBe('Exports')
  })

  it('leaves to the browser an export sent with its filters', () => {
    const fetchMock = stubServer({})
    mountWithPrefetch('<form action="/activity/export"><input name="year" value="2026"><button id="send">Exporter</button></form>')
    let prevented = true
    window.addEventListener('submit', (event) => {
      prevented = event.defaultPrevented
      event.preventDefault()
    }, { once: true })

    submit('#send')

    expect(prevented).toBe(false)
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('does not download to the end a file its address did not tell', async () => {
    const cancel = vi.fn()
    vi.stubGlobal('fetch', vi.fn(async () => new Response(new ReadableStream({ cancel }), { headers: { 'content-type': 'application/zip' } })))
    mountWithPrefetch('<a id="report" href="/report">Rapport</a>')

    click('#report')
    await settle()

    expect(cancel).toHaveBeenCalledOnce()
    expect(loads).toHaveBeenCalledOnce()
  })
})

describe("registerPrisme navigation: 'swap', a session that has ended", () => {
  const signInPage = pageHtml('Connexion', '<div data-prisme-signed-out><h1>Connectez-vous</h1><form method="POST" action="/login"><input name="email"><button id="sign-in">Entrer</button></form></div>')

  it('keeps the filled form when it leads to the sign-in page, and renews it once signed in', async () => {
    // Laravel 13 takes a same-origin POST without a CSRF error: a redirect to the login, no 419.
    const routes: Record<string, Answer> = {
      'POST /regions': { redirectTo: '/login' },
      'GET /': { html: signInPage },
      'GET /login': { html: signInPage },
    }
    const fetchMock = stubFormServer(routes)
    mountFirstPage(regionForm)
    nameField().value = 'mon long texte'
    const failed = vi.fn()
    document.addEventListener('prisme:submit-failed', failed, { once: true })

    submit('#save')
    await settle()

    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(nameField().value).toBe('mon long texte')
    expect(location.pathname).toBe('/')
    expect(notice()?.querySelector('a')?.textContent).toBe('Se reconnecter dans un nouvel onglet')
    expect(failed.mock.calls[0][0].detail).toMatchObject({ status: 419, redirected: false })

    // Back without signing in: the page of the form still answers with the sign-in page.
    window.dispatchEvent(new Event('focus'))
    await settle()
    expect(notice()?.textContent).toContain('Votre session a pris fin')

    routes['GET /'] = { html: pageHtml('Nouvelle region', regionForm.replace('csrf-1', 'csrf-2')) }
    window.dispatchEvent(new Event('focus'))
    await settle()
    expect(notice()?.textContent).toContain('vous pouvez renvoyer')
    expect(document.querySelector<HTMLInputElement>('input[name="_token"]')!.value).toBe('csrf-2')
  })

  it('shows the sign-in page again after a refused sign-in, and any page without the mark', async () => {
    const routes: Record<string, Answer> = { 'POST /login': { redirectTo: '/login' }, 'GET /login': { html: signInPage } }
    stubFormServer(routes)
    history.replaceState(null, '', '/login')
    mountFirstPage('<div data-prisme-signed-out><form method="POST" action="/login"><button id="sign-in">Entrer</button></form></div>')

    submit('#sign-in')
    await settle()

    expect(notice()).toBeNull()
    expect(document.querySelector('main h1')?.textContent).toBe('Connectez-vous')

    mountedApp?.unmount()
    routes['POST /regions'] = { redirectTo: '/login' }
    routes['GET /login'] = { html: signInPage.replace('data-prisme-signed-out', '') }
    mountFirstPage(regionForm)
    submit('#save')
    await settle()
    expect(notice()).toBeNull()
    expect(document.querySelector('main h1')?.textContent).toBe('Connectez-vous')
  })

  it('keeps the filled form when the session ended on an SSO of another site, without sending it again', async () => {
    const fetchMock = vi.fn(async (_url: string, init: RequestInit = {}) => {
      if (init.redirect !== 'manual') throw new TypeError('Failed to fetch')
      return Object.defineProperty(new Response(null), 'type', { value: 'opaqueredirect' })
    })
    vi.stubGlobal('fetch', fetchMock)
    const native = vi.spyOn(HTMLFormElement.prototype, 'submit').mockImplementation(() => undefined)
    mountFirstPage(regionForm)
    nameField().value = 'mon long texte'

    submit('#save')
    await settle()

    expect(native).not.toHaveBeenCalled()
    expect(nameField().value).toBe('mon long texte')
    expect(notice()?.textContent).toContain('Votre session a pris fin')
  })

  it('leaves to the browser a form that leads to another site while its own page still opens', async () => {
    vi.stubGlobal('fetch', vi.fn(async (_url: string, init: RequestInit = {}) => {
      if (init.method === 'POST') throw new TypeError('Failed to fetch')
      return new Response(pageHtml('Nouvelle region', regionForm), { headers: { 'content-type': 'text/html' } })
    }))
    const native = vi.spyOn(HTMLFormElement.prototype, 'submit').mockImplementation(() => undefined)
    mountFirstPage(regionForm)

    submit('#save')
    await settle()

    expect(native).toHaveBeenCalledOnce()
    expect(notice()).toBeNull()
  })
})

describe("registerPrisme navigation: 'swap', the button of the app", () => {
  it('never puts back the aria-disabled of a loading state the app has released', async () => {
    stubFormServer({ 'POST /regions': { status: 409, html: laravelError(409, 'Deja pris.') } })
    const sending = ref(false)
    const release = () => { sending.value = false }
    document.addEventListener('prisme:submit-failed', release)
    onTestFinished(() => document.removeEventListener('prisme:submit-failed', release))
    document.body.innerHTML = '<div id="app"><main><app-form></app-form></main></div>'
    const app = createApp({})
    app.component('AppForm', defineComponent({
      setup: () => () => h('form', { method: 'POST', action: '/regions' }, h(PrButton, { id: 'send', type: 'submit', loading: sending.value }, () => 'Envoyer')),
    }))
    registerPrisme(app, { prefetch: false, preload: false, transitions: false, measure: false })
    app.mount('#app')
    mountedApp = app
    const button = document.getElementById('send') as HTMLButtonElement

    // A real click lets Vue render between the handler of the form and the one of Prisme.
    sending.value = true
    await nextTick()
    expect(button.getAttribute('aria-disabled')).toBe('true')
    button.form!.requestSubmit()
    await settle()

    expect(notice()).not.toBeNull()
    expect(button.hasAttribute('aria-disabled')).toBe(false)
  })
})

describe("registerPrisme navigation: 'swap', where the page is after a form", () => {
  const sendForm = async (answer: string, path = '/create') => {
    stubFormServer({ 'POST /regions': { redirectTo: path }, [`GET ${path}`]: { html: pageHtml('Nouvelle region', answer) } })
    history.replaceState(null, '', '/create')
    mountFirstPage(regionForm)
    mountedApp!.component('PrCheckboxGroup', PrCheckboxGroup)
    submit('#save')
    await settle()
  }

  it('goes to the message marked data-prisme-focus, unless a field is in error', async () => {
    await sendForm('<p id="done" data-prisme-focus>Bien envoye</p><input id="name">')
    expect(document.activeElement?.id).toBe('done')
    mountedApp!.unmount()

    await sendForm('<p id="done" data-prisme-focus>Bien envoye</p><input id="name" aria-invalid="true">')
    expect(document.activeElement?.id).toBe('name')
  })

  it('stays where it is without the mark', async () => {
    await sendForm('<p id="done">Bien envoye</p>')
    expect(document.activeElement?.tagName).toBe('MAIN')
  })

  it('focuses the first control of a group in error', async () => {
    await sendForm('<pr-checkbox-group label="Jours" error="Choisissez un jour" :options="[{ label: \'Lundi\', value: \'1\' }]"></pr-checkbox-group><input id="name" aria-invalid="true">')
    const group = document.querySelector('[aria-invalid="true"]')!
    expect(group.id).not.toBe('name')
    expect(group.contains(document.activeElement)).toBe(true)
  })
})

describe("registerPrisme navigation: 'swap', scroll positions", () => {
  let scrollY = 0
  const read = (position: number) => {
    scrollY = position
    window.dispatchEvent(new Event('scroll'))
  }

  beforeEach(() => {
    scrollY = 0
    vi.spyOn(window, 'scrollY', 'get').mockImplementation(() => scrollY)
    scrollTo.mockImplementation(((x: number | ScrollToOptions, y?: number) => { read(typeof x === 'object' ? x.top! : y!) }) as typeof window.scrollTo)
  })

  it('opens a reloaded page where it was read, once it is tall enough', async () => {
    let grow!: () => void
    vi.stubGlobal('ResizeObserver', class { constructor(callback: () => void) { grow = callback } observe() {} disconnect() {} })
    mountFirstPage('<h1>Accueil</h1>')
    read(900)
    window.dispatchEvent(new Event('pagehide'))
    mountedApp!.unmount()

    let height = 300
    scrollY = 0
    scrollTo.mockImplementation(((options: ScrollToOptions) => { scrollY = Math.min(options.top!, height) }) as typeof window.scrollTo)
    mountFirstPage('<h1>Accueil</h1>')
    await settle()
    expect(scrollY).toBe(300)
    height = 2000
    grow()
    expect(scrollY).toBe(900)
  })

  it('keeps the reading position when the page is reloaded again before it is tall enough', async () => {
    vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} })
    mountFirstPage('<h1>Accueil</h1>')
    read(900)
    window.dispatchEvent(new Event('pagehide'))
    mountedApp!.unmount()

    let height = 300
    scrollTo.mockImplementation(((options: ScrollToOptions) => read(Math.min(options.top!, height))) as typeof window.scrollTo)
    scrollY = 0
    mountFirstPage('<h1>Accueil</h1>')
    await settle()
    expect(scrollY).toBe(300)
    window.dispatchEvent(new Event('pagehide'))
    mountedApp!.unmount()

    height = 2000
    scrollY = 0
    mountFirstPage('<h1>Accueil</h1>')
    await settle()
    expect(scrollY).toBe(900)

    // Back where it was, the page records what is read again.
    read(1200)
    window.dispatchEvent(new Event('pagehide'))
    mountedApp!.unmount()
    scrollY = 0
    mountFirstPage('<h1>Accueil</h1>')
    await settle()
    expect(scrollY).toBe(1200)
  })

  it('goes back to the top after an anchor followed without scrolling first', async () => {
    stubServer({ '/users': { html: pageHtml('Benevoles', '<h1>Liste</h1>') } })
    // The browser only tells about a scroll that moves the page.
    scrollTo.mockImplementation(((x: number | ScrollToOptions, y?: number) => {
      const top = typeof x === 'object' ? x.top! : y!
      if (top !== scrollY) read(top)
    }) as typeof window.scrollTo)
    const followAnchorAndGoBack = async () => {
      location.hash = '#sec'
      read(2323)
      await settle()
      history.back()
      await settle()
    }

    mountFirstPage('<h1>Accueil</h1><a id="to-users" href="/users">Benevoles</a>')
    await followAnchorAndGoBack()
    expect(scrollY).toBe(0)

    click('#to-users')
    await settle()
    expect(document.title).toBe('Benevoles')
    await followAnchorAndGoBack()
    expect(scrollY).toBe(0)
  })

  it('opens a new page at the top, not where another was read', async () => {
    mountFirstPage('<h1>Accueil</h1>')
    read(900)
    window.dispatchEvent(new Event('pagehide'))
    mountedApp!.unmount()

    history.pushState(null, '', '/other')
    scrollY = 0
    mountFirstPage('<h1>Autre</h1>')
    await settle()
    expect(scrollY).toBe(0)
  })

  it('finds each page again with Back then Forward, and each side of an anchor', async () => {
    stubServer({
      '/': { html: pageHtml('Accueil', '<h1>Accueil</h1>') },
      '/users': { html: pageHtml('Benevoles', '<h1>Liste</h1>') },
    })
    mountFirstPage('<h1>Accueil</h1><a id="to-users" href="/users">Benevoles</a>')
    read(900)
    click('#to-users')
    await settle()
    expect(scrollY).toBe(0)
    read(700)

    history.back()
    await settle()
    expect(document.title).toBe('Accueil')
    expect(scrollY).toBe(900)
    history.forward()
    await settle()
    expect(document.title).toBe('Benevoles')
    expect(scrollY).toBe(700)

    location.hash = '#sec'
    read(2323)
    await settle()
    history.back()
    await settle()
    expect(scrollY).toBe(700)
    history.forward()
    await settle()
    expect(scrollY).toBe(2323)
  })
})
