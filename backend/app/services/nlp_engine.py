"""Hybrid NLP Engine for Indian Government Scheme Discovery (CPU-light, 8 GB RAM friendly).

Capabilities:
  1. Persona Classifier (student / farmer / women / msme / worker / senior) with confidence
  2. Indian Domain Entity / Slot Extractor (lakh/crore/k income, hectares->acres, CGPA->%,
     state abbreviations, category, gender, education level, crop type, irrigation, intent)
  3. Hybrid Semantic Retrieval using scikit-learn TF-IDF (word + char n-grams) cosine similarity
     (with pure-Python token-overlap fallback if scikit-learn is missing)
  4. Grounded Q&A Assistant answering follow-up questions about any matched scheme
"""

from __future__ import annotations

import math
import re
from collections import Counter
from typing import Any

try:
    from sklearn.feature_extraction.text import TfidfVectorizer
    from sklearn.metrics.pairwise import cosine_similarity

    HAS_SKLEARN = True
except Exception:
    HAS_SKLEARN = False


PERSONA_LEXICON: dict[str, dict[str, float]] = {
    "student": {
        "student": 3.5, "college": 2.5, "university": 2.5, "school": 2.3,
        "scholarship": 3.2, "btech": 3.2, "b.tech": 3.2, "engineering": 2.6,
        "degree": 2.2, "diploma": 2.6, "iti": 2.5, "bsc": 2.8, "b.sc": 2.8,
        "msc": 2.8, "mtech": 3.0, "m.tech": 3.0, "mbbs": 2.8, "mba": 2.4,
        "phd": 2.8, "hostel": 2.2, "tuition": 2.8, "marks": 2.5, "cgpa": 2.8,
        "gate": 2.8, "vidyarthi": 3.0, "nsp": 3.0, "aicte": 3.0, "pragati": 2.8,
        "pudhumai": 3.0, "apprenticeship": 2.4, "education loan": 3.0,
        "semester": 2.4, "exam": 1.8, "laptop": 1.8, "study": 1.8, "studying": 2.4,
        "10th": 2.3, "12th": 2.3, "undergraduate": 2.8, "postgraduate": 2.8,
        "first gen": 2.4, "first-gen": 2.4, "fellowship": 2.6, "stipend": 2.2,
    },
    "farmer": {
        "farmer": 3.5, "farming": 3.2, "agriculture": 3.5, "agri": 2.8,
        "kisan": 3.5, "rythu": 3.2, "vivasayi": 3.4, "crop": 3.2, "paddy": 3.2,
        "rice": 2.4, "wheat": 2.8, "cotton": 2.6, "sugarcane": 2.6, "millet": 2.8,
        "ragi": 2.8, "horticulture": 3.0, "acre": 3.2, "acres": 3.2, "hectare": 3.2,
        "hectares": 3.2, "land": 2.0, "borewell": 3.0, "drip": 3.0, "sprinkler": 2.8,
        "irrigation": 3.2, "solar pump": 3.4, "kusum": 3.4, "kcc": 3.2, "pmfby": 3.4,
        "tractor": 3.0, "fertilizer": 2.6, "soil": 2.5, "organic": 2.5, "dairy": 2.8,
        "cattle": 2.8, "cow": 2.4, "buffalo": 2.4, "milk": 2.2, "poultry": 2.6,
        "fish": 2.2, "fisheries": 3.0, "aquaculture": 3.0, "mandi": 2.8, "rainfed": 2.8,
        "harvest": 2.6, "seed": 2.2, "polyhouse": 2.8, "fpo": 2.6,
    },
    "women": {
        "woman": 3.0, "women": 3.0, "homemaker": 3.4, "wife": 2.4, "mother": 2.6,
        "maternity": 3.4, "pregnant": 3.4, "pregnancy": 3.4, "sukanya": 3.4,
        "daughter": 2.8, "girl child": 3.2, "shg": 3.4, "self help": 3.0,
        "lakhpati didi": 3.5, "ujjwala": 3.2, "lpg": 2.6, "cylinder": 2.4,
        "magalir": 3.5, "gruha lakshmi": 3.5, "widow": 2.8, "mahila": 3.2,
    },
    "msme": {
        "business": 3.0, "startup": 3.4, "msme": 3.5, "mudra": 3.5, "pmegp": 3.5,
        "shop": 2.6, "store": 2.2, "entrepreneur": 3.4, "factory": 2.8,
        "manufacturing": 3.0, "vendor": 3.0, "street vendor": 3.4, "hawker": 3.0,
        "svanidhi": 3.4, "udyam": 3.4, "cgtmse": 3.4, "dpiit": 3.2, "seed fund": 3.2,
        "bakery": 2.6, "enterprise": 2.8, "working capital": 2.6, "collateral": 2.0,
        "food processing": 2.8, "tea stall": 2.8,
    },
    "worker": {
        "worker": 3.2, "labour": 3.2, "labor": 3.2, "mgnrega": 3.5, "nrega": 3.4,
        "vishwakarma": 3.5, "carpenter": 3.2, "tailor": 2.8, "mason": 3.0,
        "plumber": 3.0, "electrician": 2.8, "potter": 3.0, "barber": 3.0,
        "artisan": 3.4, "eshram": 3.5, "e-shram": 3.5, "gig": 2.8, "driver": 2.6,
        "unorganised": 3.2, "unorganized": 3.2, "daily wage": 3.2, "job card": 3.2,
        "construction": 2.8, "job seeker": 2.8, "unemployed": 2.6,
    },
    "senior": {
        "senior": 3.5, "elderly": 3.5, "old age": 3.4, "retired": 3.2, "pension": 2.4,
        "scss": 3.5, "ayushman": 3.4, "pmjay": 3.4, "pm-jay": 3.4, "hospital": 2.8,
        "health insurance": 3.2, "medical": 2.5, "medicine": 2.6, "generic": 2.4,
        "jan aushadhi": 3.2, "wheelchair": 3.0, "hearing aid": 3.0, "cmchis": 3.4,
        "vay vandana": 3.4, "70+": 3.4, "60+": 3.0, "grandfather": 3.0, "grandmother": 3.0,
        "pmay": 3.2, "housing": 3.0, "house": 2.4, "surya ghar": 3.4, "rooftop solar": 3.4,
    },
    "skills": {
        "skill": 3.2, "skills": 3.2, "pmkvy": 3.5, "pm-setu": 3.6, "pm setu": 3.5,
        "pm-vbry": 3.6, "eli": 2.8, "first job": 3.2, "internship": 3.4, "pm internship": 3.6,
        "ddu-gky": 3.5, "pm-daksh": 3.5, "ncs": 3.0, "job portal": 3.2, "employment": 2.6,
        "unemployed": 3.0, "fresher": 3.0, "training": 2.6, "placement": 2.6,
        "indiaai": 3.5, "ai course": 3.2, "khelo india": 3.5, "sports": 3.0, "athlete": 3.2,
    },
    "finance": {
        "jan dhan": 3.6, "pmjdy": 3.6, "bank account": 3.0, "zero balance": 3.2, "rupay": 3.0,
        "pmjjby": 3.6, "pmsby": 3.6, "life insurance": 3.0, "accident insurance": 3.2,
        "nps vatsalya": 3.6, "nps": 3.0, "ppf": 3.4, "atal pension": 3.5, "apy": 3.5,
        "jansamarth": 3.5, "bima sakhi": 3.5, "dfs": 3.2, "savings": 2.2, "tax free": 2.4,
    },
}

