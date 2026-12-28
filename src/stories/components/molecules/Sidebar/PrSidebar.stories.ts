import type { Meta, StoryObj } from '@storybook/vue3-vite'
import {
  Bell,
  Building2,
  CalendarDays,
  FileText,
  FolderKanban,
  GraduationCap,
  House,
  Settings,
  Shield,
  ShieldCheck,
  SlidersHorizontal,
  Users,
} from '@lucide/vue'
import { expect, userEvent, waitFor, within } from 'storybook/test'
import { ref } from 'vue'
import {
  PrAppShell,
  PrBadge,
  PrButton,
  PrCard,
  PrNavbar,
  PrNavbarUserMenu,
  PrSidebar,
  PrSidebarItem,
  PrSidebarSection,
  PrThemeToggle,
} from '../../../../index'
import '../../navigation.stories.css'

const meta = {
  title: 'Navigation/Sidebar',
  component: PrSidebar,
  tags: ['autodocs'],
  parameters: {
    prLayout: 'fullscreen',
    viewport: {
      options: {
        phone: { name: 'Phone', styles: { width: '390px', height: '844px' } },
        smallPhone: { name: 'Small phone', styles: { width: '320px', height: '640px' } },
        phoneOnItsSide: { name: 'Phone on its side', styles: { width: '667px', height: '375px' } },
        breakpoint: { name: '780 px sharp', styles: { width: '780px', height: '700px' } },
      },
    },
  },
} satisfies Meta<typeof PrSidebar>

export default meta
type Story = StoryObj<typeof meta>

function createNavigationStorySetup(initialPath = '/') {
  const activePath = ref(initialPath)

  function isActive(path: string) {
    return activePath.value === path
  }

  function handleStoryNavigation(event: MouseEvent) {
    const target = event.target as Element | null
    const link = target?.closest('a[href]')
    const href = link?.getAttribute('href')

    if (!href?.startsWith('/')) {
      return
    }

    event.preventDefault()
    activePath.value = href
  }

  return {
    activePath,
    Bell,
    Building2,
    CalendarDays,
    FileText,
    FolderKanban,
    GraduationCap,
    House,
    Settings,
    Shield,
    ShieldCheck,
    SlidersHorizontal,
    Users,
    handleStoryNavigation,
    isActive,
  }
}

function shellStory(sidebar: string, content = defaultContent(), initialPath = '/') {
  return {
    components: {
      PrAppShell,
      PrBadge,
      PrButton,
      PrCard,
      PrNavbar,
      PrSidebar,
      PrSidebarItem,
      PrSidebarSection,
    },
    setup() {
      return createNavigationStorySetup(initialPath)
    },
    template: `
      <div class="nav-story-shell" @click.capture="handleStoryNavigation">
        <PrAppShell>
          <template #navbar><PrNavbar brand-label="OREMIS" /></template>
          <template #sidebar>${sidebar}</template>
          ${content}
        </PrAppShell>
      </div>
    `,
  }
}

function defaultContent() {
  return `
    <div class="nav-story-content">
      <h1 class="nav-story-title">Contenu applicatif</h1>
      <p class="nav-story-muted">La sidebar garde uniquement des entrées de navigation.</p>
    </div>
  `
}

const defaultSidebar = `
  <PrSidebar>
    <PrSidebarItem :icon="House" label="Tableau de bord" href="/" :active="isActive('/')" />
    <PrSidebarItem :icon="Users" label="Membres" href="/members" :active="isActive('/members')" />
    <PrSidebarItem :icon="CalendarDays" label="Evénements" href="/events" :active="isActive('/events')" />
  </PrSidebar>
`

const describedSidebar = `
  <PrSidebar>
    <PrSidebarItem
      :icon="House"
      label="Tableau de bord"
      description="Vue générale de l'application"
      href="/"
      :active="isActive('/')"
    />
    <PrSidebarItem
      :icon="Users"
      label="Membres"
      description="Profils, qualifications et statuts"
      href="/members"
      :active="isActive('/members')"
    />
    <PrSidebarItem
      :icon="CalendarDays"
      label="Evénements"
      description="Sessions, présences et inscriptions"
      href="/events"
      :active="isActive('/events')"
    />
  </PrSidebar>
`

