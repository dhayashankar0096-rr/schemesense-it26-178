import React, { useMemo, useState } from 'react'
import {
  AlertTriangle,
  CheckCircle2,
  Filter,
  GitCompare,
  Layers,
  Loader2,
  Save,
  Search,
  SlidersHorizontal,
  Sparkles,
  X,
} from 'lucide-react'
import type {
  DiscoveryResponse,
  EvaluatedSchemeItem,
  FormFieldDef,
  PersonaDef,
  PersonaId,
} from '../types'
import { PersonaIcon } from '../components/PersonaIcon'
import { SchemeCard } from '../components/SchemeCard'
import { formatINR } from '../lib/format'

interface Props {
  persona: PersonaDef
  allPersonas: PersonaDef[]
  profile: Record<string, any>
  discovery: DiscoveryResponse | null
  loading: boolean
  savedSlugs: Set<string>
  compareSlugs: string[]
  includeCrossPersona: boolean
  onSwitchPersona: (id: Exclude<PersonaId, 'all'>) => void
  onUpdateField: (key: string, value: any) => void
  onToggleCrossPersona: () => void
  onSaveProfile: () => void
  onOpenScheme: (item: EvaluatedSchemeItem) => void
  onToggleSave: (slug: string) => void
  onToggleCompare: (slug: string) => void
  onGoCompare: () => void
  onGoAssistant: () => void
}

