"""Idempotent CLI seeder for PostgreSQL or SQLite."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from app.core.database import ACTIVE_DB_DIALECT, Base, SessionLocal, engine
from app.services.db_service import seed_schemes


def main():
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        inserted = seed_schemes(db)
        print(f"Seeded successfully into {ACTIVE_DB_DIALECT}. New schemes inserted: {inserted}")
    finally:
        db.close()


if __name__ == "__main__":
    main()