export const Default: Story = {
  render: () => shellStory(defaultSidebar),
}

export const WithDescriptions: Story = {
  render: () => shellStory(describedSidebar),
}

export const WithSubmenu: Story = {
  render: () => shellStory(`
    <PrSidebar>
      <PrSidebarItem :icon="House" label="Tableau de bord" description="Vue générale" href="/" :active="isActive('/')" />
      <PrSidebarItem :icon="Users" label="Membres" description="Profils et statuts" href="/members" :active="isActive('/members')" />
      <PrSidebarItem :icon="Shield" label="Utilisateurs" description="Comptes et permissions" href="/admin/users" :active="isActive('/admin/users')" />
      <PrSidebarItem
        :icon="Settings"
        label="Paramètres"
        description="Configuration"
        default-expanded
      >
        <PrSidebarItem
          :icon="SlidersHorizontal"
          label="Général"
          description="Configuration générale"
          href="/settings/general"
          :active="isActive('/settings/general')"
        />
        <PrSidebarItem
          :icon="ShieldCheck"
          label="Sécurité"
          description="Accès et authentification"
          href="/settings/security"
          :active="isActive('/settings/security')"
        />
        <PrSidebarItem
          :icon="Bell"
          label="Notifications"
          description="Préférences de notifications"
          href="/settings/notifications"
          :active="isActive('/settings/notifications')"
        />
      </PrSidebarItem>
    </PrSidebar>
  `, defaultContent(), '/settings/security'),
}

export const WithSections: Story = {
  name: 'With sections',
  render: () => shellStory(`
    <PrSidebar>
      <PrSidebarSection label="Association">
        <PrSidebarItem :icon="House" label="Tableau de bord" href="/" :active="isActive('/')" />
        <PrSidebarItem :icon="Users" label="Membres" href="/members" :active="isActive('/members')" />
        <PrSidebarItem :icon="CalendarDays" label="Evénements" href="/events" :active="isActive('/events')" />
      </PrSidebarSection>
      <PrSidebarSection label="Administration">
        <PrSidebarItem :icon="Shield" label="Utilisateurs" href="/admin/users" :active="isActive('/admin/users')" />
        <PrSidebarItem :icon="Settings" label="Paramètres" href="/settings" :active="isActive('/settings')" />
      </PrSidebarSection>
    </PrSidebar>
  `),
}

export const WithBadges: Story = {
  name: 'With notification badges',
  render: () => shellStory(`
    <PrSidebar>
      <PrSidebarItem :icon="House" label="Tableau de bord" href="/" :active="isActive('/')" />
      <PrSidebarItem :icon="Users" label="Membres" href="/members" :active="isActive('/members')" :badge-count="3" />
      <PrSidebarItem :icon="CalendarDays" label="Evénements" href="/events" :active="isActive('/events')" :badge-count="128" />
      <PrSidebarItem :icon="Bell" label="Notifications" href="/notifications" :active="isActive('/notifications')" badge-dot />
      <PrSidebarItem :icon="Settings" label="Paramètres" description="Configuration" default-expanded>
        <PrSidebarItem :icon="ShieldCheck" label="Sécurité" description="Accès et authentification" href="/settings/security" :active="isActive('/settings/security')" :badge-count="1" />
      </PrSidebarItem>
    </PrSidebar>
  `),
}

export const ActiveStates: Story = {
  render: () => shellStory(`
    <PrSidebar>
      <PrSidebarItem :icon="House" label="Tableau de bord" description="Vue générale" href="/" :active="isActive('/')" />
      <PrSidebarItem :icon="Users" label="Membres" description="Gestion des membres" href="/members" :active="isActive('/members')" />
      <PrSidebarItem :icon="CalendarDays" label="Evénements" description="Sessions à venir" href="/events" :active="isActive('/events')" />
      <PrSidebarItem :icon="Settings" label="Paramètres" description="Configuration" default-expanded>
        <PrSidebarItem :icon="SlidersHorizontal" label="Général" description="Configuration générale" href="/settings/general" :active="isActive('/settings/general')" />
        <PrSidebarItem :icon="ShieldCheck" label="Sécurité" description="Accès et authentification" href="/settings/security" :active="isActive('/settings/security')" />
      </PrSidebarItem>
    </PrSidebar>
  `, defaultContent(), '/members'),
}

