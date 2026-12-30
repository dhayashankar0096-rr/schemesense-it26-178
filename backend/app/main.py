"""FastAPI entrypoint for SchemeSense — Government Scheme Eligibility, Upcoming & Fund Discovery."""

from __future__ import annotations

import uuid
from contextlib import asynccontextmanager
from datetime import datetime, timezone
from typing import Any

from fastapi import Depends, FastAPI, Header, HTTPException, Query, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import Response
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.database import ACTIVE_DB_DIALECT, Base, SessionLocal, engine, get_db
from app.core.languages import INDIAN_LANGUAGES
from app.core.personas import DEMO_PROFILES, INDIAN_STATES, MYSCHEME_CATEGORIES, PERSONAS, REFERENCE_PORTALS
from app.models.db_models import DiscoveryLog, SavedScheme, Scheme, SchemeFeedback, UserAccount, UserProfile
from app.schemas.api_schemas import (
    AuthChangePasswordRequest,
    AuthForgotPasswordRequest,
    AuthLoginRequest,
    AuthProfileUpdateRequest,
    AuthRegisterRequest,
    BookmarkCreateRequest,
    BookmarkUpdateRequest,
    CompareRequest,
    DiscoverRequest,
    FeedbackRequest,
    NLPAnalyzeRequest,
    NLPAskRequest,
    ProfileCreateRequest,
    SimulateRequest,
    TranslateBatchRequest,
    VoiceConverseRequest,
)
from app.services.auth_service import (
    account_to_public,
    create_access_token,
    hash_password,
    mask_contact,
    normalize_identifier,
    seed_demo_accounts,
    verify_access_token,
    verify_password,
)
from app.services.benefit_engine import analyze_stacking, estimate_benefit, run_discovery, simulate_what_if
from app.services.db_service import compute_analytics, compute_funds_summary, scheme_to_dict, seed_schemes
from app.services.nlp_engine import (
    HAS_SKLEARN,
    SchemeRetriever,
    answer_question,
    classify_persona,
    extract_entities,
)
from app.services.rule_engine import evaluate_scheme
from app.services.translate_service import fetch_tts_mp3, translate_batch
from app.services.voice_service import build_voice_response

settings = get_settings()

_RETRIEVER: SchemeRetriever | None = None


def _get_all_schemes(db: Session) -> list[dict[str, Any]]:
    rows = db.query(Scheme).filter(Scheme.is_active.is_(True)).all()
    return [scheme_to_dict(r) for r in rows]


def _get_retriever(db: Session) -> SchemeRetriever:
    global _RETRIEVER
    if _RETRIEVER is None:
        _RETRIEVER = SchemeRetriever(_get_all_schemes(db))
    return _RETRIEVER


@asynccontextmanager
async def lifespan(_app: FastAPI):
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        if db.query(Scheme).count() < 90:
            seed_schemes(db)
        seed_demo_accounts(db)
        global _RETRIEVER
        _RETRIEVER = SchemeRetriever(_get_all_schemes(db))
    finally:
        db.close()
    yield
    engine.dispose()


