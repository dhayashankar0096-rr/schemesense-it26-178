import React, { useEffect, useState } from 'react'
import {
  AlertCircle,
  Ban,
  Bookmark,
  BookmarkCheck,
  Building2,
  Calendar,
  CalendarClock,
  CheckCircle2,
  CheckSquare,
  Code2,
  ExternalLink,
  HelpCircle,
  IndianRupee,
  MessageSquare,
  Phone,
  Send,
  Square,
  ThumbsDown,
  ThumbsUp,
  Volume2,
  X,
  XCircle,
} from 'lucide-react'
import type { EvaluatedSchemeItem } from '../types'
import { api } from '../lib/api'
import { BENEFIT_TYPE_LABELS, formatCrores, formatINR } from '../lib/format'
import { useLanguage } from '../lib/i18n'

interface Props {
  item: EvaluatedSchemeItem | null
  profile: Record<string, any>
  accent: string
  isSaved: boolean
  checkedDocs: string[]
  onClose: () => void
  onToggleSave: () => void
  onToggleDoc: (doc: string) => void
  onListenScheme?: (slug: string, name: string) => void
}

type DrawerTab = 'overview' | 'funds' | 'docs' | 'faqs'

export const SchemeDetailDrawer: React.FC<Props> = ({
  item,
  profile,
  accent,
  isSaved,
  checkedDocs,
  onClose,
  onToggleSave,
  onToggleDoc,
  onListenScheme,
}) => {
  const { currentLang, t } = useLanguage()
  const [tab, setTab] = useState<DrawerTab>('overview')
  const [question, setQuestion] = useState('')
  const [qaHistory, setQaHistory] = useState<{ q: string; a: string }[]>([])
  const [asking, setAsking] = useState(false)
  const [showRuleJson, setShowRuleJson] = useState(false)
  const [feedbackSent, setFeedbackSent] = useState<boolean | null>(null)

  useEffect(() => {
    setTab('overview')
    setQaHistory([])
    setQuestion('')
    setShowRuleJson(false)
    setFeedbackSent(null)
  }, [item?.scheme.slug])

  if (!item) return null
  const { scheme, evaluation, benefit } = item
  const bt = BENEFIT_TYPE_LABELS[scheme.benefit_type] || {
    label: scheme.category,
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
  }
  const fd = scheme.fund_details || {}

  const handleAsk = async (qText?: string) => {
    const q = (qText ?? question).trim()
    if (!q || asking) return
    setAsking(true)
    setQuestion('')
    try {
      const res = await api.askNLP({ question: q, scheme_slug: scheme.slug, profile })
      setQaHistory((prev) => [...prev, { q, a: res.answer }])
    } catch {
      setQaHistory((prev) => [...prev, { q, a: 'Could not reach the assistant right now.' }])
    } finally {
      setAsking(false)
    }
  }

  const handleFeedback = async (helpful: boolean) => {
    setFeedbackSent(helpful)
    await api.feedback({ scheme_slug: scheme.slug, helpful }).catch(() => {})
  }

  const docsTotal = scheme.documents_required.length
  const docsDone = scheme.documents_required.filter((d) => checkedDocs.includes(d)).length
  const docsPct = docsTotal ? Math.round((docsDone / docsTotal) * 100) : 0

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-stretch justify-end bg-slate-900/45 backdrop-blur-[2px]">
      <div className="absolute inset-0" onClick={onClose} aria-hidden="true" />
      <aside className="relative z-10 w-full sm:max-w-2xl bg-white h-[94vh] sm:h-full rounded-t-3xl sm:rounded-none shadow-2xl flex flex-col overflow-hidden">
        <div className="sm:hidden flex justify-center pt-2.5 pb-1">
          <div className="w-10 h-1 rounded-full bg-slate-300" />
        </div>

        {/* Header */}
        <header className="px-5 py-4 border-b border-slate-200 bg-white">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5 mb-1.5">
                {scheme.scheme_code && (
                  <span className="px-2 py-0.5 rounded bg-slate-900 text-white text-[10px] font-mono font-bold">
                    {scheme.scheme_code}
                  </span>
                )}
                <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border ${bt.badgeClass}`}>
                  {bt.label}
                </span>
                {scheme.scheme_status !== 'active' && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-bold bg-amber-100 text-amber-900 border border-amber-300">
                    <CalendarClock className="w-3 h-3" />
                    {scheme.scheme_status === 'upcoming' ? 'Upcoming' : 'Opening Soon'}
                  </span>
                )}
                <span
                  className="px-2 py-0.5 rounded-full text-[11px] font-bold text-white tabular-nums"
                  style={{ backgroundColor: evaluation.status === 'ineligible' ? '#64748B' : accent }}
                >
                  {evaluation.match_score}% Match
                </span>
              </div>
              <h2 className="font-display text-lg sm:text-xl font-bold text-slate-900 leading-snug">
                {scheme.name}
              </h2>
              <p className="text-xs text-slate-500 mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5">
                <span className="inline-flex items-center gap-1">
                  <Building2 className="w-3.5 h-3.5 shrink-0" />
                  {scheme.ministry}
                </span>
                <span>· {scheme.myscheme_category}</span>
              </p>
            </div>
              <button
                onClick={onClose}
                className="p-2 rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors shrink-0"
                aria-label="Close details"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

          {onListenScheme && (
            <button
              onClick={() => onListenScheme(scheme.slug, scheme.name)}
              className="mt-3 w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-emerald-600 text-white text-xs font-bold shadow-sm hover:opacity-95"
            >
              <Volume2 className="w-4 h-4" />
              {t('listen_scheme')} ({currentLang.native_name})
            </button>
          )}

          {/* Drawer Tabs */}
          <div className="flex items-center gap-1 mt-4 bg-slate-100 p-1 rounded-xl overflow-x-auto no-scrollbar">
            {[
              { id: 'overview', label: 'Overview & Rules' },
              { id: 'funds', label: 'Fund & Budget' },
              { id: 'docs', label: `Docs (${docsDone}/${docsTotal})` },
              { id: 'faqs', label: `FAQs & AI` },
            ].map((t) => (
              <button
                key={t.id}
                onClick={() => setTab(t.id as DrawerTab)}
                className={`shrink-0 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  tab === t.id ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </header>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-5 py-5 space-y-5">
          {tab === 'overview' && (
            <>
              {/* Metadata Grid (ALL Columns Complete!) */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
                {[
                  { label: 'Source Portal', value: scheme.source_portal },
                  { label: 'Application Mode', value: scheme.application_mode },
                  { label: 'Department', value: scheme.department || scheme.ministry },
                  { label: 'Implementing Agency', value: scheme.implementing_agency || 'Nodal Govt Dept' },
                  { label: 'Level & Coverage', value: `${scheme.level.replace('_', ' ')} (${scheme.states.join(', ')})` },
                  { label: 'Status / Window', value: scheme.expected_launch || scheme.deadline_info },
                ].map((m) => (
                  <div key={m.label} className="rounded-xl bg-slate-50 border border-slate-100 p-2.5">
                    <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">{m.label}</p>
                    <p className="text-slate-800 font-semibold mt-0.5 leading-snug capitalize">{m.value}</p>
                  </div>
                ))}
              </div>

              <section>
                <h3 className="font-display font-bold text-sm text-slate-900 mb-1.5">Scheme Overview</h3>
                <p className="text-sm text-slate-600 leading-relaxed">{scheme.description}</p>
                <div className="flex flex-wrap items-center gap-3 mt-3 text-xs text-slate-500">
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5" /> {scheme.deadline_info}
                  </span>
                  {scheme.helpline && (
                    <span className="inline-flex items-center gap-1 text-slate-700 font-medium">
                      <Phone className="w-3.5 h-3.5" /> {scheme.helpline}
                    </span>
                  )}
                </div>
                {scheme.target_skills_or_sectors?.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-3">
                    {scheme.target_skills_or_sectors.map((tag) => (
                      <span key={tag} className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-slate-100 text-slate-700">
                        #{tag}
                      </span>
                    ))}
                  </div>
                )}
              </section>

              {/* Rule Engine Audit */}
              <section className="rounded-2xl border border-slate-200 p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display font-bold text-sm text-slate-900">
                    Eligibility Rule Audit ({evaluation.hard_passed_count}/{evaluation.hard_total_count} hard rules)
                  </h3>
                  <button
                    onClick={() => setShowRuleJson((v) => !v)}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 hover:text-slate-900"
                  >
                    <Code2 className="w-3.5 h-3.5" />
                    {showRuleJson ? 'Hide DSL' : 'Rule JSON'}
                  </button>
                </div>

                {showRuleJson && (
                  <pre className="text-[11px] bg-slate-950 text-emerald-300 rounded-xl p-3 overflow-x-auto max-h-48">
                    {JSON.stringify(scheme.eligibility_rules, null, 2)}
                  </pre>
                )}

                <div className="space-y-2">
                  {evaluation.passed_criteria.map((c, i) => (
                    <div key={`pc-${i}`} className="flex items-start gap-2 text-xs text-slate-700">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      <span>{c}</span>
                    </div>
                  ))}
                  {evaluation.failed_criteria.map((c, i) => (
                    <div key={`fc-${i}`} className="flex items-start gap-2 text-xs text-rose-700">
                      <XCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                      <span>{c}</span>
                    </div>
                  ))}
                  {evaluation.missing_criteria.map((c, i) => (
                    <div key={`mc-${i}`} className="flex items-start gap-2 text-xs text-amber-800">
                      <HelpCircle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                      <span>{c}</span>
                    </div>
                  ))}
                </div>

                {evaluation.improvement_tip && (
                  <div className="flex items-start gap-2 rounded-xl bg-amber-50 border border-amber-200 px-3 py-2 text-xs text-amber-900">
                    <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                    <span>{evaluation.improvement_tip}</span>
                  </div>
                )}
              </section>

              {/* Explicit Exclusions (myScheme Standard) */}
              {scheme.exclusions?.length > 0 && (
                <section className="rounded-2xl bg-rose-50/60 border border-rose-200/80 p-4">
                  <h3 className="font-display font-bold text-sm text-rose-900 flex items-center gap-1.5 mb-2">
                    <Ban className="w-4 h-4 text-rose-600" /> Who Is Excluded (Not Eligible)
                  </h3>
                  <ul className="space-y-1.5 text-xs text-rose-900/90">
                    {scheme.exclusions.map((ex, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-rose-500 shrink-0" />
                        <span>{ex}</span>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
            </>
          )}

          {tab === 'funds' && (
            <>
              <section className="rounded-2xl p-4 border" style={{ backgroundColor: `${accent}0D`, borderColor: `${accent}30` }}>
                <p className="text-[11px] font-bold uppercase tracking-wider mb-2" style={{ color: accent }}>
                  Your Personal Estimated Benefit
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  <div>
                    <p className="text-[11px] font-medium text-slate-500">Est. Annual Value</p>
                    <p className="text-xl font-extrabold tabular-nums mt-0.5" style={{ color: accent }}>
                      {formatINR(benefit.annual_inr)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] font-medium text-slate-500">5-Year Potential</p>
                    <p className="text-xl font-extrabold text-slate-900 tabular-nums mt-0.5">
                      {formatINR(benefit.five_year_inr, true)}
                    </p>
                  </div>
                  <div className="col-span-2 sm:col-span-1">
                    <p className="text-[11px] font-medium text-slate-500">
                      {benefit.credit_limit_inr > 0
                        ? 'Credit Limit'
                        : benefit.coverage_inr > 0
                        ? 'Risk Cover'
                        : 'One-Time Grant'}
                    </p>
                    <p className="text-base font-bold text-slate-800 mt-1 tabular-nums">
                      {benefit.credit_limit_inr > 0
                        ? formatINR(benefit.credit_limit_inr, true)
                        : benefit.coverage_inr > 0
                        ? formatINR(benefit.coverage_inr, true)
                        : formatINR(benefit.one_time_inr, true)}
                    </p>
                  </div>
                </div>
                <p className="text-xs text-slate-700 mt-3 pt-2.5 border-t border-slate-200/70">
                  {scheme.benefit_summary}{benefit.note ? ` — ${benefit.note}` : ''}
                </p>
              </section>

              <section className="rounded-2xl border border-slate-200 p-4 space-y-3">
                <h3 className="font-display font-bold text-sm text-slate-900 flex items-center gap-1.5">
                  <IndianRupee className="w-4 h-4 text-emerald-600" />
                  Official Government Fund &amp; Budget Allocation ({fd.fiscal_year || 'FY 2026-27'})
                </h3>
                <div className="divide-y divide-slate-100 text-xs">
                  {[
                    { k: 'Annual Budget Allocation', v: fd.annual_budget_cr ? formatCrores(fd.annual_budget_cr) : 'Demand / Credit-Pool / Bank-Led' },
                    { k: 'Approved Multi-Year Outlay', v: fd.total_outlay_cr ? formatCrores(fd.total_outlay_cr) : 'Ongoing Annual Allocation' },
                    { k: 'Central : State Funding Ratio', v: fd.funding_pattern || 'As per scheme guidelines' },
                    { k: 'Disbursement Mechanism', v: fd.disbursement_mode || 'Aadhaar DBT / Nodal Bank' },
                    { k: 'Target / Covered Beneficiaries', v: fd.beneficiaries_covered || 'All eligible citizens' },
                    { k: 'Unit Entitlement per Beneficiary', v: fd.unit_entitlement || scheme.benefit_summary },
                    { k: 'Source / Budget Basis', v: fd.budget_source || 'Public Ministry Guidelines' },
                  ].map((row) => (
                    <div key={row.k} className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                      <span className="text-slate-500 font-medium">{row.k}</span>
                      <span className="text-slate-900 font-bold sm:text-right">{row.v}</span>
                    </div>
                  ))}
                </div>
              </section>
            </>
          )}

          {tab === 'docs' && (
            <>
              <section className="rounded-2xl border border-slate-200 p-4">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="font-display font-bold text-sm text-slate-900">
                    Document Readiness Checklist
                  </h3>
                  <span className="text-xs font-semibold tabular-nums text-slate-600">
                    {docsDone}/{docsTotal} ({docsPct}%)
                  </span>
                </div>
                <div className="w-full h-1.5 rounded-full bg-slate-100 overflow-hidden mb-3">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{ width: `${docsPct}%`, backgroundColor: accent }}
                  />
                </div>
                <div className="space-y-1.5">
                  {scheme.documents_required.map((doc) => {
                    const checked = checkedDocs.includes(doc)
                    return (
                      <label
                        key={doc}
                        className={`w-full flex items-center gap-2.5 text-left px-3 py-2.5 rounded-xl border text-xs transition-colors cursor-pointer ${
                          checked
                            ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                            : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => onToggleDoc(doc)}
                          className="sr-only"
                        />
                        {checked ? (
                          <CheckSquare className="w-4 h-4 text-emerald-600 shrink-0" />
                        ) : (
                          <Square className="w-4 h-4 text-slate-400 shrink-0" />
                        )}
                        <span className={checked ? 'line-through opacity-80' : ''}>{doc}</span>
                      </label>
                    )
                  })}
                </div>
              </section>

              <section>
                <h3 className="font-display font-bold text-sm text-slate-900 mb-3">
                  Step-by-Step Application Process ({scheme.application_mode})
                </h3>
                <ol className="space-y-2.5">
                  {scheme.application_steps.map((step, i) => (
                    <li key={i} className="flex items-start gap-3 text-xs sm:text-[13px] text-slate-700">
                      <span
                        className="shrink-0 w-5 h-5 rounded-full text-white text-[11px] font-bold flex items-center justify-center mt-0.5 tabular-nums"
                        style={{ backgroundColor: accent }}
                      >
                        {i + 1}
                      </span>
                      <span className="leading-relaxed">{step}</span>
                    </li>
                  ))}
                </ol>
              </section>

              {scheme.reference_urls?.length > 0 && (
                <section className="rounded-2xl bg-slate-50 border border-slate-200 p-4">
                  <h3 className="font-display font-bold text-xs uppercase tracking-wider text-slate-500 mb-2">
                    Official Reference Portals
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {scheme.reference_urls.map((ref) => (
                      <a
                        key={ref.url}
                        href={ref.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-semibold text-blue-700 hover:border-blue-400"
                      >
                        {ref.label}
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    ))}
                  </div>
                </section>
              )}
            </>
          )}

          {tab === 'faqs' && (
            <>
              <section className="space-y-2.5">
                <h3 className="font-display font-bold text-sm text-slate-900">Frequently Asked Questions</h3>
                {(scheme.faqs || []).map((f, i) => (
                  <div key={i} className="rounded-2xl border border-slate-200 p-3.5 bg-white">
                    <p className="text-xs font-bold text-slate-900">Q: {f.q}</p>
                    <p className="text-xs text-slate-600 mt-1 leading-relaxed">{f.a}</p>
                  </div>
                ))}
              </section>

              <section className="rounded-2xl bg-slate-50 border border-slate-200 p-4 space-y-3">
                <h3 className="font-display font-bold text-sm text-slate-900 flex items-center gap-1.5">
                  <MessageSquare className="w-4 h-4" style={{ color: accent }} />
                  Ask AI About This Scheme
                </h3>
                <div className="flex flex-wrap gap-1.5">
                  {['Why am I eligible?', 'What documents do I need?', 'Can I stack this scheme?', 'How to apply?'].map((prompt) => (
                    <button
                      key={prompt}
                      onClick={() => handleAsk(prompt)}
                      className="text-[11px] font-medium px-2.5 py-1 rounded-full bg-white border border-slate-200 text-slate-700 hover:border-slate-400"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>

                {qaHistory.length > 0 && (
                  <div className="space-y-2.5 max-h-52 overflow-y-auto pr-1">
                    {qaHistory.map((turn, idx) => (
                      <div key={idx} className="space-y-1.5">
                        <div className="ml-auto max-w-[85%] rounded-2xl rounded-tr-sm bg-slate-900 text-white text-xs px-3 py-2">
                          {turn.q}
                        </div>
                        <div className="mr-auto max-w-[92%] rounded-2xl rounded-tl-sm bg-white border border-slate-200 text-slate-700 text-xs px-3 py-2.5 whitespace-pre-line leading-relaxed">
                          {turn.a.replace(/\*\*/g, '')}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <form
                  onSubmit={(e) => {
                    e.preventDefault()
                    handleAsk()
                  }}
                  className="flex gap-2"
                >
                  <input
                    type="text"
                    value={question}
                    onChange={(e) => setQuestion(e.target.value)}
                    placeholder="Ask about deadline, income cap, documents..."
                    className="flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                  />
                  <button
                    type="submit"
                    disabled={asking || !question.trim()}
                    className="px-3.5 py-2 rounded-xl text-white text-xs font-semibold disabled:opacity-40"
                    style={{ backgroundColor: accent }}
                  >
                    <Send className="w-3.5 h-3.5" />
                  </button>
                </form>
              </section>
            </>
          )}

          {/* Feedback */}
          <div className="flex items-center justify-between text-xs text-slate-500 pt-2 border-t border-slate-100">
            <span>Was this scheme record accurate &amp; helpful?</span>
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => handleFeedback(true)}
                className={`p-1.5 rounded-lg border ${feedbackSent === true ? 'bg-emerald-50 border-emerald-300 text-emerald-700' : 'border-slate-200 hover:bg-slate-50'}`}
              >
                <ThumbsUp className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => handleFeedback(false)}
                className={`p-1.5 rounded-lg border ${feedbackSent === false ? 'bg-rose-50 border-rose-300 text-rose-700' : 'border-slate-200 hover:bg-slate-50'}`}
              >
                <ThumbsDown className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
          <p className="text-[11px] text-slate-400">
            Reference sources: financialservices.gov.in · india.gov.in · myscheme.gov.in · Union Budget 2026–27. Verify final criteria on official `.gov.in` portals before applying.
          </p>
        </div>

        {/* Sticky Footer */}
        <footer className="px-5 py-3.5 border-t border-slate-200 bg-white flex items-center gap-2.5 pb-safe">
          <button
            onClick={onToggleSave}
            className={`inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold border transition-colors min-h-[44px] ${
              isSaved ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-800 border-slate-300 hover:bg-slate-50'
            }`}
          >
            {isSaved ? <BookmarkCheck className="w-4 h-4" /> : <Bookmark className="w-4 h-4" />}
            {isSaved ? 'Saved' : 'Save'}
          </button>
          <a
            href={scheme.official_url}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-white text-xs sm:text-sm font-semibold shadow-sm hover:opacity-95 min-h-[44px]"
            style={{ backgroundColor: accent }}
          >
            Open Official Portal
            <ExternalLink className="w-4 h-4" />
          </a>
        </footer>
      </aside>
    </div>
  )
}
