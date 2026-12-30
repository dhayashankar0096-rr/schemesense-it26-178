# SchemeSense — Government Scheme Eligibility & Benefit Discovery (`IT26-178`)

**Domain:** Data Science, FinTech & Social Innovation  
**Stack:** Python 3.12 · Declarative Rule Engine · Hybrid NLP (TF-IDF + Indian NER) · FastAPI · PostgreSQL (with SQLite local fallback) · React 18 + TypeScript + Tailwind PWA · Docker  
**Official References:** `https://financialservices.gov.in/schemes-and-services` · `https://india.gov.in/` · `https://www.myscheme.gov.in/` (All 15 Official Categories, 5,270+ live index) · Union Budget 2025–26 & 2026–27

---

## Core Concept — 8 Persona-First Portals (`91` Enriched Schemes · `36` States/UTs)
When a **Student** enters, the entire UI adapts to **Students** (`18` schemes). When a **Farmer / Agriculture citizen** enters, it adapts to **Agriculture** (`19` schemes).  
Now expanded with **Skills & Jobs (`10`)**, **DFS Banking, Insurance & Pension (`10`)**, **Women & Child (`9`)**, **MSME & Business (`9`)**, **Workers & Social Welfare (`7`)**, and **Health, Housing & Seniors (`9`)** — including **`13` Upcoming / Budget 2026–27 Pipeline schemes** and **complete FY 2026–27 Fund & Budget Allocations (`₹6.22 Lakh Cr` annual BE / `₹15.43 Lakh Cr` multi-year outlays)**.

---

## Architecture

```mermaid
flowchart LR
    U[Laptop Web / Mobile PWA] -->|React + TS + Tailwind| API[FastAPI REST API]
    API --> NLP[Hybrid NLP Engine<br/>Persona Classifier + NER + TF-IDF]
    API --> RE[Deterministic Rule Engine<br/>JSON DSL + XAI Audit]
    API --> BE[FinTech Benefit Engine<br/>Annual / 5-Yr / Stacking / What-If]
    API --> DB[(PostgreSQL 16 / SQLite)]
```

---

## Key Features
- **Dedicated Role Portals** (`Student`, `Agriculture`, `Women`, `MSME`, `Workers`, `Senior / Health`) with dynamic accent themes, role-specific profile forms, and strict zero-noise isolation (with optional cross-persona toggle).
- **Natural-Language Auto-Routing** — type *"I am a 2nd year B.Tech girl student in TN with 8.5 CGPA and income 2 lakh"* or *"Small paddy farmer 1.5 hectare borewell needing solar pump subsidy"*. Automatically parses Indian formats (`lakh`, `hectare → acres`, `CGPA → %`, state aliases), routes to the right portal, and fuses TF-IDF relevance with Rule Engine verdicts.
- **Explainable Rule Engine (XAI)** — every scheme shows exact passed ✓, failed ✗, and missing ? criteria, plus an expandable **Rule JSON DSL** viewer for project evaluation/viva.
- **FinTech Benefit Calculator & What-If Simulator** — personalized ₹ annual & 5-year cumulative totals, **mutual-exclusion stacking check** (prevents double-counting core scholarships!), side-by-side Comparator, and Recharts sensitivity curves across income, land area, marks, or age.
- **Document Checklist & Application Tracker** — persisted bookmark status (`Saved` → `Collecting Docs` → `Applied` → `Approved`) with printable checklist.
- **Live Data Science Analytics** — PostgreSQL/SQLite-backed Recharts dashboard showing catalog distribution, benefit mechanisms, frequent rule attributes, and NLP confidence logs.
- **Laptop + Mobile Responsive PWA** — desktop multi-column workspace + mobile bottom-tab navigation, touch-friendly bottom-sheet filters, and installable Web App manifest + service worker.

---

## Project Structure

```
it26-178-gov-schemes/
├── docker-compose.yml              # PostgreSQL 16 + FastAPI + Nginx React PWA
├── run_local.ps1                   # One-click Windows local launcher
├── notebooks/
│   └── IT26_178_EDA_and_NLP_Eval.ipynb
├── backend/
│   ├── app/
│   │   ├── main.py                 # FastAPI endpoints & Swagger (/docs)
│   │   ├── core/                   # Config, DB (PostgreSQL + fallback), Personas
│   │   ├── models/db_models.py     # SQLAlchemy 2.0 ORM models
│   │   ├── schemas/api_schemas.py  # Pydantic request/response schemas
│   │   ├── services/
│   │   │   ├── rule_engine.py      # Declarative XAI Rule Engine
│   │   │   ├── nlp_engine.py       # Persona classifier + NER + TF-IDF + Q&A
│   │   │   ├── benefit_engine.py   # FinTech estimator + Stacking + Simulator
│   │   │   └── db_service.py       # Seeder + Analytics queries
│   │   └── data_seed/              # 58 curated Indian schemes (Python source)
│   ├── data/                       # Exported schemes_dataset.json & .csv
│   ├── sql/schema_postgres.sql     # Explicit PostgreSQL 16 DDL + GIN indexes
│   ├── scripts/                    # seed_db.py & export_dataset.py
│   └── tests/test_engines.py       # pytest suite
└── frontend/
    ├── public/                     # PWA manifest.json, sw.js, icon.svg
    └── src/
        ├── components/             # Navbar (+ mobile tabs), SchemeCard, Drawer
        ├── pages/                  # Home, Portal, Assistant, Simulator, Saved, Analytics
        ├── lib/                    # API client & format helpers
        └── types/                  # TypeScript interfaces
```

---

## Running Locally (Zero Setup)

### Option 1: One-Click Windows Script
```powershell
powershell -ExecutionPolicy Bypass -File .\run_local.ps1
```

### Option 2: Manual Start
**Backend (FastAPI):**
```powershell
cd backend
.\.venv\Scripts\uvicorn app.main:app --host 0.0.0.0 --port 8010 --reload
```
- Swagger API Docs: `http://localhost:8010/docs`
- Automatically creates & seeds SQLite (`schemesense.db`) if PostgreSQL is not configured.

**Frontend (React + Vite PWA):**
```powershell
cd frontend
npm run dev
```
- Laptop: `http://localhost:5173`
- **Mobile on same Wi-Fi:** open `http://<YOUR-PC-IP>:5173` (e.g., find IP with `ipconfig`).

### Option 3: Full Production Stack with PostgreSQL 16 (Docker)
```bash
docker compose up --build
```
- App: `http://localhost:8080`
- API: `http://localhost:8000/docs`
- PostgreSQL 16: `localhost:5432` (`schemesense_db` initialized from `backend/sql/schema_postgres.sql`)

---

## Running Tests & Dataset Export
```powershell
cd backend
.\.venv\Scripts\python scripts\export_dataset.py
.\.venv\Scripts\pytest tests\test_engines.py -v
```

> **Disclaimer:** Eligibility rules and benefit estimates are modeled from publicly available Indian government scheme guidelines for educational/discovery purposes (IT26-178). Always verify final rules, amounts, and deadlines on the linked official `.gov.in` portals before applying.