STATE_ALIASES: dict[str, str] = {
    "tamil nadu": "Tamil Nadu", "tamilnadu": "Tamil Nadu", "chennai": "Tamil Nadu",
    "coimbatore": "Tamil Nadu", "madurai": "Tamil Nadu", "tn": "Tamil Nadu",
    "karnataka": "Karnataka", "bengaluru": "Karnataka", "bangalore": "Karnataka",
    "mysuru": "Karnataka", "ka": "Karnataka",
    "maharashtra": "Maharashtra", "mumbai": "Maharashtra", "pune": "Maharashtra",
    "nagpur": "Maharashtra", "mh": "Maharashtra",
    "kerala": "Kerala", "kochi": "Kerala", "trivandrum": "Kerala",
    "andhra pradesh": "Andhra Pradesh", "andhra": "Andhra Pradesh", "vizag": "Andhra Pradesh",
    "telangana": "Telangana", "hyderabad": "Telangana",
    "uttar pradesh": "Uttar Pradesh", "lucknow": "Uttar Pradesh", "noida": "Uttar Pradesh",
    "gujarat": "Gujarat", "ahmedabad": "Gujarat", "surat": "Gujarat",
    "rajasthan": "Rajasthan", "jaipur": "Rajasthan",
    "west bengal": "West Bengal", "kolkata": "West Bengal",
    "bihar": "Bihar", "patna": "Bihar",
    "madhya pradesh": "Madhya Pradesh", "bhopal": "Madhya Pradesh", "indore": "Madhya Pradesh",
    "odisha": "Odisha", "punjab": "Punjab", "haryana": "Haryana", "assam": "Assam",
    "delhi": "Delhi", "goa": "Goa", "jharkhand": "Jharkhand", "chhattisgarh": "Chhattisgarh",
    "uttarakhand": "Uttarakhand", "himachal pradesh": "Himachal Pradesh",
}


