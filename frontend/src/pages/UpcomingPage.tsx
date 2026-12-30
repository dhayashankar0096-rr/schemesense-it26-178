import React, { useMemo, useState } from 'react'
import {
  Bell,
  BookmarkCheck,
  CalendarClock,
  ChevronRight,
  IndianRupee,
  Sparkles,
} from 'lucide-react'
import type { MySchemeCategory, PersonaDef, Scheme } from '../types'
import { formatCrores, PERSONA_COLORS } from '../lib/format'

interface Props {
  upcomingSchemes: Scheme[]
  personas: PersonaDef[]
  myschemeCategories: MySchemeCategory[]
  savedSlugs: Set<string>
  onOpenBySlug: (slug: string) => void
  onToggleSave: (slug: string) => void
}

export const UpcomingPage: React.FC<Props> = ({
  upcomingSchemes,
  personas,
  myschemeCategories,
  savedSlugs,
  onOpenBySlug,
  onToggleSave,
}) => {
  const [personaFilter, setPersonaFilter] = useState('all')
  const [catFilter, setCatFilter] = useState('all')

  const filtered = useMemo(() => {
    return upcomingSchemes.filter((s) => {
      if (personaFilter !== 'all' && s.primary_persona !== personaFilter && !s.personas.includes(personaFilter)) return false
      if (catFilter !== 'all' && s.myscheme_category !== catFilter) return false
      return true
    })
  }, [upcomingSchemes, personaFilter, catFilter])

  const totalOutlayCr = useMemo(
    () =>
      upcomingSchemes.reduce(
        (acc, s) => acc + Number(s.fund_details?.total_outlay_cr || s.fund_details?.annual_budget_cr || 0),
        0
      ),
    [upcomingSchemes]
  )

  return (
    <div className="space-y-6 pb-10">
      {/* Banner */}
      <section className="rounded-3xl bg-gradient-to-br from-amber-50 via-white to-orange-50 border border-amber-200/80 shadow-card p-5 sm:p-7">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-amber-700">
              <CalendarClock className="w-3.5 h-3.5" />
              Union Budget 2025–26 &amp; 2026–27 Pipeline
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">
              Upcoming &amp; Newly Expanding Schemes
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 mt-1 max-w-2xl leading-relaxed">
              Stay ahead across every category — Students, Farmers, Skills/ITIs, Women SHGs, Deep-Tech Startups, Biopharma, Gig Workers &amp; Senior Tele-Care. Pre-register your documents early so you apply on Day 1!
            </p>
          </div>
          <div className="grid grid-cols-2 gap-3 shrink-0">
            <div className="rounded-2xl bg-white border border-amber-200 p-3.5 text-center">
              <p className="text-[11px] font-semibold text-slate-500">Tracked Launches</p>
              <p className="font-display text-2xl font-extrabold text-amber-700 tabular-nums">
                {upcomingSchemes.length}
              </p>
            </div>
            <div className="rounded-2xl bg-white border border-amber-200 p-3.5 text-center">
              <p className="text-[11px] font-semibold text-slate-500">Pipeline Outlay</p>
              <p className="font-display text-lg sm:text-xl font-extrabold text-slate-900 tabular-nums mt-0.5">
                {formatCrores(totalOutlayCr)}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-card p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center gap-3 justify-between">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          <button
            onClick={() => setPersonaFilter('all')}
            className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-semibold border ${
              personaFilter === 'all' ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-600 border-slate-200'
            }`}
          >
            All Categories ({upcomingSchemes.length})
          </button>
          {personas.map((p) => (
            <button
              key={p.id}
              onClick={() => setPersonaFilter(p.id)}
              className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
                personaFilter === p.id ? 'text-white border-transparent' : 'bg-white text-slate-600 border-slate-200'
              }`}
              style={personaFilter === p.id ? { backgroundColor: p.accent } : undefined}
            >
              {p.short_label}
            </button>
          ))}
        </div>

        <select
          value={catFilter}
          onChange={(e) => setCatFilter(e.target.value)}
          className="px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700 min-h-[36px]"
        >
          <option value="all">All myScheme Sectors</option>
          {myschemeCategories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.short}
            </option>
          ))}
        </select>
      </div>

      {/* Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((s) => {
          const accent = PERSONA_COLORS[s.primary_persona] || '#D97706'
          const saved = savedSlugs.has(s.slug)
          const outlay = s.fund_details?.total_outlay_cr || s.fund_details?.annual_budget_cr || 0
          return (
            <article
              key={s.slug}
              className="flex flex-col justify-between bg-white rounded-2xl border border-slate-200/80 shadow-card hover:shadow-elevated transition-all p-5"
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10.5px] font-bold bg-amber-100 text-amber-900 border border-amber-300">
                    <Sparkles className="w-3 h-3" />
                    {s.scheme_status === 'upcoming' ? 'Upcoming Rollout' : 'Cohort Opening Soon'}
                  </span>
                  <span
                    className="px-2 py-0.5 rounded-full text-[10.5px] font-bold text-white capitalize"
                    style={{ backgroundColor: accent }}
                  >
                    {s.primary_persona}
                  </span>
                </div>

                <button onClick={() => onOpenBySlug(s.slug)} className="text-left hover:underline">
                  <h2 className="font-display font-bold text-base text-slate-900 leading-snug">
                    {s.name}
                  </h2>
                </button>
                <p className="text-[11px] font-medium text-slate-500 mt-1">
                  {s.myscheme_category} · {s.ministry}
                </p>
                <p className="text-xs text-slate-600 mt-2 leading-relaxed line-clamp-3">
                  {s.summary}
                </p>

                <div className="mt-3.5 rounded-xl bg-slate-50 border border-slate-100 p-3 space-y-1.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-500">Rollout Window</span>
                    <span className="font-bold text-slate-900 text-right">{s.expected_launch}</span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-500 inline-flex items-center gap-1">
                      <IndianRupee className="w-3 h-3" /> Outlay / Fund
                    </span>
                    <span className="font-bold text-emerald-700 tabular-nums">
                      {outlay ? formatCrores(outlay) : 'Bank / Corpus Pool'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-500">Benefit</span>
                    <span className="font-semibold text-slate-800 text-right truncate max-w-[170px]">
                      {s.benefit_summary}
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                <button
                  onClick={() => onToggleSave(s.slug)}
                  className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors min-h-[36px] ${
                    saved ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {saved ? <BookmarkCheck className="w-3.5 h-3.5" /> : <Bell className="w-3.5 h-3.5" />}
                  {saved ? 'Tracked' : 'Track Launch'}
                </button>
                <button
                  onClick={() => onOpenBySlug(s.slug)}
                  className="inline-flex items-center gap-1 text-xs font-bold px-3 py-1.5 rounded-lg min-h-[36px]"
                  style={{ color: accent, backgroundColor: `${accent}14` }}
                >
                  Full Brief
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </article>
          )
        })}
      </div>
    </div>
  )
}