export const Collapsed: Story = {
  render: () => ({
    components: {
      PrAppShell,
      PrNavbar,
      PrSidebar,
      PrSidebarItem,
    },
    setup() {
      return createNavigationStorySetup('/')
    },
    template: `
      <div class="nav-story-shell" @click.capture="handleStoryNavigation">
        <PrAppShell default-collapsed>
          <template #navbar><PrNavbar brand-label="OREMIS" /></template>
          <template #sidebar>
            <PrSidebar>
              <PrSidebarItem :icon="House" label="Tableau de bord" description="Vue générale" href="/" :active="isActive('/')" />
              <PrSidebarItem :icon="Users" label="Membres" description="Gestion des membres" href="/members" :active="isActive('/members')" />
              <PrSidebarItem :icon="CalendarDays" label="Evénements" description="Planning" href="/events" :active="isActive('/events')" />
              <PrSidebarItem :icon="Shield" label="Utilisateurs" description="Comptes et permissions" href="/admin/users" :active="isActive('/admin/users')" />
              <PrSidebarItem :icon="Settings" label="Paramètres" description="Configuration" default-expanded>
                <PrSidebarItem :icon="SlidersHorizontal" label="Général" description="Configuration générale" href="/settings/general" :active="isActive('/settings/general')" />
              </PrSidebarItem>
            </PrSidebar>
          </template>
          ${defaultContent()}
        </PrAppShell>
      </div>
    `,
  }),
  // The label of an icon shows in a tooltip on keyboard focus, not only on hover (RGAA 10.4).
  play: async ({ canvasElement }) => {
    const members = within(canvasElement).getByRole('link', { name: /Membres/ })
    // As a keyboard user does: the tooltip opens on a visible focus.
    for (let step = 0; step < 15 && document.activeElement !== members; step += 1) await userEvent.tab()
    await expect(members).toHaveFocus()
    await waitFor(() => expect(document.querySelector('.pr-tooltip')).toHaveTextContent('Membres'))
    await expect(members).not.toHaveAttribute('title')
  },
}

export const Standalone: Story = {
  name: 'Standalone (no PrAppShell)',
  render: () => ({
    components: {
      PrSidebar,
      PrSidebarItem,
    },
    setup() {
      const collapsed = ref(false)
      return { collapsed, ...createNavigationStorySetup('/') }
    },
    template: `
      <div class="nav-story-shell" style="grid-template-rows: minmax(0, 1fr);" @click.capture="handleStoryNavigation">
        <div style="display: grid; grid-template-columns: minmax(var(--pr-sidebar-collapsed-width), auto) minmax(0, 1fr); min-height: 100%;">
          <PrSidebar v-model:collapsed="collapsed">
            <PrSidebarItem :icon="House" label="Tableau de bord" href="/" :active="isActive('/')" />
            <PrSidebarItem :icon="Users" label="Membres" href="/members" :active="isActive('/members')" />
            <PrSidebarItem :icon="CalendarDays" label="Evénements" href="/events" :active="isActive('/events')" />
          </PrSidebar>
          <div class="nav-story-content">
            <h1 class="nav-story-title">Composition libre</h1>
            <p class="nav-story-muted">PrSidebar gère ici son propre état de collapse (v-model:collapsed), sans PrAppShell.</p>
          </div>
        </div>
      </div>
    `,
  }),
}

