from __future__ import annotations

from typing import Any
from pydantic import BaseModel, Field


class DiscoverRequest(BaseModel):
    persona: str | None = None
    profile: dict[str, Any] = Field(default_factory=dict)
    include_cross_persona: bool = False
    log_session: bool = True


class NLPAnalyzeRequest(BaseModel):
    query: str = Field(..., min_length=2, max_length=1000)
    existing_profile: dict[str, Any] = Field(default_factory=dict)
    include_cross_persona: bool = False


class NLPAskRequest(BaseModel):
    question: str = Field(..., min_length=2, max_length=800)
    scheme_slug: str | None = None
    profile: dict[str, Any] = Field(default_factory=dict)


class SimulateRequest(BaseModel):
    persona: str
    base_profile: dict[str, Any]
    parameter: str  # annual_income | land_acres | marks_percent | age
    values: list[Any]


class CompareRequest(BaseModel):
    slugs: list[str] = Field(..., min_length=2, max_length=4)
    profile: dict[str, Any] = Field(default_factory=dict)


class ProfileCreateRequest(BaseModel):
    id: str | None = None
    display_name: str = Field(..., min_length=1, max_length=120)
    email: str | None = None
    persona: str
    state: str | None = None
    attributes: dict[str, Any] = Field(default_factory=dict)


class BookmarkCreateRequest(BaseModel):
    profile_id: str
    scheme_slug: str
    status: str = "saved"
    checked_documents: list[str] = Field(default_factory=list)
    notes: str | None = None


class BookmarkUpdateRequest(BaseModel):
    status: str | None = None
    checked_documents: list[str] | None = None
    notes: str | None = None


class FeedbackRequest(BaseModel):
    scheme_slug: str
    helpful: bool
    comment: str | None = None


class TranslateBatchRequest(BaseModel):
    texts: list[str] = Field(..., min_length=1, max_length=120)
    target_lang: str = "en"
    source_lang: str = "en"


class VoiceConverseRequest(BaseModel):
    text: str = Field(..., min_length=1, max_length=1200)
    language: str = "en"
    profile: dict[str, Any] = Field(default_factory=dict)
    scheme_slug: str | None = None


class AuthRegisterRequest(BaseModel):
    user_id: str = Field(..., min_length=3, max_length=120)
    full_name: str = Field(..., min_length=2, max_length=120)
    password: str = Field(..., min_length=6, max_length=128)
    email: str | None = Field(default=None, max_length=255)
    mobile: str | None = Field(default=None, max_length=24)
    persona: str = "student"
    state: str | None = None
    preferred_language: str = "en"
    attributes: dict[str, Any] = Field(default_factory=dict)


class AuthLoginRequest(BaseModel):
    user_id: str = Field(..., min_length=3, max_length=120)
    password: str = Field(..., min_length=1, max_length=128)


class AuthProfileUpdateRequest(BaseModel):
    full_name: str | None = Field(default=None, min_length=2, max_length=120)
    email: str | None = Field(default=None, max_length=255)
    mobile: str | None = Field(default=None, max_length=24)
    persona: str | None = None
    state: str | None = None
    preferred_language: str | None = None
    bio: str | None = Field(default=None, max_length=500)
    avatar_color: str | None = Field(default=None, max_length=20)
    attributes: dict[str, Any] | None = None


class AuthChangePasswordRequest(BaseModel):
    current_password: str = Field(..., min_length=1, max_length=128)
    new_password: str = Field(..., min_length=6, max_length=128)


class AuthForgotPasswordRequest(BaseModel):
    user_id: str = Field(..., min_length=3, max_length=120)
