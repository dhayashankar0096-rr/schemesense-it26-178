import React, { useState } from 'react'
import {
  ArrowRight,
  Bot,
  Cpu,
  Loader2,
  Send,
  Sparkles,
  User,
} from 'lucide-react'
import type { EvaluatedSchemeItem, NLPAnalyzeResponse, PersonaDef, PersonaId } from '../types'
import { formatEntityValue, formatINR, humanizeKey, PERSONA_COLORS } from '../lib/format'
import { SchemeCard } from '../components/SchemeCard'

interface Props {
  personas: PersonaDef[]
  savedSlugs: Set<string>
  compareSlugs: string[]
  lastResult: NLPAnalyzeResponse | null
  analyzing: boolean
  onAnalyze: (query: string) => void
  onOpenPortal: (personaId: Exclude<PersonaId, 'all'>, mergedProfile: Record<string, any>) => void
  onOpenScheme: (item: EvaluatedSchemeItem) => void
  onToggleSave: (slug: string) => void
  onToggleCompare: (slug: string) => void
}

const SAMPLE_PROMPTS = [
  'I am a 2nd year B.Tech student in Tamil Nadu with 84% marks, OBC, govt school, income 1.8 lakh',
  'I am a 1st year engineering girl student in TN looking for Pragati and Pudhumai Penn scholarship',
  'I am a small paddy farmer with 2.2 acres borewell land in Tamil Nadu needing solar pump and crop insurance',
  'I am a dairy farmer in Karnataka with 3.5 acres rainfed millet land looking for KCC loan',
  'I am a rural woman SHG member in Tamil Nadu with a girl child under 10',
  'I am a 71 year old retired senior citizen needing Ayushman Bharat ₹5L health insurance',
  'I want to start a new food processing unit in a rural area with PMEGP subsidy or Mudra loan',
  'I am a carpenter artisan aged 32 looking for PM Vishwakarma toolkit and pension',
]

