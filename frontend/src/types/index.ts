export type PersonaId =
  | 'student'
  | 'farmer'
  | 'skills'
  | 'finance'
  | 'women'
  | 'msme'
  | 'worker'
  | 'senior'
  | 'all'

export interface FieldOption {
  value: string
  label: string
}

export interface FormFieldDef {
  key: string
  label: string
  type: 'select' | 'number' | 'boolean'
  options?: FieldOption[]
  min?: number
  max?: number
  step?: number
  placeholder?: string
}

export interface FormSection {
  id: string
  title: string
  fields: FormFieldDef[]
}

export interface MySchemeCategory {
  id: string
  short: string
  official_count: number
  local_count?: number
}

export interface ReferencePortal {
  id: string
  name: string
  url: string
  scope: string
}

export interface PersonaDef {
  id: Exclude<PersonaId, 'all'>
  label: string
  short_label: string
  tagline: string
  description: string
  accent: string
  accent_soft: string
  accent_border: string
  icon: string
  primary_metric_label: string
  hero_prompt: string
  quick_tags: string[]
  is_primary_featured: boolean
  scheme_count: number
  form_sections: FormSection[]
}

export interface DemoProfile {
  id: string
  label: string
  badge: string
  summary: string
  persona: Exclude<PersonaId, 'all'>
  attributes: Record<string, any>
}

export interface FundDetails {
  fiscal_year?: string
  annual_budget_cr?: number
  total_outlay_cr?: number | null
  funding_pattern?: string
  disbursement_mode?: string
  beneficiaries_covered?: string
  unit_entitlement?: string
  budget_source?: string
}

export interface SchemeFaq {
  q: string
  a: string
}

export interface RefLink {
  label: string
  url: string
}

export interface Scheme {
  id: string
  scheme_code?: string
  slug: string
  name: string
  short_name?: string
  summary: string
  description: string
  ministry: string
  department?: string
  implementing_agency?: string
  source_portal: string
  myscheme_category: string
  level: 'central' | 'state' | 'centrally_sponsored'
  states: string[]
  primary_persona: Exclude<PersonaId, 'all'>
  personas: string[]
  category: string
  benefit_type: string
  benefit_summary: string
  benefit_formula: Record<string, any>
  eligibility_rules: {
    hard?: any[]
    soft?: any[]
  }
  exclusions: string[]
  documents_required: string[]
  application_steps: string[]
  faqs: SchemeFaq[]
  fund_details: FundDetails
  keywords: string[]
  target_skills_or_sectors: string[]
  stacking_group?: string | null
  mutually_exclusive_with: string[]
  application_mode: string
  helpline?: string
  official_url: string
  reference_urls: RefLink[]
  scheme_status: 'active' | 'upcoming' | 'window_opening_soon'
  expected_launch: string
  deadline_info: string
  launch_year?: number | null
  is_featured: boolean
}

export interface EvaluationResult {
  status: 'eligible' | 'almost_eligible' | 'ineligible'
  match_score: number
  passed_criteria: string[]
  failed_criteria: string[]
  missing_criteria: string[]
  missing_fields: string[]
  improvement_tip: string | null
  hard_passed_count: number
  hard_total_count: number
}

export interface BenefitEstimate {
  kind: string
  annual_inr: number
  one_time_inr: number
  five_year_inr: number
  credit_limit_inr: number
  coverage_inr: number
  note: string
}

export interface EvaluatedSchemeItem {
  scheme: Scheme
  evaluation: EvaluationResult
  benefit: BenefitEstimate
  nlp_relevance?: number
  hybrid_score?: number
}

export interface StackingConflict {
  scheme_a: string
  slug_a: string
  scheme_b: string
  slug_b: string
  reason: string
  recommended: string
}

export interface StackingSummary {
  stackable_count: number
  stackable_slugs: string[]
  conflicts: StackingConflict[]
  total_annual_inr: number
  total_five_year_inr: number
  total_credit_limit_inr: number
  total_coverage_inr: number
}

export interface DiscoveryResponse {
  persona: string
  evaluated_count: number
  eligible_count: number
  almost_eligible_count: number
  ineligible_count: number
  stacking: StackingSummary
  eligible: EvaluatedSchemeItem[]
  almost_eligible: EvaluatedSchemeItem[]
  ineligible: EvaluatedSchemeItem[]
}

