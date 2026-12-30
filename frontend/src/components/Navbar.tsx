import React, { useState } from 'react'
import {
  BarChart3,
  Bookmark,
  CalendarClock,
  Compass,
  Download,
  Home,
  IndianRupee,
  LayoutGrid,
  Mic,
  Sliders,
  Sparkles,
  X,
} from 'lucide-react'
import type { AppView, PersonaDef } from '../types'
import { PersonaIcon } from './PersonaIcon'
import { LanguageSwitcher } from './LanguageSwitcher'
import { useLanguage } from '../lib/i18n'

interface Props {
  activeView: AppView
  onChangeView: (view: AppView) => void
  activePersona: PersonaDef | null
  savedCount: number
  compareCount: number
  upcomingCount: number
  showInstallButton: boolean
  onOpenInstall: () => void
  onOpenVoice: () => void
  onOpenSwitcher: () => void
}

export const Navbar: React.FC<Props> = ({
  activeView,
  onChangeView,
  activePersona,
  savedCount,
  compareCount,
  upcomingCount,
  showInstallButton,
  onOpenInstall,
  onOpenVoice,
  onOpenSwitcher,
}) => {
  const [moreOpen, setMoreOpen] = useState(false)
  const { t } = useLanguage()
  const accent = activePersona?.accent || '#0B1220'

  const DESKTOP_NAV: { id: AppView; label: string; icon: React.FC<{ className?: string }> }[] = [
    { id: 'home', label: t('nav_home'), icon: Home },
    { id: 'portal', label: t('nav_portal'), icon: Compass },
    { id: 'upcoming', label: t('nav_upcoming'), icon: CalendarClock },
    { id: 'funds', label: t('nav_funds'), icon: IndianRupee },
    { id: 'assistant', label: t('nav_ai'), icon: Sparkles },
    { id: 'simulator', label: t('nav_sim'), icon: Sliders },
    { id: 'saved', label: t('nav_saved'), icon: Bookmark },
    { id: 'analytics', label: t('nav_stats'), icon: BarChart3 },
  ]

  const MOBILE_PRIMARY: { id: AppView; label: string; icon: React.FC<{ className?: string }> }[] = [
    { id: 'home', label: t('nav_home'), icon: Home },
    { id: 'portal', label: t('nav_portal'), icon: Compass },
    { id: 'upcoming', label: t('nav_upcoming'), icon: CalendarClock },
    { id: 'funds', label: t('nav_funds'), icon: IndianRupee },
  ]

  const MOBILE_MORE: { id: AppView; label: string; desc: string; icon: React.FC<{ className?: string }> }[] = [
    { id: 'assistant', label: 'AI Discovery (NLP)', desc: 'Describe yourself to auto-match schemes', icon: Sparkles },
    { id: 'simulator', label: 'What-If Simulator & Compare', desc: 'Sensitivity curves & stacking checks', icon: Sliders },
    { id: 'saved', label: 'Saved & Document Tracker', desc: 'Printable checklists & status tracking', icon: Bookmark },
    { id: 'analytics', label: 'Data Science Analytics', desc: 'Live DB telemetry & rule distributions', icon: BarChart3 },
  ]

  const isMoreActive = MOBILE_MORE.some((m) => m.id === activeView)

  return (
    <>
      <header className="sticky top-0 z-40 bg-[#F8F7F4]/90 backdrop-blur-xl border-b border-slate-200/80 no-print">
        <div className="h-[2.5px] w-full tricolor-bar" />
        <div className="max-w-7xl mx-auto px-3 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-2">
          {/* Brand — clean without project code */}
          <button
            onClick={() => onChangeView('home')}
            className="flex items-center gap-2 text-left focus:outline-none shrink-0"
          >
            <img
              src="/icons/icon-192.png"
              alt="SchemeSense"
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl shadow-sm"
            />
            <div>
              <div className="font-display font-extrabold text-[15px] tracking-tight text-slate-900 leading-none">
                SchemeSense
              </div>
              <div className="text-[9.5px] font-semibold text-slate-500 uppercase tracking-wider mt-0.5 max-w-[120px] truncate">
                {t('brand_sub')}
              </div>
            </div>
          </button>

          {/* Desktop Navigation Pill Bar */}
          <nav className="hidden xl:flex items-center gap-0.5 bg-white/90 p-1 rounded-2xl border border-slate-200/80 shadow-sm">
            {DESKTOP_NAV.map((nav) => {
              const Icon = nav.icon
              const isActive = activeView === nav.id
              return (
                <button
                  key={nav.id}
                  onClick={() => onChangeView(nav.id)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-[11.5px] font-semibold transition-all ${
                    isActive
                      ? 'bg-[#0B1220] text-white shadow-sm'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/70'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{nav.label}</span>
                  {nav.id === 'upcoming' && upcomingCount > 0 && (
                    <span
                      className={`px-1.5 rounded-full text-[9.5px] font-bold tabular-nums ${
                        isActive ? 'bg-amber-400 text-slate-950' : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {upcomingCount}
                    </span>
                  )}
                  {nav.id === 'saved' && savedCount > 0 && (
                    <span
                      className={`px-1.5 rounded-full text-[9.5px] tabular-nums ${
                        isActive ? 'bg-emerald-400 text-slate-950' : 'bg-slate-900 text-white'
                      }`}
                    >
                      {savedCount}
                    </span>
                  )}
                  {nav.id === 'simulator' && compareCount > 0 && (
                    <span
                      className="px-1.5 rounded-full text-white text-[9.5px] tabular-nums"
                      style={{ backgroundColor: accent }}
                    >
                      {compareCount}
                    </span>
                  )}
                </button>
              )
            })}
          </nav>

          {/* Right Actions: Language Switcher + Voice Mic + Install App + Role */}
          <div className="flex items-center gap-1.5 shrink-0">
            <LanguageSwitcher compact />

            <button
              onClick={onOpenVoice}
              className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-gradient-to-r from-blue-600 to-emerald-600 text-white text-[11px] font-bold shadow-sm hover:opacity-95 min-h-[34px]"
              title={t('voice_cta')}
              aria-label={t('voice_cta')}
            >
              <Mic className="w-3.5 h-3.5" />
              <span className="hidden lg:inline">Voice AI</span>
            </button>

            {showInstallButton && (
              <button
                onClick={onOpenInstall}
                className="hidden md:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-[#0B1220] text-white text-[11px] font-bold shadow-sm hover:bg-slate-800 min-h-[34px]"
                title={t('install_app')}
              >
                <Download className="w-3.5 h-3.5 text-emerald-400" />
                <span>App</span>
              </button>
            )}

            <button
              onClick={onOpenSwitcher}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full border text-[11px] font-semibold transition-all hover:shadow-sm min-h-[34px]"
              style={
                activePersona
                  ? {
                      backgroundColor: activePersona.accent_soft,
                      borderColor: activePersona.accent_border,
                      color: activePersona.accent,
                    }
                  : { backgroundColor: '#FFFFFF', borderColor: '#E2E8F0', color: '#334155' }
              }
            >
              <PersonaIcon name={activePersona?.icon || 'compass'} className="w-3.5 h-3.5" />
              <span className="max-w-[66px] sm:max-w-[90px] truncate">
                {activePersona ? activePersona.short_label : 'Role'}
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Floating Bottom Pill Navigation */}
      <nav
        className="xl:hidden fixed bottom-0 left-0 right-0 z-40 px-2.5 pb-safe pt-2 pointer-events-none no-print"
        aria-label="Mobile Navigation"
      >
        <div className="pointer-events-auto max-w-md mx-auto grid grid-cols-5 bg-[#0B1220]/95 backdrop-blur-xl rounded-2xl shadow-2xl border border-white/10 px-1 py-1">
          {MOBILE_PRIMARY.map((nav) => {
            const Icon = nav.icon
            const isActive = activeView === nav.id
            return (
              <button
                key={nav.id}
                onClick={() => {
                  setMoreOpen(false)
                  onChangeView(nav.id)
                }}
                className={`relative flex flex-col items-center justify-center py-1.5 rounded-xl transition-all min-h-[48px] focus:outline-none ${
                  isActive ? 'bg-white text-[#0B1220] shadow-sm' : 'text-slate-300 hover:text-white'
                }`}
              >
                <Icon className="w-[17px] h-[17px]" />
                <span className="text-[10px] font-bold mt-0.5 leading-none max-w-[64px] truncate">{nav.label}</span>
                {nav.id === 'upcoming' && upcomingCount > 0 && !isActive && (
                  <span className="absolute top-1 right-2.5 w-3.5 h-3.5 rounded-full bg-amber-400 text-slate-950 text-[8.5px] font-extrabold flex items-center justify-center tabular-nums">
                    {upcomingCount}
                  </span>
                )}
              </button>
            )
          })}

          <button
            onClick={() => setMoreOpen(true)}
            className={`relative flex flex-col items-center justify-center py-1.5 rounded-xl transition-all min-h-[48px] focus:outline-none ${
              isMoreActive || moreOpen ? 'bg-white text-[#0B1220] shadow-sm' : 'text-slate-300 hover:text-white'
            }`}
          >
            <LayoutGrid className="w-[17px] h-[17px]" />
            <span className="text-[10px] font-bold mt-0.5 leading-none">{t('nav_more')}</span>
            {savedCount > 0 && !isMoreActive && (
              <span className="absolute top-1 right-2.5 w-3.5 h-3.5 rounded-full bg-emerald-400 text-slate-950 text-[8.5px] font-extrabold flex items-center justify-center tabular-nums">
                {savedCount}
              </span>
            )}
          </button>
        </div>
      </nav>

      {/* Mobile More Bottom Sheet */}
      {moreOpen && (
        <div className="fixed inset-0 z-50 xl:hidden flex items-end bg-slate-950/55 backdrop-blur-sm">
          <div className="absolute inset-0" onClick={() => setMoreOpen(false)} />
          <div className="relative z-10 w-full bg-white rounded-t-3xl p-5 shadow-2xl pb-safe">
            <div className="flex justify-center mb-3">
              <div className="w-10 h-1 rounded-full bg-slate-300" />
            </div>
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-display font-bold text-base text-slate-900">Tools &amp; Voice AI</h2>
              <button onClick={() => setMoreOpen(false)} className="p-1.5 rounded-xl hover:bg-slate-100 text-slate-500">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-2">
              <button
                onClick={() => {
                  setMoreOpen(false)
                  onOpenVoice()
                }}
                className="w-full flex items-center gap-3 p-3.5 rounded-2xl bg-gradient-to-r from-blue-600 to-emerald-600 text-white text-left"
              >
                <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
                  <Mic className="w-5 h-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="font-display font-bold text-sm">{t('voice_cta')}</div>
                  <div className="text-xs text-white/85">{t('voice_cta_sub')}</div>
                </div>
              </button>

              {MOBILE_MORE.map((item) => {
                const Icon = item.icon
                const active = activeView === item.id
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      setMoreOpen(false)
                      onChangeView(item.id)
                    }}
                    className={`w-full flex items-center gap-3 p-3.5 rounded-2xl border text-left transition-colors ${
                      active ? 'border-slate-900 bg-slate-50' : 'border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <div
                      className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                      style={{ backgroundColor: `${accent}14`, color: accent }}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="font-display font-bold text-sm text-slate-900">{item.label}</div>
                      <div className="text-xs text-slate-500">{item.desc}</div>
                    </div>
                    {item.id === 'saved' && savedCount > 0 && (
                      <span className="px-2 py-0.5 rounded-full bg-slate-900 text-white text-[11px] font-bold tabular-nums">
                        {savedCount}
                      </span>
                    )}
                  </button>
                )
              })}

              {showInstallButton && (
                <button
                  onClick={() => {
                    setMoreOpen(false)
                    onOpenInstall()
                  }}
                  className="w-full flex items-center gap-3 p-3.5 rounded-2xl bg-[#0B1220] text-white text-left"
                >
                  <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-300 flex items-center justify-center shrink-0">
                    <Download className="w-5 h-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="font-display font-bold text-sm">{t('install_free')}</div>
                    <div className="text-xs text-slate-300">Add to Home Screen on Android / iPhone</div>
                  </div>
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  )
}