export const AssistantPage: React.FC<Props> = ({
  personas,
  savedSlugs,
  compareSlugs,
  lastResult,
  analyzing,
  onAnalyze,
  onOpenPortal,
  onOpenScheme,
  onToggleSave,
  onToggleCompare,
}) => {
  const [input, setInput] = useState('')

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!input.trim() || analyzing) return
    onAnalyze(input.trim())
    setInput('')
  }

  const detectedPersonaObj = lastResult
    ? personas.find((p) => p.id === lastResult.detected_persona)
    : null
  const accent = detectedPersonaObj?.accent || '#2563EB'

  return (
    <div className="space-y-5 pb-10">
      {/* Header */}
      <section className="rounded-3xl bg-white border border-slate-200/80 shadow-card p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-blue-600">
              <Sparkles className="w-3.5 h-3.5" />
              Hybrid NLP + Rule Engine Router
            </div>
            <h1 className="font-display text-xl sm:text-2xl font-extrabold text-slate-900 mt-0.5">
              Smart Natural-Language Discovery
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 mt-1 max-w-2xl">
              Describe yourself in plain English — even with Indian units like <strong>2.5 lakh</strong>, <strong>1.5 hectare</strong>, <strong>8.4 CGPA</strong>, <strong>kisan</strong>, or <strong>TN</strong>. We automatically detect your persona, extract eligibility slots, and fuse TF-IDF relevance with Rule Engine verdicts.
            </p>
          </div>
          {lastResult && (
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-100 border border-slate-200 text-[11px] font-semibold text-slate-700 shrink-0">
              <Cpu className="w-3.5 h-3.5 text-emerald-600" />
              {lastResult.nlp_backend}
            </div>
          )}
        </div>

        {/* Prompt Input */}
        <form onSubmit={handleSubmit} className="mt-5 flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="e.g. I am a small farmer in Tamil Nadu with 2 acres paddy wanting solar pump subsidy..."
            className="flex-1 rounded-2xl border border-slate-300 bg-slate-50 px-4 py-3 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/25 min-h-[48px]"
          />
          <button
            type="submit"
            disabled={analyzing || !input.trim()}
            className="inline-flex items-center justify-center gap-1.5 px-5 py-3 rounded-2xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 disabled:opacity-40 min-h-[48px] shrink-0"
          >
            {analyzing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            Analyze
          </button>
        </form>

        {/* Sample Prompts */}
        <div className="mt-4">
          <p className="text-[11px] font-semibold text-slate-400 mb-2">Tap a sample query to test live:</p>
          <div className="flex flex-wrap gap-1.5">
            {SAMPLE_PROMPTS.map((sp) => (
              <button
                key={sp}
                onClick={() => onAnalyze(sp)}
                className="text-left text-[11.5px] px-3 py-1.5 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 transition-colors"
              >
                “{sp.length > 68 ? sp.slice(0, 68) + '…' : sp}”
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Loading State */}
      {analyzing && (
        <div className="rounded-3xl bg-white border border-slate-200 p-10 text-center">
          <Loader2 className="w-8 h-8 animate-spin text-blue-600 mx-auto mb-2" />
          <p className="font-display font-bold text-sm text-slate-900">
            Parsing entities, classifying persona &amp; scoring schemes...
          </p>
        </div>
      )}

      {/* NLP Parsed Result View */}
      {!analyzing && lastResult && (
        <div className="space-y-5">
          {/* Conversation Bubble Echo */}
          <div className="rounded-3xl bg-white border border-slate-200/80 shadow-card p-5 space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-full bg-slate-900 text-white flex items-center justify-center shrink-0">
                <User className="w-4 h-4" />
              </div>
              <p className="text-sm font-medium text-slate-900 pt-1 leading-relaxed">
                {lastResult.query}
              </p>
            </div>

            <div className="flex items-start gap-3 pt-3 border-t border-slate-100">
              <div
                className="w-8 h-8 rounded-full text-white flex items-center justify-center shrink-0"
                style={{ backgroundColor: accent }}
              >
                <Bot className="w-4 h-4" />
              </div>
              <div className="flex-1 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-sm text-slate-700">
                      Detected persona:{' '}
                      <strong className="font-display text-base" style={{ color: accent }}>
                        {detectedPersonaObj?.label || lastResult.detected_persona.toUpperCase()}
                      </strong>{' '}
                      <span className="text-xs font-semibold text-slate-500 tabular-nums">
                        ({Math.round(lastResult.confidence * 100)}% confidence)
                      </span>
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Found <strong>{lastResult.discovery.eligible_count} eligible</strong> and{' '}
                      <strong>{lastResult.discovery.almost_eligible_count} almost eligible</strong> schemes — est.{' '}
                      <strong style={{ color: accent }}>
                        {formatINR(lastResult.discovery.stacking.total_annual_inr, true)}/yr
                      </strong>{' '}
                      stackable value.
                    </p>
                  </div>
                  {detectedPersonaObj && (
                    <button
                      onClick={() => onOpenPortal(detectedPersonaObj.id, lastResult.merged_profile)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-white shrink-0 min-h-[38px]"
                      style={{ backgroundColor: accent }}
                    >
                      Open {detectedPersonaObj.short_label} Portal
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {/* Extracted Entity Chips */}
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                    Extracted NLP Entities (Slot-Filling)
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {Object.entries(lastResult.extracted_entities).map(([k, v]) => (
                      <span
                        key={k}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs border bg-slate-50 border-slate-200 text-slate-700"
                      >
                        <span className="text-slate-400 font-medium">{humanizeKey(k)}:</span>
                        <span className="font-bold text-slate-900">{formatEntityValue(k, v)}</span>
                      </span>
                    ))}
                    {Object.keys(lastResult.extracted_entities).length === 0 && (
                      <span className="text-xs text-slate-500">
                        No numeric/demographic slots detected — try adding state, income, marks, or acres!
                      </span>
                    )}
                  </div>
                </div>

                {/* Confidence Score Distribution Bars */}
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 pt-1">
                  {Object.entries(lastResult.persona_scores)
                    .sort((a, b) => b[1] - a[1])
                    .map(([pid, score]) => {
                      const sum = Object.values(lastResult.persona_scores).reduce((acc, n) => acc + n, 0) || 1
                      const pct = Math.round((score / sum) * 100)
                      return (
                        <div key={pid} className="rounded-xl bg-slate-50 border border-slate-100 p-2">
                          <div className="flex justify-between text-[11px] font-semibold">
                            <span className="capitalize text-slate-700">{pid}</span>
                            <span className="tabular-nums text-slate-500">{pct}%</span>
                          </div>
                          <div className="h-1.5 rounded-full bg-slate-200 mt-1 overflow-hidden">
                            <div
                              className="h-full rounded-full"
                              style={{ width: `${pct}%`, backgroundColor: PERSONA_COLORS[pid] || '#64748B' }}
                            />
                          </div>
                        </div>
                      )
                    })}
                </div>
              </div>
            </div>
          </div>

          {/* Ranked Eligible Results */}
          <div>
            <h2 className="font-display font-bold text-base text-slate-900 mb-3">
              Top AI + Rule Matched {detectedPersonaObj?.short_label || ''} Schemes
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {[...lastResult.discovery.eligible, ...lastResult.discovery.almost_eligible]
                .slice(0, 6)
                .map((item) => (
                  <SchemeCard
                    key={item.scheme.slug}
                    item={item}
                    accent={accent}
                    isSaved={savedSlugs.has(item.scheme.slug)}
                    isCompared={compareSlugs.includes(item.scheme.slug)}
                    onOpen={() => onOpenScheme(item)}
                    onToggleSave={() => onToggleSave(item.scheme.slug)}
                    onToggleCompare={() => onToggleCompare(item.scheme.slug)}
                  />
                ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
