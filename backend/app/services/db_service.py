"""Database serialization, seeding, Fund/Budget aggregation & analytics helpers (v2)."""

from __future__ import annotations

from collections import Counter
from typing import Any

from sqlalchemy.orm import Session

from app.core.personas import DEMO_PROFILES, MYSCHEME_CATEGORIES
from app.data_seed import ALL_SCHEMES
from app.models.db_models import DiscoveryLog, SavedScheme, Scheme, UserProfile


def scheme_to_dict(row: Scheme) -> dict[str, Any]:
    return {
        "id": row.id,
        "scheme_code": row.scheme_code,
        "slug": row.slug,
        "name": row.name,
        "short_name": row.short_name,
        "summary": row.summary,
        "description": row.description,
        "ministry": row.ministry,
        "department": row.department,
        "implementing_agency": row.implementing_agency,
        "source_portal": row.source_portal or "myScheme",
        "myscheme_category": row.myscheme_category or "Social Welfare & Empowerment",
        "level": row.level,
        "states": row.states or ["ALL"],
        "primary_persona": row.primary_persona,
        "personas": row.personas or [],
        "category": row.category,
        "benefit_type": row.benefit_type,
        "benefit_summary": row.benefit_summary,
        "benefit_formula": row.benefit_formula or {},
        "eligibility_rules": row.eligibility_rules or {},
        "exclusions": row.exclusions or [],
        "documents_required": row.documents_required or [],
        "application_steps": row.application_steps or [],
        "faqs": row.faqs or [],
        "fund_details": row.fund_details or {},
        "keywords": row.keywords or [],
        "target_skills_or_sectors": row.target_skills_or_sectors or [],
        "stacking_group": row.stacking_group,
        "mutually_exclusive_with": row.mutually_exclusive_with or [],
        "application_mode": row.application_mode or "Both (Online + CSC/Bank)",
        "helpline": row.helpline,
        "official_url": row.official_url,
        "reference_urls": row.reference_urls or [],
        "scheme_status": row.scheme_status or "active",
        "expected_launch": row.expected_launch or "Live — Active",
        "deadline_info": row.deadline_info,
        "launch_year": row.launch_year,
        "is_featured": row.is_featured,
        "is_active": row.is_active,
    }


def seed_schemes(db: Session) -> int:
    """Idempotently upsert all enriched schemes and demo profiles."""
    count = 0
    for item in ALL_SCHEMES:
        existing = db.query(Scheme).filter(Scheme.slug == item["slug"]).first()
        if existing:
            for k, v in item.items():
                setattr(existing, k, v)
        else:
            db.add(Scheme(**item))
            count += 1

    for dp in DEMO_PROFILES:
        existing_p = db.query(UserProfile).filter(UserProfile.id == dp["id"]).first()
        if existing_p:
            existing_p.display_name = dp["label"]
            existing_p.persona = dp["persona"]
            existing_p.state = dp["attributes"].get("state")
            existing_p.attributes = dp["attributes"]
        else:
            db.add(
                UserProfile(
                    id=dp["id"],
                    display_name=dp["label"],
                    persona=dp["persona"],
                    state=dp["attributes"].get("state"),
                    attributes=dp["attributes"],
                )
            )

    if db.query(DiscoveryLog).count() == 0:
        sample_logs = [
            DiscoveryLog(
                query_text="2nd year B.Tech student in TN with 84% marks and income 1.8 lakh",
                detected_persona="student",
                confidence=0.96,
                extracted_entities={"state": "Tamil Nadu", "education_level": "ug", "marks_percent": 84, "annual_income": 180000},
                eligible_count=6,
                almost_eligible_count=2,
                total_estimated_annual_inr=91500,
                source="nlp_search",
            ),
            DiscoveryLog(
                query_text="Small paddy farmer 2.2 acres borewell looking for solar pump and insurance",
                detected_persona="farmer",
                confidence=0.98,
                extracted_entities={"land_acres": 2.2, "crop_type": "paddy", "irrigation_type": "borewell"},
                eligible_count=10,
                almost_eligible_count=2,
                total_estimated_annual_inr=128500,
                source="nlp_search",
            ),
            DiscoveryLog(
                query_text="Graduate job seeker looking for PM Internship, PMKVY AI and PM-VBRY",
                detected_persona="skills",
                confidence=0.95,
                extracted_entities={"education_level": "ug", "skill_sector": "ai_it"},
                eligible_count=5,
                almost_eligible_count=1,
                total_estimated_annual_inr=139000,
                source="nlp_search",
            ),
            DiscoveryLog(
                query_text="Young parent looking for Jan Dhan, PMJJBY, PMSBY and NPS Vatsalya",
                detected_persona="finance",
                confidence=0.97,
                extracted_entities={"has_minor_child": True},
                eligible_count=7,
                almost_eligible_count=0,
                total_estimated_annual_inr=42050,
                source="demo",
            ),
        ]
        db.add_all(sample_logs)

    db.commit()
    return count


