import React, { useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { Check, Globe2, Search, X } from 'lucide-react'
import { useLanguage } from '../lib/i18n'

interface Props {
  compact?: boolean
}

export const LanguageSwitcher: React.FC<Props> = ({ compact = false }) => {
  const { languages, currentLang, setLangCode, translatingUI } = useLanguage()
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState('')

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return languages
    return languages.filter(
      (l) =>
        l.name.toLowerCase().includes(q) ||
        l.native_name.toLowerCase().includes(q) ||
        l.region.toLowerCase().includes(q) ||
        l.code.toLowerCase().includes(q)
    )
  }, [languages, search])

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-full bg-white border border-slate-200 hover:border-slate-300 text-slate-800 text-[11px] sm:text-xs font-semibold shadow-sm transition-all min-h-[34px] shrink-0"
        title="Switch Indian Language (All 22 Scheduled Languages + English)"
        aria-label="Choose Indian language"
      >
        <Globe2 className={`w-3.5 h-3.5 text-blue-600 ${translatingUI ? 'animate-spin' : ''}`} />
        <span className={compact ? 'max-w-[54px] truncate' : 'max-w-[82px] sm:max-w-none truncate'}>
          {currentLang.code === 'en' ? 'EN · भाषा' : currentLang.native_name.split('/')[0].trim()}
        </span>
      </button>

      {open &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center bg-slate-950/60 backdrop-blur-sm p-0 sm:p-4"
            role="dialog"
            aria-modal="true"
            aria-label="Select Indian Language"
          >
            <div className="absolute inset-0" onClick={() => setOpen(false)} />
            <div className="relative z-10 w-full sm:max-w-2xl bg-white rounded-t-3xl sm:rounded-3xl p-5 sm:p-6 shadow-2xl max-h-[88vh] flex flex-col pb-safe">
              <div className="flex items-start justify-between gap-3 mb-3">
                <div>
                  <h2 className="font-display font-extrabold text-lg text-slate-900 flex items-center gap-2">
                    <Globe2 className="w-5 h-5 text-blue-600" />
                    All {languages.length} Indian Languages Supported
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    All 22 Constitutionally Scheduled languages + English — UI, AI Voice input &amp; spoken responses switch immediately.
                  </p>
                </div>
                <button
                  onClick={() => setOpen(false)}
                  className="p-1.5 rounded-xl hover:bg-slate-100 text-slate-500"
                  aria-label="Close language picker"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="relative mb-3">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search Tamil, Hindi, Telugu, Bengali, Urdu, Santali, state..."
                  className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs sm:text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                />
              </div>

              <div className="flex-1 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 pr-1">
                {filtered.map((lang) => {
                  const active = lang.code === currentLang.code
                  return (
                    <button
                      key={lang.code}
                      onClick={() => {
                        setLangCode(lang.code)
                        setOpen(false)
                        setSearch('')
                      }}
                      className={`flex items-start justify-between gap-2 text-left rounded-2xl border p-3 transition-all ${
                        active
                          ? 'bg-blue-50 border-blue-500 ring-1 ring-blue-500/30'
                          : 'bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="font-bold text-sm text-slate-900 truncate">
                          {lang.native_name}
                        </div>
                        <div className="text-[11px] font-medium text-slate-600">
                          {lang.name}
                          {lang.rtl && (
                            <span className="ml-1.5 px-1.5 py-0.2 rounded bg-amber-100 text-amber-800 text-[9.5px] font-bold">
                              RTL
                            </span>
                          )}
                        </div>
                        <div className="text-[10px] text-slate-400 truncate mt-0.5">{lang.region}</div>
                      </div>
                      {active && (
                        <span className="w-5 h-5 rounded-full bg-blue-600 text-white flex items-center justify-center shrink-0 mt-0.5">
                          <Check className="w-3 h-3" />
                        </span>
                      )}
                    </button>
                  )
                })}
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  )
}