export const CompleteExample: Story = {
  name: 'Complete example',
  render: () => shellStory(`
    <PrSidebar>
      <PrSidebarItem :icon="House" label="Tableau de bord" description="Vue générale de l'application" href="/" :active="isActive('/')" />
      <PrSidebarItem :icon="Users" label="Membres" description="Profils, qualifications et statuts" href="/members" :active="isActive('/members')" />
      <PrSidebarItem :icon="CalendarDays" label="Evénements" description="Sessions, présences et inscriptions" href="/events" :active="isActive('/events')" />
      <PrSidebarItem :icon="GraduationCap" label="Formations" description="Parcours et validations" href="/training" :active="isActive('/training')" />
      <PrSidebarItem :icon="FileText" label="Documents" description="Référentiel documentaire" href="/documents" :active="isActive('/documents')" />
      <PrSidebarItem :icon="Shield" label="Utilisateurs" description="Comptes et permissions" href="/admin/users" :active="isActive('/admin/users')" />
      <PrSidebarItem :icon="Building2" label="Organisation" description="Entités et responsabilités" href="/organization" :active="isActive('/organization')" />
      <PrSidebarItem :icon="Settings" label="Paramètres" description="Configuration" default-expanded>
        <PrSidebarItem :icon="SlidersHorizontal" label="Général" description="Configuration générale" href="/settings/general" :active="isActive('/settings/general')" />
        <PrSidebarItem :icon="ShieldCheck" label="Sécurité" description="Accès et authentification" href="/settings/security" :active="isActive('/settings/security')" />
        <PrSidebarItem :icon="Bell" label="Notifications" description="Préférences de notifications" href="/settings/notifications" :active="isActive('/settings/notifications')" />
      </PrSidebarItem>

      <template #footer>
        <PrSidebarItem :icon="FolderKanban" label="Projet Prisme" description="Version 0.1.0" href="/prisme" :active="isActive('/prisme')" />
      </template>
    </PrSidebar>
  `,
  `
    <div class="nav-story-content">
      <header class="nav-story-header">
        <div>
          <h1 class="nav-story-title">Tableau de bord</h1>
          <p class="nav-story-muted">Vue opérationnelle d'une application OREMIS.</p>
        </div>
        <PrBadge variant="success">En ligne</PrBadge>
      </header>

      <div class="nav-story-grid">
        <PrCard class="nav-story-card">
          <span class="nav-story-muted">Membres actifs</span>
          <strong>1 284</strong>
        </PrCard>
        <PrCard class="nav-story-card">
          <span class="nav-story-muted">Evénements ouverts</span>
          <strong>42</strong>
        </PrCard>
        <PrCard class="nav-story-card">
          <span class="nav-story-muted">Formations</span>
          <strong>18</strong>
        </PrCard>
      </div>

      <PrCard>
        <div class="story-card-content">
          <h2>Activité récente</h2>
          <p>Cette composition sert de référence visuelle pour ajuster le shell Prisme.</p>
          <PrButton size="sm">Voir le détail</PrButton>
        </div>
      </PrCard>
    </div>
  `),
}

/** A real page: the shell alone, without the frame and the fixed heights of the stories above. */
function phonePage(sidebarProps = '', shellStyle = '', navbar = '<PrNavbar title="Safir" />') {
  return {
    components: { PrAppShell, PrNavbar, PrNavbarUserMenu, PrSidebar, PrSidebarItem, PrSidebarSection, PrThemeToggle },
    setup: () => createNavigationStorySetup('/'),
    template: `
      <PrAppShell style="${shellStyle}" @click.capture="handleStoryNavigation">
        <template #navbar>${navbar}</template>
        <template #sidebar>
          <PrSidebar ${sidebarProps}>
            <PrSidebarItem :icon="House" label="Tableau de bord" description="Ma journée" href="/" :active="isActive('/')" />
            <PrSidebarItem :icon="FolderKanban" label="Dossiers" default-expanded :badge-count="128">
              <PrSidebarItem :icon="Users" label="Mes dossiers" href="/mine" :active="isActive('/mine')" />
              <PrSidebarItem :icon="Bell" label="À attribuer" href="/unassigned" :active="isActive('/unassigned')" :badge-count="3" />
            </PrSidebarItem>
            <PrSidebarItem :icon="CalendarDays" label="Agenda" href="/agenda" :active="isActive('/agenda')" />
            <PrSidebarItem :icon="Settings" label="Paramètres" href="/settings" :active="isActive('/settings')" />
          </PrSidebar>
        </template>
        <h1 class="nav-story-title">Tableau de bord</h1>
        <p v-for="line in 30" :key="line">Rendez-vous de Camille MARTIN avec l'équipe du collège.</p>
      </PrAppShell>
    `,
  }
}