def compute_funds_summary(db: Session) -> dict[str, Any]:
    """Aggregate public FY 2026-27 Budget & Outlay Fund Details across all categories."""
    rows = db.query(Scheme).filter(Scheme.is_active.is_(True)).all()
    schemes = [scheme_to_dict(r) for r in rows]

    by_persona: dict[str, dict[str, Any]] = {}
    by_category: dict[str, dict[str, Any]] = {}
    total_annual_cr = 0.0
    total_multi_year_cr = 0.0
    funded_schemes = []

    for s in schemes:
        fd = s.get("fund_details") or {}
        annual_cr = float(fd.get("annual_budget_cr") or 0)
        outlay_cr = float(fd.get("total_outlay_cr") or 0)
        total_annual_cr += annual_cr
        total_multi_year_cr += outlay_cr

        p = s["primary_persona"]
        bp = by_persona.setdefault(
            p,
            {"persona": p, "scheme_count": 0, "annual_budget_cr": 0.0, "total_outlay_cr": 0.0, "upcoming_count": 0},
        )
        bp["scheme_count"] += 1
        bp["annual_budget_cr"] += annual_cr
        bp["total_outlay_cr"] += outlay_cr
        if s["scheme_status"] != "active":
            bp["upcoming_count"] += 1

        cat = s["myscheme_category"]
        bc = by_category.setdefault(
            cat,
            {"category": cat, "scheme_count": 0, "annual_budget_cr": 0.0, "total_outlay_cr": 0.0},
        )
        bc["scheme_count"] += 1
        bc["annual_budget_cr"] += annual_cr
        bc["total_outlay_cr"] += outlay_cr

        funded_schemes.append(
            {
                "slug": s["slug"],
                "scheme_code": s["scheme_code"],
                "name": s["name"],
                "short_name": s["short_name"] or s["name"],
                "primary_persona": p,
                "myscheme_category": cat,
                "source_portal": s["source_portal"],
                "scheme_status": s["scheme_status"],
                "ministry": s["ministry"],
                "level": s["level"],
                "annual_budget_cr": annual_cr,
                "total_outlay_cr": outlay_cr if outlay_cr > 0 else None,
                "funding_pattern": fd.get("funding_pattern", "As per norms"),
                "disbursement_mode": fd.get("disbursement_mode", "DBT / Nodal Bank"),
                "beneficiaries_covered": fd.get("beneficiaries_covered", "Eligible citizens"),
                "unit_entitlement": fd.get("unit_entitlement", s["benefit_summary"]),
                "fiscal_year": fd.get("fiscal_year", "FY 2026-27"),
                "budget_source": fd.get("budget_source", "Public Guidelines"),
                "official_url": s["official_url"],
            }
        )

    funded_schemes.sort(key=lambda x: (x["annual_budget_cr"], x["total_outlay_cr"] or 0), reverse=True)

    return {
        "fiscal_year": "FY 2026-27",
        "total_schemes": len(schemes),
        "funded_with_budget_count": sum(1 for x in funded_schemes if x["annual_budget_cr"] > 0 or (x["total_outlay_cr"] or 0) > 0),
        "total_annual_budget_cr": round(total_annual_cr),
        "total_multi_year_outlay_cr": round(total_multi_year_cr),
        "by_persona": sorted(by_persona.values(), key=lambda x: x["annual_budget_cr"], reverse=True),
        "by_category": sorted(by_category.values(), key=lambda x: x["annual_budget_cr"], reverse=True),
        "schemes": funded_schemes,
    }


