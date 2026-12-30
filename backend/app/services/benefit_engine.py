"""FinTech Benefit Estimator, Stacking Compatibility Analyzer & What-If Simulator."""

from __future__ import annotations

from typing import Any

from app.services.rule_engine import evaluate_scheme


def estimate_benefit(scheme: dict[str, Any], profile: dict[str, Any]) -> dict[str, Any]:
    """Compute personalized monetary benefit breakdown for a single scheme."""
    formula = scheme.get("benefit_formula") or {}
    kind = formula.get("kind", "fixed_annual")
    note = formula.get("note", "")

    annual_inr = float(formula.get("default", 0))
    one_time_inr = float(formula.get("one_time", 0))
    credit_limit_inr = 0.0
    coverage_inr = 0.0

    land_acres = float(profile.get("land_acres") or 2.0)
    income = float(profile.get("annual_income") or 200000.0)
    edu = profile.get("education_level") or "ug"

    if kind == "fixed_annual":
        annual_inr = float(formula.get("amount", annual_inr))
    elif kind == "range_annual":
        lo = float(formula.get("min", 0))
        hi = float(formula.get("max", lo))
        annual_inr = float(formula.get("default", (lo + hi) / 2))
        if scheme.get("slug") == "csss-college-university":
            annual_inr = 20000.0 if edu in ("pg", "phd") else 12000.0
        elif scheme.get("slug") == "nsp-post-matric-obc" and profile.get("stream") in ("engineering", "medical"):
            annual_inr = min(hi, max(lo, 18000.0))
        elif scheme.get("slug") == "nsp-post-matric-sc" and profile.get("institution_type") == "private_accredited":
            annual_inr = min(hi, max(lo, 55000.0))
    elif kind == "land_based":
        per_acre = float(formula.get("per_acre", 3000))
        max_annual = float(formula.get("max_annual", 50000))
        annual_inr = min(max_annual, max(per_acre * 0.5, land_acres * per_acre))
    elif kind == "loan_subsidy":
        loan_cap = float(formula.get("loan_cap", 300000))
        rate_saved = float(formula.get("rate_saved_pct", 4.0)) / 100.0
        credit_limit_inr = loan_cap
        if scheme.get("slug") == "pm-vidyalaxmi-csis":
            eff_rate = 0.085 if income <= 450000 else 0.03
            annual_inr = round(loan_cap * eff_rate * 0.7)
        else:
            annual_inr = round(loan_cap * rate_saved)
    elif kind == "asset_subsidy":
        cost = float(formula.get("project_cost", 100000))
        pct = float(formula.get("subsidy_pct", 50)) / 100.0
        amort_yrs = max(1.0, float(formula.get("amortize_years", 5)))
        if profile.get("gender") == "female" or profile.get("category") in ("sc", "st"):
            pct = min(1.0, pct + 0.05)
        grant = cost * pct
        one_time_inr = max(one_time_inr, round(grant))
        annual_inr = round(grant / amort_yrs)
    elif kind == "insurance_cover":
        coverage_inr = float(formula.get("cover_amount", 500000))
        annual_inr = float(formula.get("annual_value_equiv", 15000))
    elif kind == "pension":
        monthly = float(formula.get("monthly_amount", 3000))
        annual_inr = monthly * 12

    # 5-year cumulative value (amortized annual × 5 + non-recurring one-time cash if fixed)
    if kind == "asset_subsidy":
        five_year_inr = max(one_time_inr, annual_inr * 5)
    else:
        five_year_inr = annual_inr * 5 + one_time_inr

    return {
        "kind": kind,
        "annual_inr": round(annual_inr),
        "one_time_inr": round(one_time_inr),
        "five_year_inr": round(five_year_inr),
        "credit_limit_inr": round(credit_limit_inr),
        "coverage_inr": round(coverage_inr),
        "note": note,
    }


