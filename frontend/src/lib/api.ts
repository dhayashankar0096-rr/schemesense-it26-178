import type {
  AnalyticsSummary,
  AuthUser,
  BookmarkRecord,
  DemoProfile,
  DiscoveryResponse,
  FundsSummaryResponse,
  IndianLanguage,
  MySchemeCategory,
  NLPAnalyzeResponse,
  PersonaDef,
  ReferencePortal,
  Scheme,
  VoiceConverseResponse,
} from '../types'

const API_BASE = import.meta.env.VITE_API_BASE || '/api'

async function req<T>(path: string, init?: RequestInit): Promise<T> {
  const token = typeof window !== 'undefined' ? localStorage.getItem('schemesense_auth_token') : null
  const res = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(init?.headers || {}),
    },
    ...init,
  })
  if (!res.ok) {
    let msg = res.statusText
    try {
      const data = await res.json()
      msg = data?.detail || data?.message || JSON.stringify(data)
    } catch {
      msg = await res.text().catch(() => res.statusText)
    }
    throw new Error(msg || `HTTP ${res.status}`)
  }
  return res.json()
}

export const api = {
  health: () =>
    req<{ status: string; database: string; nlp_engine: string; scheme_count: number; languages_supported?: number }>('/health'),

  getLanguages: () => req<{ count: number; languages: IndianLanguage[] }>('/languages'),

  translateBatch: (payload: { texts: string[]; target_lang: string; source_lang?: string }) =>
    req<{ language: string; translated: boolean; items: string[] }>('/translate', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  voiceConverse: (payload: { text: string; language: string; profile?: Record<string, any>; scheme_slug?: string }) =>
    req<VoiceConverseResponse>('/voice/converse', { method: 'POST', body: JSON.stringify(payload) }),

  getVoiceTTSUrl: (text: string, lang: string) =>
    `${API_BASE}/voice/tts?lang=${encodeURIComponent(lang)}&text=${encodeURIComponent(text.slice(0, 1800))}`,

  getPersonas: () =>
    req<{
      personas: PersonaDef[]
      states: string[]
      myscheme_categories: MySchemeCategory[]
      reference_portals: ReferencePortal[]
      demo_profiles: DemoProfile[]
      total_schemes: number
    }>('/personas'),

  getUpcoming: (params?: { persona?: string; myscheme_category?: string }) => {
    const q = new URLSearchParams()
    if (params?.persona && params.persona !== 'all') q.set('persona', params.persona)
    if (params?.myscheme_category && params.myscheme_category !== 'all') q.set('myscheme_category', params.myscheme_category)
    const qs = q.toString()
    return req<{ count: number; schemes: Scheme[] }>(`/upcoming${qs ? `?${qs}` : ''}`)
  },

  getFundsSummary: () => req<FundsSummaryResponse>('/funds/summary'),

  getCategories: () => req<{ categories: MySchemeCategory[]; reference_portals: ReferencePortal[] }>('/categories'),

  getSchemes: (params?: {
    persona?: string
    state?: string
    level?: string
    benefit_type?: string
    myscheme_category?: string
    scheme_status?: string
    source_portal?: string
    search?: string
  }) => {
    const q = new URLSearchParams()
    if (params) {
      Object.entries(params).forEach(([k, v]) => {
        if (v && v !== 'all') q.set(k, v)
      })
    }
    const qs = q.toString()
    return req<{ count: number; schemes: Scheme[] }>(`/schemes${qs ? `?${qs}` : ''}`)
  },

  discover: (payload: {
    persona: string
    profile: Record<string, any>
    include_cross_persona?: boolean
    log_session?: boolean
  }) => req<DiscoveryResponse>('/discover', { method: 'POST', body: JSON.stringify(payload) }),

  analyzeNLP: (payload: { query: string; existing_profile?: Record<string, any>; include_cross_persona?: boolean }) =>
    req<NLPAnalyzeResponse>('/nlp/analyze', { method: 'POST', body: JSON.stringify(payload) }),

  askNLP: (payload: { question: string; scheme_slug?: string; profile?: Record<string, any> }) =>
    req<{ answer: string; source_scheme: string | null; intent: string }>('/nlp/ask', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  simulate: (payload: {
    persona: string
    base_profile: Record<string, any>
    parameter: string
    values: (number | string)[]
  }) =>
    req<{
      persona: string
      parameter: string
      points: {
        value: number | string
        eligible_count: number
        almost_eligible_count: number
        total_annual_inr: number
        total_five_year_inr: number
        unlocked_names: string[]
      }[]
    }>('/simulate', { method: 'POST', body: JSON.stringify(payload) }),

  compare: (payload: { slugs: string[]; profile: Record<string, any> }) =>
    req<{ items: any[]; stacking: any }>('/compare', { method: 'POST', body: JSON.stringify(payload) }),

  saveProfile: (payload: { id: string; display_name: string; persona: string; state?: string; attributes: Record<string, any> }) =>
    req<any>('/profiles', { method: 'POST', body: JSON.stringify(payload) }),

  getBookmarks: (profileId: string) =>
    req<{ count: number; bookmarks: BookmarkRecord[] }>(`/bookmarks/${encodeURIComponent(profileId)}`),

  addBookmark: (payload: {
    profile_id: string
    scheme_slug: string
    status?: string
    checked_documents?: string[]
    notes?: string
  }) => req<any>('/bookmarks', { method: 'POST', body: JSON.stringify(payload) }),

  updateBookmark: (id: string, payload: { status?: string; checked_documents?: string[]; notes?: string }) =>
    req<any>(`/bookmarks/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),

  deleteBookmark: (id: string) => req<{ deleted: boolean }>(`/bookmarks/${id}`, { method: 'DELETE' }),

  analytics: () => req<AnalyticsSummary>('/analytics/summary'),

  feedback: (payload: { scheme_slug: string; helpful: boolean; comment?: string }) =>
    req<{ ok: boolean }>('/feedback', { method: 'POST', body: JSON.stringify(payload) }),

  authRegister: (payload: {
    user_id: string
    full_name: string
    password: string
    email?: string
    mobile?: string
    persona: string
    state?: string
    preferred_language?: string
    attributes?: Record<string, any>
  }) => req<{ token: string; user: AuthUser }>('/auth/register', { method: 'POST', body: JSON.stringify(payload) }),

  authLogin: (payload: { user_id: string; password: string }) =>
    req<{ token: string; user: AuthUser }>('/auth/login', { method: 'POST', body: JSON.stringify(payload) }),

  authMe: () => req<{ user: AuthUser }>('/auth/me'),

  authUpdateProfile: (payload: {
    full_name?: string
    email?: string
    mobile?: string
    persona?: string
    state?: string
    preferred_language?: string
    bio?: string
    avatar_color?: string
    attributes?: Record<string, any>
  }) => req<{ user: AuthUser }>('/auth/profile', { method: 'PATCH', body: JSON.stringify(payload) }),

  authChangePassword: (payload: { current_password: string; new_password: string }) =>
    req<{ ok: boolean; message: string }>('/auth/change-password', { method: 'POST', body: JSON.stringify(payload) }),

  authForgotPassword: (payload: { user_id: string }) =>
    req<{
      found: boolean
      is_demo?: boolean
      masked_email?: string | null
      masked_mobile?: string | null
      message: string
    }>('/auth/forgot-password', { method: 'POST', body: JSON.stringify(payload) }),
}
