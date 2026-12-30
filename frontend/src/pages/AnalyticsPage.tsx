import React, { useEffect, useState } from 'react'
import { Activity, Database, Loader2, ShieldCheck, Sparkles } from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type { AnalyticsSummary } from '../types'
import { api } from '../lib/api'
import { formatINR, PERSONA_COLORS } from '../lib/format'

const TYPE_COLORS = ['#2563EB', '#059669', '#D97706', '#7C3AED', '#0D9488', '#DB2777', '#64748B', '#0EA5E9']

export const AnalyticsPage: React.FC = () => {
  const [data, setData] = useState<AnalyticsSummary | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api
      .analytics()
      .then(setData)
      .catch(() => setData(null))
      .finally(() => setLoading(false))
  }, [])

  if (loading) {
    return (
      <div className="py-20 flex flex-col items-center justify-center text-slate-500">
        <Loader2 className="w-7 h-7 animate-spin text-blue-600 mb-2" />
        <p className="text-xs font-medium">Loading live Data Science metrics from database...</p>
      </div>
    )
  }

  if (!data) {
    return (
      <div className="rounded-3xl bg-white border border-slate-200 p-10 text-center text-sm text-slate-600">
        Could not load analytics. Make sure the FastAPI backend is running on port 8000.
      </div>
    )
  }

  return (
    <div className="space-y-6 pb-10">
      {/* Header */}
      <section className="rounded-3xl bg-white border border-slate-200/80 shadow-card p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
            <Activity className="w-3.5 h-3.5 text-emerald-600" />
            Live PostgreSQL / SQLAlchemy Telemetry
          </div>
          <h1 className="font-display text-xl sm:text-2xl font-extrabold text-slate-900 mt-0.5">
            Data Science &amp; Rule Engine Analytics
          </h1>
        </div>
        <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold shrink-0">
          <Database className="w-4 h-4 text-sky-400" />
          Engine: {data.database_dialect.toUpperCase()}
        </div>
      </section>

      {/* Top KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {[
          { label: 'Total Enriched Schemes', value: data.total_schemes, sub: `${data.active_schemes} Active · ${data.upcoming_schemes} Upcoming` },
          { label: 'Discovery Sessions', value: data.total_discovery_sessions, sub: `${data.total_profiles} demo/saved profiles` },
          { label: 'Avg NLP Confidence', value: `${Math.round(data.avg_nlp_confidence * 100)}%`, sub: '8-persona intent routing' },
          { label: 'Saved Checklists', value: data.total_saved_schemes, sub: `${data.by_myscheme_category?.length || 15} myScheme sectors` },
        ].map((k) => (
          <div key={k.label} className="rounded-2xl bg-white border border-slate-200/80 shadow-card p-4 sm:p-5">
            <p className="text-[11px] font-semibold text-slate-500">{k.label}</p>
            <p className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 tabular-nums mt-1">
              {k.value}
            </p>
            <p className="text-[11px] text-slate-500 mt-1">{k.sub}</p>
          </div>
        ))}
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Schemes by Persona */}
        <div className="rounded-3xl bg-white border border-slate-200/80 shadow-card p-5">
          <h2 className="font-display font-bold text-sm text-slate-900 mb-4">
            Scheme Catalog by Persona
          </h2>
          <div className="h-[250px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.by_persona}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="persona" tick={{ fontSize: 11, fill: '#475569' }} />
                <YAxis tick={{ fontSize: 11, fill: '#475569' }} />
                <Tooltip contentStyle={{ borderRadius: 12, fontSize: 12 }} />
                <Bar dataKey="count" radius={[8, 8, 0, 0]}>
                  {data.by_persona.map((entry) => (
                    <Cell key={entry.persona} fill={PERSONA_COLORS[entry.persona] || '#64748B'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Avg Annual Benefit by Persona */}
        <div className="rounded-3xl bg-white border border-slate-200/80 shadow-card p-5">
          <h2 className="font-display font-bold text-sm text-slate-900 mb-4">
            Avg Estimated Annual Benefit (₹) per Scheme
          </h2>
          <div className="h-[250px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.by_persona}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="persona" tick={{ fontSize: 11, fill: '#475569' }} />
                <YAxis tick={{ fontSize: 11, fill: '#475569' }} tickFormatter={(v) => formatINR(v, true)} width={56} />
                <Tooltip formatter={(v: any) => [formatINR(Number(v)), 'Avg Annual Benefit']} contentStyle={{ borderRadius: 12, fontSize: 12 }} />
                <Bar dataKey="avg_annual_inr" radius={[8, 8, 0, 0]}>
                  {data.by_persona.map((entry) => (
                    <Cell key={entry.persona} fill={PERSONA_COLORS[entry.persona] || '#64748B'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Benefit Type Pie */}
        <div className="rounded-3xl bg-white border border-slate-200/80 shadow-card p-5">
          <h2 className="font-display font-bold text-sm text-slate-900 mb-4">
            Benefit Mechanism Distribution
          </h2>
          <div className="h-[250px] flex flex-col sm:flex-row items-center gap-4">
            <div className="w-full sm:w-1/2 h-[220px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={data.by_benefit_type}
                    dataKey="count"
                    nameKey="type"
                    innerRadius={50}
                    outerRadius={82}
                    paddingAngle={2}
                  >
                    {data.by_benefit_type.map((_, i) => (
                      <Cell key={i} fill={TYPE_COLORS[i % TYPE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ borderRadius: 12, fontSize: 12 }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="flex-1 space-y-1.5 text-xs w-full">
              {data.by_benefit_type.map((bt, i) => (
                <div key={bt.type} className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 text-slate-700">
                    <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: TYPE_COLORS[i % TYPE_COLORS.length] }} />
                    {bt.type}
                  </span>
                  <span className="font-bold tabular-nums text-slate-900">{bt.count}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Most Frequent Rule Attributes */}
        <div className="rounded-3xl bg-white border border-slate-200/80 shadow-card p-5">
          <h2 className="font-display font-bold text-sm text-slate-900 mb-4 flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            Most Common Hard Eligibility Rule Attributes
          </h2>
          <div className="space-y-2.5">
            {data.top_rule_fields.map((rf) => {
              const max = data.top_rule_fields[0]?.count || 1
              return (
                <div key={rf.field}>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="font-medium text-slate-700">{rf.field}</span>
                    <span className="font-bold text-slate-900 tabular-nums">{rf.count} schemes</span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-slate-900"
                      style={{ width: `${(rf.count / max) * 100}%` }}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>

      {/* Recent Discovery Logs */}
      <section className="rounded-3xl bg-white border border-slate-200/80 shadow-card p-5 overflow-hidden">
        <h2 className="font-display font-bold text-sm text-slate-900 mb-3 flex items-center gap-1.5">
          <Sparkles className="w-4 h-4 text-blue-600" />
          Recent Anonymized Discovery Logs
        </h2>
        <div className="overflow-x-auto -mx-5 px-5 sm:mx-0 sm:px-0">
          <table className="w-full min-w-[640px] text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-400 text-left">
                <th className="py-2 pr-3 font-semibold">Query / Action</th>
                <th className="py-2 px-3 font-semibold">Persona</th>
                <th className="py-2 px-3 font-semibold">Confidence</th>
                <th className="py-2 px-3 font-semibold">Eligible</th>
                <th className="py-2 px-3 font-semibold text-right">Est. Annual Value</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.recent_sessions.map((s) => (
                <tr key={s.id} className="hover:bg-slate-50/60">
                  <td className="py-2.5 pr-3 text-slate-800 max-w-[300px] truncate">{s.query_text}</td>
                  <td className="py-2.5 px-3">
                    <span
                      className="px-2 py-0.5 rounded-full text-[11px] font-bold capitalize text-white"
                      style={{ backgroundColor: PERSONA_COLORS[s.detected_persona] || '#64748B' }}
                    >
                      {s.detected_persona}
                    </span>
                  </td>
                  <td className="py-2.5 px-3 tabular-nums text-slate-600">
                    {s.confidence != null ? `${Math.round(s.confidence * 100)}%` : '—'}
                  </td>
                  <td className="py-2.5 px-3 tabular-nums font-semibold text-slate-900">{s.eligible_count}</td>
                  <td className="py-2.5 px-3 tabular-nums font-bold text-right text-emerald-700">
                    {formatINR(s.total_estimated_annual_inr)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}
