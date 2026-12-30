import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { AlertCircle, Loader2, Mic, X } from 'lucide-react'
import type {
  AppView,
  AuthUser,
  BookmarkRecord,
  DemoProfile,
  DiscoveryResponse,
  EvaluatedSchemeItem,
  MySchemeCategory,
  NLPAnalyzeResponse,
  PersonaDef,
  PersonaId,
  ReferencePortal,
  Scheme,
} from './types'
import { api } from './lib/api'
import { DEFAULT_PROFILE_BY_PERSONA, getOrCreateProfileId } from './lib/format'
import { Navbar } from './components/Navbar'
import { InstallGuideModal, usePWAInstall } from './components/InstallAppControl'
import { VoiceAssistantModal } from './components/VoiceAssistantModal'
import { PersonaIcon } from './components/PersonaIcon'
import { useLanguage } from './lib/i18n'
import { SchemeDetailDrawer } from './components/SchemeDetailDrawer'
import { HomePage } from './pages/HomePage'
import { PersonaPortalPage } from './pages/PersonaPortalPage'
import { UpcomingPage } from './pages/UpcomingPage'
import { FundsPage } from './pages/FundsPage'
import { AssistantPage } from './pages/AssistantPage'
import { SimulatorPage } from './pages/SimulatorPage'
import { SavedPage } from './pages/SavedPage'
import { AnalyticsPage } from './pages/AnalyticsPage'
import { LoginPage } from './pages/LoginPage'
import { ProfilePage } from './pages/ProfilePage'

