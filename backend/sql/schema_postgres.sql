-- =============================================================================
-- IT26-178: SchemeSense — Government Scheme Eligibility, Upcoming & Fund Discovery
-- PostgreSQL 16 Production Schema (Enriched v2 — DFS, India.gov.in, myScheme)
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Government Schemes Catalog (Full Enriched Columns)
CREATE TABLE IF NOT EXISTS schemes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    scheme_code VARCHAR(60),
    slug VARCHAR(120) UNIQUE NOT NULL,
    name VARCHAR(255) NOT NULL,
    short_name VARCHAR(80),
    summary TEXT NOT NULL,
    description TEXT NOT NULL,
    ministry VARCHAR(255) NOT NULL,
    department VARCHAR(255),
    implementing_agency VARCHAR(255),
    source_portal VARCHAR(60) DEFAULT 'myScheme',
    myscheme_category VARCHAR(120) NOT NULL DEFAULT 'Social Welfare & Empowerment',
    level VARCHAR(25) NOT NULL CHECK (level IN ('central', 'state', 'centrally_sponsored')),
    states JSONB NOT NULL DEFAULT '["ALL"]'::jsonb,
    primary_persona VARCHAR(40) NOT NULL,
    personas JSONB NOT NULL DEFAULT '[]'::jsonb,
    category VARCHAR(80) NOT NULL,
    benefit_type VARCHAR(40) NOT NULL,
    benefit_summary VARCHAR(255) NOT NULL,
    benefit_formula JSONB NOT NULL DEFAULT '{}'::jsonb,
    eligibility_rules JSONB NOT NULL DEFAULT '{}'::jsonb,
    exclusions JSONB NOT NULL DEFAULT '[]'::jsonb,
    documents_required JSONB NOT NULL DEFAULT '[]'::jsonb,
    application_steps JSONB NOT NULL DEFAULT '[]'::jsonb,
    faqs JSONB NOT NULL DEFAULT '[]'::jsonb,
    fund_details JSONB NOT NULL DEFAULT '{}'::jsonb,
    keywords JSONB NOT NULL DEFAULT '[]'::jsonb,
    target_skills_or_sectors JSONB NOT NULL DEFAULT '[]'::jsonb,
    stacking_group VARCHAR(60),
    mutually_exclusive_with JSONB NOT NULL DEFAULT '[]'::jsonb,
    application_mode VARCHAR(60) DEFAULT 'Both (Online + CSC/Bank)',
    helpline VARCHAR(255),
    official_url VARCHAR(500) NOT NULL,
    reference_urls JSONB NOT NULL DEFAULT '[]'::jsonb,
    scheme_status VARCHAR(30) NOT NULL DEFAULT 'active'
        CHECK (scheme_status IN ('active', 'upcoming', 'window_opening_soon')),
    expected_launch VARCHAR(160) DEFAULT 'Live — Active',
    deadline_info VARCHAR(160) DEFAULT 'Open year-round',
    launch_year INT,
    is_featured BOOLEAN DEFAULT FALSE,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_schemes_primary_persona ON schemes(primary_persona);
CREATE INDEX IF NOT EXISTS idx_schemes_status ON schemes(scheme_status);
CREATE INDEX IF NOT EXISTS idx_schemes_myscheme_cat ON schemes(myscheme_category);
CREATE INDEX IF NOT EXISTS idx_schemes_level ON schemes(level);
CREATE INDEX IF NOT EXISTS idx_schemes_benefit_type ON schemes(benefit_type);
CREATE INDEX IF NOT EXISTS idx_schemes_personas_gin ON schemes USING GIN (personas);
CREATE INDEX IF NOT EXISTS idx_schemes_states_gin ON schemes USING GIN (states);
CREATE INDEX IF NOT EXISTS idx_schemes_keywords_gin ON schemes USING GIN (keywords);
CREATE INDEX IF NOT EXISTS idx_schemes_rules_gin ON schemes USING GIN (eligibility_rules);
CREATE INDEX IF NOT EXISTS idx_schemes_fund_gin ON schemes USING GIN (fund_details);

-- 2. User Persona Profiles
CREATE TABLE IF NOT EXISTS user_profiles (
    id VARCHAR(64) PRIMARY KEY,
    display_name VARCHAR(120) NOT NULL,
    email VARCHAR(255),
    persona VARCHAR(40) NOT NULL,
    state VARCHAR(80),
    attributes JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Saved / Bookmarked Schemes & Application Tracker
CREATE TABLE IF NOT EXISTS saved_schemes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    profile_id VARCHAR(64) NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,
    scheme_slug VARCHAR(120) NOT NULL REFERENCES schemes(slug) ON DELETE CASCADE,
    status VARCHAR(30) NOT NULL DEFAULT 'saved'
        CHECK (status IN ('saved', 'collecting_docs', 'applied', 'approved')),
    checked_documents JSONB NOT NULL DEFAULT '[]'::jsonb,
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE (profile_id, scheme_slug)
);

-- 4. Anonymized Discovery & NLP Analytics Logs
CREATE TABLE IF NOT EXISTS discovery_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    query_text TEXT,
    detected_persona VARCHAR(40) NOT NULL,
    confidence NUMERIC(5, 4),
    extracted_entities JSONB NOT NULL DEFAULT '{}'::jsonb,
    eligible_count INT DEFAULT 0,
    almost_eligible_count INT DEFAULT 0,
    total_estimated_annual_inr NUMERIC(14, 2) DEFAULT 0,
    source VARCHAR(20) NOT NULL DEFAULT 'rule_engine'
        CHECK (source IN ('rule_engine', 'nlp_search', 'simulator', 'demo')),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. Accuracy & User Feedback
CREATE TABLE IF NOT EXISTS scheme_feedback (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    scheme_slug VARCHAR(120) NOT NULL REFERENCES schemes(slug) ON DELETE CASCADE,
    helpful BOOLEAN NOT NULL,
    comment TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);
