"""AI-Powered Multilingual Voice Assistant service.

Handles natural spoken questions in ANY of India's 22 scheduled languages + English:
  1. Translates query to English (with built-in offline keyword fallback)
  2. Classifies persona & extracts demographic slots
  3. Matches either a specifically mentioned scheme OR runs the deterministic Rule Engine
  4. Constructs a clear, detailed 5-pillar spoken + structured response:
       - Eligibility Criteria (personalized pass/fail/missing checks)
       - Benefits & Fund Details (annual ₹, 5-yr value, FY 2026-27 budget ratio)
       - Required Documents
       - Application Process (steps, mode, portal)
       - Important Details (exclusions, deadline, helpline)
  5. Translates spoken response + structured sections into the user's preferred Indian language.
"""

from __future__ import annotations

import re
from typing import Any

from app.core.languages import get_language
from app.services.benefit_engine import estimate_benefit, run_discovery
from app.services.nlp_engine import SchemeRetriever, classify_persona, extract_entities
from app.services.rule_engine import evaluate_scheme
from app.services.translate_service import translate_batch, translate_text

# Offline multilingual persona hints in native scripts for zero-latency fallback
MULTILINGUAL_HINTS: dict[str, list[str]] = {
    "student": ["छात्र", "छात्रवृत्ति", "विद्यार्थी", "மாணவன்", "மாணவி", "உதவித்தொகை", "விடுதி", "విద్యార్థి", "స్కాలర్‌షిప్", "ವಿದ್ಯಾರ್ಥಿ", "വിദ്യാർത്ഥി", "ছাত্র", "বৃত্তি", "विद्यार्थ्यांसाठी", "શિષ્યવૃત્તિ", "ਵਿੱਦਿਆਰਥੀ", "ଛାତ୍ର", "طالب"],
    "farmer": ["किसान", "खेती", "फसल", "कृषि", "விவசாயி", "பயிர்", "நீர்ப்பாசனம்", "రైతు", "పంట", "ರೈತ", "ಬೆಳೆ", "കർഷകൻ", "কৃষক", "ফসল", "शेतकरी", "ખેડૂત", "ਕਿਸਾਨ", "ଚାଷୀ", "کسان"],
    "skills": ["कौशल", "नौकरी", "प्रशिक्षण", "திறன்", "வேலை", "పని", "ఉద్యోగం", "ಕೌಶಲ್ಯ", "തൊഴിൽ", "চাকরি", "নোকরি", "रोजगार"],
    "finance": ["बैंक", "बीमा", "पेंशन", "वित्तीय", "வங்கி", "காப்பீடு", "ஓய்வூதியம்", "బీమా", "బ్యాంకు", "ವಿಮೆ", "ಬ್ಯಾಂಕ್", "ഇൻഷുറൻസ്", "বীমা", "ব্যাংক", "پینشن"],
    "women": ["महिला", "பெண்", "மகளிர்", "మహిళ", "ಮಹಿಳೆ", "വനിത", "নারী", "સ્ત્રી", "ਔਰਤ", "মহিলা", "خاتون"],
    "senior": ["वरिष्ठ", "स्वास्थ्य", "आयुष्मान", "மூத்த", "மருத்துவ", "ఆరోగ్య", "ವೃದ್ಧ", "ആരോഗ്യ", "স্বাস্থ্য", "بزرگ"],
}


