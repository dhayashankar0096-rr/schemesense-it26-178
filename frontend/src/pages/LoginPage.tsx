import React, { useState } from 'react'
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  ChevronRight,
  Eye,
  EyeOff,
  Loader2,
  Sparkles,
  UserPlus,
} from 'lucide-react'
import type { AuthUser, PersonaDef, PersonaId } from '../types'
import { api } from '../lib/api'
import { LanguageSwitcher } from '../components/LanguageSwitcher'
import { DEFAULT_PROFILE_BY_PERSONA } from '../lib/format'

interface Props {
  personas: PersonaDef[]
  states: string[]
  initialMode?: 'login' | 'register'
  onAuthSuccess: (token: string, user: AuthUser) => void
  onBack: () => void
}

type AuthMode = 'login' | 'register' | 'forgot'

export const LoginPage: React.FC<Props> = ({
  personas,
  states,
  initialMode = 'login',
  onAuthSuccess,
  onBack,
}) => {
  const [mode, setMode] = useState<AuthMode>(initialMode)
  const [userId, setUserId] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)

  // Registration fields
  const [fullName, setFullName] = useState('')
  const [mobile, setMobile] = useState('')
  const [persona, setPersona] = useState<Exclude<PersonaId, 'all'>>('student')
  const [stateName, setStateName] = useState('Tamil Nadu')

  // Status feedback
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [infoMsg, setInfoMsg] = useState<string | null>(null)

  const clearFeedback = () => {
    setError(null)
    setInfoMsg(null)
  }

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    clearFeedback()
    if (!userId.trim() || !password) {
      setError('Please enter both User ID / Email and Password.')
      return
    }
    setLoading(true)
    try {
      const res = await api.authLogin({ user_id: userId.trim(), password })
      onAuthSuccess(res.token, res.user)
    } catch (err: any) {
      setError(err.message || 'Invalid User ID or Password.')
    } finally {
      setLoading(false)
    }
  }

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault()
    clearFeedback()
    if (!fullName.trim() || !userId.trim() || password.length < 6) {
      setError('Enter your name, User ID / Email, and a password of at least 6 characters.')
      return
    }
    setLoading(true)
    try {
      const baseAttrs = { ...(DEFAULT_PROFILE_BY_PERSONA[persona] || {}), state: stateName }
      const res = await api.authRegister({
        user_id: userId.trim(),
        full_name: fullName.trim(),
        password,
        email: userId.includes('@') ? userId.trim() : undefined,
        mobile: mobile.trim() || undefined,
        persona,
        state: stateName,
        attributes: baseAttrs,
      })
      onAuthSuccess(res.token, res.user)
    } catch (err: any) {
      setError(err.message || 'Could not create account.')
    } finally {
      setLoading(false)
    }
  }

  const handleForgot = async (e: React.FormEvent) => {
    e.preventDefault()
    clearFeedback()
    if (!userId.trim()) {
      setError('Enter your registered User ID or Email.')
      return
    }
    setLoading(true)
    try {
      const res = await api.authForgotPassword({ user_id: userId.trim() })
      const hint = [
        res.masked_email ? `Email: ${res.masked_email}` : null,
        res.masked_mobile ? `Mobile: ${res.masked_mobile}` : null,
      ]
        .filter(Boolean)
        .join(' · ')
      setInfoMsg(hint ? `${res.message} (${hint})` : res.message)
    } catch (err: any) {
      setError(err.message || 'Unable to check account right now.')
    } finally {
      setLoading(false)
    }
  }

  const fillDemo = (type: 'student' | 'farmer') => {
    clearFeedback()
    setMode('login')
    if (type === 'student') {
      setUserId('student@schemesense.in')
      setPassword('Student@2026')
    } else {
      setUserId('farmer@schemesense.in')
      setPassword('Farmer@2026')
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto bg-cover bg-center flex flex-col"
      style={{ backgroundImage: "url('/images/india-growth-bg.jpg')" }}
    >
      {/* Subtle daylight atmospheric scrim keeping India landscape vivid while ensuring readability */}
      <div className="fixed inset-0 bg-gradient-to-b from-sky-900/18 via-transparent to-slate-950/55 pointer-events-none" />

      {/* Top Floating Controls */}
      <div className="relative z-10 w-full max-w-7xl mx-auto px-4 sm:px-6 pt-4 sm:pt-5 flex items-center justify-between">
        <button
          onClick={onBack}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white/80 hover:bg-white text-slate-900 text-xs font-bold shadow-md backdrop-blur-md border border-white/60 transition-all"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Explore Schemes</span>
        </button>

        <div className="bg-white/80 backdrop-blur-md rounded-full p-0.5 shadow-md border border-white/60">
          <LanguageSwitcher compact />
        </div>
      </div>

      {/* Centered Frosted Glassmorphism Portal Card (matching reference composition) */}
      <div className="relative z-10 flex-1 flex items-center justify-center px-4 py-6 sm:py-10">
        <div className="w-full max-w-[440px] rounded-[26px] bg-white/85 backdrop-blur-2xl border border-white/80 shadow-[0_24px_70px_rgba(11,18,32,0.32)] px-6 sm:px-9 py-8 sm:py-9">
          {/* Circular Gold-Rimmed Emblem */}
          <div className="flex flex-col items-center text-center mb-6">
            <div className="w-[78px] h-[78px] rounded-full p-1 bg-gradient-to-br from-amber-300 via-yellow-500 to-amber-700 shadow-lg ring-4 ring-white/60 mb-3.5">
              <div className="w-full h-full rounded-full bg-white overflow-hidden flex items-center justify-center">
                <img
                  src="/icons/icon-192.png"
                  alt="SchemeSense Emblem"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
            <h1 className="font-display font-extrabold text-[26px] sm:text-[28px] tracking-tight text-[#0C2D57] leading-tight">
              {mode === 'login' && 'Citizen Portal'}
              {mode === 'register' && 'Create Citizen Profile'}
              {mode === 'forgot' && 'Account Recovery'}
            </h1>
            {mode !== 'login' && (
              <p className="text-xs text-slate-600 font-medium mt-1">
                {mode === 'register'
                  ? 'Save schemes, track documents & sync your role portal'
                  : 'Check registered recovery details for your User ID'}
              </p>
            )}
          </div>

          {/* Feedback Alert */}
          {error && (
            <div
              role="alert"
              className="mb-4 flex items-start gap-2 rounded-xl bg-rose-50/95 border border-rose-200 px-3.5 py-2.5 text-xs font-medium text-rose-800"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
              <span>{error}</span>
            </div>
          )}
          {infoMsg && (
            <div className="mb-4 flex items-start gap-2 rounded-xl bg-emerald-50/95 border border-emerald-200 px-3.5 py-2.5 text-xs font-medium text-emerald-900">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
              <span>{infoMsg}</span>
            </div>
          )}

          {/* LOGIN FORM (mirrors reference layout faithfully) */}
          {mode === 'login' && (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label
                  htmlFor="login-user-id"
                  className="block text-[13px] font-bold text-[#1B2B41] mb-1.5"
                >
                  User ID / Email / Mobile
                </label>
                <input
                  id="login-user-id"
                  type="text"
                  autoComplete="username"
                  value={userId}
                  onChange={(e) => setUserId(e.target.value)}
                  placeholder="student@schemesense.in"
                  className="w-full rounded-xl bg-[#EAF2FC] border border-white/90 px-4 py-3 text-[15px] text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#2574DB]/60 shadow-inner"
                />
              </div>

              <div>
                <label
                  htmlFor="login-password"
                  className="block text-[13px] font-bold text-[#1B2B41] mb-1.5"
                >
                  Password
                </label>
                <div className="flex rounded-xl overflow-hidden border border-white/90 shadow-inner focus-within:ring-2 focus-within:ring-[#2574DB]/60">
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="flex-1 bg-[#EAF2FC] px-4 py-3 text-[15px] text-slate-900 placeholder:text-slate-400 focus:outline-none min-w-0"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="px-3.5 bg-white hover:bg-slate-50 text-slate-600 flex items-center justify-center border-l border-slate-200/80 transition-colors"
                  >
                    {showPassword ? <EyeOff className="w-[18px] h-[18px]" /> : <Eye className="w-[18px] h-[18px]" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full mt-2 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#2574DB] hover:bg-[#1E62BD] active:scale-[0.99] text-white font-display font-bold text-[15px] tracking-wider py-3.5 shadow-md transition-all disabled:opacity-60"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>SIGNING IN…</span>
                  </>
                ) : (
                  <>
                    <span>LOGIN</span>
                    <ChevronRight className="w-4 h-4 stroke-[2.6]" />
                  </>
                )}
              </button>

              <div className="flex items-center justify-center gap-3 pt-1 text-[13px] font-bold">
                <button
                  type="button"
                  onClick={() => {
                    clearFeedback()
                    setMode('forgot')
                  }}
                  className="text-[#1558B0] hover:text-[#0C2D57] transition-colors"
                >
                  Forgot Password?
                </button>
                <span className="text-slate-500">·</span>
                <button
                  type="button"
                  onClick={() => {
                    clearFeedback()
                    setMode('register')
                  }}
                  className="text-[#0C2D57] hover:text-[#1558B0] inline-flex items-center gap-1 transition-colors"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>Create Account</span>
                </button>
              </div>

              {/* Helper paragraph mirroring the reference's bottom instruction copy */}
              <div className="pt-4 mt-2 border-t border-slate-300/80 text-center space-y-2.5">
                <p className="text-[11.5px] leading-relaxed text-slate-700 font-medium">
                  For first-time access, click <strong className="text-slate-900">Create Account</strong> to register
                  your personal SchemeSense profile, or try a demo citizen login below to explore role-isolated Student
                  &amp; Agriculture portals.
                </p>
                <div className="flex items-center justify-center gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={() => fillDemo('student')}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/85 hover:bg-white border border-blue-200/80 text-[11px] font-bold text-[#1D4ED8] shadow-sm transition-colors"
                  >
                    <Sparkles className="w-3 h-3" />
                    Demo Student
                  </button>
                  <button
                    type="button"
                    onClick={() => fillDemo('farmer')}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/85 hover:bg-white border border-emerald-200/80 text-[11px] font-bold text-emerald-700 shadow-sm transition-colors"
                  >
                    <Sparkles className="w-3 h-3" />
                    Demo Farmer
                  </button>
                </div>
              </div>
            </form>
          )}

          {/* CREATE ACCOUNT FORM */}
          {mode === 'register' && (
            <form onSubmit={handleRegister} className="space-y-3">
              <div>
                <label htmlFor="reg-name" className="block text-xs font-bold text-[#1B2B41] mb-1">
                  Full Name
                </label>
                <input
                  id="reg-name"
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Enter your full name"
                  className="w-full rounded-xl bg-[#EAF2FC] border border-white/90 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#2574DB]/60 shadow-inner"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label htmlFor="reg-uid" className="block text-xs font-bold text-[#1B2B41] mb-1">
                    User ID / Email
                  </label>
                  <input
                    id="reg-uid"
                    type="text"
                    autoComplete="username"
                    value={userId}
                    onChange={(e) => setUserId(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full rounded-xl bg-[#EAF2FC] border border-white/90 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#2574DB]/60 shadow-inner"
                  />
                </div>
                <div>
                  <label htmlFor="reg-mobile" className="block text-xs font-bold text-[#1B2B41] mb-1">
                    Mobile (optional)
                  </label>
                  <input
                    id="reg-mobile"
                    type="tel"
                    value={mobile}
                    onChange={(e) => setMobile(e.target.value)}
                    placeholder="+91 98XXXXXX10"
                    className="w-full rounded-xl bg-[#EAF2FC] border border-white/90 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#2574DB]/60 shadow-inner"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label htmlFor="reg-persona" className="block text-xs font-bold text-[#1B2B41] mb-1">
                    Primary Role Portal
                  </label>
                  <select
                    id="reg-persona"
                    value={persona}
                    onChange={(e) => setPersona(e.target.value as Exclude<PersonaId, 'all'>)}
                    className="w-full rounded-xl bg-[#EAF2FC] border border-white/90 px-3 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#2574DB]/60 shadow-inner"
                  >
                    {personas.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.short_label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="reg-state" className="block text-xs font-bold text-[#1B2B41] mb-1">
                    State / UT
                  </label>
                  <select
                    id="reg-state"
                    value={stateName}
                    onChange={(e) => setStateName(e.target.value)}
                    className="w-full rounded-xl bg-[#EAF2FC] border border-white/90 px-3 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#2574DB]/60 shadow-inner"
                  >
                    {states.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="reg-password" className="block text-xs font-bold text-[#1B2B41] mb-1">
                  Password (min. 6 characters)
                </label>
                <div className="flex rounded-xl overflow-hidden border border-white/90 shadow-inner focus-within:ring-2 focus-within:ring-[#2574DB]/60">
                  <input
                    id="reg-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Create a strong password"
                    className="flex-1 bg-[#EAF2FC] px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none min-w-0"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="px-3 bg-white hover:bg-slate-50 text-slate-600 flex items-center justify-center border-l border-slate-200/80"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full mt-2 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#2574DB] hover:bg-[#1E62BD] text-white font-display font-bold text-sm tracking-wide py-3 shadow-md transition-all disabled:opacity-60"
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                <span>CREATE PROFILE</span>
                <ChevronRight className="w-4 h-4" />
              </button>

              <div className="text-center pt-1">
                <button
                  type="button"
                  onClick={() => {
                    clearFeedback()
                    setMode('login')
                  }}
                  className="text-xs font-bold text-[#1D63C2] hover:text-[#0C2D57]"
                >
                  Already have a profile? Back to Login
                </button>
              </div>
            </form>
          )}

          {/* FORGOT PASSWORD FORM */}
          {mode === 'forgot' && (
            <form onSubmit={handleForgot} className="space-y-4">
              <div>
                <label htmlFor="forgot-uid" className="block text-[13px] font-bold text-[#1B2B41] mb-1.5">
                  Registered User ID / Email
                </label>
                <input
                  id="forgot-uid"
                  type="text"
                  value={userId}
                  onChange={(e) => setUserId(e.target.value)}
                  placeholder="Enter your User ID or Email"
                  className="w-full rounded-xl bg-[#EAF2FC] border border-white/90 px-4 py-3 text-[15px] text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#2574DB]/60 shadow-inner"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#2574DB] hover:bg-[#1E62BD] text-white font-display font-bold text-sm tracking-wide py-3 shadow-md transition-all disabled:opacity-60"
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                <span>CHECK RECOVERY INFO</span>
                <ChevronRight className="w-4 h-4" />
              </button>

              <div className="text-center pt-1">
                <button
                  type="button"
                  onClick={() => {
                    clearFeedback()
                    setMode('login')
                  }}
                  className="text-xs font-bold text-[#1D63C2] hover:text-[#0C2D57]"
                >
                  Back to Login
                </button>
              </div>
            </form>
          )}
        </div>
      </div>

      {/* Bottom Caption Footer mirroring reference placement */}
      <footer className="relative z-10 pb-5 px-4 text-center">
        <p className="text-[11.5px] sm:text-xs font-medium text-white drop-shadow-[0_1px_4px_rgba(0,0,0,0.8)]">
          Platform: <strong className="font-extrabold tracking-wide">SCHEMESENSE INDIA</strong> · Growth &amp; Benefits for Every Citizen
        </p>
      </footer>
    </div>
  )
}
