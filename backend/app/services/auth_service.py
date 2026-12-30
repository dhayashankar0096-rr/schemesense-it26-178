"""Stdlib-only authentication & signed session token helpers (zero C-extension deps)."""

from __future__ import annotations

import base64
import hashlib
import hmac
import json
import os
import secrets
import time
from datetime import datetime, timezone
from typing import Any

from sqlalchemy.orm import Session

from app.models.db_models import SavedScheme, UserAccount, UserProfile

_ITERATIONS = 120_000
_TOKEN_TTL_SECONDS = 60 * 60 * 24 * 30  # 30 days
# Configure AUTH_SECRET in Vercel/production env vars for stable multi-instance signing.
_DEV_FALLBACK_SECRET = "schemesense-civic-auth-v1-set-AUTH_SECRET-in-prod"

DEMO_ACCOUNTS: list[dict[str, Any]] = [
    {
        "id": "demo-student-account",
        "user_id_code": "student@schemesense.in",
        "full_name": "Ananya Krishnan",
        "email": "student@schemesense.in",
        "mobile": "+91 98400 00101",
        "password": "Student@2026",
        "persona": "student",
        "state": "Tamil Nadu",
        "preferred_language": "en",
        "bio": "B.Tech student exploring national & state scholarships, education loans, and internship fellowships.",
        "avatar_color": "#1D4ED8",
        "attributes": {
            "state": "Tamil Nadu",
            "age": 20,
            "gender": "female",
            "category": "OBC",
            "annual_income": 180000,
            "education_level": "undergraduate",
            "marks_percent": 84,
            "institution_type": "government",
            "is_first_gen_grad": True,
        },
    },
    {
        "id": "demo-farmer-account",
        "user_id_code": "farmer@schemesense.in",
        "full_name": "Harpreet Singh Gill",
        "email": "farmer@schemesense.in",
        "mobile": "+91 98140 00202",
        "password": "Farmer@2026",
        "persona": "farmer",
        "state": "Punjab",
        "preferred_language": "pa",
        "bio": "Smallholder paddy & wheat farmer tracking PM-KISAN, KCC, crop insurance, and PM-KUSUM solar subsidies.",
        "avatar_color": "#059669",
        "attributes": {
            "state": "Punjab",
            "age": 42,
            "gender": "male",
            "category": "General",
            "annual_income": 220000,
            "land_acres": 2.5,
            "farmer_type": "small_marginal",
            "crop_type": "paddy",
            "irrigation_type": "canal",
            "has_kcc": False,
        },
    },
]


def _get_secret() -> bytes:
    secret = os.environ.get("AUTH_SECRET") or os.environ.get("SECRET_KEY") or _DEV_FALLBACK_SECRET
    return secret.encode("utf-8")


def normalize_identifier(identifier: str) -> str:
    return identifier.strip().lower()


def hash_password(password: str) -> str:
    salt = secrets.token_hex(16)
    dk = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), bytes.fromhex(salt), _ITERATIONS)
    return f"pbkdf2_sha256${_ITERATIONS}${salt}${dk.hex()}"


def verify_password(password: str, stored_hash: str) -> bool:
    try:
        algo, iter_str, salt_hex, hash_hex = stored_hash.split("$", 3)
        if algo != "pbkdf2_sha256":
            return False
        iterations = int(iter_str)
        dk = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), bytes.fromhex(salt_hex), iterations)
        return hmac.compare_digest(dk.hex(), hash_hex)
    except Exception:
        return False


def _b64url_encode(data: bytes) -> str:
    return base64.urlsafe_b64encode(data).rstrip(b"=").decode("ascii")


def _b64url_decode(data: str) -> bytes:
    padding = "=" * (-len(data) % 4)
    return base64.urlsafe_b64decode((data + padding).encode("ascii"))


def create_access_token(account: UserAccount) -> str:
    header = _b64url_encode(json.dumps({"alg": "HS256", "typ": "JWT"}, separators=(",", ":")).encode("utf-8"))
    now = int(time.time())
    payload_obj = {
        "sub": account.id,
        "uid": account.user_id_code,
        "persona": account.persona,
        "iat": now,
        "exp": now + _TOKEN_TTL_SECONDS,
    }
    payload = _b64url_encode(json.dumps(payload_obj, separators=(",", ":")).encode("utf-8"))
    signing_input = f"{header}.{payload}".encode("ascii")
    sig = hmac.new(_get_secret(), signing_input, hashlib.sha256).digest()
    return f"{header}.{payload}.{_b64url_encode(sig)}"


def verify_access_token(token: str) -> dict[str, Any] | None:
    try:
        parts = token.strip().split(".")
        if len(parts) != 3:
            return None
        header_b64, payload_b64, sig_b64 = parts
        signing_input = f"{header_b64}.{payload_b64}".encode("ascii")
        expected_sig = hmac.new(_get_secret(), signing_input, hashlib.sha256).digest()
        actual_sig = _b64url_decode(sig_b64)
        if not hmac.compare_digest(expected_sig, actual_sig):
            return None
        payload = json.loads(_b64url_decode(payload_b64).decode("utf-8"))
        if int(payload.get("exp", 0)) < int(time.time()):
            return None
        return payload
    except Exception:
        return None


def mask_contact(value: str | None) -> str | None:
    if not value:
        return None
    if "@" in value:
        name, domain = value.split("@", 1)
        visible = name[:2] if len(name) > 2 else name[:1]
        return f"{visible}{'*' * max(2, len(name) - len(visible))}@{domain}"
    digits = "".join(ch for ch in value if ch.isdigit())
    if len(digits) >= 4:
        return f"{'*' * (len(digits) - 4)}{digits[-4:]}"
    return "****"


def seed_demo_accounts(db: Session) -> None:
    now = datetime.now(timezone.utc)
    for item in DEMO_ACCOUNTS:
        existing = db.query(UserAccount).filter(UserAccount.user_id_code == item["user_id_code"]).first()
        if existing:
            continue
        account = UserAccount(
            id=item["id"],
            user_id_code=item["user_id_code"],
            full_name=item["full_name"],
            email=item["email"],
            mobile=item["mobile"],
            password_hash=hash_password(item["password"]),
            persona=item["persona"],
            state=item["state"],
            preferred_language=item["preferred_language"],
            bio=item["bio"],
            avatar_color=item["avatar_color"],
            is_demo=True,
            last_login_at=now,
        )
        db.add(account)

        prof = db.query(UserProfile).filter(UserProfile.id == item["id"]).first()
        if not prof:
            db.add(
                UserProfile(
                    id=item["id"],
                    display_name=item["full_name"],
                    email=item["email"],
                    persona=item["persona"],
                    state=item["state"],
                    attributes=item["attributes"],
                )
            )
    db.commit()


def account_to_public(db: Session, account: UserAccount) -> dict[str, Any]:
    prof = db.query(UserProfile).filter(UserProfile.id == account.id).first()
    saved_count = db.query(SavedScheme).filter(SavedScheme.profile_id == account.id).count()
    return {
        "id": account.id,
        "user_id_code": account.user_id_code,
        "full_name": account.full_name,
        "email": account.email,
        "mobile": account.mobile,
        "persona": account.persona,
        "state": account.state,
        "preferred_language": account.preferred_language,
        "bio": account.bio or "",
        "avatar_color": account.avatar_color or "#1D4ED8",
        "is_demo": bool(account.is_demo),
        "saved_count": saved_count,
        "attributes": (prof.attributes if prof else {}) or {},
        "created_at": account.created_at.isoformat() if account.created_at else None,
        "last_login_at": account.last_login_at.isoformat() if account.last_login_at else None,
    }
