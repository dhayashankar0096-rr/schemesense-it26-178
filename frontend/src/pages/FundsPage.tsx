import React, { useEffect, useMemo, useState } from 'react'
import { ExternalLink, IndianRupee, Loader2, Search } from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type { FundsSummaryResponse } from '../types'
import { api } from '../lib/api'
import { formatCrores, PERSONA_COLORS } from '../lib/format'

interface Props {
  onOpenBySlug: (slug: string) => void
}

export const FundsPage: React.FC<Props> = ({ onOpenBySlug }) => {
  const [data, setData] = useState<FundsSummaryResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [personaFilter, setPersonaFilter] = useState('all')
  const [onlyBudgeted, setOnlyBudgeted] = useState(false)

  useEffect(() => {
    api
      .getFundsSummary()
      .then(setData)
      .catch(() => setData(null))
      .finally(() => setLoading(false))
  }, [])

  const rows = useMemo(() => {
    if (!data) return []
    return data.schemes.filter((r) => {
      if (personaFilter !== 'all' && r.primary_persona !== personaFilter) return false
      if (onlyBudgeted && !r.annual_budget_cr && !r.total_outlay_cr) return false
      if (search.trim()) {
        const q = search.toLowerCase()
        if (!`${r.name} ${r.ministry} ${r.myscheme_category} ${r.funding_pattern}`.toLowerCase().includes(q)) return false
      }
      return true
    })
  }, [data, personaFilter, onlyBudgeted, search])

  if (loading) {
    return (
      <div className="py-20 flex flex-col items-center justify-center text-slate-500">
        <Loader2 className="w-7 h-7 animate-spin text-emerald-600 mb-2" />
        <p className="text-xs font-medium">Loading Union Budget &amp; Fund Allocations...</p>
      </div>
    )
  }

  if (!data) {
    return (
      <div className="rounded-3xl bg-white border border-slate-200 p-10 text-center text-sm text-slate-600">
        Could not load fund summary. Ensure FastAPI backend is running.
      </div>
    )
  }

  return (
    <div className="space-y-6 pb-10">
      {/* Header Banner */}
      <section className="rounded-3xl bg-slate-900 text-white p-5 sm:p-7">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-400">
              <IndianRupee className="w-3.5 h-3.5" />
              Union Budget {data.fiscal_year} &amp; Approved Multi-Year Outlays
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold mt-1">
              Government Funds &amp; Budget Allocation Tracker
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-2xl">
              Compare official annual budget estimates (₹ Cr), approved multi-year corpus outlays, Central:State funding ratios, disbursement modes &amp; beneficiary counts across every citizen category.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-3 shrink-0">
            <div className="rounded-2xl bg-white/10 border border-white/15 p-3.5">
              <p className="text-[11px] text-slate-300">Annual Budgeted</p>
              <p className="font-display text-lg sm:text-xl font-extrabold text-emerald-300 tabular-nums mt-0.5">
                {formatCrores(data.total_annual_budget_cr)}
              </p>
            </div>
            <div className="rounded-2xl bg-white/10 border border-white/15 p-3.5">
              <p className="text-[11px] text-slate-300">Multi-Year Outlays</p>
              <p className="font-display text-lg sm:text-xl font-extrabold text-sky-300 tabular-nums mt-0.5">
                {formatCrores(data.total_multi_year_outlay_cr)}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Recharts Visualizations */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="rounded-3xl bg-white border border-slate-200/80 shadow-card p-5">
          <h2 className="font-display font-bold text-sm text-slate-900 mb-4">
            FY 2026–27 Annual Allocation by Citizen Portal (₹ Crore)
          </h2>
          <div className="h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.by_persona}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="persona" tick={{ fontSize: 11, fill: '#475569' }} />
                <YAxis tick={{ fontSize: 10.5, fill: '#475569' }} tickFormatter={(v) => `${Math.round(v / 1000)}k`} width={48} />
                <Tooltip formatter={(v: any) => [formatCrores(Number(v)), 'Annual Budget']} contentStyle={{ borderRadius: 12, fontSize: 12 }} />
                <Bar dataKey="annual_budget_cr" radius={[8, 8, 0, 0]}>
                  {data.by_persona.map((entry) => (
                    <Cell key={entry.persona} fill={PERSONA_COLORS[entry.persona] || '#475569'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-3xl bg-white border border-slate-200/80 shadow-card p-5">
          <h2 className="font-display font-bold text-sm text-slate-900 mb-4">
            Top Allocated myScheme Sectors (₹ Crore)
          </h2>
          <div className="h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.by_category.slice(0, 7)} layout="vertical" margin={{ left: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis type="number" tick={{ fontSize: 10, fill: '#475569' }} tickFormatter={(v) => `${Math.round(v / 1000)}k`} />
                <YAxis type="category" dataKey="category" width={135} tick={{ fontSize: 10.5, fill: '#334155' }} />
                <Tooltip formatter={(v: any) => [formatCrores(Number(v)), 'Annual Budget']} contentStyle={{ borderRadius: 12, fontSize: 12 }} />
                <Bar dataKey="annual_budget_cr" fill="#059669" radius={[0, 8, 8, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Complete Fund Allocation Table */}
      <section className="rounded-3xl bg-white border border-slate-200/80 shadow-card p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display font-bold text-base text-slate-900">
              Complete Scheme-Wise Fund &amp; Disbursal Ledger ({rows.length} schemes)
            </h2>
            <p className="text-xs text-slate-500">
              Click any scheme name to inspect its full eligibility rules, documents &amp; official portal.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search scheme or ministry..."
                className="pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-xs focus:bg-white focus:outline-none min-h-[36px]"
              />
            </div>
            <select
              value={personaFilter}
              onChange={(e) => setPersonaFilter(e.target.value)}
              className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 min-h-[36px]"
            >
              <option value="all">All Roles</option>
              <option value="student">Student</option>
              <option value="farmer">Agriculture</option>
              <option value="skills">Skills &amp; Jobs</option>
              <option value="finance">DFS Finance</option>
              <option value="women">Women &amp; Child</option>
              <option value="msme">MSME &amp; Business</option>
              <option value="worker">Workers &amp; Welfare</option>
              <option value="senior">Health &amp; Housing</option>
            </select>
            <label className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 cursor-pointer">
              <input type="checkbox" checked={onlyBudgeted} onChange={(e) => setOnlyBudgeted(e.target.checked)} />
              Budgeted ₹ only
            </label>
          </div>
        </div>

        <div className="overflow-x-auto -mx-5 px-5 sm:mx-0 sm:px-0">
          <table className="w-full min-w-[920px] text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-left text-slate-400">
                <th className="py-2.5 pr-3 font-semibold">Scheme &amp; Code</th>
                <th className="py-2.5 px-3 font-semibold">Category</th>
                <th className="py-2.5 px-3 font-semibold text-right">FY 26-27 Budget</th>
                <th className="py-2.5 px-3 font-semibold text-right">Multi-Yr Outlay</th>
                <th className="py-2.5 px-3 font-semibold">Funding Ratio</th>
                <th className="py-2.5 px-3 font-semibold">Beneficiaries</th>
                <th className="py-2.5 px-3 font-semibold">Source</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((r) => (
                <tr key={r.slug} className="hover:bg-slate-50/70">
                  <td className="py-3 pr-3 max-w-[260px]">
                    <button
                      onClick={() => onOpenBySlug(r.slug)}
                      className="text-left font-bold text-slate-900 hover:text-blue-700 leading-snug"
                    >
                      {r.short_name}
                    </button>
                    <div className="text-[10.5px] text-slate-400 font-mono flex items-center gap-1.5 mt-0.5">
                      <span>{r.scheme_code}</span>
                      {r.scheme_status !== 'active' && (
                        <span className="px-1.5 py-0.2 rounded bg-amber-100 text-amber-800 font-sans font-bold text-[9.5px]">
                          {r.scheme_status === 'upcoming' ? 'UPCOMING' : 'SOON'}
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="py-3 px-3">
                    <span
                      className="px-2 py-0.5 rounded-full text-[10.5px] font-bold capitalize text-white"
                      style={{ backgroundColor: PERSONA_COLORS[r.primary_persona] || '#64748B' }}
                    >
                      {r.primary_persona}
                    </span>
                    <div className="text-[10.5px] text-slate-500 mt-0.5">{r.myscheme_category}</div>
                  </td>
                  <td className="py-3 px-3 text-right font-extrabold tabular-nums text-emerald-700 whitespace-nowrap">
                    {r.annual_budget_cr ? formatCrores(r.annual_budget_cr) : 'Credit / NSSF'}
                  </td>
                  <td className="py-3 px-3 text-right tabular-nums text-slate-700 whitespace-nowrap">
                    {r.total_outlay_cr ? formatCrores(r.total_outlay_cr) : 'Annual'}
                  </td>
                  <td className="py-3 px-3 text-slate-700 max-w-[200px] leading-snug">{r.funding_pattern}</td>
                  <td className="py-3 px-3 text-slate-600 max-w-[180px] leading-snug">{r.beneficiaries_covered}</td>
                  <td className="py-3 px-3 whitespace-nowrap">
                    <a
                      href={r.official_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-blue-700 font-semibold hover:underline"
                    >
                      {r.source_portal.split(' ')[0]}
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-[11px] text-slate-400">
          Note: Credit-led &amp; sovereign savings schemes (PMJDY, PMJJBY, PMSBY, Mudra, Stand-Up India, PPF, SSY, SCSS) operate via bank/NSSF pools rather than direct annual expenditure lines. Budget figures reflect public Union Budget 2026–27 BE / Cabinet outlays / State budgets; always verify official Demands for Grants before formal reporting.
        </p>
      </section>
    </div>
  )
}