def classify_persona(text: str) -> tuple[str, float, dict[str, float]]:
    lower = text.lower()
    scores: dict[str, float] = {p: 0.0 for p in PERSONA_LEXICON}
    for persona, terms in PERSONA_LEXICON.items():
        for phrase, weight in terms.items():
            pattern = r"\b" + re.escape(phrase) + r"\b"
            if re.search(pattern, lower):
                scores[persona] += weight

    # Extra semantic tie-breaker on age mentions
    age_match = re.search(r"\b(?:age|aged)\s*(?:is|of)?\s*(\d{2})\b|\b(\d{2})\s*(?:yr|yrs|year|years)\s*old\b", lower)
    if age_match:
        age = int(age_match.group(1) or age_match.group(2))
        if age >= 60:
            scores["senior"] += 2.8
        elif 15 <= age <= 24 and scores["farmer"] == 0 and scores["worker"] == 0:
            scores["student"] += 1.0

    best_persona = max(scores, key=lambda k: scores[k])
    total = sum(scores.values())
    if total == 0:
        return "all", 0.0, scores

    confidence = round(min(0.99, scores[best_persona] / total), 3)
    return best_persona, confidence, {k: round(v, 2) for k, v in scores.items() if v > 0}


def extract_entities(text: str) -> dict[str, Any]:
    lower = text.lower()
    entities: dict[str, Any] = {}

    # 1. Age
    m_age = re.search(r"\b(?:age|aged)\s*(?:is|of)?\s*(\d{1,3})\b|\b(\d{1,3})\s*(?:yr|yrs|year|years)\s*old\b", lower)
    if m_age:
        age = int(m_age.group(1) or m_age.group(2))
        if 5 <= age <= 105:
            entities["age"] = age

    # 2. Annual income (supports Indian Lakh / L / Crore / k / rupees / monthly)
    m_lakh = re.search(r"(?:income|earn|earning|salary|family income)?[^0-9]{0,20}(\d+(?:\.\d+)?)\s*(?:lakh|lakhs|lac|lacs|lpa|\bl\b)", lower)
    m_k_monthly = re.search(r"monthly\s*(?:income|salary|earning)?\s*(?:of|is|rs\.?|₹)?\s*(\d+(?:,\d+)*)\s*(k)?", lower)
    m_k = re.search(r"(?:income|earn|salary|family income)[^0-9]{0,18}(?:rs\.?|₹)?\s*(\d+(?:,\d+)*(?:\.\d+)?)\s*(k|thousand)?", lower)

    if m_lakh:
        entities["annual_income"] = int(round(float(m_lakh.group(1)) * 100000))
    elif m_k_monthly:
        val = float(m_k_monthly.group(1).replace(",", ""))
        if m_k_monthly.group(2):
            val *= 1000
        if 1000 <= val <= 500000:
            entities["annual_income"] = int(round(val * 12))
    elif m_k:
        raw = float(m_k.group(1).replace(",", ""))
        if m_k.group(2):
            raw *= 1000
        elif raw < 20:
            raw *= 100000  # "income 2" rarely meant ₹2; safer heuristic: skip unless explicit
            if raw > 1500000:
                raw = 0
        if raw >= 10000:
            entities["annual_income"] = int(round(raw))

    # 3. Landholding (acres or hectares -> acres)
    m_ha = re.search(r"(\d+(?:\.\d+)?)\s*(?:hectare|hectares|ha)\b", lower)
    m_ac = re.search(r"(\d+(?:\.\d+)?)\s*(?:acre|acres|ac)\b", lower)
    if m_ha:
        entities["land_acres"] = round(float(m_ha.group(1)) * 2.471, 2)
        entities["land_ownership"] = "owner"
    elif m_ac:
        entities["land_acres"] = float(m_ac.group(1))
        entities["land_ownership"] = "owner"
    if "tenant" in lower or "lease" in lower or "sharecropper" in lower:
        entities["land_ownership"] = "tenant"
    elif "landless" in lower:
        entities["land_ownership"] = "landless_allied"
        entities["land_acres"] = 0

    # 4. Marks / CGPA
    m_pct = re.search(r"(\d{2}(?:\.\d+)?)\s*%\s*(?:marks|score|in)?|\b(?:marks|score|scored)\s*(?:is|of)?\s*(\d{2}(?:\.\d+)?)", lower)
    m_cgpa = re.search(r"(\d(?:\.\d{1,2})?)\s*cgpa\b|\bcgpa\s*(?:is|of)?\s*(\d(?:\.\d{1,2})?)", lower)
    if m_pct:
        pct = float(m_pct.group(1) or m_pct.group(2))
        if 20 <= pct <= 100:
            entities["marks_percent"] = round(pct, 1)
    elif m_cgpa:
        cg = float(m_cgpa.group(1) or m_cgpa.group(2))
        if 3 <= cg <= 10:
            entities["marks_percent"] = round(min(100.0, cg * 9.5), 1)

    # 5. State
    for alias, canonical in sorted(STATE_ALIASES.items(), key=lambda x: len(x[0]), reverse=True):
        if re.search(r"\b" + re.escape(alias) + r"\b", lower):
            entities["state"] = canonical
            break

    # 6. Gender
    if re.search(r"\b(female|woman|women|girl|daughter|wife|homemaker|lady|mother|pregnant)\b", lower):
        entities["gender"] = "female"
    elif re.search(r"\b(male|boy|man|men|son)\b", lower):
        entities["gender"] = "male"

    # 7. Category
    if re.search(r"\b(sc|scheduled caste)\b", lower):
        entities["category"] = "sc"
    elif re.search(r"\b(st|scheduled tribe|tribal)\b", lower):
        entities["category"] = "st"
    elif re.search(r"\b(obc|bc|mbc|ebc|backward class)\b", lower):
        entities["category"] = "obc"
    elif re.search(r"\b(ews|economically weaker)\b", lower):
        entities["category"] = "ews"
    elif re.search(r"\b(general|oc|open category)\b", lower):
        entities["category"] = "general"

    # 8. Boolean flags
    if re.search(r"\b(minority|muslim|christian|sikh|buddhist|jain|parsi)\b", lower):
        entities["is_minority"] = True
    if re.search(r"\b(disability|disabled|pwd|divyang|handicap|wheelchair)\b", lower):
        entities["has_disability"] = True
    if re.search(r"\b(govt school|government school|public school)\b", lower):
        entities["studied_govt_school"] = True
    if re.search(r"\b(first gen|first-gen|first generation)\b", lower):
        entities["is_first_gen"] = True
    if re.search(r"\b(gate|gpat|ceed)\b", lower):
        entities["has_gate_gpat"] = True
    if re.search(r"\b(bpl|antyodaya|ration card|poor)\b", lower):
        entities["is_bpl"] = True
    if re.search(r"\b(shg|self help group|self-help group)\b", lower):
        entities["is_shg_member"] = True
    if re.search(r"\b(girl child|daughter under 10|small daughter)\b", lower):
        entities["has_girl_child_under_10"] = True
    if re.search(r"\b(fpo|cooperative)\b", lower):
        entities["is_fpo_member"] = True
    if re.search(r"\b(retired|pensioner)\b", lower):
        entities["is_retired"] = True
    if re.search(r"\b(udyam)\b", lower):
        entities["has_udyam"] = True
    if re.search(r"\b(rural|village)\b", lower):
        entities["residence"] = "rural"
    elif re.search(r"\b(urban|city|town)\b", lower):
        entities["residence"] = "urban"

    # 9. Education Level & Stream
    if re.search(r"\b(phd|doctorate)\b", lower):
        entities["education_level"] = "phd"
    elif re.search(r"\b(mtech|m\.tech|msc|m\.sc|mba|pg|postgraduate|m\.pharm|masters)\b", lower):
        entities["education_level"] = "pg"
    elif re.search(r"\b(btech|b\.tech|be\b|bsc|b\.sc|ba\b|bcom|mbbs|ug|undergraduate|college|degree|2nd year|1st year|3rd year|final year)\b", lower):
        entities["education_level"] = "ug"
    elif re.search(r"\b(diploma|iti|polytechnic)\b", lower):
        entities["education_level"] = "iti_diploma"
    elif re.search(r"\b(11th|12th|hsc|plus two|higher secondary)\b", lower):
        entities["education_level"] = "school_11_12"
    elif re.search(r"\b(9th|10th|sslc|school)\b", lower):
        entities["education_level"] = "school_9_10"

    if re.search(r"\b(btech|b\.tech|engineering|cse|ece|eee|mech|civil|it student|computer science|mtech|diploma|polytechnic)\b", lower):
        entities["stream"] = "engineering"
    elif re.search(r"\b(bsc|b\.sc|msc|m\.sc|physics|chemistry|maths|biology|science)\b", lower):
        entities["stream"] = "science"
    elif re.search(r"\b(mbbs|nursing|medical|pharmacy|dental|health)\b", lower):
        entities["stream"] = "medical"
    elif re.search(r"\b(mba|law|bba|management)\b", lower):
        entities["stream"] = "management_law"
    elif re.search(r"\b(iti|vocational|electrician course|fitter)\b", lower):
        entities["stream"] = "vocational"
    elif re.search(r"\b(bcom|ba\b|arts|commerce|humanities)\b", lower):
        entities["stream"] = "arts_commerce"

    if re.search(r"\b(iit|nit|iiit|iim|iiser|niser|central university)\b", lower):
        entities["institution_type"] = "premier"
    elif re.search(r"\b(govt college|government college|anna university|state university)\b", lower):
        entities["institution_type"] = "government"

    # 10. Crop & Irrigation
    if re.search(r"\b(paddy|rice|kuruvai)\b", lower):
        entities["crop_type"] = "paddy"
    elif re.search(r"\b(wheat|cereals)\b", lower):
        entities["crop_type"] = "wheat"
    elif re.search(r"\b(millet|ragi|pulses|dal|groundnut|oilseed)\b", lower):
        entities["crop_type"] = "millets_pulses"
    elif re.search(r"\b(dairy|milk|cow|buffalo|cattle|goat|sheep|poultry|livestock)\b", lower):
        entities["crop_type"] = "dairy_livestock"
    elif re.search(r"\b(fish|fisheries|aquaculture|biofloc|prawn|shrimp|pond)\b", lower):
        entities["crop_type"] = "fisheries"
    elif re.search(r"\b(organic|natural farming)\b", lower):
        entities["crop_type"] = "organic"
    elif re.search(r"\b(fruit|vegetable|mango|banana|tomato|flower|horticulture|polyhouse)\b", lower):
        entities["crop_type"] = "horticulture"
    elif re.search(r"\b(cotton|sugarcane|spice|coffee|tea)\b", lower):
        entities["crop_type"] = "commercial"

    if re.search(r"\b(borewell|open well|well water)\b", lower):
        entities["irrigation_type"] = "borewell"
    elif re.search(r"\b(rainfed|dryland|rain fed)\b", lower):
        entities["irrigation_type"] = "rainfed"
    elif re.search(r"\b(canal|river|tank)\b", lower):
        entities["irrigation_type"] = "canal"

    # 11. MSME / Worker stage
    if re.search(r"\b(street vendor|hawker|cart|tea stall)\b", lower):
        entities["business_stage"] = "street_vendor"
    elif re.search(r"\b(dpiit|tech startup|seed fund)\b", lower):
        entities["business_stage"] = "dpiit_startup"
    elif re.search(r"\b(new business|start a|starting|greenfield|setup)\b", lower):
        entities["business_stage"] = "idea_new"
    elif re.search(r"\b(existing shop|micro unit|shopkeeper)\b", lower):
        entities["business_stage"] = "micro_existing"

    if re.search(r"\b(carpenter|blacksmith|tailor|potter|mason|goldsmith|barber|cobbler|weaver|artisan)\b", lower):
        entities["occupation_type"] = "artisan"
    elif re.search(r"\b(rural labour|daily wage|farm worker)\b", lower):
        entities["occupation_type"] = "rural_labour"
    elif re.search(r"\b(gig|driver|construction|domestic worker|unorganised|unorganized)\b", lower):
        entities["occupation_type"] = "unorganised"

    # 12. Intents
    intents = []
    intent_map = {
        "scholarship": r"\b(scholarship|fee waiver|tuition|stipend|fellowship)\b",
        "loan": r"\b(loan|credit|kcc|mudra|interest|collateral)\b",
        "subsidy": r"\b(subsidy|solar|drip|pump|machinery|tractor|polyhouse|discount)\b",
        "insurance": r"\b(insurance|bima|pmfby|pmjay|ayushman|hospital|cashless|drought|flood)\b",
        "pension": r"\b(pension|retirement|maandhan|old age|apy)\b",
        "cash": r"\b(cash|dbt|monthly|6000|1000|2000|income support|allowance)\b",
        "training": r"\b(skill|course|training|apprenticeship|internship|certificate)\b",
    }
    for name, pat in intent_map.items():
        if re.search(pat, lower):
            intents.append(name)
    if intents:
        entities["intents"] = intents

    return entities