export function App() {
  const [guestProfileId] = useState<string>(() => getOrCreateProfileId())
  const [authUser, setAuthUser] = useState<AuthUser | null>(null)
  const profileId = authUser?.id || guestProfileId
  const [bootLoading, setBootLoading] = useState(true)
  const [bootError, setBootError] = useState<string | null>(null)

  const [personas, setPersonas] = useState<PersonaDef[]>([])
  const [states, setStates] = useState<string[]>([])
  const [demoProfiles, setDemoProfiles] = useState<DemoProfile[]>([])
  const [myschemeCategories, setMyschemeCategories] = useState<MySchemeCategory[]>([])
  const [referencePortals, setReferencePortals] = useState<ReferencePortal[]>([])
  const [allSchemes, setAllSchemes] = useState<Scheme[]>([])
  const [upcomingSchemes, setUpcomingSchemes] = useState<Scheme[]>([])
  const [totalAnnualBudgetCr, setTotalAnnualBudgetCr] = useState(0)
  const [dbDialect, setDbDialect] = useState('sqlite')
  const [nlpEngine, setNlpEngine] = useState('TF-IDF + NER')

  const [activeView, setActiveView] = useState<AppView>('home')
  const [activePersonaId, setActivePersonaId] = useState<Exclude<PersonaId, 'all'>>('student')
  const [profilesByPersona, setProfilesByPersona] = useState<Record<string, Record<string, any>>>(() => {
    try {
      const cached = localStorage.getItem('schemesense_profiles_v2')
      return cached ? { ...DEFAULT_PROFILE_BY_PERSONA, ...JSON.parse(cached) } : DEFAULT_PROFILE_BY_PERSONA
    } catch {
      return DEFAULT_PROFILE_BY_PERSONA
    }
  })
  const [includeCrossPersona, setIncludeCrossPersona] = useState(false)

  const [discovery, setDiscovery] = useState<DiscoveryResponse | null>(null)
  const [discoverLoading, setDiscoverLoading] = useState(false)

  const [nlpResult, setNlpResult] = useState<NLPAnalyzeResponse | null>(null)
  const [nlpLoading, setNlpLoading] = useState(false)

  const [bookmarks, setBookmarks] = useState<BookmarkRecord[]>([])
  const [compareSlugs, setCompareSlugs] = useState<string[]>([])
  const [selectedItem, setSelectedItem] = useState<EvaluatedSchemeItem | null>(null)
  const [switcherOpen, setSwitcherOpen] = useState(false)
  const [installModalOpen, setInstallModalOpen] = useState(false)
  const [voiceOpen, setVoiceOpen] = useState(false)
  const [voiceTarget, setVoiceTarget] = useState<{ slug: string | null; name: string | null; prompt: string | null }>({
    slug: null,
    name: null,
    prompt: null,
  })
  const pwa = usePWAInstall()
  const { t } = useLanguage()

  const openVoiceGeneral = () => {
    setVoiceTarget({ slug: null, name: null, prompt: null })
    setVoiceOpen(true)
  }

  const openVoiceForScheme = (slug: string, name: string) => {
    setSelectedItem(null)
    setVoiceTarget({
      slug,
      name,
      prompt: `Explain ${name} in complete detail including eligibility criteria, benefits, required documents, application process, exclusions and helpline.`,
    })
    setVoiceOpen(true)
  }

  // Handle PWA Home-Screen shortcut & deep-link query params (e.g. /?persona=farmer, /?view=login, /login)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const pParam = params.get('persona') as Exclude<PersonaId, 'all'> | null
    const vParam = params.get('view') as AppView | null
    const path = window.location.pathname.toLowerCase()
    if (path === '/login' || path === '/signin') {
      setActiveView('login')
    } else if (path === '/profile') {
      setActiveView(localStorage.getItem('schemesense_auth_token') ? 'profile' : 'login')
    } else if (pParam && DEFAULT_PROFILE_BY_PERSONA[pParam]) {
      setActivePersonaId(pParam)
      setActiveView('portal')
    } else if (
      vParam &&
      ['home', 'portal', 'upcoming', 'funds', 'assistant', 'simulator', 'saved', 'analytics', 'login', 'profile'].includes(vParam)
    ) {
      setActiveView(vParam === 'profile' && !localStorage.getItem('schemesense_auth_token') ? 'login' : vParam)
    }
  }, [])

  const handleOpenInstall = async () => {
    if (pwa.canNativeInstall) {
      const outcome = await pwa.triggerInstall()
      if (outcome !== 'manual') return
    }
    setInstallModalOpen(true)
  }

  // Initial boot load
  useEffect(() => {
    Promise.all([
      api.health(),
      api.getPersonas(),
      api.getSchemes(),
      api.getUpcoming(),
      api.getFundsSummary(),
      api.getBookmarks(profileId),
    ])
      .then(async ([healthRes, pRes, sRes, uRes, fRes, bRes]) => {
        setDbDialect(healthRes.database)
        setNlpEngine(healthRes.nlp_engine)
        setPersonas(pRes.personas)
        setStates(pRes.states || [])
        setDemoProfiles(pRes.demo_profiles)
        setMyschemeCategories(pRes.myscheme_categories || [])
        setReferencePortals(pRes.reference_portals || [])
        setAllSchemes(sRes.schemes)
        setUpcomingSchemes(uRes.schemes)
        setTotalAnnualBudgetCr(fRes.total_annual_budget_cr || 0)
        setBookmarks(bRes.bookmarks)

        // Restore authenticated citizen session if token exists
        const existingToken = localStorage.getItem('schemesense_auth_token')
        if (existingToken) {
          try {
            const meRes = await api.authMe()
            const u = meRes.user
            setAuthUser(u)
            if (u.persona && DEFAULT_PROFILE_BY_PERSONA[u.persona]) {
              setActivePersonaId(u.persona)
              setProfilesByPersona((prev) => ({
                ...prev,
                [u.persona]: {
                  ...(DEFAULT_PROFILE_BY_PERSONA[u.persona] || {}),
                  ...(prev[u.persona] || {}),
                  ...(u.attributes || {}),
                },
              }))
            }
            const userBk = await api.getBookmarks(u.id).catch(() => null)
            if (userBk) setBookmarks(userBk.bookmarks)
          } catch {
            localStorage.removeItem('schemesense_auth_token')
            setAuthUser(null)
          }
        }
      })
      .catch((err) => {
        setBootError(err.message || 'Failed to connect to SchemeSense backend')
      })
      .finally(() => setBootLoading(false))
  }, [profileId])

  useEffect(() => {
    try {
      localStorage.setItem('schemesense_profiles_v2', JSON.stringify(profilesByPersona))
    } catch {}
  }, [profilesByPersona])

  const activePersona = useMemo(
    () => personas.find((p) => p.id === activePersonaId) || personas[0] || null,
    [personas, activePersonaId]
  )

  const currentProfile = useMemo(
    () => profilesByPersona[activePersonaId] || DEFAULT_PROFILE_BY_PERSONA[activePersonaId] || {},
    [profilesByPersona, activePersonaId]
  )

  const refreshDiscovery = useCallback(
    (personaId: string, prof: Record<string, any>, cross: boolean, logSession = false) => {
      setDiscoverLoading(true)
      api
        .discover({ persona: personaId, profile: prof, include_cross_persona: cross, log_session: logSession })
        .then(setDiscovery)
        .catch(() => {})
        .finally(() => setDiscoverLoading(false))
    },
    []
  )

  useEffect(() => {
    if (bootLoading || !activePersona) return
    const timer = setTimeout(() => {
      refreshDiscovery(activePersonaId, currentProfile, includeCrossPersona, false)
    }, 180)
    return () => clearTimeout(timer)
  }, [bootLoading, activePersona, activePersonaId, currentProfile, includeCrossPersona, refreshDiscovery])

  const savedSlugs = useMemo(() => new Set(bookmarks.map((b) => b.scheme_slug)), [bookmarks])

  const handleSelectPersona = (id: Exclude<PersonaId, 'all'>) => {
    setActivePersonaId(id)
    setActiveView('portal')
    setCompareSlugs([])
    setSwitcherOpen(false)
    window.scrollTo({ top: 0, behavior: 'auto' })
  }

  const handleUpdateField = (key: string, value: any) => {
    setProfilesByPersona((prev) => ({
      ...prev,
      [activePersonaId]: {
        ...(prev[activePersonaId] || DEFAULT_PROFILE_BY_PERSONA[activePersonaId]),
        [key]: value,
      },
    }))
  }

  const handleSaveProfile = async () => {
    await api
      .saveProfile({
        id: profileId,
        display_name: authUser?.full_name || `Citizen (${activePersona?.short_label || activePersonaId})`,
        persona: activePersonaId,
        state: currentProfile.state,
        attributes: currentProfile,
      })
      .catch(() => {})
  }

  const handleAuthSuccess = async (token: string, user: AuthUser) => {
    localStorage.setItem('schemesense_auth_token', token)
    setAuthUser(user)
    if (user.persona && DEFAULT_PROFILE_BY_PERSONA[user.persona]) {
      setActivePersonaId(user.persona)
      setProfilesByPersona((prev) => ({
        ...prev,
        [user.persona]: {
          ...(DEFAULT_PROFILE_BY_PERSONA[user.persona] || {}),
          ...(user.attributes || {}),
          ...(user.state ? { state: user.state } : {}),
        },
      }))
    }
    const freshBk = await api.getBookmarks(user.id).catch(() => null)
    if (freshBk) setBookmarks(freshBk.bookmarks)
    setActiveView('profile')
    window.scrollTo({ top: 0, behavior: 'auto' })
  }

  const handleUserUpdated = (updated: AuthUser) => {
    setAuthUser(updated)
    if (updated.persona && DEFAULT_PROFILE_BY_PERSONA[updated.persona]) {
      setActivePersonaId(updated.persona)
      setProfilesByPersona((prev) => ({
        ...prev,
        [updated.persona]: {
          ...(DEFAULT_PROFILE_BY_PERSONA[updated.persona] || {}),
          ...(prev[updated.persona] || {}),
          ...(updated.attributes || {}),
          ...(updated.state ? { state: updated.state } : {}),
        },
      }))
    }
  }

  const handleLogout = async () => {
    localStorage.removeItem('schemesense_auth_token')
    setAuthUser(null)
    const guestBk = await api.getBookmarks(guestProfileId).catch(() => null)
    if (guestBk) setBookmarks(guestBk.bookmarks)
    setActiveView('home')
    window.scrollTo({ top: 0, behavior: 'auto' })
  }

  const handleRunNLP = async (query: string) => {
    setActiveView('assistant')
    setNlpLoading(true)
    window.scrollTo({ top: 0, behavior: 'auto' })
    try {
      const res = await api.analyzeNLP({ query, existing_profile: {} })
      setNlpResult(res)
      if (res.detected_persona && res.detected_persona !== 'all') {
        const pid = res.detected_persona as Exclude<PersonaId, 'all'>
        if (DEFAULT_PROFILE_BY_PERSONA[pid]) {
          setActivePersonaId(pid)
          setProfilesByPersona((prev) => ({
            ...prev,
            [pid]: {
              ...(DEFAULT_PROFILE_BY_PERSONA[pid] || {}),
              ...res.merged_profile,
            },
          }))
        }
      }
    } finally {
      setNlpLoading(false)
    }
  }

  const handleLoadDemo = (demo: DemoProfile) => {
    setActivePersonaId(demo.persona)
    setProfilesByPersona((prev) => ({
      ...prev,
      [demo.persona]: { ...demo.attributes },
    }))
    setCompareSlugs([])
    setActiveView('portal')
    window.scrollTo({ top: 0, behavior: 'auto' })
  }

  const handleToggleSave = async (slug: string) => {
    const existing = bookmarks.find((b) => b.scheme_slug === slug)
    if (existing) {
      await api.deleteBookmark(existing.id).catch(() => {})
      setBookmarks((prev) => prev.filter((b) => b.id !== existing.id))
    } else {
      await api.addBookmark({ profile_id: profileId, scheme_slug: slug, status: 'saved', checked_documents: [] })
      const fresh = await api.getBookmarks(profileId)
      setBookmarks(fresh.bookmarks)
    }
  }

  const handleToggleDoc = async (slug: string, doc: string) => {
    const existing = bookmarks.find((b) => b.scheme_slug === slug)
    if (!existing) {
      await api.addBookmark({
        profile_id: profileId,
        scheme_slug: slug,
        status: 'collecting_docs',
        checked_documents: [doc],
      })
      const fresh = await api.getBookmarks(profileId)
      setBookmarks(fresh.bookmarks)
      return
    }
    const nextDocs = existing.checked_documents.includes(doc)
      ? existing.checked_documents.filter((d) => d !== doc)
      : [...existing.checked_documents, doc]
    const nextStatus = nextDocs.length > 0 && existing.status === 'saved' ? 'collecting_docs' : existing.status
    await api.updateBookmark(existing.id, { checked_documents: nextDocs, status: nextStatus })
    setBookmarks((prev) =>
      prev.map((b) => (b.id === existing.id ? { ...b, checked_documents: nextDocs, status: nextStatus } : b))
    )
  }

  const handleUpdateBookmarkStatus = async (id: string, status: BookmarkRecord['status']) => {
    await api.updateBookmark(id, { status })
    setBookmarks((prev) => prev.map((b) => (b.id === id ? { ...b, status } : b)))
  }

  const handleDeleteBookmark = async (id: string) => {
    await api.deleteBookmark(id)
    setBookmarks((prev) => prev.filter((b) => b.id !== id))
  }

  const handleToggleCompare = (slug: string) => {
    setCompareSlugs((prev) => {
      if (prev.includes(slug)) return prev.filter((s) => s !== slug)
      if (prev.length >= 4) return [...prev.slice(1), slug]
      return [...prev, slug]
    })
  }

  const handleOpenBySlug = async (slug: string) => {
    const foundInDisc = [
      ...(discovery?.eligible || []),
      ...(discovery?.almost_eligible || []),
      ...(discovery?.ineligible || []),
    ].find((i) => i.scheme.slug === slug)
    if (foundInDisc) {
      setSelectedItem(foundInDisc)
      return
    }
    const scheme = allSchemes.find((s) => s.slug === slug)
    if (!scheme) return
    const res = await api.discover({
      persona: scheme.primary_persona,
      profile: profilesByPersona[scheme.primary_persona] || DEFAULT_PROFILE_BY_PERSONA[scheme.primary_persona] || {},
      log_session: false,
    })
    const matched = [...res.eligible, ...res.almost_eligible, ...res.ineligible].find(
      (i) => i.scheme.slug === slug
    )
    if (matched) setSelectedItem(matched)
  }

  if (bootLoading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#F7F8FA] text-slate-600 p-6">
        <Loader2 className="w-9 h-9 animate-spin text-blue-600 mb-3" />
        <p className="font-display font-bold text-lg text-slate-900">{t('loading_text')}</p>
        <p className="text-xs text-slate-500 mt-1">{t('loading_sub')}</p>
      </div>
    )
  }

  if (bootError) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F7F8FA] p-6">
        <div className="max-w-md w-full bg-white rounded-3xl border border-rose-200 p-7 text-center shadow-card">
          <AlertCircle className="w-10 h-10 text-rose-500 mx-auto mb-3" />
          <h1 className="font-display font-bold text-lg text-slate-900">Backend Unavailable</h1>
          <p className="text-xs text-slate-600 mt-2 leading-relaxed">{bootError}</p>
          <p className="text-[11px] text-slate-500 mt-3 bg-slate-50 rounded-xl p-3 font-mono text-left">
            Run: uvicorn app.main:app --reload --port 8010
          </p>
          <button
            onClick={() => window.location.reload()}
            className="mt-4 px-5 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-bold"
          >
            Retry Connection
          </button>
        </div>
      </div>
    )
  }

  const selectedBookmarkDocs =
    selectedItem ? bookmarks.find((b) => b.scheme_slug === selectedItem.scheme.slug)?.checked_documents || [] : []
  const selectedAccent =
    selectedItem
      ? personas.find((p) => p.id === selectedItem.scheme.primary_persona)?.accent || activePersona?.accent || '#2563EB'
      : activePersona?.accent || '#2563EB'

  return (
    <div className="min-h-screen text-slate-900 flex flex-col">
      <Navbar
        activeView={activeView}
        onChangeView={(v) => {
          setActiveView(v)
          window.scrollTo({ top: 0, behavior: 'auto' })
        }}
        activePersona={activePersona}
        authUser={authUser}
        savedCount={bookmarks.length}
        compareCount={compareSlugs.length}
        upcomingCount={upcomingSchemes.length}
        showInstallButton={!pwa.isInstalled}
        onOpenInstall={handleOpenInstall}
        onOpenVoice={openVoiceGeneral}
        onOpenSwitcher={() => setSwitcherOpen(true)}
        onOpenLogin={() => {
          setActiveView('login')
          window.scrollTo({ top: 0, behavior: 'auto' })
        }}
        onOpenProfile={() => {
          setActiveView(authUser ? 'profile' : 'login')
          window.scrollTo({ top: 0, behavior: 'auto' })
        }}
      />

      <main className="flex-1 w-full max-w-7xl mx-auto px-3.5 sm:px-6 pt-4 sm:pt-6 pb-24 lg:pb-10">
        {activeView === 'home' && (
          <HomePage
            personas={personas}
            demoProfiles={demoProfiles}
            myschemeCategories={myschemeCategories}
            referencePortals={referencePortals}
            totalSchemes={allSchemes.length}
            upcomingCount={upcomingSchemes.length}
            totalAnnualBudgetCr={totalAnnualBudgetCr}
            dbDialect={dbDialect}
            nlpEngine={nlpEngine}
            showInstallButton={!pwa.isInstalled}
            isSecure={pwa.isSecure}
            onOpenInstall={handleOpenInstall}
            onOpenVoice={openVoiceGeneral}
            onSelectPersona={handleSelectPersona}
            onRunNLP={handleRunNLP}
            onLoadDemo={handleLoadDemo}
            onGoUpcoming={() => {
              setActiveView('upcoming')
              window.scrollTo({ top: 0, behavior: 'auto' })
            }}
            onGoFunds={() => {
              setActiveView('funds')
              window.scrollTo({ top: 0, behavior: 'auto' })
            }}
          />
        )}

        {activeView === 'portal' && activePersona && (
          <PersonaPortalPage
            persona={activePersona}
            allPersonas={personas}
            profile={currentProfile}
            discovery={discovery}
            loading={discoverLoading}
            savedSlugs={savedSlugs}
            compareSlugs={compareSlugs}
            includeCrossPersona={includeCrossPersona}
            onSwitchPersona={handleSelectPersona}
            onUpdateField={handleUpdateField}
            onToggleCrossPersona={() => setIncludeCrossPersona((v) => !v)}
            onSaveProfile={handleSaveProfile}
            onOpenScheme={setSelectedItem}
            onToggleSave={handleToggleSave}
            onToggleCompare={handleToggleCompare}
            onGoCompare={() => setActiveView('simulator')}
            onGoAssistant={() => setActiveView('assistant')}
          />
        )}

        {activeView === 'upcoming' && (
          <UpcomingPage
            upcomingSchemes={upcomingSchemes}
            personas={personas}
            myschemeCategories={myschemeCategories}
            savedSlugs={savedSlugs}
            onOpenBySlug={handleOpenBySlug}
            onToggleSave={handleToggleSave}
          />
        )}

        {activeView === 'funds' && <FundsPage onOpenBySlug={handleOpenBySlug} />}

        {activeView === 'assistant' && (
          <AssistantPage
            personas={personas}
            savedSlugs={savedSlugs}
            compareSlugs={compareSlugs}
            lastResult={nlpResult}
            analyzing={nlpLoading}
            onAnalyze={handleRunNLP}
            onOpenPortal={(pid, merged) => {
              setActivePersonaId(pid)
              setProfilesByPersona((prev) => ({ ...prev, [pid]: merged }))
              setActiveView('portal')
              window.scrollTo({ top: 0, behavior: 'auto' })
            }}
            onOpenScheme={setSelectedItem}
            onToggleSave={handleToggleSave}
            onToggleCompare={handleToggleCompare}
          />
        )}

        {activeView === 'simulator' && activePersona && (
          <SimulatorPage
            persona={activePersona}
            profile={currentProfile}
            compareSlugs={compareSlugs}
            allSchemes={allSchemes}
            onToggleCompare={handleToggleCompare}
            onClearCompare={() => setCompareSlugs([])}
            onOpenScheme={setSelectedItem}
          />
        )}

        {activeView === 'saved' && (
          <SavedPage
            bookmarks={bookmarks}
            accent={activePersona?.accent || '#2563EB'}
            onUpdateStatus={handleUpdateBookmarkStatus}
            onDelete={handleDeleteBookmark}
            onOpenBySlug={handleOpenBySlug}
          />
        )}

        {activeView === 'analytics' && <AnalyticsPage />}

        {activeView === 'profile' && authUser && (
          <ProfilePage
            user={authUser}
            personas={personas}
            states={states}
            savedCount={bookmarks.length}
            currentAttributes={currentProfile}
            onUserUpdated={handleUserUpdated}
            onLogout={handleLogout}
            onGoPortal={handleSelectPersona}
            onGoSaved={() => {
              setActiveView('saved')
              window.scrollTo({ top: 0, behavior: 'auto' })
            }}
            onOpenVoice={openVoiceGeneral}
          />
        )}
      </main>

      {/* Full-Screen Frosted Glassmorphism Citizen Login Page (matches reference UI) */}
      {activeView === 'login' && (
        <LoginPage
          personas={personas}
          states={states.length > 0 ? states : ['Tamil Nadu', 'Karnataka', 'Maharashtra', 'Punjab', 'Uttar Pradesh', 'Delhi']}
          onAuthSuccess={handleAuthSuccess}
          onBack={() => {
            setActiveView('home')
            window.scrollTo({ top: 0, behavior: 'auto' })
          }}
        />
      )}

      <footer className="hidden lg:block border-t border-slate-200/80 bg-white no-print">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between text-xs text-slate-500">
          <span>
            <strong className="text-slate-700">{t('footer_left')}</strong>
          </span>
          <span>
            {allSchemes.length} Schemes · {upcomingSchemes.length} Upcoming · 22 Scheduled Languages + English · AI Voice
          </span>
        </div>
      </footer>

      {/* Floating AI Voice Assistant Quick-Mic Button (Every Screen!) */}
      <button
        onClick={openVoiceGeneral}
        className="fixed right-4 bottom-24 xl:bottom-6 xl:right-6 z-30 w-14 h-14 rounded-full bg-gradient-to-br from-blue-600 via-indigo-600 to-emerald-600 text-white shadow-2xl flex items-center justify-center hover:scale-105 active:scale-95 transition-transform ring-4 ring-white/80 no-print"
        title={t('voice_cta')}
        aria-label="Open AI Voice Assistant"
      >
        <Mic className="w-6 h-6" />
      </button>

      {/* Quick Role Switcher Modal */}
      {switcherOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/45 backdrop-blur-[2px] p-0 sm:p-4">
          <div className="absolute inset-0" onClick={() => setSwitcherOpen(false)} />
          <div className="relative z-10 w-full sm:max-w-xl bg-white rounded-t-3xl sm:rounded-3xl p-5 sm:p-6 shadow-2xl pb-safe">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="font-display font-bold text-lg text-slate-900">Switch Citizen Portal (8 Roles)</h2>
                <p className="text-xs text-slate-500">All fields, KPIs &amp; schemes adapt strictly to your role</p>
              </div>
              <button onClick={() => setSwitcherOpen(false)} className="p-2 rounded-xl hover:bg-slate-100 text-slate-500">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-[60vh] overflow-y-auto">
              {personas.map((p) => {
                const active = p.id === activePersonaId
                return (
                  <button
                    key={p.id}
                    onClick={() => handleSelectPersona(p.id)}
                    className="flex items-center gap-3 p-3 rounded-2xl border-2 text-left transition-all"
                    style={{
                      borderColor: active ? p.accent : '#E2E8F0',
                      backgroundColor: active ? p.accent_soft : '#ffffff',
                    }}
                  >
                    <div
                      className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                      style={{ backgroundColor: p.accent, color: '#ffffff' }}
                    >
                      <PersonaIcon name={p.icon} className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="font-display font-bold text-sm text-slate-900 truncate">
                        {p.short_label}
                      </div>
                      <div className="text-[11px] text-slate-500 tabular-nums">
                        {p.scheme_count} schemes
                      </div>
                    </div>
                  </button>
                )
              })}
            </div>
          </div>
        </div>
      )}

      {/* Scheme Detail Slide-Over / Bottom Sheet */}
      <SchemeDetailDrawer
        item={selectedItem}
        profile={selectedItem ? profilesByPersona[selectedItem.scheme.primary_persona] || currentProfile : currentProfile}
        accent={selectedAccent}
        isSaved={selectedItem ? savedSlugs.has(selectedItem.scheme.slug) : false}
        checkedDocs={selectedBookmarkDocs}
        onClose={() => setSelectedItem(null)}
        onToggleSave={() => selectedItem && handleToggleSave(selectedItem.scheme.slug)}
        onToggleDoc={(doc) => selectedItem && handleToggleDoc(selectedItem.scheme.slug, doc)}
        onListenScheme={openVoiceForScheme}
      />

      <VoiceAssistantModal
        open={voiceOpen}
        profile={currentProfile}
        initialSchemeSlug={voiceTarget.slug}
        initialSchemeName={voiceTarget.name}
        autoPrompt={voiceTarget.prompt}
        onClose={() => setVoiceOpen(false)}
        onOpenSchemeBySlug={handleOpenBySlug}
      />

      <InstallGuideModal
        open={installModalOpen}
        isIOS={pwa.isIOS}
        isSecure={pwa.isSecure}
        canNativeInstall={pwa.canNativeInstall}
        isInstalled={pwa.isInstalled}
        onClose={() => setInstallModalOpen(false)}
        onInstallClick={handleOpenInstall}
      />
    </div>
  )
}

export default App
