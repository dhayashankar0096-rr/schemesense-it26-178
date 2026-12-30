import React from 'react'
import {
  Bookmark,
  CheckSquare,
  ExternalLink,
  Printer,
  Trash2,
} from 'lucide-react'
import type { BookmarkRecord } from '../types'
import { getStatusLabel } from '../lib/format'

interface Props {
  bookmarks: BookmarkRecord[]
  accent: string
  onUpdateStatus: (id: string, status: BookmarkRecord['status']) => void
  onDelete: (id: string) => void
  onOpenBySlug: (slug: string) => void
}

const STATUSES: BookmarkRecord['status'][] = ['saved', 'collecting_docs', 'applied', 'approved']

export const SavedPage: React.FC<Props> = ({
  bookmarks,
  accent,
  onUpdateStatus,
  onDelete,
  onOpenBySlug,
}) => {
  return (
    <div className="space-y-5 pb-10">
      <section className="rounded-3xl bg-white border border-slate-200/80 shadow-card p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-xl sm:text-2xl font-extrabold text-slate-900">
            Saved Schemes &amp; Application Tracker
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
            Track your document checklist and application progress across Student, Farmer &amp; Citizen schemes.
          </p>
        </div>
        {bookmarks.length > 0 && (
          <button
            onClick={() => window.print()}
            className="no-print inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-700 min-h-[40px] shrink-0"
          >
            <Printer className="w-4 h-4" /> Print Checklist
          </button>
        )}
      </section>

      {bookmarks.length === 0 ? (
        <div className="rounded-3xl bg-white border border-dashed border-slate-300 p-12 text-center">
          <Bookmark className="w-8 h-8 text-slate-300 mx-auto mb-2" />
          <p className="font-display font-bold text-base text-slate-800">No saved schemes yet</p>
          <p className="text-xs text-slate-500 mt-1">
            Tap <strong>Save</strong> on any scheme inside the Student, Agriculture, or AI Discovery views to build your personalized checklist.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {bookmarks.map((bm) => {
            const totalDocs = bm.scheme.documents_required.length
            const doneDocs = bm.scheme.documents_required.filter((d) =>
              bm.checked_documents.includes(d)
            ).length
            const pct = totalDocs ? Math.round((doneDocs / totalDocs) * 100) : 0
            return (
              <article
                key={bm.id}
                className="bg-white rounded-2xl border border-slate-200/80 shadow-card p-5 flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span className="px-2 py-0.5 rounded-full text-[10.5px] font-bold uppercase tracking-wide bg-slate-100 text-slate-600">
                      {bm.scheme.primary_persona}
                    </span>
                    <button
                      onClick={() => onDelete(bm.id)}
                      className="no-print text-slate-400 hover:text-rose-600 p-1"
                      aria-label="Remove saved scheme"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <button
                    onClick={() => onOpenBySlug(bm.scheme_slug)}
                    className="text-left mt-2 hover:underline"
                  >
                    <h3 className="font-display font-bold text-base text-slate-900">
                      {bm.scheme.name}
                    </h3>
                  </button>
                  <p className="text-xs text-slate-600 mt-1">{bm.scheme.benefit_summary}</p>

                  {/* Document Progress */}
                  <div className="mt-4">
                    <div className="flex items-center justify-between text-[11px] font-medium text-slate-600 mb-1">
                      <span className="inline-flex items-center gap-1">
                        <CheckSquare className="w-3.5 h-3.5 text-emerald-600" />
                        Documents Ready
                      </span>
                      <span className="tabular-nums font-bold">
                        {doneDocs}/{totalDocs} ({pct}%)
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{ width: `${pct}%`, backgroundColor: accent }}
                      />
                    </div>
                  </div>
                </div>

                {/* Status Selector & Link */}
                <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                  <select
                    value={bm.status}
                    onChange={(e) => onUpdateStatus(bm.id, e.target.value as BookmarkRecord['status'])}
                    className="no-print rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-800 focus:outline-none min-h-[36px]"
                  >
                    {STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {getStatusLabel(st)}
                      </option>
                    ))}
                  </select>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => onOpenBySlug(bm.scheme_slug)}
                      className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-slate-100 text-slate-800 hover:bg-slate-200 min-h-[36px]"
                    >
                      Checklist
                    </button>
                    <a
                      href={bm.scheme.official_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-semibold px-3 py-1.5 rounded-lg text-white min-h-[36px]"
                      style={{ backgroundColor: accent }}
                    >
                      Portal <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      )}
    </div>
  )
}
