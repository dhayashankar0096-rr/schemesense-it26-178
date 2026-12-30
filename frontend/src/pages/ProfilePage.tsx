import React, { useEffect, useState } from 'react'
import {
  Bookmark,
  CheckCircle2,
  Compass,
  Download,
  Eye,
  EyeOff,
  Globe2,
  Loader2,
  Lock,
  LogOut,
  Mail,
  MapPin,
  Mic,
  Phone,
  Save,
  ShieldCheck,
  User,
} from 'lucide-react'
import type { AuthUser, PersonaDef, PersonaId } from '../types'
import { api } from '../lib/api'
import { PersonaIcon } from '../components/PersonaIcon'
import { useLanguage } from '../lib/i18n'

interface Props {
  user: AuthUser
  personas: PersonaDef[]
  states: string[]
  savedCount: number
  currentAttributes: Record<string, any>
  onUserUpdated: (user: AuthUser) => void
  onLogout: () => void
  onGoPortal: (personaId: Exclude<PersonaId, 'all'>) => void
  onGoSaved: () => void
  onOpenVoice: () => void
}

const AVATAR_COLORS = [
  '#1D4ED8',
  '#059669',
  '#7C3AED',
  '#EA580C',
  '#0891B2',
  '#BE185D',
  '#0B1220',
]