app = FastAPI(
    title="SchemeSense API",
    description=(
        "Multilingual, AI-Voice-enabled Government Scheme Eligibility, Upcoming Launches & Fund Discovery API powered by "
        "a deterministic Rule Engine, Hybrid NLP Engine, FinTech Benefit Estimator, and PostgreSQL/SQLAlchemy."
    ),
    version="4.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Public stateless discovery API (credentials disabled)
    allow_credentials=False,
    allow_methods=["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["*"],
)


@app.middleware("http")
async def add_security_headers(request: Request, call_next):
    response = await call_next(request)
    response.headers.setdefault("X-Content-Type-Options", "nosniff")
    response.headers.setdefault("X-Frame-Options", "DENY")
    response.headers.setdefault("Referrer-Policy", "strict-origin-when-cross-origin")
    response.headers.setdefault("Permissions-Policy", "microphone=(self), camera=(), geolocation=()")
    return response


@app.get("/api/health")
def health(db: Session = Depends(get_db)):
    count = db.query(Scheme).count()
    return {
        "status": "ok",
        "app": settings.APP_NAME,
        "database": ACTIVE_DB_DIALECT,
        "nlp_engine": "scikit-learn TF-IDF + Lexicon NER" if HAS_SKLEARN else "pure-python TF cosine + Lexicon NER",
        "languages_supported": len(INDIAN_LANGUAGES),
        "scheme_count": count,
    }


@app.get("/api/languages")
def list_languages():
    return {"count": len(INDIAN_LANGUAGES), "languages": INDIAN_LANGUAGES}


@app.post("/api/translate")
def translate_texts(req: TranslateBatchRequest):
    return translate_batch(req.texts, target_lang=req.target_lang, source_lang=req.source_lang)


@app.post("/api/voice/converse")
def voice_converse(req: VoiceConverseRequest, db: Session = Depends(get_db)):
    schemes = _get_all_schemes(db)
    retriever = _get_retriever(db)
    result = build_voice_response(
        text=req.text,
        language=req.language,
        profile=req.profile,
        schemes=schemes,
        retriever=retriever,
        scheme_slug=req.scheme_slug,
    )
    db.add(
        DiscoveryLog(
            query_text=f"[{result['language']}] {req.text}",
            detected_persona=result["detected_persona"],
            confidence=result["confidence"],
            extracted_entities=result["extracted_entities"],
            eligible_count=len(result["related_schemes"]),
            almost_eligible_count=0,
            total_estimated_annual_inr=0.0,
            source="nlp_search",
        )
    )
    db.commit()
    return result


@app.get("/api/voice/tts")
def voice_tts(
    text: str = Query(..., min_length=1, max_length=2000),
    lang: str = Query(default="en"),
):
    audio = fetch_tts_mp3(text, lang)
    if not audio:
        raise HTTPException(status_code=503, detail="Cloud TTS unavailable; use browser speech synthesis fallback.")
    return Response(
        content=audio,
        media_type="audio/mpeg",
        headers={"Cache-Control": "public, max-age=3600"},
    )


@app.get("/api/personas")
def list_personas(db: Session = Depends(get_db)):
    schemes = _get_all_schemes(db)
    counts: dict[str, int] = {}
    for s in schemes:
        p = s["primary_persona"]
        counts[p] = counts.get(p, 0) + 1
    enriched = []
    for p in PERSONAS:
        enriched.append({**p, "scheme_count": counts.get(p["id"], 0)})
    return {
        "personas": enriched,
        "states": INDIAN_STATES,
        "myscheme_categories": MYSCHEME_CATEGORIES,
        "reference_portals": REFERENCE_PORTALS,
        "demo_profiles": DEMO_PROFILES,
        "total_schemes": len(schemes),
    }


@app.get("/api/upcoming")
def list_upcoming(
    persona: str | None = Query(default=None),
    myscheme_category: str | None = Query(default=None),
    db: Session = Depends(get_db),
):
    schemes = [
        s
        for s in _get_all_schemes(db)
        if s.get("scheme_status") in ("upcoming", "window_opening_soon")
    ]
    if persona and persona != "all":
        schemes = [s for s in schemes if s["primary_persona"] == persona or persona in (s.get("personas") or [])]
    if myscheme_category and myscheme_category != "all":
        schemes = [s for s in schemes if s.get("myscheme_category") == myscheme_category]
    return {"count": len(schemes), "schemes": schemes}


@app.get("/api/funds/summary")
def funds_summary(db: Session = Depends(get_db)):
    return compute_funds_summary(db)


@app.get("/api/categories")
def list_categories(db: Session = Depends(get_db)):
    schemes = _get_all_schemes(db)
    local_counts: dict[str, int] = {}
    for s in schemes:
        c = s.get("myscheme_category", "Social Welfare & Empowerment")
        local_counts[c] = local_counts.get(c, 0) + 1
    enriched = [{**c, "local_count": local_counts.get(c["id"], 0)} for c in MYSCHEME_CATEGORIES]
    return {"categories": enriched, "reference_portals": REFERENCE_PORTALS}


@app.get("/api/schemes")
def list_schemes(
    persona: str | None = Query(default=None),
    state: str | None = Query(default=None),
    level: str | None = Query(default=None),
    benefit_type: str | None = Query(default=None),
    myscheme_category: str | None = Query(default=None),
    scheme_status: str | None = Query(default=None),
    source_portal: str | None = Query(default=None),
    search: str | None = Query(default=None),
    include_cross_persona: bool = Query(default=False),
    db: Session = Depends(get_db),
):
    schemes = _get_all_schemes(db)
    if persona and persona != "all":
        if include_cross_persona:
            schemes = [s for s in schemes if persona in s["personas"] or s["primary_persona"] == persona]
        else:
            schemes = [s for s in schemes if s["primary_persona"] == persona]
    if state and state != "ALL":
        schemes = [s for s in schemes if "ALL" in s["states"] or state in s["states"]]
    if level and level != "all":
        schemes = [s for s in schemes if s["level"] == level]
    if benefit_type and benefit_type != "all":
        schemes = [s for s in schemes if s["benefit_type"] == benefit_type]
    if myscheme_category and myscheme_category != "all":
        schemes = [s for s in schemes if s.get("myscheme_category") == myscheme_category]
    if scheme_status and scheme_status != "all":
        schemes = [s for s in schemes if s.get("scheme_status") == scheme_status]
    if source_portal and source_portal != "all":
        schemes = [s for s in schemes if s.get("source_portal") == source_portal]
    if search and search.strip():
        q = search.strip().lower()
        retriever = _get_retriever(db)
        scores = retriever.score_query(q)
        schemes = [
            s
            for s in schemes
            if scores.get(s["slug"], 0) > 0.05
            or q in s["name"].lower()
            or q in s["summary"].lower()
            or q in " ".join(s["keywords"]).lower()
        ]
        schemes.sort(key=lambda x: scores.get(x["slug"], 0), reverse=True)
    return {"count": len(schemes), "schemes": schemes}


@app.get("/api/schemes/{slug}")
def get_scheme(slug: str, db: Session = Depends(get_db)):
    row = db.query(Scheme).filter(Scheme.slug == slug).first()
    if not row:
        raise HTTPException(status_code=404, detail="Scheme not found")
    return scheme_to_dict(row)


@app.post("/api/discover")
def discover(req: DiscoverRequest, db: Session = Depends(get_db)):
    schemes = _get_all_schemes(db)
    result = run_discovery(
        schemes=schemes,
        profile=req.profile,
        persona_filter=req.persona,
        include_cross_persona=req.include_cross_persona,
    )
    if req.log_session:
        db.add(
            DiscoveryLog(
                query_text=f"Persona portal filter: {result['persona']}",
                detected_persona=result["persona"],
                confidence=1.0,
                extracted_entities=req.profile,
                eligible_count=result["eligible_count"],
                almost_eligible_count=result["almost_eligible_count"],
                total_estimated_annual_inr=result["stacking"]["total_annual_inr"],
                source="rule_engine",
            )
        )
        db.commit()
    return result


@app.post("/api/nlp/analyze")
def nlp_analyze(req: NLPAnalyzeRequest, db: Session = Depends(get_db)):
    schemes = _get_all_schemes(db)
    persona, confidence, scores = classify_persona(req.query)
    entities = extract_entities(req.query)

    # Merge newly detected entities onto existing profile
    merged_profile = dict(req.existing_profile)
    merged_profile.update({k: v for k, v in entities.items() if k != "intents"})
    effective_persona = persona if persona != "all" else (req.existing_profile.get("persona") or "all")
    if effective_persona != "all":
        merged_profile["persona"] = effective_persona

    # Run deterministic Rule Engine inside the detected persona
    discovery = run_discovery(
        schemes=schemes,
        profile=merged_profile,
        persona_filter=effective_persona,
        include_cross_persona=req.include_cross_persona,
    )

    # Fuse TF-IDF semantic similarity with rule match score for ranked recommendations
    retriever = _get_retriever(db)
    sim_scores = retriever.score_query(req.query)
    intents = entities.get("intents") or []

    def _attach_nlp(bucket: list[dict[str, Any]]):
        for item in bucket:
            slug = item["scheme"]["slug"]
            sem = sim_scores.get(slug, 0.0)
            intent_boost = 0.0
            bt = item["scheme"]["benefit_type"]
            if "loan" in intents and bt == "loan_subsidy":
                intent_boost += 0.25
            if "scholarship" in intents and bt in ("scholarship", "stipend"):
                intent_boost += 0.25
            if "insurance" in intents and bt == "insurance":
                intent_boost += 0.25
            if "subsidy" in intents and bt == "subsidy":
                intent_boost += 0.25
            if "pension" in intents and bt == "pension":
                intent_boost += 0.25
            if "cash" in intents and bt == "direct_cash":
                intent_boost += 0.2
            if "training" in intents and bt in ("training", "stipend"):
                intent_boost += 0.2
            combined = round(min(100.0, item["evaluation"]["match_score"] * 0.65 + min(1.0, sem + intent_boost) * 35.0), 1)
            item["nlp_relevance"] = round(min(1.0, sem + intent_boost), 3)
            item["hybrid_score"] = combined
        bucket.sort(key=lambda x: x["hybrid_score"], reverse=True)

    _attach_nlp(discovery["eligible"])
    _attach_nlp(discovery["almost_eligible"])

    db.add(
        DiscoveryLog(
            query_text=req.query,
            detected_persona=effective_persona,
            confidence=confidence,
            extracted_entities=entities,
            eligible_count=discovery["eligible_count"],
            almost_eligible_count=discovery["almost_eligible_count"],
            total_estimated_annual_inr=discovery["stacking"]["total_annual_inr"],
            source="nlp_search",
        )
    )
    db.commit()

    return {
        "query": req.query,
        "detected_persona": effective_persona,
        "confidence": confidence,
        "persona_scores": scores,
        "extracted_entities": entities,
        "merged_profile": merged_profile,
        "nlp_backend": "scikit-learn TF-IDF" if HAS_SKLEARN else "token-cosine",
        "discovery": discovery,
    }


@app.post("/api/nlp/ask")
def nlp_ask(req: NLPAskRequest, db: Session = Depends(get_db)):
    schemes = _get_all_schemes(db)
    target = None
    evaluation = None
    if req.scheme_slug:
        target = next((s for s in schemes if s["slug"] == req.scheme_slug), None)
        if target:
            evaluation = evaluate_scheme(target, req.profile)
    return answer_question(req.question, target, evaluation, schemes)


@app.post("/api/simulate")
def simulate(req: SimulateRequest, db: Session = Depends(get_db)):
    schemes = _get_all_schemes(db)
    return simulate_what_if(
        schemes=schemes,
        base_profile=req.base_profile,
        persona=req.persona,
        parameter=req.parameter,
        values=req.values,
    )


@app.post("/api/compare")
def compare(req: CompareRequest, db: Session = Depends(get_db)):
    schemes = _get_all_schemes(db)
    chosen = [s for s in schemes if s["slug"] in req.slugs]
    if len(chosen) < 2:
        raise HTTPException(status_code=400, detail="Select at least 2 valid schemes to compare")
    items = []
    for s in chosen:
        items.append(
            {
                "scheme": s,
                "evaluation": evaluate_scheme(s, req.profile),
                "benefit": estimate_benefit(s, req.profile),
            }
        )
    stacking = analyze_stacking(items)
    return {"items": items, "stacking": stacking}


@app.post("/api/profiles")
def upsert_profile(req: ProfileCreateRequest, db: Session = Depends(get_db)):
    pid = req.id or str(uuid.uuid4())
    existing = db.query(UserProfile).filter(UserProfile.id == pid).first()
    if existing:
        existing.display_name = req.display_name
        existing.email = req.email
        existing.persona = req.persona
        existing.state = req.state or req.attributes.get("state")
        existing.attributes = req.attributes
        row = existing
    else:
        row = UserProfile(
            id=pid,
            display_name=req.display_name,
            email=req.email,
            persona=req.persona,
            state=req.state or req.attributes.get("state"),
            attributes=req.attributes,
        )
        db.add(row)
    db.commit()
    db.refresh(row)
    return {
        "id": row.id,
        "display_name": row.display_name,
        "email": row.email,
        "persona": row.persona,
        "state": row.state,
        "attributes": row.attributes,
    }


@app.get("/api/profiles/{profile_id}")
def get_profile(profile_id: str, db: Session = Depends(get_db)):
    row = db.query(UserProfile).filter(UserProfile.id == profile_id).first()
    if not row:
        raise HTTPException(status_code=404, detail="Profile not found")
    return {
        "id": row.id,
        "display_name": row.display_name,
        "email": row.email,
        "persona": row.persona,
        "state": row.state,
        "attributes": row.attributes,
    }


@app.get("/api/bookmarks/{profile_id}")
def list_bookmarks(profile_id: str, db: Session = Depends(get_db)):
    rows = db.query(SavedScheme).filter(SavedScheme.profile_id == profile_id).all()
    results = []
    for r in rows:
        scheme = db.query(Scheme).filter(Scheme.slug == r.scheme_slug).first()
        if not scheme:
            continue
        results.append(
            {
                "id": r.id,
                "profile_id": r.profile_id,
                "scheme_slug": r.scheme_slug,
                "status": r.status,
                "checked_documents": r.checked_documents or [],
                "notes": r.notes,
                "scheme": scheme_to_dict(scheme),
                "updated_at": r.updated_at.isoformat() if r.updated_at else None,
            }
        )
    return {"count": len(results), "bookmarks": results}


@app.post("/api/bookmarks")
def create_bookmark(req: BookmarkCreateRequest, db: Session = Depends(get_db)):
    # Ensure profile exists (auto-create lightweight guest profile for seamless mobile/web UX)
    profile = db.query(UserProfile).filter(UserProfile.id == req.profile_id).first()
    if not profile:
        profile = UserProfile(
            id=req.profile_id,
            display_name="Guest Citizen",
            persona="student",
            attributes={},
        )
        db.add(profile)
        db.flush()

    scheme = db.query(Scheme).filter(Scheme.slug == req.scheme_slug).first()
    if not scheme:
        raise HTTPException(status_code=404, detail="Scheme not found")

    existing = (
        db.query(SavedScheme)
        .filter(SavedScheme.profile_id == req.profile_id, SavedScheme.scheme_slug == req.scheme_slug)
        .first()
    )
    if existing:
        existing.status = req.status
        existing.checked_documents = req.checked_documents
        if req.notes is not None:
            existing.notes = req.notes
        row = existing
    else:
        row = SavedScheme(
            profile_id=req.profile_id,
            scheme_slug=req.scheme_slug,
            status=req.status,
            checked_documents=req.checked_documents,
            notes=req.notes,
        )
        db.add(row)
    db.commit()
    db.refresh(row)
    return {
        "id": row.id,
        "profile_id": row.profile_id,
        "scheme_slug": row.scheme_slug,
        "status": row.status,
        "checked_documents": row.checked_documents or [],
        "notes": row.notes,
    }


@app.patch("/api/bookmarks/{bookmark_id}")
def update_bookmark(bookmark_id: str, req: BookmarkUpdateRequest, db: Session = Depends(get_db)):
    row = db.query(SavedScheme).filter(SavedScheme.id == bookmark_id).first()
    if not row:
        raise HTTPException(status_code=404, detail="Bookmark not found")
    if req.status is not None:
        row.status = req.status
    if req.checked_documents is not None:
        row.checked_documents = req.checked_documents
    if req.notes is not None:
        row.notes = req.notes
    db.commit()
    db.refresh(row)
    return {
        "id": row.id,
        "status": row.status,
        "checked_documents": row.checked_documents or [],
        "notes": row.notes,
    }


@app.delete("/api/bookmarks/{bookmark_id}")
def delete_bookmark(bookmark_id: str, db: Session = Depends(get_db)):
    row = db.query(SavedScheme).filter(SavedScheme.id == bookmark_id).first()
    if not row:
        raise HTTPException(status_code=404, detail="Bookmark not found")
    db.delete(row)
    db.commit()
    return {"deleted": True, "id": bookmark_id}


@app.get("/api/analytics/summary")
def analytics_summary(db: Session = Depends(get_db)):
    return compute_analytics(db, ACTIVE_DB_DIALECT)


@app.post("/api/feedback")
def submit_feedback(req: FeedbackRequest, db: Session = Depends(get_db)):
    row = SchemeFeedback(scheme_slug=req.scheme_slug, helpful=req.helpful, comment=req.comment)
    db.add(row)
    db.commit()
    return {"ok": True}


# ---------------------------------------------------------------------------
# Citizen Authentication & Profile Portal Endpoints
# ---------------------------------------------------------------------------


def _get_current_account(authorization: str | None = Header(default=None), db: Session = Depends(get_db)) -> UserAccount:
    if not authorization or not authorization.lower().startswith("bearer "):
        raise HTTPException(status_code=401, detail="Authentication token required")
    token = authorization.split(" ", 1)[1].strip()
    payload = verify_access_token(token)
    if not payload or not payload.get("sub"):
        raise HTTPException(status_code=401, detail="Session expired or invalid. Please log in again.")
    account = db.query(UserAccount).filter(UserAccount.id == payload["sub"]).first()
    if not account:
        raise HTTPException(status_code=401, detail="Account not found. Please sign in again.")
    return account


@app.post("/api/auth/register")
def auth_register(req: AuthRegisterRequest, db: Session = Depends(get_db)):
    identifier = normalize_identifier(req.user_id)
    if len(identifier) < 3:
        raise HTTPException(status_code=400, detail="User ID / Email must be at least 3 characters")

    existing = db.query(UserAccount).filter(UserAccount.user_id_code == identifier).first()
    if existing:
        raise HTTPException(status_code=409, detail="An account with this User ID or Email already exists. Please log in.")

    email_val = req.email.strip().lower() if req.email else (identifier if "@" in identifier else None)
    mobile_val = req.mobile.strip() if req.mobile else None
    if not mobile_val and identifier.replace("+", "").replace(" ", "").isdigit():
        mobile_val = req.user_id.strip()

    valid_personas = {p["id"] for p in PERSONAS}
    persona_id = req.persona if req.persona in valid_personas else "student"

    account_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc)
    account = UserAccount(
        id=account_id,
        user_id_code=identifier,
        full_name=req.full_name.strip(),
        email=email_val,
        mobile=mobile_val,
        password_hash=hash_password(req.password),
        persona=persona_id,
        state=req.state,
        preferred_language=req.preferred_language or "en",
        bio="",
        avatar_color="#1D4ED8",
        is_demo=False,
        last_login_at=now,
    )
    db.add(account)

    attrs = dict(req.attributes or {})
    if req.state:
        attrs["state"] = req.state
    db.add(
        UserProfile(
            id=account_id,
            display_name=req.full_name.strip(),
            email=email_val,
            persona=persona_id,
            state=req.state,
            attributes=attrs,
        )
    )
    db.commit()
    db.refresh(account)
    token = create_access_token(account)
    return {"token": token, "user": account_to_public(db, account)}