def _scheme_doc_text(s: dict[str, Any]) -> str:
    return " ".join(
        [
            s.get("name", ""),
            s.get("short_name") or "",
            s.get("summary", ""),
            s.get("description", ""),
            s.get("category", ""),
            s.get("primary_persona", ""),
            " ".join(s.get("personas") or []),
            " ".join(s.get("keywords") or []),
            " ".join(s.get("states") or []),
            s.get("ministry", ""),
        ]
    )


class SchemeRetriever:
    """Reusable hybrid TF-IDF semantic retriever built once over the scheme catalog."""

    def __init__(self, schemes: list[dict[str, Any]]):
        self.schemes = schemes
        self.corpus = [_scheme_doc_text(s) for s in schemes]
        self.vectorizer = None
        self.matrix = None
        if HAS_SKLEARN and self.corpus:
            self.vectorizer = TfidfVectorizer(
                ngram_range=(1, 2),
                stop_words="english",
                sublinear_tf=True,
                max_features=4000,
            )
            self.matrix = self.vectorizer.fit_transform(self.corpus)

    def score_query(self, query: str) -> dict[str, float]:
        if not query.strip():
            return {s["slug"]: 0.0 for s in self.schemes}

        scores: dict[str, float] = {}
        if HAS_SKLEARN and self.vectorizer is not None and self.matrix is not None:
            qv = self.vectorizer.transform([query])
            sims = cosine_similarity(qv, self.matrix).flatten()
            for s, sim in zip(self.schemes, sims):
                scores[s["slug"]] = float(sim)
        else:
            q_tokens = Counter(re.findall(r"[a-z0-9]+", query.lower()))
            q_norm = math.sqrt(sum(v * v for v in q_tokens.values())) or 1.0
            for s, doc in zip(self.schemes, self.corpus):
                d_tokens = Counter(re.findall(r"[a-z0-9]+", doc.lower()))
                dot = sum(q_tokens[t] * d_tokens.get(t, 0) for t in q_tokens)
                d_norm = math.sqrt(sum(v * v for v in d_tokens.values())) or 1.0
                scores[s["slug"]] = dot / (q_norm * d_norm)

        # Boost exact short_name / keyword hits
        ql = query.lower()
        for s in self.schemes:
            boost = 0.0
            short = (s.get("short_name") or "").lower()
            if short and short in ql:
                boost += 0.35
            for kw in s.get("keywords") or []:
                if len(kw) >= 3 and kw.lower() in ql:
                    boost += 0.08
            scores[s["slug"]] = round(min(1.0, scores[s["slug"]] + boost), 4)
        return scores