def _find_named_scheme(query_en: str, schemes: list[dict[str, Any]], retriever: SchemeRetriever) -> tuple[dict[str, Any] | None, float]:
    ql = query_en.lower()
    best: dict[str, Any] | None = None
    best_score = 0.0

    alias_map = {
        "pm kisan": "pm-kisan", "pm-kisan": "pm-kisan",
        "pmfby": "pmfby-crop-insurance", "fasal bima": "pmfby-crop-insurance", "crop insurance": "pmfby-crop-insurance",
        "kcc": "kcc-kisan-credit-card", "kisan credit": "kcc-kisan-credit-card",
        "kusum": "pm-kusum-solar-pump", "solar pump": "pm-kusum-solar-pump",
        "pudhumai": "tn-pudhumai-penn", "pudhumai penn": "tn-pudhumai-penn",
        "tamil pudhalvan": "tn-tamil-pudhalvan",
        "pragati": "aicte-pragati-girls",
        "vidyalaxmi": "pm-vidyalaxmi-csis",
        "csss": "csss-college-university",
        "ayushman": "ayushman-bharat-pmjay", "pm-jay": "ayushman-bharat-pmjay", "pmjay": "ayushman-bharat-pmjay",
        "pmjdy": "pm-jan-dhan-yojana", "jan dhan": "pm-jan-dhan-yojana",
        "pmjjby": "pm-jeevan-jyoti-bima-yojana",
        "pmsby": "pm-suraksha-bima-yojana",
        "nps vatsalya": "nps-vatsalya-minor-pension",
        "atal pension": "atal-pension-yojana", "apy": "atal-pension-yojana",
        "mudra": "pm-mudra-yojana", "pmmy": "pm-mudra-yojana",
        "pmegp": "pmegp-enterprise",
        "vishwakarma": "pm-vishwakarma",
        "pm-setu": "pm-setu-iti-upgrade", "pm setu": "pm-setu-iti-upgrade",
        "pm-vbry": "pm-viksit-bharat-rojgar-yojana", "vbry": "pm-viksit-bharat-rojgar-yojana",
        "pm internship": "pm-internship-scheme",
        "pmkvy": "pmkvy-4-skill",
        "surya ghar": "pm-surya-ghar-muft-bijli", "muft bijli": "pm-surya-ghar-muft-bijli",
        "pmay": "pm-awas-yojana-gramin",
        "dhan dhaanya": "pm-dhan-dhaanya-krishi-yojana", "dhan-dhaanya": "pm-dhan-dhaanya-krishi-yojana",
        "makhana": "national-makhana-board",
        "pulses": "mission-aatmanirbharta-pulses",
        "sukanya": "sukanya-samriddhi",
        "ujjwala": "pm-ujjwala-yojana",
        "magalir": "tn-magalir-urimai-thogai",
        "gruha lakshmi": "ka-gruha-lakshmi",
        "mgnrega": "mgnrega", "g ram g": "mgnrega",
        "biopharma": "biopharma-shakti-mission",
        "indiaai": "indiaai-mission-futureskills",
        "khelo india": "khelo-india-sports-scholarship",
        "drone didi": "namo-drone-didi-phase-2",
        "bima sakhi": "bima-sakhi-expansion",
        "bhasha pustak": "bharatiya-bhasha-pustak",
        "e-shram": "e-shram-portal", "eshram": "e-shram-portal",
    }
    for alias, slug in alias_map.items():
        if alias in ql:
            hit = next((s for s in schemes if s["slug"] == slug), None)
            if hit:
                return hit, 0.98

    scores = retriever.score_query(query_en)
    for s in schemes:
        sc = scores.get(s["slug"], 0.0)
        if sc > best_score:
            best_score = sc
            best = s
    return (best, best_score) if best_score >= 0.22 else (None, best_score)


def _offline_persona_detect(raw_text: str) -> str:
    for p, words in MULTILINGUAL_HINTS.items():
        if any(w in raw_text for w in words):
            return p
    return "all"


