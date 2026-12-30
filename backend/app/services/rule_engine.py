"""Deterministic, Explainable Rule Engine (XAI) for Government Scheme Eligibility.

Supports declarative JSON rule trees:
  - Hard rules (AND by default, or nested `any` / `all` / `not`)
  - Soft preference rules (weighted bonus toward Match Score)
  - Operators: eq, neq, in, not_in, lt, lte, gt, gte, between, boolean_is, contains_any, exists
  - Outputs: status ('eligible' | 'almost_eligible' | 'ineligible'), match_score (0..100),
    human-readable passed/failed/missing criteria, and actionable improvement tips.
"""

from __future__ import annotations

from typing import Any


def _format_inr(val: Any) -> str:
    try:
        n = float(val)
    except (TypeError, ValueError):
        return str(val)
    if n >= 10000000:
        return f"₹{n / 10000000:.2f} Cr"
    if n >= 100000:
        return f"₹{n / 100000:.2f}L"
    if n >= 1000:
        return f"₹{n:,.0f}"
    return f"₹{int(n)}"


def _format_field_value(field: str, val: Any) -> str:
    if val is None or val == "":
        return "not provided"
    if field == "annual_income":
        return _format_inr(val)
    if field == "land_acres":
        return f"{val} acres"
    if field == "marks_percent":
        return f"{val}%"
    if isinstance(val, bool):
        return "Yes" if val else "No"
    if isinstance(val, str):
        return val.replace("_", " ").title()
    return str(val)


def _eval_atomic(rule: dict[str, Any], profile: dict[str, Any]) -> tuple[bool | None, str]:
    """Evaluate a single leaf rule. Returns (True/False/None if missing, explanation)."""
    field = rule["field"]
    op = rule["op"]
    expected = rule.get("value")
    label = rule.get("label") or f"{field} {op} {expected}"

    actual = profile.get(field)

    if op == "exists":
        passed = actual is not None and actual != ""
        return passed, f"{label} ({'provided' if passed else 'missing'})"

    if actual is None or actual == "":
        return None, f"{label} — provide {field.replace('_', ' ')} to verify"

    try:
        if op == "eq":
            if isinstance(actual, str) and isinstance(expected, str):
                passed = actual.strip().lower() == expected.strip().lower()
            else:
                passed = actual == expected
        elif op == "neq":
            if isinstance(actual, str) and isinstance(expected, str):
                passed = actual.strip().lower() != expected.strip().lower()
            else:
                passed = actual != expected
        elif op == "in":
            norm_exp = [e.strip().lower() if isinstance(e, str) else e for e in expected]
            norm_act = actual.strip().lower() if isinstance(actual, str) else actual
            passed = norm_act in norm_exp
        elif op == "not_in":
            norm_exp = [e.strip().lower() if isinstance(e, str) else e for e in expected]
            norm_act = actual.strip().lower() if isinstance(actual, str) else actual
            passed = norm_act not in norm_exp
        elif op == "lt":
            passed = float(actual) < float(expected)
        elif op == "lte":
            passed = float(actual) <= float(expected)
        elif op == "gt":
            passed = float(actual) > float(expected)
        elif op == "gte":
            passed = float(actual) >= float(expected)
        elif op == "between":
            lo, hi = float(expected[0]), float(expected[1])
            passed = lo <= float(actual) <= hi
        elif op == "boolean_is":
            passed = bool(actual) is bool(expected)
        elif op == "contains_any":
            hay = str(actual).lower()
            passed = any(str(tok).lower() in hay for tok in expected)
        else:
            return None, f"Unsupported operator '{op}' for {label}"
    except (TypeError, ValueError):
        return None, f"Could not compare {field}={actual} against {expected}"

    act_str = _format_field_value(field, actual)
    if passed:
        return True, f"{label} (yours: {act_str})"
    return False, f"{label} (yours: {act_str})"


def evaluate_node(node: dict[str, Any], profile: dict[str, Any]) -> tuple[bool | None, str]:
    """Recursively evaluate atomic or compound (`all` / `any` / `not`) rule nodes."""
    if "any" in node:
        label = node.get("label") or "Meets at least one alternative condition"
        results = [evaluate_node(child, profile) for child in node["any"]]
        if any(r[0] is True for r in results):
            return True, label
        if any(r[0] is None for r in results):
            return None, f"{label} — more details needed"
        return False, label

    if "all" in node:
        label = node.get("label") or "Meets all required conditions"
        results = [evaluate_node(child, profile) for child in node["all"]]
        if all(r[0] is True for r in results):
            return True, label
        if any(r[0] is False for r in results):
            return False, label
        return None, f"{label} — more details needed"

    if "not" in node:
        label = node.get("label") or "Must not match exclusion"
        sub, _ = evaluate_node(node["not"], profile)
        if sub is None:
            return None, label
        return (not sub), label

    return _eval_atomic(node, profile)