@app.post("/api/auth/login")
def auth_login(req: AuthLoginRequest, db: Session = Depends(get_db)):
    identifier = normalize_identifier(req.user_id)
    account = db.query(UserAccount).filter(UserAccount.user_id_code == identifier).first()
    if not account:
        account = db.query(UserAccount).filter(UserAccount.email == identifier).first()
    if not account:
        digits = "".join(ch for ch in identifier if ch.isdigit())
        if len(digits) >= 10:
            all_accts = db.query(UserAccount).filter(UserAccount.mobile.isnot(None)).all()
            for candidate in all_accts:
                cand_digits = "".join(ch for ch in (candidate.mobile or "") if ch.isdigit())
                if cand_digits.endswith(digits[-10:]):
                    account = candidate
                    break

    if not account or not verify_password(req.password, account.password_hash):
        raise HTTPException(status_code=401, detail="Invalid User ID / Email or Password.")

    account.last_login_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(account)
    token = create_access_token(account)
    return {"token": token, "user": account_to_public(db, account)}


@app.get("/api/auth/me")
def auth_me(account: UserAccount = Depends(_get_current_account), db: Session = Depends(get_db)):
    return {"user": account_to_public(db, account)}


@app.patch("/api/auth/profile")
def auth_update_profile(
    req: AuthProfileUpdateRequest,
    account: UserAccount = Depends(_get_current_account),
    db: Session = Depends(get_db),
):
    if req.full_name is not None:
        account.full_name = req.full_name.strip()
    if req.email is not None:
        account.email = req.email.strip().lower() or None
    if req.mobile is not None:
        account.mobile = req.mobile.strip() or None
    if req.persona is not None:
        valid_personas = {p["id"] for p in PERSONAS}
        if req.persona in valid_personas:
            account.persona = req.persona
    if req.state is not None:
        account.state = req.state
    if req.preferred_language is not None:
        account.preferred_language = req.preferred_language
    if req.bio is not None:
        account.bio = req.bio.strip()
    if req.avatar_color is not None:
        account.avatar_color = req.avatar_color

    prof = db.query(UserProfile).filter(UserProfile.id == account.id).first()
    if not prof:
        prof = UserProfile(
            id=account.id,
            display_name=account.full_name,
            email=account.email,
            persona=account.persona,
            state=account.state,
            attributes=req.attributes or {},
        )
        db.add(prof)
    else:
        prof.display_name = account.full_name
        prof.email = account.email
        prof.persona = account.persona
        prof.state = account.state
        if req.attributes is not None:
            merged = dict(prof.attributes or {})
            merged.update(req.attributes)
            if account.state:
                merged["state"] = account.state
            prof.attributes = merged
    db.commit()
    db.refresh(account)
    return {"user": account_to_public(db, account)}


