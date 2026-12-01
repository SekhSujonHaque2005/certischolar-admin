import { lazy, Suspense, useEffect, useState, useSyncExternalStore } from 'react'
import { MotionConfig } from 'framer-motion'
import {
  BellRing, Building2, CalendarRange, ChevronLeft, ChevronRight, Database, FileCheck2,
  Gavel, GraduationCap, Inbox, KeyRound, LayoutDashboard, LayoutGrid, LifeBuoy, ListChecks,
  Scale, Search, Settings2, ShieldAlert, ShieldCheck, SlidersHorizontal, User, Users,
} from 'lucide-react'
import BrandMark from './BrandMark.jsx'
import config from './config.json'
import { WorkspaceTokenContext } from './Fields.jsx'
import { Notice } from './Resources.jsx'
import GlobalSearch from './ui/GlobalSearch.jsx'
import NotificationBell from './ui/NotificationBell.jsx'
import './workspace.css'

const Overview = lazy(() => import('./Overview.jsx'))
const VerificationsQueue = lazy(() => import('./VerificationsQueue.jsx'))
const SchemeLaunchWizard = lazy(() => import('./SchemeLaunchWizard.jsx'))
const UsersDirectory = lazy(() => import('./UsersDirectory.jsx'))
const Section = lazy(() => import('./Section.jsx'))
const ProfilePage = lazy(() => import('./ui/ProfilePage.jsx'))
const SettingsPage = lazy(() => import('./ui/SettingsPage.jsx'))

const NAV_GROUPS = [
  {
    label: 'SCHOLARSHIPS & VERIFICATION',
    items: [
      { slug: 'verifications', title: 'Verification Queue', icon: ShieldCheck, lead: 'Review and approve student, partner trust, and staff verification documents.' },
      { slug: 'launch-scheme', title: 'Launch Scheme', icon: GraduationCap, lead: 'Guided scholarship creation, editing, banner media, and document checklists.' },
      { slug: 'schemes', title: 'Scheme Governance', icon: LayoutGrid, lead: 'Manage scholarship programs, updates, and dual-admin approvals.' },
      { slug: 'cycles', title: 'Academic Cycles', icon: CalendarRange, lead: 'Manage active scholarship cycles and cutoff windows.' },
      { slug: 'policy', title: 'Policy & Scoring', icon: Scale, lead: 'Configure eligibility rules, simulations, rankings, and circulars.' },
    ],
  },
  {
    label: 'USERS & PARTNERS',
    items: [
      { slug: 'users', title: 'Students & Users', icon: Users, lead: 'Full-control directory: provision, edit, verify, suspend, or reset any user.' },
      { slug: 'staff', title: 'Staff & Invites', icon: KeyRound, lead: 'Provision reviewers, committee officers, and audit staff invitations.' },
      { slug: 'partners', title: 'Partner Trusts', icon: Building2, lead: 'Verify external CSR agencies, domain trust, and grant authorities.' },
      { slug: 'moderation', title: 'Listing Moderation', icon: ShieldAlert, lead: 'Inspect and approve external partner scholarship opportunities.' },
      { slug: 'inbox', title: 'Dispatch & Alerts', icon: Inbox, lead: 'System inbox alerts and operational notifications.' },
    ],
  },
  {
    label: 'OPERATIONS & GOVERNANCE',
    items: [
      { slug: 'applications', title: 'Applications', icon: FileCheck2, lead: 'Review tenant applications, reviewer assignments, and escalations.' },
      { slug: 'appeals', title: 'Appeals', icon: Gavel, lead: 'Adjudicate student reconsideration requests and committee escalations.' },
      { slug: 'verification', title: 'Credential Checks', icon: BellRing, lead: 'Monitor OCR extraction profiles, source checks, and digital signatures.' },
      { slug: 'sources', title: 'Document Sources', icon: Database, lead: 'Inspect external document verification providers and OCR test harnesses.' },
      { slug: 'audit', title: 'Audit & Funnel', icon: ListChecks, lead: 'Immutable ledger events, cohort reports, and funnel exports.' },
      { slug: 'support', title: 'Support & Holds', icon: LifeBuoy, lead: 'Handle student support cases, grievances, and DPDP legal holds.' },
      { slug: 'operations', title: 'Operations & SLA', icon: SlidersHorizontal, lead: 'Platform readiness, background queues, and service operations.' },
      { slug: 'institution', title: 'Institution Setup', icon: Building2, lead: 'Departments, schools, institutional configuration, and mail templates.' },
    ],
  },
  {
    label: 'ACCOUNT',
    items: [
      { slug: 'profile', title: 'Profile', icon: User, lead: 'Administrator identity profile and advisor.' },
      { slug: 'settings', title: 'Settings', icon: Settings2, lead: 'Language, typography scale, notifications, and password.' },
    ],
  },
]

const allNav = [
  { slug: '', title: 'Dashboard', lead: config.description },
  ...NAV_GROUPS.flatMap(g => g.items),
  ...config.sections.filter(s => s.slug !== 'settings' && !NAV_GROUPS.some(g => g.items.some(i => i.slug === s.slug))),
]

const subscribeRoute = cb => { window.addEventListener('hashchange', cb); return () => window.removeEventListener('hashchange', cb) }
const getRoute = () => window.location.hash