def compute_analytics(db: Session, db_dialect: str) -> dict[str, Any]:
    rows = db.query(Scheme).filter(Scheme.is_active.is_(True)).all()
    schemes = [scheme_to_dict(r) for r in rows]

    persona_counts = Counter(s["primary_persona"] for s in schemes)
    level_counts = Counter(s["level"] for s in schemes)
    benefit_type_counts = Counter(s["benefit_type"] for s in schemes)
    status_counts = Counter(s["scheme_status"] for s in schemes)
    portal_counts = Counter(s["source_portal"] for s in schemes)

    rule_field_counts: Counter[str] = Counter()
    avg_benefit_by_persona: dict[str, list[float]] = {}

    for s in schemes:
        bf = s["benefit_formula"]
        est = float(bf.get("amount") or bf.get("default") or 0)
        avg_benefit_by_persona.setdefault(s["primary_persona"], []).append(est)
        for hr in (s["eligibility_rules"].get("hard") or []):
            if "field" in hr:
                rule_field_counts[hr["field"]] += 1
            elif "any" in hr:
                for ch in hr["any"]:
                    if "field" in ch:
                        rule_field_counts[ch["field"]] += 1

    logs = db.query(DiscoveryLog).order_by(DiscoveryLog.created_at.desc()).limit(25).all()
    log_persona_counts = Counter(l.detected_persona for l in logs)
    conf_vals = [l.confidence for l in logs if l.confidence is not None]
    avg_conf = round(sum(conf_vals) / max(1, len(conf_vals)), 3)

    return {
        "database_dialect": db_dialect,
        "total_schemes": len(schemes),
        "active_schemes": status_counts.get("active", 0),
        "upcoming_schemes": status_counts.get("upcoming", 0) + status_counts.get("window_opening_soon", 0),
        "student_schemes": persona_counts.get("student", 0),
        "farmer_schemes": persona_counts.get("farmer", 0),
        "total_profiles": db.query(UserProfile).count(),
        "total_saved_schemes": db.query(SavedScheme).count(),
        "total_discovery_sessions": db.query(DiscoveryLog).count(),
        "avg_nlp_confidence": avg_conf,
        "by_persona": [
            {
                "persona": k,
                "count": v,
                "avg_annual_inr": round(sum(avg_benefit_by_persona.get(k, [0])) / max(1, len(avg_benefit_by_persona.get(k, [1])))),
            }
            for k, v in persona_counts.most_common()
        ],
        "by_level": [{"level": k, "count": v} for k, v in level_counts.items()],
        "by_source_portal": [{"portal": k, "count": v} for k, v in portal_counts.most_common()],
        "by_benefit_type": [{"type": k.replace("_", " ").title(), "raw_type": k, "count": v} for k, v in benefit_type_counts.most_common()],
        "by_myscheme_category": MYSCHEME_CATEGORIES,
        "top_rule_fields": [{"field": k.replace("_", " ").title(), "count": v} for k, v in rule_field_counts.most_common(10)],
        "sessions_by_persona": [{"persona": k, "count": v} for k, v in log_persona_counts.most_common()],
        "recent_sessions": [
            {
                "id": l.id,
                "query_text": l.query_text,
                "detected_persona": l.detected_persona,
                "confidence": l.confidence,
                "eligible_count": l.eligible_count,
                "total_estimated_annual_inr": l.total_estimated_annual_inr,
                "source": l.source,
                "created_at": l.created_at.isoformat() if l.created_at else None,
            }
            for l in logs[:10]
        ],
    }
