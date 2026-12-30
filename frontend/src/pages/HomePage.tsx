import React, { useState } from 'react'
import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Download,
  ExternalLink,
  Globe2,
  IndianRupee,
  Lock,
  Mic,
  ShieldCheck,
  Smartphone,
  Sparkles,
  UserCheck,
} from 'lucide-react'
import type {
  DemoProfile,
  MySchemeCategory,
  PersonaDef,
  PersonaId,
  ReferencePortal,
} from '../types'
import { PersonaIcon } from '../components/PersonaIcon'
import { formatCrores } from '../lib/format'
import { useLanguage } from '../lib/i18n'

interface Props {
  personas: PersonaDef[]
  demoProfiles: DemoProfile[]
  myschemeCategories: MySchemeCategory[]
  referencePortals: ReferencePortal[]
  totalSchemes: number
  upcomingCount: number
  totalAnnualBudgetCr: number
  dbDialect: string
  nlpEngine: string
  showInstallButton: boolean
  isSecure: boolean
  onOpenInstall: () => void
  onOpenVoice: () => void
  onSelectPersona: (id: Exclude<PersonaId, 'all'>) => void
  onRunNLP: (query: string) => void
  onLoadDemo: (demo: DemoProfile) => void
  onGoUpcoming: () => void
  onGoFunds: () => void
}