export const ProfilePage: React.FC<Props> = ({
  user,
  personas,
  states,
  savedCount,
  currentAttributes,
  onUserUpdated,
  onLogout,
  onGoPortal,
  onGoSaved,
  onOpenVoice,
}) => {
  const { languages, currentLang, setLangCode } = useLanguage()

  const [fullName, setFullName] = useState(user.full_name)
  const [email, setEmail] = useState(user.email || '')
  const [mobile, setMobile] = useState(user.mobile || '')
  const [persona, setPersona] = useState<Exclude<PersonaId, 'all'>>(user.persona)
  const [stateName, setStateName] = useState(user.state || 'Tamil Nadu')
  const [prefLang, setPrefLang] = useState(user.preferred_language || currentLang.code)
  const [bio, setBio] = useState(user.bio || '')
  const [avatarColor, setAvatarColor] = useState(user.avatar_color || '#1D4ED8')

  const [saving, setSaving] = useState(false)
  const [saveMsg, setSaveMsg] = useState<string | null>(null)
  const [saveErr, setSaveErr] = useState<string | null>(null)

  // Password change
  const [currentPw, setCurrentPw] = useState('')
  const [newPw, setNewPw] = useState('')
  const [showPw, setShowPw] = useState(false)
  const [pwSaving, setPwSaving] = useState(false)
  const [pwMsg, setPwMsg] = useState<string | null>(null)
  const [pwErr, setPwErr] = useState<string | null>(null)

  useEffect(() => {
    setFullName(user.full_name)
    setEmail(user.email || '')
    setMobile(user.mobile || '')
    setPersona(user.persona)
    setStateName(user.state || 'Tamil Nadu')
    setPrefLang(user.preferred_language || currentLang.code)
    setBio(user.bio || '')
    setAvatarColor(user.avatar_color || '#1D4ED8')
  }, [user, currentLang.code])

  const initials = (fullName || user.full_name || 'C')
    .split(/\s+/)
    .slice(0, 2)
    .map((s) => s[0]?.toUpperCase() || '')
    .join('')

  const activePersonaDef = personas.find((p) => p.id === persona) || personas[0]

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaveMsg(null)
    setSaveErr(null)
    setSaving(true)
    try {
      const res = await api.authUpdateProfile({
        full_name: fullName.trim(),
        email: email.trim() || undefined,
        mobile: mobile.trim() || undefined,
        persona,
        state: stateName,
        preferred_language: prefLang,
        bio: bio.trim(),
        avatar_color: avatarColor,
        attributes: { ...currentAttributes, state: stateName },
      })
      if (prefLang && prefLang !== currentLang.code) {
        setLangCode(prefLang)
      }
      onUserUpdated(res.user)
      setSaveMsg('Profile saved & portal role synchronized.')
    } catch (err: any) {
      setSaveErr(err.message || 'Could not update profile.')
    } finally {
      setSaving(false)
    }
  }

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault()
    setPwMsg(null)
    setPwErr(null)
    if (newPw.length < 6) {
      setPwErr('New password must be at least 6 characters.')
      return
    }
    setPwSaving(true)
    try {
      const res = await api.authChangePassword({ current_password: currentPw, new_password: newPw })
      setPwMsg(res.message)
      setCurrentPw('')
      setNewPw('')
    } catch (err: any) {
      setPwErr(err.message || 'Could not change password.')
    } finally {
      setPwSaving(false)
    }
  }

  const handleExport = () => {
    const blob = new Blob([JSON.stringify({ user, saved_count: savedCount }, null, 2)], {
      type: 'application/json',
    })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `schemesense-profile-${user.user_id_code.replace(/[^a-z0-9]/gi, '_')}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="space-y-6 pb-16">
      {/* Scenic India-Growth Profile Header Card */}
      <div className="relative rounded-3xl overflow-hidden shadow-lg border border-slate-200/80 bg-[#0B1220]">
        <div
          className="h-32 sm:h-40 bg-cover bg-center relative"
          style={{ backgroundImage: "url('/images/india-growth-bg.jpg')" }}
        >
          <div className="absolute inset-0 bg-gradient-to-t from-[#0B1220] via-[#0B1220]/45 to-transparent" />
        </div>
        <div className="px-5 sm:px-8 pb-6 -mt-12 relative z-10 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="flex items-end gap-4">
            <div
              className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl ring-4 ring-[#0B1220] shadow-xl flex items-center justify-center text-white font-display font-extrabold text-2xl sm:text-3xl shrink-0"
              style={{ backgroundColor: avatarColor }}
            >
              {initials}
            </div>
            <div className="pb-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="font-display font-extrabold text-xl sm:text-2xl text-white leading-tight">
                  {user.full_name}
                </h1>
                {user.is_demo && (
                  <span className="px-2 py-0.5 rounded-full bg-amber-400/20 border border-amber-400/40 text-amber-200 text-[10px] font-bold uppercase tracking-wider">
                    Demo
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-300 mt-0.5 font-mono">{user.user_id_code}</p>
              <div className="flex items-center gap-2 flex-wrap mt-2">
                {activePersonaDef && (
                  <span
                    className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold text-white"
                    style={{ backgroundColor: activePersonaDef.accent }}
                  >
                    <PersonaIcon name={activePersonaDef.icon} className="w-3 h-3" />
                    {activePersonaDef.short_label} Portal
                  </span>
                )}
                {user.state && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/10 text-slate-200 text-[11px] font-medium">
                    <MapPin className="w-3 h-3" />
                    {user.state}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={() => onGoPortal(persona)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white text-[#0B1220] text-xs font-bold shadow-sm hover:bg-slate-100"
            >
              <Compass className="w-3.5 h-3.5" />
              Open My Portal
            </button>
            <button
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/40 text-rose-200 text-xs font-bold"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign Out
            </button>
          </div>
        </div>
      </div>

      {/* Main Bento Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Edit Profile Form (2 cols) */}
        <form
          onSubmit={handleSave}
          className="lg:col-span-2 bg-white rounded-3xl border border-slate-200/80 shadow-sm p-5 sm:p-6 space-y-4"
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center">
                <User className="w-4 h-4" />
              </div>
              <div>
                <h2 className="font-display font-bold text-base text-slate-900">Citizen Profile Settings</h2>
                <p className="text-xs text-slate-500">Changes sync directly to your scheme eligibility workspace</p>
              </div>
            </div>
          </div>

          {saveMsg && (
            <div className="flex items-center gap-2 rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 text-xs font-semibold text-emerald-800">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              {saveMsg}
            </div>
          )}
          {saveErr && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs font-semibold text-rose-800">
              {saveErr}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Full Name</label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/40"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Primary Citizen Role</label>
              <select
                value={persona}
                onChange={(e) => setPersona(e.target.value as Exclude<PersonaId, 'all'>)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/40"
              >
                {personas.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1 inline-flex items-center gap-1">
                <Mail className="w-3 h-3 text-slate-400" /> Email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/40"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1 inline-flex items-center gap-1">
                <Phone className="w-3 h-3 text-slate-400" /> Mobile Number
              </label>
              <input
                type="tel"
                value={mobile}
                onChange={(e) => setMobile(e.target.value)}
                placeholder="+91 98XXXXXX10"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/40"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1 inline-flex items-center gap-1">
                <MapPin className="w-3 h-3 text-slate-400" /> State / UT
              </label>
              <select
                value={stateName}
                onChange={(e) => setStateName(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/40"
              >
                {states.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1 inline-flex items-center gap-1">
                <Globe2 className="w-3 h-3 text-slate-400" /> Preferred Language
              </label>
              <select
                value={prefLang}
                onChange={(e) => setPrefLang(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/40"
              >
                {languages.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.name} ({l.native_name})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">About / Goals</label>
            <textarea
              rows={2}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="e.g. Preparing for PG engineering scholarships or looking for drip irrigation subsidies…"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/40"
            />
          </div>

          <div>
            <span className="block text-xs font-bold text-slate-700 mb-2">Avatar Theme Color</span>
            <div className="flex items-center gap-2 flex-wrap">
              {AVATAR_COLORS.map((color) => (
                <button
                  key={color}
                  type="button"
                  onClick={() => setAvatarColor(color)}
                  aria-label={`Set avatar color ${color}`}
                  className={`w-7 h-7 rounded-full transition-transform ${
                    avatarColor === color ? 'ring-2 ring-offset-2 ring-slate-900 scale-110' : 'hover:scale-105'
                  }`}
                  style={{ backgroundColor: color }}
                />
              ))}
            </div>
          </div>

          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#2574DB] hover:bg-[#1E62BD] text-white text-sm font-bold shadow-sm disabled:opacity-60"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              Save Profile Changes
            </button>
          </div>
        </form>

        {/* Right Sidebar: Summary + Password + Quick Actions */}
        <div className="space-y-5">
          {/* Account Summary */}
          <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm p-5 space-y-3">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <h3 className="font-display font-bold text-sm text-slate-900">Quick Citizen Actions</h3>
            </div>
            <div className="grid grid-cols-2 gap-2.5 text-center">
              <button
                onClick={onGoSaved}
                className="p-3 rounded-2xl bg-slate-50 hover:bg-blue-50 border border-slate-200/80 transition-colors"
              >
                <Bookmark className="w-4 h-4 mx-auto text-blue-600 mb-1" />
                <div className="font-display font-extrabold text-lg text-slate-900 tabular-nums">{savedCount}</div>
                <div className="text-[11px] font-semibold text-slate-500">Saved Schemes</div>
              </button>
              <button
                onClick={onOpenVoice}
                className="p-3 rounded-2xl bg-slate-50 hover:bg-emerald-50 border border-slate-200/80 transition-colors"
              >
                <Mic className="w-4 h-4 mx-auto text-emerald-600 mb-1" />
                <div className="font-display font-extrabold text-lg text-slate-900">23</div>
                <div className="text-[11px] font-semibold text-slate-500">Voice Languages</div>
              </button>
            </div>
            <button
              onClick={handleExport}
              className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-700"
            >
              <Download className="w-3.5 h-3.5" />
              Export My Profile (JSON)
            </button>
          </div>

          {/* Change Password */}
          <form
            onSubmit={handlePasswordChange}
            className="bg-white rounded-3xl border border-slate-200/80 shadow-sm p-5 space-y-3"
          >
            <div className="flex items-center gap-2">
              <Lock className="w-4 h-4 text-slate-700" />
              <h3 className="font-display font-bold text-sm text-slate-900">Change Password</h3>
            </div>
            {pwMsg && (
              <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs font-semibold text-emerald-800">
                {pwMsg}
              </div>
            )}
            {pwErr && (
              <div className="rounded-xl bg-rose-50 border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-800">
                {pwErr}
              </div>
            )}
            <input
              type={showPw ? 'text' : 'password'}
              value={currentPw}
              onChange={(e) => setCurrentPw(e.target.value)}
              placeholder="Current password"
              required
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/40"
            />
            <div className="flex rounded-xl border border-slate-200 overflow-hidden bg-slate-50 focus-within:ring-2 focus-within:ring-blue-500/40">
              <input
                type={showPw ? 'text' : 'password'}
                value={newPw}
                onChange={(e) => setNewPw(e.target.value)}
                placeholder="New password (6+ chars)"
                required
                className="flex-1 bg-transparent px-3 py-2 text-sm focus:bg-white focus:outline-none min-w-0"
              />
              <button
                type="button"
                onClick={() => setShowPw((v) => !v)}
                className="px-2.5 text-slate-500 hover:text-slate-700"
                aria-label={showPw ? 'Hide password' : 'Show password'}
              >
                {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            <button
              type="submit"
              disabled={pwSaving}
              className="w-full py-2.5 rounded-xl bg-[#0B1220] hover:bg-slate-800 text-white text-xs font-bold disabled:opacity-60"
            >
              {pwSaving ? 'Updating…' : 'Update Password'}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}
