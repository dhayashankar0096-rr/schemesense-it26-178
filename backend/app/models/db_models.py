import uuid
from datetime import datetime, timezone
from sqlalchemy import Boolean, DateTime, Float, ForeignKey, Integer, JSON, String, Text, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base


def _utcnow():
    return datetime.now(timezone.utc)


def _uuid_str():
    return str(uuid.uuid4())


class Scheme(Base):
    __tablename__ = "schemes"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid_str)
    scheme_code: Mapped[str | None] = mapped_column(String(60), nullable=True)
    slug: Mapped[str] = mapped_column(String(120), unique=True, index=True, nullable=False)
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    short_name: Mapped[str | None] = mapped_column(String(80), nullable=True)
    summary: Mapped[str] = mapped_column(Text, nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    ministry: Mapped[str] = mapped_column(String(255), nullable=False)
    department: Mapped[str | None] = mapped_column(String(255), nullable=True)
    implementing_agency: Mapped[str | None] = mapped_column(String(255), nullable=True)
    source_portal: Mapped[str] = mapped_column(String(60), default="myScheme")
    myscheme_category: Mapped[str] = mapped_column(String(120), index=True, default="Social Welfare & Empowerment")
    level: Mapped[str] = mapped_column(String(25), index=True, nullable=False)  # central | state | centrally_sponsored
    states: Mapped[list] = mapped_column(JSON, default=lambda: ["ALL"])
    primary_persona: Mapped[str] = mapped_column(String(40), index=True, nullable=False)
    personas: Mapped[list] = mapped_column(JSON, default=list)
    category: Mapped[str] = mapped_column(String(80), nullable=False)
    benefit_type: Mapped[str] = mapped_column(String(40), index=True, nullable=False)
    benefit_summary: Mapped[str] = mapped_column(String(255), nullable=False)
    benefit_formula: Mapped[dict] = mapped_column(JSON, default=dict)
    eligibility_rules: Mapped[dict] = mapped_column(JSON, default=dict)
    exclusions: Mapped[list] = mapped_column(JSON, default=list)
    documents_required: Mapped[list] = mapped_column(JSON, default=list)
    application_steps: Mapped[list] = mapped_column(JSON, default=list)
    faqs: Mapped[list] = mapped_column(JSON, default=list)
    fund_details: Mapped[dict] = mapped_column(JSON, default=dict)
    keywords: Mapped[list] = mapped_column(JSON, default=list)
    target_skills_or_sectors: Mapped[list] = mapped_column(JSON, default=list)
    stacking_group: Mapped[str | None] = mapped_column(String(60), nullable=True)
    mutually_exclusive_with: Mapped[list] = mapped_column(JSON, default=list)
    application_mode: Mapped[str] = mapped_column(String(60), default="Both (Online + CSC/Bank)")
    helpline: Mapped[str | None] = mapped_column(String(255), nullable=True)
    official_url: Mapped[str] = mapped_column(String(500), nullable=False)
    reference_urls: Mapped[list] = mapped_column(JSON, default=list)
    scheme_status: Mapped[str] = mapped_column(String(30), index=True, default="active")  # active | upcoming | window_opening_soon
    expected_launch: Mapped[str] = mapped_column(String(160), default="Live — Active")
    deadline_info: Mapped[str] = mapped_column(String(160), default="Open year-round")
    launch_year: Mapped[int | None] = mapped_column(Integer, nullable=True)
    is_featured: Mapped[bool] = mapped_column(Boolean, default=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, onupdate=_utcnow)


class UserProfile(Base):
    __tablename__ = "user_profiles"

    id: Mapped[str] = mapped_column(String(64), primary_key=True, default=_uuid_str)
    display_name: Mapped[str] = mapped_column(String(120), nullable=False)
    email: Mapped[str | None] = mapped_column(String(255), nullable=True)
    persona: Mapped[str] = mapped_column(String(40), index=True, nullable=False)
    state: Mapped[str | None] = mapped_column(String(80), index=True, nullable=True)
    attributes: Mapped[dict] = mapped_column(JSON, default=dict)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, onupdate=_utcnow)


class SavedScheme(Base):
    __tablename__ = "saved_schemes"
    __table_args__ = (UniqueConstraint("profile_id", "scheme_slug", name="uq_profile_scheme"),)

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid_str)
    profile_id: Mapped[str] = mapped_column(String(64), ForeignKey("user_profiles.id", ondelete="CASCADE"), index=True)
    scheme_slug: Mapped[str] = mapped_column(String(120), ForeignKey("schemes.slug", ondelete="CASCADE"))
    status: Mapped[str] = mapped_column(String(30), default="saved")
    checked_documents: Mapped[list] = mapped_column(JSON, default=list)
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, onupdate=_utcnow)


class DiscoveryLog(Base):
    __tablename__ = "discovery_logs"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid_str)
    query_text: Mapped[str | None] = mapped_column(Text, nullable=True)
    detected_persona: Mapped[str] = mapped_column(String(40), index=True, nullable=False)
    confidence: Mapped[float | None] = mapped_column(Float, nullable=True)
    extracted_entities: Mapped[dict] = mapped_column(JSON, default=dict)
    eligible_count: Mapped[int] = mapped_column(Integer, default=0)
    almost_eligible_count: Mapped[int] = mapped_column(Integer, default=0)
    total_estimated_annual_inr: Mapped[float] = mapped_column(Float, default=0.0)
    source: Mapped[str] = mapped_column(String(20), default="rule_engine")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)


class SchemeFeedback(Base):
    __tablename__ = "scheme_feedback"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid_str)
    scheme_slug: Mapped[str] = mapped_column(String(120), ForeignKey("schemes.slug", ondelete="CASCADE"))
    helpful: Mapped[bool] = mapped_column(Boolean, nullable=False)
    comment: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)


class UserAccount(Base):
    __tablename__ = "user_accounts"

    id: Mapped[str] = mapped_column(String(64), primary_key=True, default=_uuid_str)
    user_id_code: Mapped[str] = mapped_column(String(120), unique=True, index=True, nullable=False)
    full_name: Mapped[str] = mapped_column(String(120), nullable=False)
    email: Mapped[str | None] = mapped_column(String(255), index=True, nullable=True)
    mobile: Mapped[str | None] = mapped_column(String(24), index=True, nullable=True)
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    persona: Mapped[str] = mapped_column(String(40), index=True, default="student")
    state: Mapped[str | None] = mapped_column(String(80), nullable=True)
    preferred_language: Mapped[str] = mapped_column(String(16), default="en")
    bio: Mapped[str | None] = mapped_column(Text, nullable=True)
    avatar_color: Mapped[str] = mapped_column(String(20), default="#1D4ED8")
    is_demo: Mapped[bool] = mapped_column(Boolean, default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, onupdate=_utcnow)
    last_login_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