@app.post("/api/auth/change-password")
def auth_change_password(
    req: AuthChangePasswordRequest,
    account: UserAccount = Depends(_get_current_account),
    db: Session = Depends(get_db),
):
    if not verify_password(req.current_password, account.password_hash):
        raise HTTPException(status_code=400, detail="Current password is incorrect.")
    account.password_hash = hash_password(req.new_password)
    db.commit()
    return {"ok": True, "message": "Password updated successfully."}


@app.post("/api/auth/forgot-password")
def auth_forgot_password(req: AuthForgotPasswordRequest, db: Session = Depends(get_db)):
    identifier = normalize_identifier(req.user_id)
    account = db.query(UserAccount).filter(UserAccount.user_id_code == identifier).first()
    if not account:
        account = db.query(UserAccount).filter(UserAccount.email == identifier).first()
    if not account:
        return {
            "found": False,
            "message": "No account matched that User ID. You can create a new free Citizen Profile in seconds.",
        }
    return {
        "found": True,
        "is_demo": bool(account.is_demo),
        "masked_email": mask_contact(account.email),
        "masked_mobile": mask_contact(account.mobile),
        "message": (
            "Demo account password is available in the Login instructions on this page."
            if account.is_demo
            else "Automated Email/SMS OTP delivery requires a configured mail/SMS gateway. Please sign in with your saved password or create a new profile."
        ),
    }
