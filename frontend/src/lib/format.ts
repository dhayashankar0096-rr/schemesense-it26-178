export function formatINR(amount: number | undefined | null, compact = false): string {
  const n = Number(amount || 0)
  if (Number.isNaN(n)) return '₹0'
  if (compact) {
    if (n >= 10000000) return `₹${(n / 10000000).toFixed(2).replace(/\.00$/, '')} Cr`
    if (n >= 100000) return `₹${(n / 100000).toFixed(2).replace(/\.00$/, '')}L`
    if (n >= 1000) return `₹${(n / 1000).toFixed(n % 1000 === 0 ? 0 : 1)}k`
  }
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(n)
}

export function formatCrores(cr: number | undefined | null): string {
  const n = Number(cr || 0)
  if (!n || Number.isNaN(n)) return 'Credit / Revolving'
  if (n >= 100000) return `₹${(n / 100000).toFixed(2)} Lakh Cr`
  return `₹${new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(Math.round(n))} Cr`
}

export function getOrCreateProfileId(): string {
  const key = 'schemesense_profile_id'
  let id = localStorage.getItem(key)
  if (!id) {
    id = `citizen-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
    localStorage.setItem(key, id)
  }
  return id
}

export const BENEFIT_TYPE_LABELS: Record<string, { label: string; badgeClass: string }> = {
  scholarship: { label: 'Scholarship', badgeClass: 'bg-blue-50 text-blue-700 border-blue-200' },
  direct_cash: { label: 'Direct Cash / DBT', badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  subsidy: { label: 'Subsidy', badgeClass: 'bg-amber-50 text-amber-800 border-amber-200' },
  loan_subsidy: { label: 'Loan Relief', badgeClass: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
  insurance: { label: 'Insurance Cover', badgeClass: 'bg-violet-50 text-violet-700 border-violet-200' },
  pension: { label: 'Pension', badgeClass: 'bg-teal-50 text-teal-700 border-teal-200' },
  stipend: { label: 'Paid Stipend', badgeClass: 'bg-cyan-50 text-cyan-800 border-cyan-200' },
  training: { label: 'Training / Skill', badgeClass: 'bg-sky-50 text-sky-800 border-sky-200' },
}

export const PERSONA_COLORS: Record<string, string> = {
  student: '#2563EB',
  farmer: '#059669',
  skills: '#0284C7',
  finance: '#4F46E5',
  women: '#DB2777',
  msme: '#D97706',
  worker: '#0D9488',
  senior: '#7C3AED',
}

export const DEFAULT_PROFILE_BY_PERSONA: Record<string, Record<string, any>> = {
  student: {
    persona: 'student',
    state: 'Tamil Nadu',
    education_level: 'ug',
    stream: 'engineering',
    marks_percent: 84,
    institution_type: 'government',
    studied_govt_school: true,
    is_first_gen: true,
    has_gate_gpat: false,
    is_hosteller: true,
    annual_income: 180000,
    age: 19,
    gender: 'male',
    category: 'obc',
    residence: 'rural',
    is_minority: false,
    has_disability: false,
    is_income_taxpayer: false,
  },
  farmer: {
    persona: 'farmer',
    state: 'Tamil Nadu',
    land_acres: 2.2,
    land_ownership: 'owner',
    crop_type: 'paddy',
    irrigation_type: 'borewell',
    annual_income: 95000,
    age: 38,
    gender: 'male',
    category: 'obc',
    is_income_taxpayer: false,
    has_kcc: false,
    is_fpo_member: false,
    is_bpl: true,
    residence: 'rural',
  },
  skills: {
    persona: 'skills',
    state: 'Tamil Nadu',
    age: 22,
    education_level: 'ug',
    skill_sector: 'ai_it',
    residence: 'urban',
    annual_income: 240000,
    category: 'obc',
    is_first_time_worker: true,
    is_income_taxpayer: false,
  },
  finance: {
    persona: 'finance',
    state: 'Tamil Nadu',
    age: 29,
    annual_income: 420000,
    gender: 'male',
    category: 'general',
    has_bank_account: true,
    has_minor_child: true,
    has_girl_child_under_10: true,
    is_income_taxpayer: false,
  },
  women: {
    persona: 'women',
    state: 'Tamil Nadu',
    age: 34,
    gender: 'female',
    annual_income: 140000,
    residence: 'rural',
    category: 'obc',
    has_girl_child_under_10: true,
    is_shg_member: true,
    is_bpl: true,
    is_income_taxpayer: false,
  },
  msme: {
    persona: 'msme',
    state: 'Tamil Nadu',
    business_stage: 'idea_new',
    residence: 'rural',
    age: 29,
    annual_income: 350000,
    gender: 'male',
    category: 'obc',
    has_udyam: false,
    is_income_taxpayer: false,
  },
  worker: {
    persona: 'worker',
    state: 'Tamil Nadu',
    age: 32,
    annual_income: 130000,
    residence: 'rural',
    occupation_type: 'artisan',
    category: 'obc',
    is_bpl: true,
    is_income_taxpayer: false,
  },
  senior: {
    persona: 'senior',
    state: 'Tamil Nadu',
    age: 71,
    annual_income: 150000,
    residence: 'urban',
    category: 'general',
    is_bpl: true,
    owns_pucca_house: false,
    is_retired: true,
    has_disability: false,
    is_income_taxpayer: false,
  },
}

export function formatEntityValue(key: string, value: any): string {
  if (key === 'annual_income') return formatINR(Number(value), true)
  if (key === 'land_acres') return `${value} acres`
  if (key === 'marks_percent') return `${value}%`
  if (typeof value === 'boolean') return value ? 'Yes' : 'No'
  if (Array.isArray(value)) return value.join(', ')
  return String(value).replace(/_/g, ' ')
}

export function humanizeKey(key: string): string {
  const map: Record<string, string> = {
    state: 'State / UT',
    annual_income: 'Annual Income',
    land_acres: 'Landholding',
    land_ownership: 'Ownership',
    crop_type: 'Crop / Activity',
    irrigation_type: 'Irrigation',
    education_level: 'Education',
    stream: 'Stream',
    marks_percent: 'Marks',
    institution_type: 'Institution',
    studied_govt_school: 'Govt School',
    is_first_gen: 'First Gen',
    has_gate_gpat: 'GATE / GPAT',
    is_hosteller: 'Hosteller',
    has_disability: 'Disability',
    is_minority: 'Minority',
    has_kcc: 'Has KCC',
    is_fpo_member: 'FPO Member',
    is_shg_member: 'SHG Member',
    has_girl_child_under_10: 'Girl Child <10',
    has_minor_child: 'Minor Child',
    has_bank_account: 'Bank Account',
    is_first_time_worker: 'First Job',
    skill_sector: 'Skill Sector',
    owns_pucca_house: 'Pucca House',
    is_bpl: 'BPL Card',
    business_stage: 'Business Stage',
    occupation_type: 'Work Type',
    has_udyam: 'Udyam',
    is_retired: 'Retired',
    intents: 'Looking For',
  }
  return map[key] || key.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
}

export function getStatusLabel(status: string): string {
  const map: Record<string, string> = {
    saved: 'Saved',
    collecting_docs: 'Collecting Docs',
    applied: 'Applied',
    approved: 'Approved',
  }
  return map[status] || status
}