def analyze_stacking(eligible_items: list[dict[str, Any]]) -> dict[str, Any]:
    """Identify mutually exclusive pairs and compute non-overlapping max stackable value."""
    by_slug = {item["scheme"]["slug"]: item for item in eligible_items}
    conflicts: list[dict[str, Any]] = []
    seen_pairs: set[tuple[str, str]] = set()

    for item in eligible_items:
        s = item["scheme"]
        for other_slug in s.get("mutually_exclusive_with") or []:
            if other_slug in by_slug:
                pair = tuple(sorted((s["slug"], other_slug)))
                if pair not in seen_pairs:
                    seen_pairs.add(pair)
                    other_s = by_slug[other_slug]["scheme"]
                    val_a = by_slug[s["slug"]]["benefit"]["annual_inr"]
                    val_b = by_slug[other_slug]["benefit"]["annual_inr"]
                    winner = s["short_name"] if val_a >= val_b else other_s["short_name"]
                    conflicts.append(
                        {
                            "scheme_a": s["short_name"] or s["name"],
                            "slug_a": s["slug"],
                            "scheme_b": other_s["short_name"] or other_s["name"],
                            "slug_b": other_s["slug"],
                            "reason": "Mutually exclusive core scheme — choose the highest-value option.",
                            "recommended": winner,
                        }
                    )

    # Greedy deduplication: keep highest annual value inside each mutually exclusive set
    sorted_items = sorted(
        eligible_items,
        key=lambda x: x["benefit"]["annual_inr"],
        reverse=True,
    )
    selected_slugs: set[str] = set()
    blocked_slugs: set[str] = set()
    max_annual = 0
    max_five_year = 0
    max_credit = 0
    max_coverage = 0

    for item in sorted_items:
        slug = item["scheme"]["slug"]
        if slug in blocked_slugs:
            continue
        selected_slugs.add(slug)
        for ex in item["scheme"].get("mutually_exclusive_with") or []:
            blocked_slugs.add(ex)
        max_annual += item["benefit"]["annual_inr"]
        max_five_year += item["benefit"]["five_year_inr"]
        max_credit += item["benefit"]["credit_limit_inr"]
        max_coverage += item["benefit"]["coverage_inr"]

    return {
        "stackable_count": len(selected_slugs),
        "stackable_slugs": sorted(selected_slugs),
        "conflicts": conflicts,
        "total_annual_inr": round(max_annual),
        "total_five_year_inr": round(max_five_year),
        "total_credit_limit_inr": round(max_credit),
        "total_coverage_inr": round(max_coverage),
    }


def run_discovery(
    schemes: list[dict[str, Any]],
    profile: dict[str, Any],
    persona_filter: str | None = None,
    include_cross_persona: bool = False,
) -> dict[str, Any]:
    """Run Rule Engine + Benefit Estimator + Stacking Analyzer across schemes."""
    persona = persona_filter or profile.get("persona")

    # Strict persona isolation by default — core requirement!
    # Student sees student schemes; Agriculture sees agriculture schemes!
    filtered: list[dict[str, Any]] = []
    if persona and persona != "all":
        for s in schemes:
            if include_cross_persona:
                if persona in (s.get("personas") or []) or s.get("primary_persona") == persona:
                    filtered.append(s)
            else:
                if s.get("primary_persona") == persona:
                    filtered.append(s)
    else:
        filtered = list(schemes)

    eligible: list[dict[str, Any]] = []
    almost_eligible: list[dict[str, Any]] = []
    ineligible: list[dict[str, Any]] = []

    for s in filtered:
        eval_res = evaluate_scheme(s, profile)
        benefit = estimate_benefit(s, profile)
        entry = {
            "scheme": s,
            "evaluation": eval_res,
            "benefit": benefit,
        }
        if eval_res["status"] == "eligible":
            eligible.append(entry)
        elif eval_res["status"] == "almost_eligible":
            almost_eligible.append(entry)
        else:
            ineligible.append(entry)

    eligible.sort(key=lambda x: (x["evaluation"]["match_score"], x["benefit"]["annual_inr"]), reverse=True)
    almost_eligible.sort(key=lambda x: (x["evaluation"]["match_score"], x["benefit"]["annual_inr"]), reverse=True)
    ineligible.sort(key=lambda x: x["evaluation"]["match_score"], reverse=True)

    stacking = analyze_stacking(eligible)

    return {
        "persona": persona or "all",
        "evaluated_count": len(filtered),
        "eligible_count": len(eligible),
        "almost_eligible_count": len(almost_eligible),
        "ineligible_count": len(ineligible),
        "stacking": stacking,
        "eligible": eligible,
        "almost_eligible": almost_eligible,
        "ineligible": ineligible,
    }


def simulate_what_if(
    schemes: list[dict[str, Any]],
    base_profile: dict[str, Any],
    persona: str,
    parameter: str,
    values: list[Any],
) -> dict[str, Any]:
    """Sweep a single profile parameter (income, land_acres, marks_percent) and track benefit curve."""
    points = []
    for val in values:
        test_profile = dict(base_profile)
        test_profile[parameter] = val
        res = run_discovery(schemes, test_profile, persona_filter=persona)
        points.append(
            {
                "value": val,
                "eligible_count": res["eligible_count"],
                "almost_eligible_count": res["almost_eligible_count"],
                "total_annual_inr": res["stacking"]["total_annual_inr"],
                "total_five_year_inr": res["stacking"]["total_five_year_inr"],
                "unlocked_names": [x["scheme"]["short_name"] or x["scheme"]["name"] for x in res["eligible"][:8]],
            }
        )
    return {
        "persona": persona,
        "parameter": parameter,
        "points": points,
    }