export const HomePage: React.FC<Props> = ({
  personas,
  demoProfiles,
  myschemeCategories,
  referencePortals,
  totalSchemes,
  upcomingCount,
  totalAnnualBudgetCr,
  showInstallButton,
  isSecure,
  onOpenInstall,
  onOpenVoice,
  onSelectPersona,
  onRunNLP,
  onLoadDemo,
  onGoUpcoming,
  onGoFunds,
}) => {
  const [query, setQuery] = useState('')
  const { languages, currentLang, t } = useLanguage()

  const student = personas.find((p) => p.id === 'student')
  const farmer = personas.find((p) => p.id === 'farmer')
  const secondaryPersonas = personas.filter((p) => p.id !== 'student' && p.id !== 'farmer')

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!query.trim()) return
    onRunNLP(query.trim())
  }

  return (
    <div className="space-y-6 sm:space-y-8 pb-8">
      {/* Midnight Navy Civic Command Hero */}
      <section className="relative overflow-hidden rounded-[28px] bg-[#0B1220] text-white shadow-elevated px-5 py-7 sm:px-9 sm:py-10">
        <div className="h-1 w-full tricolor-bar absolute top-0 left-0 right-0" />
        <div
          className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full opacity-25 blur-3xl"
          style={{ background: 'radial-gradient(circle, #38BDF8, transparent 70%)' }}
        />
        <div
          className="pointer-events-none absolute -bottom-24 -left-24 w-72 h-72 rounded-full opacity-20 blur-3xl"
          style={{ background: 'radial-gradient(circle, #10B981, transparent 70%)' }}
        />

        <div className="relative grid grid-cols-1 lg:grid-cols-12 gap-7 items-center">
          <div className="lg:col-span-8">
            <div className="inline-flex flex-wrap items-center gap-2 mb-4">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/10 border border-white/15 text-[11px] font-semibold text-sky-200">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                {t('hero_badge')}
              </span>
              {isSecure && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/30 text-[11px] font-semibold text-emerald-300">
                  <Lock className="w-3 h-3" /> HTTPS Secure
                </span>
              )}
            </div>

            <h1 className="font-display text-[26px] sm:text-4xl lg:text-[42px] font-extrabold tracking-tight leading-[1.14]">
              {t('hero_title_1')}{' '}
              <span className="text-sky-300">{t('hero_student')}</span>,{' '}
              <span className="text-emerald-300">{t('hero_farmer')}</span>{' '}
              {t('hero_title_2')}
            </h1>
            <p className="mt-3 text-xs sm:text-[15px] text-slate-300 max-w-2xl leading-relaxed">
              {t('hero_subtitle')}
            </p>

            {/* Search + Mic Bar */}
            <form onSubmit={handleSubmit} className="mt-5 max-w-2xl">
              <div className="flex flex-col sm:flex-row gap-2 p-1.5 rounded-2xl bg-white shadow-lg">
                <div className="flex items-center gap-2 flex-1 px-2.5 py-1.5 min-w-0">
                  <Sparkles className="w-4 h-4 text-blue-600 shrink-0" />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder={t('search_placeholder')}
                    className="w-full min-w-0 bg-transparent text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={onOpenVoice}
                    className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-600 to-emerald-600 text-white flex items-center justify-center shrink-0 hover:opacity-95 shadow-sm"
                    title={t('voice_cta')}
                    aria-label="Open Voice Assistant"
                  >
                    <Mic className="w-4 h-4" />
                  </button>
                </div>
                <button
                  type="submit"
                  disabled={!query.trim()}
                  className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#0B1220] text-white text-xs sm:text-sm font-bold hover:bg-slate-800 disabled:opacity-40 transition-colors min-h-[44px] shrink-0"
                >
                  {t('find_schemes')}
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
              <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-[11px]">
                <span className="text-slate-400 font-medium">Try:</span>
                {[
                  { label: 'B.Tech Girl (TN)', q: 'I am a 1st year B.Tech girl student from govt school in Tamil Nadu with 88% marks and family income 2 lakh' },
                  { label: 'Paddy Farmer', q: 'I am a small paddy farmer in Tamil Nadu with 2.2 acres borewell land needing solar pump subsidy and crop insurance' },
                  { label: 'PM Internship', q: 'I am a 22 year old graduate looking for PM Internship, PMKVY AI course and first job incentive' },
                  { label: 'Jan Dhan & PMJJBY', q: 'I am a 29 year old looking for Jan Dhan account, PMJJBY life insurance, PMSBY and NPS Vatsalya' },
                ].map((chip) => (
                  <button
                    key={chip.label}
                    type="button"
                    onClick={() => onRunNLP(chip.q)}
                    className="px-2.5 py-1 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-slate-200 transition-colors"
                  >
                    {chip.label}
                  </button>
                ))}
              </div>
            </form>
          </div>

          {/* Right Live Metrics Bento Stack */}
          <div className="lg:col-span-4 grid grid-cols-2 gap-2.5">
            {[
              { label: 'Enriched Schemes', value: `${totalSchemes}`, sub: 'Zero blank fields', color: 'text-sky-300' },
              { label: 'Indian Languages', value: `${languages.length}`, sub: '22 Scheduled + EN', color: 'text-amber-300' },
              { label: 'Annual Budget', value: formatCrores(totalAnnualBudgetCr).replace(' Lakh Cr', 'L Cr').replace(' Crore', ' Cr'), sub: 'FY 2026–27 BE', color: 'text-emerald-300' },
              { label: 'States & UTs', value: '36', sub: '15 myScheme sectors', color: 'text-violet-300' },
            ].map((stat) => (
              <div
                key={stat.label}
                className="rounded-2xl bg-white/[0.06] border border-white/10 p-3.5 sm:p-4 backdrop-blur-sm"
              >
                <p className="text-[10.5px] font-medium text-slate-400">{stat.label}</p>
                <p className={`font-display text-lg sm:text-xl font-extrabold tabular-nums mt-1 whitespace-nowrap ${stat.color}`}>
                  {stat.value}
                </p>
                <p className="text-[10px] text-slate-400 mt-0.5">{stat.sub}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* AI Voice Assistant Spotlight Card */}
      <section className="rounded-3xl bg-gradient-to-r from-indigo-600 via-blue-600 to-emerald-600 text-white p-5 sm:p-6 shadow-elevated flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <button
            onClick={onOpenVoice}
            className="w-14 h-14 rounded-2xl bg-white/20 border border-white/30 flex items-center justify-center shrink-0 hover:scale-105 transition-transform"
            aria-label={t('voice_cta')}
          >
            <Mic className="w-7 h-7 text-white" />
          </button>
          <div>
            <div className="inline-flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-wider text-amber-200">
              <Globe2 className="w-3.5 h-3.5" />
              {currentLang.native_name} · All 22 Scheduled Languages
            </div>
            <h2 className="font-display text-lg sm:text-xl font-extrabold mt-0.5">
              {t('voice_cta')}
            </h2>
            <p className="text-xs sm:text-sm text-white/90 mt-0.5">
              {t('voice_cta_sub')} — eligibility, benefits, documents, steps &amp; helpline.
            </p>
          </div>
        </div>
        <button
          onClick={onOpenVoice}
          className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-white text-slate-900 font-extrabold text-xs sm:text-sm hover:bg-slate-100 transition-colors min-h-[46px] shrink-0"
        >
          <Mic className="w-4 h-4 text-blue-600" />
          Speak Now
        </button>
      </section>

      {/* Install App Banner */}
      {showInstallButton && (
        <section className="rounded-2xl bg-white border border-slate-200 shadow-card p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center shrink-0">
              <Smartphone className="w-5 h-5 text-emerald-700" />
            </div>
            <div>
              <h2 className="font-display font-bold text-sm sm:text-base text-slate-900">
                {t('install_banner_title')}
              </h2>
              <p className="text-xs text-slate-600">{t('install_banner_sub')}</p>
            </div>
          </div>
          <button
            onClick={onOpenInstall}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#0B1220] text-white font-bold text-xs sm:text-sm hover:bg-slate-800 transition-colors min-h-[42px] shrink-0"
          >
            <Download className="w-4 h-4 text-emerald-400" />
            {t('install_free')}
          </button>
        </section>
      )}

      {/* BENTO GRID: Student + Agriculture + Upcoming + Funds */}
      <section className="space-y-4">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              {t('quick_bento_label')}
            </p>
            <h2 className="font-display text-xl sm:text-2xl font-extrabold text-slate-900">
              {t('choose_portal')}
            </h2>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
          {student && (
            <button
              onClick={() => onSelectPersona('student')}
              className="md:col-span-6 group text-left rounded-3xl p-6 bg-gradient-to-br from-blue-600 to-indigo-700 text-white shadow-card hover:shadow-elevated hover:-translate-y-0.5 transition-all relative overflow-hidden"
            >
              <div className="absolute -right-8 -bottom-8 w-40 h-40 rounded-full bg-white/10 transition-transform group-hover:scale-125" />
              <div className="relative flex items-start justify-between">
                <div className="w-12 h-12 rounded-2xl bg-white/15 border border-white/20 flex items-center justify-center">
                  <PersonaIcon name={student.icon} className="w-6 h-6 text-white" />
                </div>
                <span className="px-3 py-1 rounded-full bg-white/15 text-xs font-bold tabular-nums">
                  {student.scheme_count} Schemes
                </span>
              </div>
              <h3 className="relative font-display text-xl sm:text-2xl font-extrabold mt-4">
                Student Portal
              </h3>
              <p className="relative text-xs sm:text-sm text-blue-100 mt-1 leading-relaxed">
                {student.tagline}
              </p>
              <div className="relative mt-5 inline-flex items-center gap-1.5 text-sm font-bold">
                {t('enter_student')} <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </div>
            </button>
          )}

          {farmer && (
            <button
              onClick={() => onSelectPersona('farmer')}
              className="md:col-span-6 group text-left rounded-3xl p-6 bg-gradient-to-br from-emerald-600 to-teal-700 text-white shadow-card hover:shadow-elevated hover:-translate-y-0.5 transition-all relative overflow-hidden"
            >
              <div className="absolute -right-8 -bottom-8 w-40 h-40 rounded-full bg-white/10 transition-transform group-hover:scale-125" />
              <div className="relative flex items-start justify-between">
                <div className="w-12 h-12 rounded-2xl bg-white/15 border border-white/20 flex items-center justify-center">
                  <PersonaIcon name={farmer.icon} className="w-6 h-6 text-white" />
                </div>
                <span className="px-3 py-1 rounded-full bg-white/15 text-xs font-bold tabular-nums">
                  {farmer.scheme_count} Schemes
                </span>
              </div>
              <h3 className="relative font-display text-xl sm:text-2xl font-extrabold mt-4">
                Agriculture &amp; Farmer Portal
              </h3>
              <p className="relative text-xs sm:text-sm text-emerald-100 mt-1 leading-relaxed">
                {farmer.tagline}
              </p>
              <div className="relative mt-5 inline-flex items-center gap-1.5 text-sm font-bold">
                {t('enter_farmer')} <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </div>
            </button>
          )}

          <button
            onClick={onGoUpcoming}
            className="md:col-span-6 group text-left rounded-2xl bg-amber-50/90 border border-amber-200 p-5 hover:shadow-card transition-all flex items-center justify-between gap-4"
          >
            <div className="min-w-0">
              <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-amber-700">
                <CalendarClock className="w-3.5 h-3.5" /> {t('upcoming_title')}
              </div>
              <h3 className="font-display font-extrabold text-base sm:text-lg text-slate-900 mt-0.5">
                {upcomingCount} New Budget 2026–27 Launches
              </h3>
              <p className="text-xs text-slate-600 mt-0.5 truncate">
                PM-SETU, PM-VBRY, Dhan-Dhaanya, Pulses, FoF 2.0, Biopharma…
              </p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0">
              <ArrowRight className="w-4 h-4" />
            </div>
          </button>

          <button
            onClick={onGoFunds}
            className="md:col-span-6 group text-left rounded-2xl bg-white border border-slate-200 p-5 hover:shadow-card transition-all flex items-center justify-between gap-4"
          >
            <div className="min-w-0">
              <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                <IndianRupee className="w-3.5 h-3.5" /> {t('funds_title')}
              </div>
              <h3 className="font-display font-extrabold text-base sm:text-lg text-slate-900 mt-0.5">
                {formatCrores(totalAnnualBudgetCr)} Tracked (FY 26–27)
              </h3>
              <p className="text-xs text-slate-600 mt-0.5 truncate">
                Central:State funding ratios, DBT modes &amp; beneficiary counts
              </p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-[#0B1220] text-emerald-400 flex items-center justify-center shrink-0">
              <ArrowRight className="w-4 h-4" />
            </div>
          </button>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
          {secondaryPersonas.map((p) => (
            <button
              key={p.id}
              onClick={() => onSelectPersona(p.id)}
              className="group text-left bg-white rounded-2xl p-4 border border-slate-200/90 shadow-card hover:shadow-elevated hover:border-slate-300 transition-all"
            >
              <div className="flex items-center justify-between mb-2.5">
                <div
                  className="w-9 h-9 rounded-xl flex items-center justify-center"
                  style={{ backgroundColor: p.accent_soft, color: p.accent }}
                >
                  <PersonaIcon name={p.icon} className="w-4.5 h-4.5" />
                </div>
                <span className="text-[10.5px] font-bold text-slate-500 tabular-nums">
                  {p.scheme_count}
                </span>
              </div>
              <h3 className="font-display font-bold text-sm sm:text-[15px] text-slate-900 leading-snug">
                {p.short_label}
              </h3>
              <p className="mt-1 text-[11.5px] text-slate-500 line-clamp-2 leading-relaxed">
                {p.tagline}
              </p>
            </button>
          ))}
        </div>
      </section>

      {/* Demo Profiles */}
      <section className="rounded-3xl bg-white border border-slate-200/90 shadow-card p-5 sm:p-6">
        <div className="mb-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-blue-600 inline-flex items-center gap-1">
            <UserCheck className="w-3.5 h-3.5" /> 1-Click Live Demos
          </p>
          <h2 className="font-display font-bold text-base sm:text-lg text-slate-900">
            Preview realistic citizen profiles instantly
          </h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {demoProfiles.map((demo) => (
            <button
              key={demo.id}
              onClick={() => onLoadDemo(demo)}
              className="text-left rounded-2xl bg-slate-50 hover:bg-slate-100 border border-slate-200/80 p-3.5 transition-colors group"
            >
              <div className="flex items-center justify-between mb-1">
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#0B1220] text-white">
                  {demo.badge}
                </span>
                <ArrowRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-slate-900" />
              </div>
              <div className="font-display font-bold text-xs sm:text-sm text-slate-900">{demo.label}</div>
              <p className="text-[11px] text-slate-500 mt-0.5 line-clamp-2">{demo.summary}</p>
            </button>
          ))}
        </div>
      </section>

      {/* Reference Portals & All 15 myScheme Sectors */}
      <section className="rounded-3xl bg-white border border-slate-200/90 shadow-card p-5 sm:p-6 space-y-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Official Public Sources
          </p>
          <h2 className="font-display font-bold text-base sm:text-lg text-slate-900">
            Referenced from DFS, India.gov.in &amp; myScheme (5,270+ Live Index)
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
          {referencePortals.map((rp) => (
            <a
              key={rp.id}
              href={rp.url}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-2xl border border-slate-200 bg-slate-50/60 hover:bg-slate-50 p-3.5 transition-colors block"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-display font-bold text-xs sm:text-sm text-slate-900">{rp.name}</span>
                <ExternalLink className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              </div>
              <p className="text-[11.5px] text-slate-600 mt-1 leading-relaxed">{rp.scope}</p>
            </a>
          ))}
        </div>

        <div className="flex flex-wrap gap-1.5">
          {myschemeCategories.map((c) => (
            <span
              key={c.id}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-100 border border-slate-200 text-[10.5px] font-medium text-slate-700"
            >
              <span>{c.short}</span>
              <span className="text-[9.5px] font-bold text-slate-500 tabular-nums">
                {c.official_count.toLocaleString('en-IN')}
              </span>
            </span>
          ))}
        </div>

        <div className="pt-2 border-t border-slate-100 flex items-center gap-2 text-[11px] text-slate-500">
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
          <span>Always confirm final eligibility criteria &amp; deadlines on official `.gov.in` portals before applying.</span>
        </div>
      </section>
    </div>
  )
}