const FieldControl: React.FC<{
  field: FormFieldDef
  value: any
  accent: string
  onChange: (val: any) => void
}> = ({ field, value, accent, onChange }) => {
  if (field.type === 'boolean') {
    const checked = Boolean(value)
    return (
      <label className="flex items-center justify-between gap-3 py-2 px-3 rounded-xl border border-slate-200 bg-slate-50/70 hover:bg-slate-50 cursor-pointer transition-colors min-h-[42px]">
        <span className="text-xs font-medium text-slate-700 leading-snug">{field.label}</span>
        <button
          type="button"
          role="switch"
          aria-checked={checked}
          onClick={() => onChange(!checked)}
          className="relative shrink-0 w-9 h-5 rounded-full transition-colors"
          style={{ backgroundColor: checked ? accent : '#CBD5E1' }}
        >
          <span
            className={`block w-3.5 h-3.5 bg-white rounded-full shadow transition-transform mt-[3px] ${
              checked ? 'translate-x-[19px]' : 'translate-x-[3px]'
            }`}
          />
        </button>
      </label>
    )
  }

  if (field.type === 'select') {
    return (
      <div className="space-y-1">
        <label className="block text-[11px] font-semibold text-slate-600">{field.label}</label>
        <select
          value={value ?? ''}
          onChange={(e) => onChange(e.target.value)}
          className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 min-h-[40px]"
        >
          <option value="">Any / Not sure</option>
          {field.options?.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>
    )
  }

  return (
    <div className="space-y-1">
      <label className="block text-[11px] font-semibold text-slate-600">{field.label}</label>
      <input
        type="number"
        value={value ?? ''}
        min={field.min}
        max={field.max}
        step={field.step}
        placeholder={field.placeholder}
        onChange={(e) => onChange(e.target.value === '' ? '' : Number(e.target.value))}
        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 tabular-nums min-h-[40px]"
      />
    </div>
  )
}

export const PersonaPortalPage: React.FC<Props> = ({
  persona,
  allPersonas,
  profile,
  discovery,
  loading,
  savedSlugs,
  compareSlugs,
  includeCrossPersona,
  onSwitchPersona,
  onUpdateField,
  onToggleCrossPersona,
  onSaveProfile,
  onOpenScheme,
  onToggleSave,
  onToggleCompare,
  onGoCompare,
  onGoAssistant,
}) => {
  const [tab, setTab] = useState<'eligible' | 'almost' | 'all'>('eligible')
  const [search, setSearch] = useState('')
  const [levelFilter, setLevelFilter] = useState<'all' | 'central' | 'state' | 'centrally_sponsored'>('all')
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'upcoming' | 'window_opening_soon'>('all')
  const [sourceFilter, setSourceFilter] = useState<string>('all')
  const [benefitFilter, setBenefitFilter] = useState<string>('all')
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false)
  const [profileSavedToast, setProfileSavedToast] = useState(false)

  const conflictSlugs = useMemo(() => {
    const s = new Set<string>()
    discovery?.stacking.conflicts.forEach((c) => {
      s.add(c.slug_a)
      s.add(c.slug_b)
    })
    return s
  }, [discovery])

  const activeList = useMemo(() => {
    if (!discovery) return []
    const base =
      tab === 'eligible'
        ? discovery.eligible
        : tab === 'almost'
        ? discovery.almost_eligible
        : [...discovery.eligible, ...discovery.almost_eligible, ...discovery.ineligible]

    return base.filter((item) => {
      const s = item.scheme
      if (levelFilter !== 'all' && s.level !== levelFilter) return false
      if (statusFilter !== 'all' && s.scheme_status !== statusFilter) return false
      if (sourceFilter !== 'all' && s.source_portal !== sourceFilter) return false
      if (benefitFilter !== 'all' && s.benefit_type !== benefitFilter) return false
      if (search.trim()) {
        const q = search.toLowerCase()
        const hay = `${s.name} ${s.summary} ${s.category} ${s.myscheme_category} ${s.keywords.join(' ')}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })
  }, [discovery, tab, levelFilter, statusFilter, sourceFilter, benefitFilter, search])

  const handleSave = () => {
    onSaveProfile()
    setProfileSavedToast(true)
    setTimeout(() => setProfileSavedToast(false), 2000)
  }

  const formContent = (
    <div className="space-y-5">
      {persona.form_sections.map((section) => (
        <div key={section.id} className="space-y-2.5">
          <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            {section.title}
          </h3>
          <div className="space-y-2.5">
            {section.fields.map((field) => (
              <FieldControl
                key={field.key}
                field={field}
                value={profile[field.key]}
                accent={persona.accent}
                onChange={(val) => onUpdateField(field.key, val)}
              />
            ))}
          </div>
        </div>
      ))}

      <div className="pt-3 border-t border-slate-200 space-y-2.5">
        <label className="flex items-center justify-between gap-2 text-xs text-slate-600 cursor-pointer">
          <span className="inline-flex items-center gap-1.5 font-medium">
            <Layers className="w-3.5 h-3.5" />
            Include cross-persona schemes
          </span>
          <input
            type="checkbox"
            checked={includeCrossPersona}
            onChange={onToggleCrossPersona}
            className="rounded border-slate-300"
          />
        </label>

        <button
          onClick={handleSave}
          className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold text-white transition-opacity hover:opacity-95 min-h-[42px]"
          style={{ backgroundColor: persona.accent }}
        >
          {profileSavedToast ? (
            <>
              <CheckCircle2 className="w-4 h-4" /> Profile Saved to DB!
            </>
          ) : (
            <>
              <Save className="w-4 h-4" /> Save My {persona.short_label} Profile
            </>
          )}
        </button>
      </div>
    </div>
  )

  return (
    <div className="space-y-5 pb-10">
      {/* Horizontal Persona Switcher Strip */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 -mx-4 px-4 sm:mx-0 sm:px-0">
        {allPersonas.map((p) => {
          const active = p.id === persona.id
          return (
            <button
              key={p.id}
              onClick={() => onSwitchPersona(p.id)}
              className="shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border text-xs font-semibold transition-all min-h-[38px]"
              style={
                active
                  ? {
                      backgroundColor: p.accent,
                      borderColor: p.accent,
                      color: '#ffffff',
                    }
                  : {
                      backgroundColor: '#ffffff',
                      borderColor: '#E2E8F0',
                      color: '#475569',
                    }
              }
            >
              <PersonaIcon name={p.icon} className="w-3.5 h-3.5" />
              <span>{p.short_label}</span>
              <span className={`text-[10px] tabular-nums ${active ? 'opacity-80' : 'text-slate-400'}`}>
                {p.scheme_count}
              </span>
            </button>
          )
        })}
      </div>

      {/* Tailored Persona Banner + KPI Strip */}
      <section
        className="rounded-3xl border p-5 sm:p-6 bg-white shadow-card overflow-hidden relative"
        style={{ borderColor: persona.accent_border }}
      >
        <div
          className="absolute inset-x-0 top-0 h-1.5"
          style={{ backgroundColor: persona.accent }}
        />
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div
              className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl flex items-center justify-center shrink-0"
              style={{ backgroundColor: persona.accent_soft, color: persona.accent }}
            >
              <PersonaIcon name={persona.icon} className="w-6 h-6 sm:w-7 sm:h-7" />
            </div>
            <div>
              <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider" style={{ color: persona.accent }}>
                <span>Dedicated {persona.short_label} View</span>
                <span>·</span>
                <span>{includeCrossPersona ? 'Extended' : 'Strictly Filtered'}</span>
              </div>
              <h1 className="font-display text-xl sm:text-2xl font-extrabold text-slate-900 mt-0.5">
                {persona.label} Portal
              </h1>
              <p className="text-xs sm:text-sm text-slate-600 mt-0.5 max-w-2xl">
                {persona.tagline}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => setMobileFilterOpen(true)}
              className="lg:hidden flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold text-white min-h-[42px]"
              style={{ backgroundColor: persona.accent }}
            >
              <SlidersHorizontal className="w-4 h-4" />
              Edit {persona.short_label} Details
            </button>
            <button
              onClick={onGoAssistant}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-700 min-h-[42px]"
            >
              <Sparkles className="w-3.5 h-3.5" style={{ color: persona.accent }} />
              Ask AI
            </button>
          </div>
        </div>

        {/* Dynamic KPIs */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mt-5 pt-4 border-t border-slate-100">
          <div className="rounded-2xl bg-slate-50 border border-slate-100 p-3.5">
            <p className="text-[11px] font-medium text-slate-500">Eligible Schemes</p>
            <p className="font-display text-xl sm:text-2xl font-extrabold text-slate-900 tabular-nums mt-0.5">
              {discovery ? discovery.eligible_count : '—'}
              <span className="text-xs font-medium text-slate-400 ml-1">
                / {discovery?.evaluated_count ?? persona.scheme_count}
              </span>
            </p>
          </div>
          <div className="rounded-2xl border p-3.5" style={{ backgroundColor: persona.accent_soft, borderColor: persona.accent_border }}>
            <p className="text-[11px] font-medium text-slate-600">{persona.primary_metric_label}</p>
            <p className="font-display text-xl sm:text-2xl font-extrabold tabular-nums mt-0.5" style={{ color: persona.accent }}>
              {discovery ? formatINR(discovery.stacking.total_annual_inr, true) : '—'}
              <span className="text-[11px] font-medium text-slate-500">/yr</span>
            </p>
          </div>
          <div className="rounded-2xl bg-slate-50 border border-slate-100 p-3.5">
            <p className="text-[11px] font-medium text-slate-500">5-Year Cumulative</p>
            <p className="font-display text-xl sm:text-2xl font-extrabold text-slate-900 tabular-nums mt-0.5">
              {discovery ? formatINR(discovery.stacking.total_five_year_inr, true) : '—'}
            </p>
          </div>
          <div className="rounded-2xl bg-slate-50 border border-slate-100 p-3.5">
            <p className="text-[11px] font-medium text-slate-500">
              {(discovery?.stacking.total_credit_limit_inr || 0) > 0
                ? 'Subsidized Credit Limit'
                : 'Almost Eligible'}
            </p>
            <p className="font-display text-xl sm:text-2xl font-extrabold text-slate-900 tabular-nums mt-0.5">
              {(discovery?.stacking.total_credit_limit_inr || 0) > 0
                ? formatINR(discovery!.stacking.total_credit_limit_inr, true)
                : discovery?.almost_eligible_count ?? '—'}
            </p>
          </div>
        </div>
      </section>

      {/* Main Split Layout: Desktop Left Sidebar + Right Scheme Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Desktop Profile Form Sidebar */}
        <aside className="hidden lg:block lg:col-span-4 xl:col-span-3 sticky top-20 bg-white rounded-3xl border border-slate-200/80 shadow-card p-5 max-h-[calc(100vh-6rem)] overflow-y-auto">
          <div className="flex items-center gap-2 mb-4 pb-3 border-b border-slate-100">
            <Filter className="w-4 h-4" style={{ color: persona.accent }} />
            <h2 className="font-display font-bold text-sm text-slate-900">
              {persona.short_label} Eligibility Inputs
            </h2>
          </div>
          {formContent}
        </aside>

        {/* Results Pane */}
        <div className="lg:col-span-8 xl:col-span-9 space-y-4">
          {/* Stacking Alert Banner */}
          {discovery && discovery.stacking.conflicts.length > 0 && (
            <div className="rounded-2xl bg-amber-50 border border-amber-200 p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <div className="text-xs text-amber-900 leading-relaxed">
                  <strong>Smart Stacking Check:</strong>{' '}
                  {discovery.stacking.conflicts[0].scheme_a} and{' '}
                  {discovery.stacking.conflicts[0].scheme_b} are mutually exclusive. Our total keeps{' '}
                  <strong>{discovery.stacking.conflicts[0].recommended}</strong> so benefits are never double-counted.
                </div>
              </div>
              <span className="text-[11px] font-bold text-amber-800 shrink-0">
                {discovery.stacking.stackable_count} stackable
              </span>
            </div>
          )}

          {/* Filter & Tab Toolbar */}
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-card p-3 sm:p-4 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              {/* Tabs */}
              <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl overflow-x-auto no-scrollbar">
                {[
                  { id: 'eligible', label: 'Eligible', count: discovery?.eligible_count ?? 0 },
                  { id: 'almost', label: 'Almost', count: discovery?.almost_eligible_count ?? 0 },
                  { id: 'all', label: `All ${persona.short_label}`, count: discovery?.evaluated_count ?? 0 },
                ].map((t) => (
                  <button
                    key={t.id}
                    onClick={() => setTab(t.id as any)}
                    className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                      tab === t.id ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <span>{t.label}</span>
                    <span
                      className="px-1.5 py-0.5 rounded-full text-[10px] font-bold tabular-nums"
                      style={
                        tab === t.id
                          ? { backgroundColor: persona.accent_soft, color: persona.accent }
                          : { backgroundColor: '#E2E8F0', color: '#475569' }
                      }
                    >
                      {t.count}
                    </span>
                  </button>
                ))}
              </div>

              {/* Search */}
              <div className="relative flex-1 sm:max-w-[230px]">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={`Search ${persona.short_label.toLowerCase()} schemes...`}
                  className="w-full pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 min-h-[36px]"
                />
              </div>
            </div>

            {/* Level + Status + Source + Benefit Filters */}
            <div className="flex flex-wrap items-center gap-1.5">
              {(['all', 'central', 'centrally_sponsored', 'state'] as const).map((lv) => (
                <button
                  key={lv}
                  onClick={() => setLevelFilter(lv)}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-colors ${
                    levelFilter === lv
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
                  }`}
                >
                  {lv === 'all' ? 'All Levels' : lv === 'central' ? 'Central' : lv === 'centrally_sponsored' ? 'Shared C:S' : 'State'}
                </button>
              ))}
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as any)}
                className="px-2.5 py-1 rounded-full text-[11px] font-semibold border border-slate-200 bg-white text-slate-700 focus:outline-none"
              >
                <option value="all">All Statuses</option>
                <option value="active">Active Only</option>
                <option value="upcoming">Upcoming</option>
                <option value="window_opening_soon">Opening Soon</option>
              </select>
              <select
                value={sourceFilter}
                onChange={(e) => setSourceFilter(e.target.value)}
                className="px-2.5 py-1 rounded-full text-[11px] font-semibold border border-slate-200 bg-white text-slate-700 focus:outline-none"
              >
                <option value="all">All Portals</option>
                <option value="myScheme">myScheme</option>
                <option value="DFS (Financial Services)">DFS Finance</option>
                <option value="India.gov.in">India.gov.in</option>
                <option value="State Portal">State Portal</option>
              </select>
              <select
                value={benefitFilter}
                onChange={(e) => setBenefitFilter(e.target.value)}
                className="px-2.5 py-1 rounded-full text-[11px] font-semibold border border-slate-200 bg-white text-slate-700 focus:outline-none"
              >
                <option value="all">All Benefit Types</option>
                <option value="scholarship">Scholarship</option>
                <option value="direct_cash">Direct Cash / DBT</option>
                <option value="subsidy">Subsidy</option>
                <option value="loan_subsidy">Loan Relief</option>
                <option value="insurance">Insurance</option>
                <option value="pension">Pension</option>
                <option value="stipend">Paid Stipend</option>
                <option value="training">Training / Skill</option>
              </select>
              {compareSlugs.length > 0 && (
                <button
                  onClick={onGoCompare}
                  className="ml-auto inline-flex items-center gap-1 px-3 py-1 rounded-full text-[11px] font-bold text-white"
                  style={{ backgroundColor: persona.accent }}
                >
                  <GitCompare className="w-3 h-3" />
                  Compare ({compareSlugs.length})
                </button>
              )}
            </div>
          </div>

          {/* Scheme Grid */}
          {loading ? (
            <div className="flex flex-col items-center justify-center py-20 text-slate-500">
              <Loader2 className="w-7 h-7 animate-spin mb-2" style={{ color: persona.accent }} />
              <p className="text-xs font-medium">Running deterministic Rule Engine...</p>
            </div>
          ) : activeList.length === 0 ? (
            <div className="bg-white rounded-3xl border border-slate-200 p-10 text-center">
              <p className="font-display font-bold text-base text-slate-800">
                No schemes in this tab match your current filters
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Try adjusting your profile inputs (income, marks, land area, state) or check the{' '}
                <button onClick={() => setTab('all')} className="underline font-semibold text-slate-800">
                  All {persona.short_label}
                </button>{' '}
                tab.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {activeList.map((item) => (
                <SchemeCard
                  key={item.scheme.slug}
                  item={item}
                  accent={persona.accent}
                  isSaved={savedSlugs.has(item.scheme.slug)}
                  isCompared={compareSlugs.includes(item.scheme.slug)}
                  isStackConflict={conflictSlugs.has(item.scheme.slug)}
                  onOpen={() => onOpenScheme(item)}
                  onToggleSave={() => onToggleSave(item.scheme.slug)}
                  onToggleCompare={() => onToggleCompare(item.scheme.slug)}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Mobile Bottom Sheet Filter Drawer */}
      {mobileFilterOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex items-end bg-slate-900/50 backdrop-blur-[2px]">
          <div className="absolute inset-0" onClick={() => setMobileFilterOpen(false)} />
          <div className="relative z-10 w-full bg-white rounded-t-3xl max-h-[86vh] flex flex-col overflow-hidden shadow-2xl">
            <div className="flex justify-center pt-2.5 pb-1">
              <div className="w-10 h-1 rounded-full bg-slate-300" />
            </div>
            <div className="px-5 py-3 border-b border-slate-200 flex items-center justify-between">
              <h2 className="font-display font-bold text-base text-slate-900">
                {persona.short_label} Details
              </h2>
              <button
                onClick={() => setMobileFilterOpen(false)}
                className="p-2 rounded-xl text-slate-500 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-5 py-4">{formContent}</div>
            <div className="p-4 border-t border-slate-200 bg-white pb-safe">
              <button
                onClick={() => setMobileFilterOpen(false)}
                className="w-full py-3 rounded-xl text-sm font-bold text-white min-h-[46px]"
                style={{ backgroundColor: persona.accent }}
              >
                Show {discovery?.eligible_count ?? 0} Eligible Schemes
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
