"""Vercel Serverless Python entrypoint exposing the FastAPI app on /api/*."""

import os
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
BACKEND_DIR = ROOT / "backend"
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

os.environ.setdefault("VERCEL", "1")

from app.core.database import Base, SessionLocal, engine  # noqa: E402
from app.main import app  # noqa: E402
from app.services.auth_service import seed_demo_accounts  # noqa: E402
from app.services.db_service import seed_schemes  # noqa: E402

# Ensure tables, 91 enriched schemes & demo login accounts exist even if ASGI lifespan is skipped
Base.metadata.create_all(bind=engine)
_db = SessionLocal()
try:
    from app.models.db_models import Scheme

    if _db.query(Scheme).count() < 90:
        seed_schemes(_db)
    seed_demo_accounts(_db)
finally:
    _db.close()