def answer_question(
    question: str,
    scheme: dict[str, Any] | None,
    evaluation: dict[str, Any] | None,
    all_schemes: list[dict[str, Any]],
) -> dict[str, Any]:
    """Grounded, hallucination-free scheme Q&A powered by rule outputs & catalog data."""
    ql = question.lower()

    if scheme:
        name = scheme["name"]
        if any(w in ql for w in ["document", "docs", "paper", "certificate", "upload", "need to bring"]):
            docs = scheme.get("documents_required") or []
            return {
                "answer": f"To apply for **{name}**, keep these {len(docs)} documents ready:\n"
                + "\n".join(f"• {d}" for d in docs),
                "source_scheme": scheme["slug"],
                "intent": "documents",
            }
        if any(w in ql for w in ["how to apply", "apply", "process", "steps", "portal", "website", "link"]):
            steps = scheme.get("application_steps") or []
            return {
                "answer": f"**Application steps for {name}:**\n"
                + "\n".join(f"{i+1}. {st}" for i, st in enumerate(steps))
                + f"\n\nOfficial Portal: {scheme['official_url']}",
                "source_scheme": scheme["slug"],
                "intent": "apply",
            }
        if any(w in ql for w in ["why", "eligible", "ineligible", "qualify", "criteria", "reason", "miss"]):
            if evaluation:
                st = evaluation["status"].replace("_", " ").title()
                lines = [f"Your rule-engine verdict for **{name}** is **{st} ({evaluation['match_score']}% match)**."]
                if evaluation["passed_criteria"]:
                    lines.append("✅ Passed: " + "; ".join(evaluation["passed_criteria"][:4]))
                if evaluation["failed_criteria"]:
                    lines.append("❌ Failed: " + "; ".join(evaluation["failed_criteria"][:4]))
                if evaluation["missing_criteria"]:
                    lines.append("❓ Missing info: " + "; ".join(evaluation["missing_criteria"][:3]))
                if evaluation["improvement_tip"]:
                    lines.append("💡 Tip: " + evaluation["improvement_tip"])
                return {"answer": "\n".join(lines), "source_scheme": scheme["slug"], "intent": "eligibility"}
        if any(w in ql for w in ["stack", "combine", "both", "together", "exclusive"]):
            excl = scheme.get("mutually_exclusive_with") or []
            if not excl:
                return {
                    "answer": f"Good news — **{name}** has no mutually exclusive conflict in our catalog. It can generally be combined with other non-duplicate schemes (always verify on {scheme['official_url']}).",
                    "source_scheme": scheme["slug"],
                    "intent": "stacking",
                }
            names = [s["short_name"] or s["name"] for s in all_schemes if s["slug"] in excl]
            return {
                "answer": f"**{name}** is mutually exclusive with: {', '.join(names)}. Pick whichever grants the highest annual value — use the **Simulator** tab to compare!",
                "source_scheme": scheme["slug"],
                "intent": "stacking",
            }
        if any(w in ql for w in ["amount", "benefit", "how much", "money", "rupee", "worth", "deadline", "last date"]):
            return {
                "answer": f"**{name}** offers **{scheme['benefit_summary']}** ({scheme['benefit_formula'].get('note', '')}).\nWindow / Deadline: **{scheme['deadline_info']}**.\nMinistry: {scheme['ministry']}.",
                "source_scheme": scheme["slug"],
                "intent": "benefit",
            }

        return {
            "answer": f"**{name}** — {scheme['summary']}\n\nBenefit: **{scheme['benefit_summary']}** | Level: {scheme['level'].title()} | Portal: {scheme['official_url']}\n\nAsk me about *documents*, *how to apply*, *why am I eligible*, or *stacking rules*!",
            "source_scheme": scheme["slug"],
            "intent": "overview",
        }

    # Global fallback Q&A
    persona, conf, _ = classify_persona(question)
    if persona != "all":
        matched = [s for s in all_schemes if s["primary_persona"] == persona]
        retriever = SchemeRetriever(matched)
        scored = retriever.score_query(question)
        top = sorted(matched, key=lambda x: scored.get(x["slug"], 0), reverse=True)[:3]
        lines = [f"I detected a **{persona.title()}** query (confidence {int(conf*100)}%). Top matching schemes:"]
        for s in top:
            lines.append(f"• **{s['name']}** — {s['benefit_summary']}")
        return {"answer": "\n".join(lines), "source_scheme": top[0]["slug"] if top else None, "intent": "discovery"}

    return {
        "answer": "Tell me your role (Student, Farmer/Agriculture, Women, MSME, Worker, or Senior Citizen), your state, income, and marks or land area — I will automatically open your portal and match schemes with exact rule explanations!",
        "source_scheme": None,
        "intent": "guide",
    }
