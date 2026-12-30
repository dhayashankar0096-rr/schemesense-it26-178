import React, { useEffect, useState } from 'react'
import {
  AlertTriangle,
  CheckCircle2,
  GitCompare,
  Loader2,
  Sliders,
  Trash2,
  TrendingUp,
} from 'lucide-react'
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type { EvaluatedSchemeItem, PersonaDef, Scheme } from '../types'
import { api } from '../lib/api'
import { formatINR } from '../lib/format'

interface Props {
  persona: PersonaDef
  profile: Record<string, any>
  compareSlugs: string[]
  allSchemes: Scheme[]
  onToggleCompare: (slug: string) => void
  onClearCompare: () => void
  onOpenScheme: (item: EvaluatedSchemeItem) => void
}

export const SimulatorPage: React.FC<Props> = ({
  persona,
  profile,
  compareSlugs,
  allSchemes,
  onToggleCompare,
  onClearCompare,
  onOpenScheme,
}) => {
  const [parameter, setParameter] = useState<'annual_income' | 'land_acres' | 'marks_percent' | 'age'>(
    persona.id === 'farmer' ? 'land_acres' : persona.id === 'student' ? 'annual_income' : 'annual_income'
  )
  const [simData, setSimData] = useState<any[]>([])
  const [simLoading, setSimLoading] = useState(false)
  const [compareResult, setCompareResult] = useState<{ items: any[]; stacking: any } | null>(null)
  const [compareLoading, setCompareLoading] = useState(false)

  useEffect(() => {
    setParameter(
      persona.id === 'farmer' ? 'land_acres' : persona.id === 'student' ? 'annual_income' : 'annual_income'
    )
  }, [persona.id])

  useEffect(() => {
    let values: number[] = []
    if (parameter === 'annual_income') values = [100000, 180000, 250000, 350000, 450000, 600000, 800000, 1200000]
    else if (parameter === 'land_acres') values = [0.5, 1, 2, 3.5, 5, 7.5, 10, 15]
    else if (parameter === 'marks_percent') values = [45, 55, 65, 75, 80, 85, 90, 95]
    else values = [18, 22, 30, 40, 50, 60, 65, 72]

    setSimLoading(true)
    api
      .simulate({ persona: persona.id, base_profile: profile, parameter, values })
      .then((res) => {
        const mapped = res.points.map((pt) => ({
          ...pt,
          label:
            parameter === 'annual_income'
              ? formatINR(Number(pt.value), true)
              : parameter === 'land_acres'
              ? `${pt.value} ac`
              : parameter === 'marks_percent'
              ? `${pt.value}%`
              : `${pt.value} yrs`,
        }))
        setSimData(mapped)
      })
      .catch(() => setSimData([]))
      .finally(() => setSimLoading(false))
  }, [persona.id, parameter, profile])

  useEffect(() => {
    if (compareSlugs.length < 2) {
      setCompareResult(null)
      return
    }
    setCompareLoading(true)
    api
      .compare({ slugs: compareSlugs, profile })
      .then((res) => setCompareResult(res))
      .catch(() => setCompareResult(null))
      .finally(() => setCompareLoading(false))
  }, [compareSlugs, profile])

  const personaOptions = allSchemes.filter((s) => s.primary_persona === persona.id)

  return (
    <div className="space-y-6 pb-10">
      {/* FinTech What-If Simulator */}
      <section className="rounded-3xl bg-white border border-slate-200/80 shadow-card p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider" style={{ color: persona.accent }}>
              <TrendingUp className="w-3.5 h-3.5" />
              FinTech Benefit Sensitivity Engine
            </div>
            <h1 className="font-display text-xl sm:text-2xl font-extrabold text-slate-900 mt-0.5">
              {persona.short_label} What-If Simulator
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
              See exact rupee cliffs where schemes unlock or expire as your {parameter.replace('_', ' ')} changes.
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {[
              { id: 'annual_income', label: 'Income (₹)' },
              ...(persona.id === 'farmer' ? [{ id: 'land_acres', label: 'Land (Acres)' }] : []),
              ...(persona.id === 'student' ? [{ id: 'marks_percent', label: 'Marks (%)' }] : []),
              { id: 'age', label: 'Age' },
            ].map((opt) => (
              <button
                key={opt.id}
                onClick={() => setParameter(opt.id as any)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors min-h-[36px] ${
                  parameter === opt.id ? 'text-white border-transparent' : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
                style={parameter === opt.id ? { backgroundColor: persona.accent } : undefined}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="h-[260px] sm:h-[300px] w-full">
          {simLoading ? (
            <div className="h-full flex items-center justify-center text-slate-400">
              <Loader2 className="w-6 h-6 animate-spin mr-2" /> Computing benefit curve...
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={simData} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="benefitGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={persona.accent} stopOpacity={0.28} />
                    <stop offset="95%" stopColor={persona.accent} stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#475569' }} />
                <YAxis
                  tick={{ fontSize: 11, fill: '#475569' }}
                  tickFormatter={(v) => formatINR(v, true)}
                  width={60}
                />
                <Tooltip
                  formatter={(value: any, name: string) =>
                    name === 'total_annual_inr'
                      ? [formatINR(Number(value)), 'Max Annual Value']
                      : [value, 'Eligible Schemes']
                  }
                  contentStyle={{ borderRadius: 12, border: '1px solid #E2E8F0', fontSize: 12 }}
                />
                <Area
                  type="monotone"
                  dataKey="total_annual_inr"
                  stroke={persona.accent}
                  strokeWidth={2.5}
                  fill="url(#benefitGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Compact milestone strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mt-4">
          {simData.filter((_, i) => i % 2 === 0).map((pt) => (
            <div key={pt.label} className="rounded-xl bg-slate-50 border border-slate-100 p-3">
              <p className="text-[11px] font-semibold text-slate-500">{pt.label}</p>
              <p className="font-display font-extrabold text-sm sm:text-base tabular-nums mt-0.5" style={{ color: persona.accent }}>
                {formatINR(pt.total_annual_inr, true)}/yr
              </p>
              <p className="text-[11px] text-slate-500 tabular-nums">{pt.eligible_count} eligible</p>
            </div>
          ))}
        </div>
      </section>

      {/* Side-by-Side Scheme Comparator & Stacking Matrix */}
      <section className="rounded-3xl bg-white border border-slate-200/80 shadow-card p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900 flex items-center gap-2">
              <GitCompare className="w-5 h-5" style={{ color: persona.accent }} />
              Scheme Comparator &amp; Stacking Check
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Select 2–4 {persona.short_label.toLowerCase()} schemes below (or tap Compare on any card) to check if you can legally combine them.
            </p>
          </div>
          {compareSlugs.length > 0 && (
            <button
              onClick={onClearCompare}
              className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 hover:text-rose-700"
            >
              <Trash2 className="w-3.5 h-3.5" /> Clear ({compareSlugs.length})
            </button>
          )}
        </div>

        {/* Quick Picker Pills */}
        <div className="flex flex-wrap gap-1.5">
          {personaOptions.slice(0, 10).map((s) => {
            const active = compareSlugs.includes(s.slug)
            return (
              <button
                key={s.slug}
                onClick={() => onToggleCompare(s.slug)}
                className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                  active ? 'text-white border-transparent font-semibold' : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
                style={active ? { backgroundColor: persona.accent } : undefined}
              >
                {s.short_name || s.name}
              </button>
            )
          })}
        </div>

        {compareLoading && (
          <div className="py-6 flex items-center justify-center text-slate-400 text-xs">
            <Loader2 className="w-4 h-4 animate-spin mr-2" /> Checking stacking rules...
          </div>
        )}

        {!compareLoading && compareResult && (
          <div className="space-y-4">
            {/* Stacking Verdict Banner */}
            {compareResult.stacking.conflicts.length > 0 ? (
              <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 flex items-start gap-2.5">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <div className="text-xs text-amber-900 space-y-1">
                  <p className="font-bold">Mutual Exclusion Detected</p>
                  {compareResult.stacking.conflicts.map((c: any, idx: number) => (
                    <p key={idx}>
                      <strong>{c.scheme_a}</strong> and <strong>{c.scheme_b}</strong> cannot be stacked together. Recommended highest value:{' '}
                      <strong>{c.recommended}</strong>. Net non-overlapping total:{' '}
                      <strong>{formatINR(compareResult.stacking.total_annual_inr)}/yr</strong>.
                    </p>
                  ))}
                </div>
              </div>
            ) : (
              <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <div className="text-xs text-emerald-900">
                  <strong>Fully Stackable!</strong> All {compareResult.items.length} selected schemes can be combined. Combined estimated value:{' '}
                  <strong>{formatINR(compareResult.stacking.total_annual_inr)}/yr</strong> (
                  {formatINR(compareResult.stacking.total_five_year_inr, true)} over 5 years).
                </div>
              </div>
            )}

            {/* Responsive Table */}
            <div className="overflow-x-auto -mx-5 px-5 sm:mx-0 sm:px-0">
              <table className="w-full min-w-[600px] text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-200">
                    <th className="text-left py-2.5 pr-3 text-slate-400 font-semibold w-36">Attribute</th>
                    {compareResult.items.map((it: any) => (
                      <th key={it.scheme.slug} className="text-left py-2.5 px-3 font-display font-bold text-slate-900">
                        <button
                          onClick={() => onOpenScheme(it)}
                          className="hover:underline text-left"
                        >
                          {it.scheme.short_name || it.scheme.name}
                        </button>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  <tr>
                    <td className="py-2.5 pr-3 font-semibold text-slate-500">Status &amp; Match</td>
                    {compareResult.items.map((it: any) => (
                      <td key={it.scheme.slug} className="py-2.5 px-3 capitalize font-semibold">
                        {it.evaluation.status.replace('_', ' ')} ({it.evaluation.match_score}%)
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-3 font-semibold text-slate-500">Annual Value</td>
                    {compareResult.items.map((it: any) => (
                      <td key={it.scheme.slug} className="py-2.5 px-3 font-bold tabular-nums" style={{ color: persona.accent }}>
                        {formatINR(it.benefit.annual_inr)}/yr
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-3 font-semibold text-slate-500">5-Year Value</td>
                    {compareResult.items.map((it: any) => (
                      <td key={it.scheme.slug} className="py-2.5 px-3 font-semibold tabular-nums text-slate-900">
                        {formatINR(it.benefit.five_year_inr, true)}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-3 font-semibold text-slate-500">Level</td>
                    {compareResult.items.map((it: any) => (
                      <td key={it.scheme.slug} className="py-2.5 px-3 text-slate-700 capitalize">
                        {it.scheme.level} ({it.scheme.states.join(', ')})
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-3 font-semibold text-slate-500">Documents Needed</td>
                    {compareResult.items.map((it: any) => (
                      <td key={it.scheme.slug} className="py-2.5 px-3 text-slate-700">
                        {it.scheme.documents_required.length} docs
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-3 font-semibold text-slate-500">Window</td>
                    {compareResult.items.map((it: any) => (
                      <td key={it.scheme.slug} className="py-2.5 px-3 text-slate-600">
                        {it.scheme.deadline_info}
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        )}

        {!compareLoading && !compareResult && (
          <div className="rounded-2xl border border-dashed border-slate-200 p-6 text-center text-xs text-slate-500 flex flex-col items-center gap-1.5">
            <Sliders className="w-5 h-5 text-slate-400" />
            <span>Pick at least 2 schemes above to compare rupee values &amp; stacking rules side-by-side.</span>
          </div>
        )}
      </section>
    </div>
  )
}