const box = (root: HTMLElement, selector: string) => root.querySelector(selector)!.getBoundingClientRect()

// The column of icons starts with « Menu », and an entry with sub-pages opens the menu on them.
export const PhoneRail: Story = {
  name: 'Phone: column of icons',
  globals: { viewport: { value: 'phone', isRotated: false } },
  render: () => phonePage(),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(box(canvasElement, '.pr-sidebar').width).toBe(70)
    const menu = canvas.getByRole('button', { name: 'Menu' })
    await expect(menu.getBoundingClientRect().top).toBe(60)
    await expect(menu.getBoundingClientRect().height).toBeGreaterThanOrEqual(44)
    // The counter, up to « 99+ », stays inside the column.
    await expect(box(canvasElement, '.pr-sidebar-item__badge').right).toBeLessThanOrEqual(70)

    await userEvent.click(canvas.getByRole('button', { name: /Dossiers/ }))
    await waitFor(() => expect(box(canvasElement, '.pr-sidebar').width).toBe(280))
    await expect(canvas.getByRole('link', { name: /Mes dossiers/ })).toBeVisible()

    await userEvent.click(canvas.getByRole('button', { name: 'Fermer le menu' }))
    await waitFor(() => expect(box(canvasElement, '.pr-sidebar').width).toBe(70))
  },
}

// `mobile="drawer"`: the page takes the full width, the menu opens from the navbar.
export const PhoneDrawer: Story = {
  name: 'Phone: drawer',
  globals: { viewport: { value: 'phone', isRotated: false } },
  render: () => phonePage('mobile="drawer"'),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const menu = await canvas.findByRole('button', { name: 'Menu' })
    await expect(menu.closest('.pr-navbar')).not.toBeNull()
    await expect(canvasElement.querySelector('.pr-sidebar')).not.toBeVisible()
    await expect(box(canvasElement, '.pr-app-shell__content').left).toBe(0)
    await expect(box(canvasElement, '.pr-app-shell__content').width).toBe(document.documentElement.clientWidth)

    await userEvent.click(menu)
    await expect(await canvas.findByRole('button', { name: 'Fermer le menu' })).toHaveFocus()
    await expect(canvas.getByRole('link', { name: 'Agenda' })).toBeVisible()
    await expect(box(canvasElement, '.pr-app-shell__content').left).toBe(0)

    // The same button closes it.
    await userEvent.click(menu)
    await waitFor(() => expect(canvasElement.querySelector('.pr-sidebar')).not.toBeVisible())

    await userEvent.click(menu)
    await userEvent.click(await canvas.findByRole('link', { name: 'Agenda' }))
    await waitFor(() => expect(canvasElement.querySelector('.pr-sidebar')).not.toBeVisible())
    await expect(menu).toHaveFocus()
  },
}

// Next to the « Menu » button, a long title gives way, never the logo.
export const SmallPhoneDrawer: Story = {
  name: 'Small phone: drawer, long title',
  globals: { viewport: { value: 'smallPhone', isRotated: false } },
  render: () => phonePage('mobile="drawer"', '', `
    <PrNavbar title="Formation · Espace staff" logo-src="/oremis-logo.svg" mobile-logo-src="/oremis-icon.svg" home-href="/">
      <PrThemeToggle />
      <PrNavbarUserMenu name="Camille MARTIN" email="camille.martin@example.org" />
    </PrNavbar>
  `),
  play: async ({ canvasElement }) => {
    await within(canvasElement).findByRole('button', { name: 'Menu' })
    await expect(box(canvasElement, '.pr-navbar__logo--mobile').width).toBe(36)
    await expect(document.documentElement.scrollWidth).toBe(window.innerWidth)
  },
}