export default function Workspace({ session, signOut }) {
  const hash = useSyncExternalStore(subscribeRoute, getRoute)
  const route = hash.replace(/^#\/?/, '').split('?')[0].replace(/\/$/, '')
  const active = allNav.find(item => item.slug === route) || allNav[0]

  const [collapsed, setCollapsed] = useState(false)
  const [epoch, setEpoch] = useState(0)
  const [searchOpen, setSearchOpen] = useState(false)
  const [displayPrefs, setDisplayPrefs] = useState({ fontScale: 100, density: 'comfortable' })

  const runtime = {
    token: session?.accessToken,
    claims: session?.claims,
    epoch,
    refresh: () => setEpoch(v => v + 1),
  }

  useEffect(() => {
    document.title = `${active.title} | CertiScholar Admin`
    window.scrollTo(0, 0)
  }, [route, active])

  function renderPage() {
    if (!route) return <Overview config={config} runtime={runtime} />
    if (route === 'verifications') return <VerificationsQueue runtime={runtime} />
    if (route === 'launch-scheme') return <SchemeLaunchWizard runtime={runtime} />
    if (route === 'users') return <UsersDirectory runtime={runtime} />
    if (route === 'profile') return <ProfilePage config={config} runtime={runtime} />
    if (route === 'settings') return <SettingsPage config={config} runtime={runtime} signOut={signOut} displayPrefs={displayPrefs} onDisplayChange={setDisplayPrefs} />
    const sectionSlug = route === 'institution' ? 'settings' : route
    const section = config.sections.find(s => s.slug === sectionSlug)
    return section ? <Section section={section} runtime={runtime} /> : <Notice>Requested section unavailable.</Notice>
  }

  const displayName = session?.claims?.name || 'Admin Officer'
  const initials = displayName.slice(0, 2).toUpperCase()

  return (
    <MotionConfig reducedMotion="user">
      <WorkspaceTokenContext.Provider value={runtime.token || ''}>
        <div
          className={`cs-shell cs-admin-navy${collapsed ? ' is-collapsed' : ''}${displayPrefs.density === 'compact' ? ' cs-compact' : ''}`}
          data-portal="admin"
          style={{ fontSize: `${Math.round(14 * (displayPrefs.fontScale || 100) / 100)}px` }}
        >
          <aside className="cs-navy-sidebar">
            <div className="cs-navy-top">
              {!collapsed && <a className="cs-brand" href="#/"><BrandMark subtitle="INSTITUTIONAL ADMIN" /></a>}
              <button
                type="button"
                className="cs-navy-toggle"
                aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                onClick={() => setCollapsed(v => !v)}
              >
                {collapsed ? <ChevronRight size={17} /> : <ChevronLeft size={17} />}
              </button>
            </div>

            <div className="cs-navy-dash-wrap">
              <a href="#/" className={`cs-navy-dash-btn${route === '' ? ' is-active' : ''}`} title={collapsed ? 'Dashboard' : undefined}>
                <LayoutDashboard size={18} />
                {!collapsed && <span>Dashboard</span>}
              </a>
            </div>

            <nav className="cs-navy-nav" aria-label="Admin console navigation">
              {NAV_GROUPS.map(group => (
                <div key={group.label} className="cs-navy-group">
                  {!collapsed && <div className="cs-navy-section-label">{group.label}</div>}
                  {group.items.map(item => {
                    const Icon = item.icon
                    return (
                      <a
                        key={item.slug}
                        href={`#/${item.slug}`}
                        className={`cs-navy-link${route === item.slug ? ' is-active' : ''}`}
                        title={collapsed ? item.title : undefined}
                      >
                        <Icon size={17} />
                        {!collapsed && <span>{item.title}</span>}
                      </a>
                    )
                  })}
                </div>
              ))}
            </nav>

            <div className="cs-navy-user">
              <a href="#/profile" className="cs-navy-user-row">
                <span className="cs-navy-avatar">{initials}</span>
                {!collapsed && (
                  <span className="cs-navy-user-meta">
                    <strong>{displayName}</strong>
                    <small>{runtime.token ? 'Live Admin Session' : 'Local Preview'}</small>
                  </span>
                )}
              </a>
              {!collapsed && signOut}
            </div>
          </aside>

          <div className="cs-main-shell">
            <header className="cs-top cs-glass-bar">
              <div className="cs-top-left">
                <strong style={{ fontFamily: "'Lora', Georgia, serif", fontSize: 17, fontWeight: 600 }}>
                  {active.title}
                </strong>
                <span className="cs-role-chip" style={{ background: '#e0f2fe', color: '#0369a1' }}>LPU PILOT 2026-27</span>
              </div>
              <div className="cs-top-actions">
                <button type="button" className="cs-icon-button" aria-label="Search" onClick={() => setSearchOpen(true)}><Search size={17} /></button>
                <NotificationBell token={runtime.token} epoch={epoch} />
                <a className="cs-icon-button" href="#/profile" aria-label="Profile"><User size={17} /></a>
                <a className="cs-icon-button" href="#/settings" aria-label="Settings"><Settings2 size={17} /></a>
              </div>
            </header>

            <main className="cs-main cs-admin-main">
              {route !== '' && active.lead && (
                <p style={{ color: '#6b7280', margin: '0 0 18px', fontSize: 13.5 }}>{active.lead}</p>
              )}
              <Suspense fallback={<Notice>Loading console view...</Notice>}>
                {renderPage()}
              </Suspense>
            </main>
          </div>

          <GlobalSearch pages={allNav} open={searchOpen} onOpenChange={setSearchOpen} />
        </div>
      </WorkspaceTokenContext.Provider>
    </MotionConfig>
  )
}
