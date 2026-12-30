"""Unit & API integration tests for IT26-178 SchemeSense v2 (91 schemes, 8 portals, Upcoming & Funds)."""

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


def test_health_and_enriched_catalog(client):
    res = client.get("/api/health")
    assert res.status_code == 200
    assert res.json()["scheme_count"] >= 90

    pres = client.get("/api/personas").json()
    assert len(pres["personas"]) == 8
    assert len(pres["states"]) == 36
    assert len(pres["myscheme_categories"]) == 15

    # Every scheme must have non-empty enriched metadata
    schemes = client.get("/api/schemes").json()["schemes"]
    for s in schemes:
        assert s["scheme_code"]
        assert s["myscheme_category"]
        assert s["helpline"]
        assert s["fund_details"]
        assert len(s["exclusions"]) >= 1
        assert len(s["faqs"]) >= 2
        assert len(s["reference_urls"]) >= 1


def test_upcoming_and_funds_endpoints(client):
    up = client.get("/api/upcoming")
    assert up.status_code == 200
    assert up.json()["count"] >= 10

    funds = client.get("/api/funds/summary")
    assert funds.status_code == 200
    body = funds.json()
    assert body["total_annual_budget_cr"] > 500000
    assert body["total_multi_year_outlay_cr"] > 1000000
    assert len(body["schemes"]) >= 90


def test_strict_student_and_agriculture_isolation(client):
    st = client.post(
        "/api/discover",
        json={
            "persona": "student",
            "log_session": False,
            "profile": {
                "persona": "student", "state": "Tamil Nadu", "education_level": "ug",
                "stream": "engineering", "marks_percent": 84, "studied_govt_school": True,
                "annual_income": 180000, "age": 19, "gender": "male", "category": "obc",
            },
        },
    ).json()
    assert all(x["scheme"]["primary_persona"] == "student" for x in st["eligible"] + st["almost_eligible"] + st["ineligible"])
    assert "pm-kisan" not in {x["scheme"]["slug"] for x in st["eligible"]}

    ag = client.post(
        "/api/discover",
        json={
            "persona": "farmer",
            "log_session": False,
            "profile": {
                "persona": "farmer", "state": "Tamil Nadu", "land_acres": 2.2,
                "land_ownership": "owner", "crop_type": "paddy", "irrigation_type": "borewell",
                "annual_income": 95000, "age": 38, "gender": "male", "category": "obc",
                "is_income_taxpayer": False, "has_kcc": False,
            },
        },
    ).json()
    assert all(x["scheme"]["primary_persona"] == "farmer" for x in ag["eligible"] + ag["almost_eligible"] + ag["ineligible"])
    assert "pm-kisan" in {x["scheme"]["slug"] for x in ag["eligible"]}


def test_skills_and_finance_portals(client):
    sk = client.post("/api/discover", json={"persona": "skills", "log_session": False, "profile": {"age": 22, "education_level": "ug", "annual_income": 200000, "is_first_time_worker": True}}).json()
    assert sk["evaluated_count"] >= 8
    assert sk["eligible_count"] >= 4

    fn = client.post("/api/discover", json={"persona": "finance", "log_session": False, "profile": {"age": 29, "has_minor_child": True, "has_girl_child_under_10": True}}).json()
    slugs = {x["scheme"]["slug"] for x in fn["eligible"]}
    assert "pm-jan-dhan-yojana" in slugs
    assert "pm-jeevan-jyoti-bima-yojana" in slugs
    assert "pm-suraksha-bima-yojana" in slugs
    assert "nps-vatsalya-minor-pension" in slugs


def test_nlp_routing_all_major_roles():
    assert classify_persona("2nd year B.Tech girl student in TN 8.5 CGPA 2 lakh")[0] == "student"
    assert classify_persona("Small paddy farmer 1.5 hectare borewell solar pump")[0] == "farmer"
    assert classify_persona("Graduate looking for PM Internship PMKVY AI and PM-VBRY")[0] == "skills"
    assert classify_persona("Need Jan Dhan account PMJJBY PMSBY and NPS Vatsalya")[0] == "finance"
    e = extract_entities("1.5 hectare paddy farmer in TN with 8.4 CGPA 2.5 lakh income")
    assert e["state"] == "Tamil Nadu"
    assert e["land_acres"] == pytest.approx(3.71, abs=0.05)
    assert e["annual_income"] == 250000
