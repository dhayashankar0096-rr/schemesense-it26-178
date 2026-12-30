"""Unit & API integration tests for SchemeSense (91 schemes, 8 portals, 23 Indian languages, AI Voice)."""

import sys
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from app.main import app
from app.services.nlp_engine import classify_persona, extract_entities


@pytest.fixture(scope="module")
def client():
    with TestClient(app) as c:
        yield c


def test_health_and_zero_project_code(client):
    res = client.get("/api/health")
    assert res.status_code == 200
    body = res.json()
    assert body["scheme_count"] >= 90
    assert body["languages_supported"] == 23
    assert "project" not in body
    assert "26-178" not in str(body)


def test_all_23_indian_languages_endpoint(client):
    res = client.get("/api/languages")
    assert res.status_code == 200
    langs = res.json()["languages"]
    assert len(langs) == 23
    codes = {l["code"] for l in langs}
    for req in ("en", "hi", "ta", "te", "kn", "ml", "bn", "mr", "gu", "pa", "or", "as", "ur", "sa", "ne", "mai", "kok", "doi", "sd", "ks", "mni", "brx", "sat"):
        assert req in codes


def test_voice_converse_5_pillars_english_and_multilingual(client):
    r_en = client.post(
        "/api/voice/converse",
        json={
            "text": "Explain PM-KISAN eligibility, benefits, documents and how to apply",
            "language": "en",
            "profile": {"land_ownership": "owner", "land_acres": 2, "is_income_taxpayer": False},
        },
    )
    assert r_en.status_code == 200
    b = r_en.json()
    assert b["language"] == "en"
    assert len(b["sections"]) == 5
    keys = {s["key"] for s in b["sections"]}
    assert keys == {"eligibility", "benefits", "documents", "process", "important"}
    assert "PM-KISAN" in b["spoken_text"]

    # Multilingual offline-safe fallback test (Tamil query)
    r_ta = client.post(
        "/api/voice/converse",
        json={
            "text": "நான் விவசாயி, PM-KISAN திட்டம் பற்றி சொல்லுங்கள்",
            "language": "ta",
            "profile": {"persona": "farmer"},
        },
    )
    assert r_ta.status_code == 200
    bt = r_ta.json()
    assert bt["language"] == "ta"
    assert bt["speech_code"] == "ta-IN"
    assert bt["detected_persona"] == "farmer"
    assert len(bt["sections"]) == 5


def test_upcoming_and_funds_endpoints(client):
    up = client.get("/api/upcoming")
    assert up.status_code == 200
    assert up.json()["count"] >= 10
    funds = client.get("/api/funds/summary")
    assert funds.status_code == 200
    assert funds.json()["total_annual_budget_cr"] > 500000


def test_strict_student_and_agriculture_isolation(client):
    st = client.post(
        "/api/discover",
        json={
            "persona": "student", "log_session": False,
            "profile": {"persona": "student", "state": "Tamil Nadu", "education_level": "ug", "stream": "engineering", "marks_percent": 84, "studied_govt_school": True, "annual_income": 180000, "age": 19, "gender": "male", "category": "obc"},
        },
    ).json()
    assert all(x["scheme"]["primary_persona"] == "student" for x in st["eligible"] + st["almost_eligible"] + st["ineligible"])

    ag = client.post(
        "/api/discover",
        json={
            "persona": "farmer", "log_session": False,
            "profile": {"persona": "farmer", "state": "Tamil Nadu", "land_acres": 2.2, "land_ownership": "owner", "crop_type": "paddy", "irrigation_type": "borewell", "annual_income": 95000, "age": 38, "gender": "male", "category": "obc", "is_income_taxpayer": False, "has_kcc": False},
        },
    ).json()
    assert all(x["scheme"]["primary_persona"] == "farmer" for x in ag["eligible"] + ag["almost_eligible"] + ag["ineligible"])
    assert classify_persona("2nd year B.Tech girl student in TN 8.5 CGPA 2 lakh")[0] == "student"
    assert extract_entities("1.5 hectare paddy farmer in TN")["land_acres"] == pytest.approx(3.71, abs=0.05)