def evaluate_scheme(scheme: dict[str, Any], profile: dict[str, Any]) -> dict[str, Any]:
    """Evaluate a scheme's eligibility rule tree against a citizen profile."""
    rules = scheme.get("eligibility_rules") or {}
    hard_rules = rules.get("hard") or []
    soft_rules = rules.get("soft") or []

    passed_criteria: list[str] = []
    failed_criteria: list[str] = []
    missing_criteria: list[str] = []
    missing_fields: set[str] = set()
    soft_passed: list[str] = []

    hard_passed = 0
    hard_failed = 0
    hard_missing = 0

    for rule in hard_rules:
        res, explanation = evaluate_node(rule, profile)
        if res is True:
            hard_passed += 1
            passed_criteria.append(explanation)
        elif res is False:
            hard_failed += 1
            failed_criteria.append(explanation)
        else:
            hard_missing += 1
            missing_criteria.append(explanation)
            if "field" in rule:
                missing_fields.add(rule["field"])
            elif "any" in rule:
                for child in rule["any"]:
                    if "field" in child and profile.get(child["field"]) in (None, ""):
                        missing_fields.add(child["field"])

    # Soft rules contribute bonus relevance (up to 25 pts)
    soft_bonus = 0.0
    soft_possible = sum(float(r.get("weight", 10)) for r in soft_rules) or 1.0
    for srule in soft_rules:
        res, explanation = evaluate_node(srule, profile)
        if res is True:
            soft_bonus += float(srule.get("weight", 10))
            soft_passed.append(explanation)

    soft_pts = (soft_bonus / soft_possible) * 20.0 if soft_rules else 10.0

    # State mismatch penalty / clarity check
    scheme_states = scheme.get("states") or ["ALL"]
    user_state = profile.get("state")
    if "ALL" not in scheme_states and user_state and user_state not in scheme_states:
        already_flagged = any("state" in f.lower() or user_state.lower() in f.lower() for f in failed_criteria)
        if not already_flagged:
            hard_failed += 1
            failed_criteria.append(
                f"Scheme is only for {', '.join(scheme_states)} residents (yours: {user_state})"
            )

    # Determine status & explainable match score
    total_hard = max(len(hard_rules), 1)
    if len(hard_rules) == 0:
        status = "eligible"
        match_score = min(100, int(round(82 + soft_pts * 0.9)))
    elif hard_failed == 0 and hard_missing == 0:
        status = "eligible"
        match_score = min(100, int(round(80 + soft_pts)))
    elif hard_failed == 0 and hard_missing > 0:
        status = "almost_eligible"
        frac = hard_passed / total_hard
        match_score = min(79, max(45, int(round(48 + frac * 24 + soft_pts * 0.4))))
    elif hard_failed == 1 and total_hard >= 2 and hard_passed >= 1:
        # One single failing rule — treat as "almost_eligible" only when it's not a hard state/category mismatch
        single_fail = failed_criteria[0].lower()
        is_hard_demographic = any(
            kw in single_fail for kw in ["resident", "domicile", "tamil nadu", "karnataka", "maharashtra", "scheduled caste", "scheduled tribe", "boy /", "girl student", "must be a girl", "woman "]
        )
        if is_hard_demographic:
            status = "ineligible"
            match_score = max(15, int(round((hard_passed / total_hard) * 42)))
        else:
            status = "almost_eligible"
            frac = hard_passed / total_hard
            match_score = min(74, max(38, int(round(38 + frac * 28 + soft_pts * 0.3))))
    else:
        status = "ineligible"
        match_score = max(8, int(round((hard_passed / total_hard) * 40)))

    # Improvement tip for near-miss or actionable eligible schemes
    improvement_tip = None
    if status == "almost_eligible":
        if missing_criteria:
            improvement_tip = f"Complete missing detail: {missing_criteria[0].split(' — ')[0]}."
        elif failed_criteria:
            improvement_tip = f"Review this condition: {failed_criteria[0]}."
    elif status == "eligible" and soft_rules and not soft_passed:
        improvement_tip = f"Bonus tip: {soft_rules[0].get('label', 'Check additional priority criteria')} increases your benefit slab."
    elif status == "eligible" and scheme.get("benefit_type") == "loan_subsidy":
        improvement_tip = "Maintain timely repayment to unlock the maximum interest subvention rate."

    return {
        "status": status,
        "match_score": match_score,
        "passed_criteria": passed_criteria + [f"Priority: {s}" for s in soft_passed],
        "failed_criteria": failed_criteria,
        "missing_criteria": missing_criteria,
        "missing_fields": sorted(missing_fields),
        "improvement_tip": improvement_tip,
        "hard_passed_count": hard_passed,
        "hard_total_count": len(hard_rules),
    }