def build_voice_response(
    text: str,
    language: str,
    profile: dict[str, Any],
    schemes: list[dict[str, Any]],
    retriever: SchemeRetriever,
    scheme_slug: str | None = None,
) -> dict[str, Any]:
    lang_meta = get_language(language)
    is_english = lang_meta["translate_code"] == "en"

    # 1. Translate incoming user voice text to English if non-English
    if is_english:
        query_en = text
        in_translated = False
    else:
        query_en, in_translated = translate_text(text, target_lang="en", source_lang="auto")

    # 2. Persona + Slot Extraction
    detected_persona, confidence, _ = classify_persona(query_en)
    if detected_persona == "all":
        hint_p = _offline_persona_detect(text)
        if hint_p != "all":
            detected_persona, confidence = hint_p, 0.85

    entities = extract_entities(query_en)
    merged_profile = dict(profile or {})
    merged_profile.update({k: v for k, v in entities.items() if k != "intents"})
    if detected_persona != "all":
        merged_profile["persona"] = detected_persona

    # 3. Resolve Target Scheme OR Run Full Discovery
    target_scheme: dict[str, Any] | None = None
    if scheme_slug:
        target_scheme = next((s for s in schemes if s["slug"] == scheme_slug), None)
    if not target_scheme:
        named, _ = _find_named_scheme(query_en, schemes, retriever)
        if named:
            target_scheme = named
            if detected_persona == "all":
                detected_persona = named["primary_persona"]
                confidence = max(confidence, 0.9)

    related_schemes: list[dict[str, Any]] = []

    if target_scheme:
        ev = evaluate_scheme(target_scheme, merged_profile)
        ben = estimate_benefit(target_scheme, merged_profile)
        fd = target_scheme.get("fund_details") or {}
        docs = target_scheme.get("documents_required") or []
        steps = target_scheme.get("application_steps") or []
        excl = target_scheme.get("exclusions") or []
        status_label = ev["status"].replace("_", " ").title()

        elig_lines = []
        for rule in (target_scheme.get("eligibility_rules", {}).get("hard") or []):
            elig_lines.append(rule.get("label", ""))
        elig_text = "; ".join(elig_lines) if elig_lines else "Open to eligible Indian citizens."

        budget_line = (
            f"FY 2026-27 Budget: ₹{int(fd['annual_budget_cr']):,} Crore ({fd.get('funding_pattern', 'Central/State')})."
            if fd.get("annual_budget_cr")
            else f"Funding: {fd.get('funding_pattern', 'Government backed pool')}."
        )

        sections_en = [
            {
                "key": "eligibility",
                "title": "Eligibility Criteria",
                "body": f"Your profile verdict: {status_label} ({ev['match_score']}% match). Requirements: {elig_text}."
                + (f" Missing info: {'; '.join(ev['missing_criteria'][:2])}." if ev["missing_criteria"] else "")
                + (f" Note: {ev['improvement_tip']}" if ev["improvement_tip"] else ""),
            },
            {
                "key": "benefits",
                "title": "Benefits & Fund Details",
                "body": f"{target_scheme['benefit_summary']}. Estimated personal value: ₹{ben['annual_inr']:,} per year (₹{ben['five_year_inr']:,} over 5 years). {budget_line} Covered beneficiaries: {fd.get('beneficiaries_covered', 'Eligible citizens')}.",
            },
            {
                "key": "documents",
                "title": "Required Documents",
                "body": ", ".join(docs) + ".",
            },
            {
                "key": "process",
                "title": "Application Process",
                "body": " ".join(f"Step {i+1}: {st}." for i, st in enumerate(steps))
                + f" Mode: {target_scheme.get('application_mode', 'Online')}. Portal: {target_scheme['official_url']}.",
            },
            {
                "key": "important",
                "title": "Important Details & Exclusions",
                "body": f"Window / Deadline: {target_scheme['deadline_info']}. Helpline: {target_scheme.get('helpline', '1800-11-0001')}. Ministry: {target_scheme['ministry']}. Exclusions: {'; '.join(excl[:3]) if excl else 'See official portal'}.",
            },
        ]

        spoken_en = (
            f"Here are the complete details for {target_scheme['name']}. "
            f"{target_scheme['summary']} "
            f"For eligibility: {elig_text}. Based on your profile, your status is {status_label} with a {ev['match_score']} percent match. "
            f"Benefits: {target_scheme['benefit_summary']}, estimated around {ben['annual_inr']} rupees per year. {budget_line} "
            f"Documents required: {', '.join(docs[:5])}. "
            f"How to apply: {' '.join(f'Step {i+1}, {st}.' for i, st in enumerate(steps[:4]))} "
            f"You can apply via {target_scheme.get('application_mode', 'online portal')}. "
            f"Important: {target_scheme['deadline_info']}. For help, call {target_scheme.get('helpline', '1800-11-0001')}."
        )
        headline_en = target_scheme["name"]
        related_schemes = [
            {
                "slug": target_scheme["slug"],
                "name": target_scheme["name"],
                "short_name": target_scheme.get("short_name") or target_scheme["name"],
                "primary_persona": target_scheme["primary_persona"],
                "benefit_summary": target_scheme["benefit_summary"],
                "official_url": target_scheme["official_url"],
                "helpline": target_scheme.get("helpline"),
                "match_score": ev["match_score"],
                "status": ev["status"],
            }
        ]
    else:
        effective_p = detected_persona if detected_persona != "all" else (profile.get("persona") or "all")
        disc = run_discovery(schemes, merged_profile, persona_filter=effective_p)
        top = (disc["eligible"] + disc["almost_eligible"])[:4]

        if top:
            lead = top[0]
            ts = lead["scheme"]
            names_list = ", ".join(f"{it['scheme']['short_name'] or it['scheme']['name']} ({it['scheme']['benefit_summary']})" for it in top[:3])
            headline_en = f"Top {effective_p.title() if effective_p != 'all' else 'Government'} Scheme Matches"
            sections_en = [
                {
                    "key": "eligibility",
                    "title": "Matched Overview & Eligibility",
                    "body": f"Detected role: {effective_p.title()}. Found {disc['eligible_count']} eligible and {disc['almost_eligible_count']} almost eligible schemes. Top matches: {names_list}.",
                },
                {
                    "key": "benefits",
                    "title": "Combined Annual Benefits",
                    "body": f"Estimated stackable value: ₹{disc['stacking']['total_annual_inr']:,} per year (₹{disc['stacking']['total_five_year_inr']:,} over 5 years). Lead scheme: {ts['name']} — {ts['benefit_summary']}.",
                },
                {
                    "key": "documents",
                    "title": "Common Documents Needed",
                    "body": ", ".join(ts.get("documents_required") or ["Aadhaar Card", "Bank Passbook", "Income Certificate"]) + ".",
                },
                {
                    "key": "process",
                    "title": "Next Step to Apply",
                    "body": " ".join(f"Step {i+1}: {st}." for i, st in enumerate((ts.get("application_steps") or [])[:3]))
                    + f" Official Portal: {ts['official_url']}.",
                },
                {
                    "key": "important",
                    "title": "Important Details & Helpline",
                    "body": f"Ask me by name about any matched scheme for full exclusions & FAQs. Lead scheme helpline: {ts.get('helpline', '1800-11-0001')}. Deadline: {ts['deadline_info']}.",
                },
            ]
            spoken_en = (
                f"I understood your request as a {effective_p if effective_p != 'all' else 'citizen'} query. "
                f"You have {disc['eligible_count']} eligible schemes with an estimated total benefit of {disc['stacking']['total_annual_inr']} rupees per year. "
                f"Your top schemes are: {names_list}. "
                f"To get started with {ts['name']}, keep {', '.join((ts.get('documents_required') or [])[:4])} ready, and apply via {ts.get('application_mode', 'online portal')}. "
                f"Helpline is {ts.get('helpline', '1800-11-0001')}. Ask me to explain any scheme in full detail."
            )
            related_schemes = [
                {
                    "slug": it["scheme"]["slug"],
                    "name": it["scheme"]["name"],
                    "short_name": it["scheme"].get("short_name") or it["scheme"]["name"],
                    "primary_persona": it["scheme"]["primary_persona"],
                    "benefit_summary": it["scheme"]["benefit_summary"],
                    "official_url": it["scheme"]["official_url"],
                    "helpline": it["scheme"].get("helpline"),
                    "match_score": it["evaluation"]["match_score"],
                    "status": it["evaluation"]["status"],
                }
                for it in top
            ]
        else:
            headline_en = "SchemeSense Voice Assistant Guide"
            spoken_en = (
                "I can explain any Indian government scheme in detail. Tell me a scheme name like PM-KISAN, Pudhumai Penn, "
                "Ayushman Bharat, Mudra Loan, PM-SETU, or Jan Dhan — or describe yourself as a student, farmer, woman, worker, or senior citizen."
            )
            sections_en = [
                {
                    "key": "eligibility",
                    "title": "How to Ask",
                    "body": "Say your role (Student, Farmer, Youth, Woman, MSME, Worker, Senior), state, income, and what benefit you need.",
                },
                {
                    "key": "important",
                    "title": "Languages Supported",
                    "body": "All 22 Scheduled Indian languages + English (Hindi, Tamil, Telugu, Kannada, Malayalam, Bengali, Marathi, Gujarati, Punjabi, Odia, Assamese, Urdu, Sanskrit, Kashmiri, Konkani, Maithili, Nepali, Sindhi, Dogri, Bodo, Manipuri, Santali).",
                },
            ]

    # 4. Translate all outputs into the user's preferred Indian language!
    out_translated = True
    if not is_english:
        pack = [headline_en, spoken_en]
        for sec in sections_en:
            pack.append(sec["title"])
            pack.append(sec["body"])
        res_batch = translate_batch(pack, target_lang=lang_meta["code"], source_lang="en")
        items = res_batch["items"]
        out_translated = bool(res_batch["translated"])
        headline = items[0]
        spoken_text = items[1]
        sections = []
        cursor = 2
        for sec in sections_en:
            sections.append({"key": sec["key"], "title": items[cursor], "body": items[cursor + 1]})
            cursor += 2
    else:
        headline = headline_en
        spoken_text = spoken_en
        sections = sections_en

    # Clean markdown symbols for TTS clarity
    spoken_clean = re.sub(r"[*_`#•]+", "", spoken_text)

    return {
        "language": lang_meta["code"],
        "language_name": lang_meta["native_name"],
        "speech_code": lang_meta["speech_code"],
        "tts_code": lang_meta["tts_code"],
        "rtl": lang_meta["rtl"],
        "translated_input": in_translated,
        "translated_output": out_translated,
        "query_original": text,
        "query_english": query_en,
        "detected_persona": detected_persona,
        "confidence": round(confidence, 3),
        "extracted_entities": entities,
        "merged_profile": merged_profile,
        "headline": headline,
        "spoken_text": spoken_clean,
        "sections": sections,
        "related_schemes": related_schemes,
    }