export interface NLPAnalyzeResponse {
  query: string
  detected_persona: PersonaId
  confidence: number
  persona_scores: Record<string, number>
  extracted_entities: Record<string, any>
  merged_profile: Record<string, any>
  nlp_backend: string
  discovery: DiscoveryResponse
}

export interface BookmarkRecord {
  id: string
  profile_id: string
  scheme_slug: string
  status: 'saved' | 'collecting_docs' | 'applied' | 'approved'
  checked_documents: string[]
  notes?: string | null
  scheme: Scheme
  updated_at?: string | null
}

export interface FundSchemeRow {
  slug: string
  scheme_code?: string
  name: string
  short_name: string
  primary_persona: string
  myscheme_category: string
  source_portal: string
  scheme_status: string
  ministry: string
  level: string
  annual_budget_cr: number
  total_outlay_cr: number | null
  funding_pattern: string
  disbursement_mode: string
  beneficiaries_covered: string
  unit_entitlement: string
  fiscal_year: string
  budget_source: string
  official_url: string
}

export interface FundsSummaryResponse {
  fiscal_year: string
  total_schemes: number
  funded_with_budget_count: number
  total_annual_budget_cr: number
  total_multi_year_outlay_cr: number
  by_persona: {
    persona: string
    scheme_count: number
    annual_budget_cr: number
    total_outlay_cr: number
    upcoming_count: number
  }[]
  by_category: {
    category: string
    scheme_count: number
    annual_budget_cr: number
    total_outlay_cr: number
  }[]
  schemes: FundSchemeRow[]
}

export interface AnalyticsSummary {
  database_dialect: string
  total_schemes: number
  active_schemes: number
  upcoming_schemes: number
  student_schemes: number
  farmer_schemes: number
  total_profiles: number
  total_saved_schemes: number
  total_discovery_sessions: number
  avg_nlp_confidence: number
  by_persona: { persona: string; count: number; avg_annual_inr: number }[]
  by_level: { level: string; count: number }[]
  by_source_portal: { portal: string; count: number }[]
  by_benefit_type: { type: string; raw_type: string; count: number }[]
  by_myscheme_category: MySchemeCategory[]
  top_rule_fields: { field: string; count: number }[]
  sessions_by_persona: { persona: string; count: number }[]
  recent_sessions: {
    id: string
    query_text: string
    detected_persona: string
    confidence: number | null
    eligible_count: number
    total_estimated_annual_inr: number
    source: string
    created_at: string | null
  }[]
}

export type AppView =
  | 'home'
  | 'portal'
  | 'upcoming'
  | 'funds'
  | 'assistant'
  | 'simulator'
  | 'saved'
  | 'analytics'
  | 'login'
  | 'profile'

export interface AuthUser {
  id: string
  user_id_code: string
  full_name: string
  email: string | null
  mobile: string | null
  persona: Exclude<PersonaId, 'all'>
  state: string | null
  preferred_language: string
  bio: string
  avatar_color: string
  is_demo: boolean
  saved_count: number
  attributes: Record<string, any>
  created_at: string | null
  last_login_at: string | null
}

export interface IndianLanguage {
  code: string
  name: string
  native_name: string
  speech_code: string
  translate_code: string
  tts_code: string
  script: string
  font_family: string
  rtl: boolean
  region: string
  sample_prompts: string[]
}

export interface VoiceSection {
  key: string
  title: string
  body: string
}

export interface VoiceRelatedScheme {
  slug: string
  name: string
  short_name: string
  primary_persona: string
  benefit_summary: string
  official_url: string
  helpline?: string | null
  match_score: number
  status: string
}

export interface VoiceConverseResponse {
  language: string
  language_name: string
  speech_code: string
  tts_code: string
  rtl: boolean
  translated_input: boolean
  translated_output: boolean
  query_original: string
  query_english: string
  detected_persona: string
  confidence: number
  extracted_entities: Record<string, any>
  merged_profile: Record<string, any>
  headline: string
  spoken_text: string
  sections: VoiceSection[]
  related_schemes: VoiceRelatedScheme[]
}