// On a computer, `drawer` changes nothing.
export const DrawerOnDesktop: Story = {
  name: 'Drawer at 780 px',
  globals: { viewport: { value: 'breakpoint', isRotated: false } },
  render: () => phonePage('mobile="drawer"'),
  // 780 px sharp is a computer for the script as for the styles: the button folds the menu, with no backdrop.
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(window.innerWidth).toBe(780)
    await expect(canvas.queryByRole('button', { name: 'Menu' })).not.toBeInTheDocument()
    await expect(box(canvasElement, '.pr-sidebar').width).toBe(280)

    await userEvent.click(canvas.getByRole('button', { name: 'Réduire la navigation' }))
    await waitFor(() => expect(box(canvasElement, '.pr-sidebar').width).toBe(70))
    await expect(canvasElement.querySelector('.pr-sidebar__backdrop')).toBeNull()
  },
}

// Phone on its side, page scrolled: the navbar is gone, the open menu and its backdrop take the whole height.
export const PhoneOnItsSide: Story = {
  name: 'Phone on its side',
  globals: { viewport: { value: 'phoneOnItsSide', isRotated: false } },
  render: () => phonePage(),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    window.scrollTo(0, 300)
    await waitFor(() => expect(box(canvasElement, '.pr-sidebar').top).toBe(0))
    await userEvent.click(canvas.getByRole('button', { name: 'Menu' }))

    for (const selector of ['.pr-sidebar', '.pr-sidebar__backdrop']) {
      await expect(box(canvasElement, selector).top).toBe(0)
      await expect(box(canvasElement, selector).height).toBe(window.innerHeight)
    }
    // Navbar still there (page at the top): the menu covers it, its close button stays in reach.
    window.scrollTo(0, 0)
    const close = canvas.getByRole('button', { name: 'Fermer le menu' })
    const { left, top } = close.getBoundingClientRect()
    await waitFor(() => expect(close.contains(document.elementFromPoint(left + 20, top + 20))).toBe(true))
    await userEvent.click(close)
  },
}

// An app that fills the window and never scrolls (the chat): the column stays inside its row, nothing
// of it falls below the screen.
export const FixedHeightOnItsSide: Story = {
  name: 'Phone on its side, page that never scrolls',
  globals: { viewport: { value: 'phoneOnItsSide', isRotated: false } },
  render: () => phonePage('', 'height: 100dvh; overflow: hidden;'),
  play: async ({ canvasElement }) => {
    await expect(box(canvasElement, '.pr-sidebar').top).toBe(60)
    await expect(box(canvasElement, '.pr-sidebar').bottom).toBeLessThanOrEqual(window.innerHeight)
  },
}

// A phone with the text of the browser at 200 %: the open menu shows the names whole, on several lines.
export const PhoneLargeText: Story = {
  name: 'Phone: names whole in a large text',
  globals: { viewport: { value: 'phone', isRotated: false } },
  beforeEach: () => {
    document.documentElement.style.fontSize = '32px'
    return () => {
      document.documentElement.style.fontSize = ''
    }
  },
  render: () => shellStory(`
    <PrSidebar>
      <PrSidebarItem :icon="FileText" label="Toutes les demandes d'accompagnement en cours" description="Reçues, attribuées et terminées" href="/demandes" />
      <PrSidebarItem :icon="Users" label="Ajouter une personne à l'équipe" href="/equipe" default-expanded>
        <PrSidebarItem :icon="Building2" label="Coordonnateurs départementaux" href="/equipe/departements" />
      </PrSidebarItem>
    </PrSidebar>
  `),
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole('button', { name: 'Menu' }))
    // As wide as the screen allows, 48 px left beside it, once its opening is over.
    await waitFor(() => expect(box(canvasElement, '.pr-sidebar').width).toBe(342))
    const texts = canvasElement.querySelectorAll<HTMLElement>('.pr-sidebar-item__label, .pr-sidebar-item__description')
    await expect(texts).toHaveLength(4)
    // A missing line would be at least 30 px; the tight line height alone lets letters stick out by 2.
    for (const text of texts) {
      await expect(text.scrollHeight).toBeLessThan(text.clientHeight + 10)
      // A long word stays inside the menu.
      await expect(text.getBoundingClientRect().right).toBeLessThanOrEqual(box(canvasElement, '.pr-sidebar').right)
      await expect(text.scrollWidth).toBeLessThanOrEqual(text.clientWidth)
    }
  },
}
