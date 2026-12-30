"""Exports the fully enriched SchemeSense dataset (JSON & CSV) with all Budget/Fund & myScheme columns."""

import csv
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))

from app.data_seed import ALL_SCHEMES

DATA_DIR = ROOT / "data"
DATA_DIR.mkdir(exist_ok=True)


def main():
    json_path = DATA_DIR / "schemes_dataset.json"
    with open(json_path, "w", encoding="utf-8") as f:
        json.dump(ALL_SCHEMES, f, indent=2, ensure_ascii=False)

    csv_path = DATA_DIR / "schemes_dataset.csv"
    fieldnames = [
        "scheme_code", "slug", "name", "short_name", "source_portal",
        "myscheme_category", "scheme_status", "expected_launch",
        "ministry", "department", "implementing_agency", "level", "states",
        "primary_persona", "personas", "category", "benefit_type", "benefit_summary",
        "estimated_annual_inr", "fy_2026_27_budget_cr", "total_outlay_cr",
        "funding_pattern", "disbursement_mode", "beneficiaries_covered",
        "application_mode", "helpline", "deadline_info", "launch_year",
        "official_url", "hard_rule_count", "exclusion_count", "document_count", "faq_count",
    ]
    with open(csv_path, "w", encoding="utf-8", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=fieldnames)
        writer.writeheader()
        for s in ALL_SCHEMES:
            bf = s.get("benefit_formula") or {}
            fd = s.get("fund_details") or {}
            est = bf.get("amount") or bf.get("default") or 0
            writer.writerow(
                {
                    "scheme_code": s.get("scheme_code", ""),
                    "slug": s["slug"],
                    "name": s["name"],
                    "short_name": s.get("short_name", ""),
                    "source_portal": s.get("source_portal", ""),
                    "myscheme_category": s.get("myscheme_category", ""),
                    "scheme_status": s.get("scheme_status", "active"),
                    "expected_launch": s.get("expected_launch", ""),
                    "ministry": s["ministry"],
                    "department": s.get("department", ""),
                    "implementing_agency": s.get("implementing_agency", ""),
                    "level": s["level"],
                    "states": "|".join(s["states"]),
                    "primary_persona": s["primary_persona"],
                    "personas": "|".join(s["personas"]),
                    "category": s["category"],
                    "benefit_type": s["benefit_type"],
                    "benefit_summary": s["benefit_summary"],
                    "estimated_annual_inr": est,
                    "fy_2026_27_budget_cr": fd.get("annual_budget_cr", 0),
                    "total_outlay_cr": fd.get("total_outlay_cr") or "",
                    "funding_pattern": fd.get("funding_pattern", ""),
                    "disbursement_mode": fd.get("disbursement_mode", ""),
                    "beneficiaries_covered": fd.get("beneficiaries_covered", ""),
                    "application_mode": s.get("application_mode", ""),
                    "helpline": s.get("helpline", ""),
                    "deadline_info": s.get("deadline_info", ""),
                    "launch_year": s.get("launch_year", ""),
                    "official_url": s["official_url"],
                    "hard_rule_count": len((s.get("eligibility_rules") or {}).get("hard") or []),
                    "exclusion_count": len(s.get("exclusions") or []),
                    "document_count": len(s.get("documents_required") or []),
                    "faq_count": len(s.get("faqs") or []),
                }
            )
    print(f"Exported {len(ALL_SCHEMES)} enriched schemes -> {json_path.name} and {csv_path.name}")


if __name__ == "__main__":
    main()
