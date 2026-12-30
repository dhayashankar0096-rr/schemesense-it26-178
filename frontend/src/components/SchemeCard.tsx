import React from 'react'
import {
  AlertCircle,
  Bookmark,
  BookmarkCheck,
  CalendarClock,
  CheckCircle2,
  ChevronRight,
  GitCompare,
  HelpCircle,
  IndianRupee,
  Phone,
  Sparkles,
  XCircle,
} from 'lucide-react'
import type { EvaluatedSchemeItem } from '../types'
import { BENEFIT_TYPE_LABELS, formatCrores, formatINR } from '../lib/format'

interface Props {
  item: EvaluatedSchemeItem
  accent: string
  isSaved: boolean
  isCompared: boolean
  isStackConflict?: boolean
  onOpen: () => void
  onToggleSave: () => void
  onToggleCompare: () => void
}

export const SchemeCard: React.FC<Props> = ({
  item,
  accent,
  isSaved,
  isCompared,
  isStackConflict,
  onOpen,
  onToggleSave,
  onToggleCompare,
}) => {
  const { scheme, evaluation, benefit } = item
  const bt = BENEFIT_TYPE_LABELS[scheme.benefit_type] || {
    label: scheme.category,
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
  }

  const statusMeta =
    evaluation.status === 'eligible'
      ? { label: 'Eligible', icon: CheckCircle2, cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' }
      : evaluation.status === 'almost_eligible'
      ? { label: 'Almost Eligible', icon: AlertCircle, cls: 'bg-amber-50 text-amber-800 border-amber-200' }
      : { label: 'Not Eligible', icon: XCircle, cls: 'bg-slate-100 text-slate-600 border-slate-200' }
  const StatusIcon = statusMeta.icon

  const displayScore = item.hybrid_score != null ? Math.round(item.hybrid_score) : evaluation.match_score
  const budgetCr = Number(scheme.fund_details?.annual_budget_cr || 0)

  return (
    <article className="group flex flex-col justify-between bg-white rounded-2xl border border-slate-200/80 shadow-card hover:shadow-elevated hover:border-slate-300 transition-all duration-200 p-4 sm:p-5">
      <div>
        {/* Top Row: Badges & Match Score */}
        <div className="flex items-start justify-between gap-2.5 mb-2.5">
          <div className="flex flex-wrap items-center gap-1.5 min-w-0">
            <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 text-[11px] font-semibold rounded-full border ${statusMeta.cls}`}>
              <StatusIcon className="w-3 h-3" />
              {statusMeta.label}
            </span>
            {scheme.scheme_status !== 'active' && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[10.5px] font-bold rounded-full bg-amber-100 text-amber-900 border border-amber-300">
                <CalendarClock className="w-3 h-3" />
                {scheme.scheme_status === 'upcoming' ? 'Upcoming' : 'Opening Soon'}
              </span>
            )}
            <span className={`inline-flex items-center px-2 py-0.5 text-[11px] font-medium rounded-full border ${bt.badgeClass}`}>
              {bt.label}
            </span>
            <span className="inline-flex items-center px-2 py-0.5 text-[10.5px] font-medium rounded-full bg-slate-100 text-slate-600">
              {scheme.level === 'state' ? scheme.states.join(', ') : scheme.source_portal === 'DFS (Financial Services)' ? 'DFS · Central' : 'Central'}
            </span>
          </div>

          <div className="shrink-0 flex flex-col items-end">
            <span
              className="text-sm font-bold tabular-nums leading-none"
              style={{ color: evaluation.status === 'ineligible' ? '#64748B' : accent }}
            >
              {displayScore}%
            </span>
            <span className="text-[10px] text-slate-400 font-medium mt-0.5">
              {item.hybrid_score != null ? 'AI+Rule' : 'Match'}
            </span>
          </div>
        </div>

        {/* Title & Summary */}
        <button onClick={onOpen} className="text-left w-full focus:outline-none group/title">
          <h3 className="font-display font-bold text-[15px] sm:text-base text-slate-900 group-hover/title:text-blue-700 transition-colors leading-snug line-clamp-2">
            {scheme.name}
          </h3>
        </button>
        <p className="mt-1 text-xs text-slate-500 font-medium truncate">
          {scheme.myscheme_category} · {scheme.application_mode}
        </p>
        <p className="mt-1.5 text-xs sm:text-[13px] text-slate-600 leading-relaxed line-clamp-2">
          {scheme.summary}
        </p>

        {/* Benefit + Fund Strip */}
        <div className="mt-3 rounded-xl bg-slate-50 border border-slate-100 px-3 py-2.5 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
              Personal Benefit
            </p>
            <p className="text-xs font-semibold text-slate-900 truncate">
              {scheme.benefit_summary}
            </p>
          </div>
          <div className="shrink-0 text-right">
            <p className="text-sm sm:text-[15px] font-extrabold tabular-nums" style={{ color: accent }}>
              {formatINR(benefit.annual_inr, true)}
              <span className="text-[10px] font-medium text-slate-500">/yr</span>
            </p>
            {budgetCr > 0 ? (
              <p className="text-[10px] text-slate-500 tabular-nums inline-flex items-center gap-0.5">
                <IndianRupee className="w-2.5 h-2.5" />
                Fund {formatCrores(budgetCr).replace('₹', '')}
              </p>
            ) : (
              <p className="text-[10px] text-slate-500 tabular-nums">
                {scheme.fund_details?.funding_pattern?.split(' ')[0] || 'Govt'} Backed
              </p>
            )}
          </div>
        </div>

        {/* Explainability Preview */}
        <div className="mt-2.5 space-y-1">
          {evaluation.passed_criteria.slice(0, 2).map((reason, i) => (
            <div key={`p-${i}`} className="flex items-start gap-1.5 text-[11.5px] text-slate-700 leading-snug">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
              <span className="line-clamp-1">{reason}</span>
            </div>
          ))}
          {evaluation.failed_criteria.slice(0, 1).map((reason, i) => (
            <div key={`f-${i}`} className="flex items-start gap-1.5 text-[11.5px] text-rose-700 leading-snug">
              <XCircle className="w-3.5 h-3.5 text-rose-500 shrink-0 mt-0.5" />
              <span className="line-clamp-1">{reason}</span>
            </div>
          ))}
          {evaluation.failed_criteria.length === 0 && evaluation.missing_criteria.slice(0, 1).map((reason, i) => (
            <div key={`m-${i}`} className="flex items-start gap-1.5 text-[11.5px] text-amber-800 leading-snug">
              <HelpCircle className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
              <span className="line-clamp-1">{reason}</span>
            </div>
          ))}
        </div>

        {scheme.helpline && (
          <div className="mt-2 flex items-center gap-1 text-[10.5px] text-slate-400">
            <Phone className="w-3 h-3 shrink-0" />
            <span className="truncate">Helpline: {scheme.helpline}</span>
          </div>
        )}

        {isStackConflict && (
          <div className="mt-2 flex items-center gap-1.5 rounded-lg bg-amber-50 border border-amber-200 px-2.5 py-1.5 text-[11px] font-medium text-amber-800">
            <Sparkles className="w-3.5 h-3.5 shrink-0" />
            <span>Exclusive group — compare before choosing</span>
          </div>
        )}
      </div>

      {/* Footer Actions */}
      <div className="mt-3.5 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <button
            onClick={onToggleSave}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors min-h-[34px] ${
              isSaved
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
            }`}
          >
            {isSaved ? <BookmarkCheck className="w-3.5 h-3.5" /> : <Bookmark className="w-3.5 h-3.5" />}
            <span>{isSaved ? 'Saved' : 'Save'}</span>
          </button>
          <button
            onClick={onToggleCompare}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors min-h-[34px] ${
              isCompared
                ? 'bg-blue-50 text-blue-700 border-blue-300'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
            }`}
          >
            <GitCompare className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{isCompared ? 'Added' : 'Compare'}</span>
          </button>
        </div>

        <button
          onClick={onOpen}
          className="inline-flex items-center gap-1 text-xs font-semibold px-3 py-1.5 rounded-lg transition-colors min-h-[34px]"
          style={{ color: accent, backgroundColor: `${accent}12` }}
        >
          Full Details
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </article>
  )
}
