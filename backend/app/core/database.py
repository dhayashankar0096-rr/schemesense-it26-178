import logging
import os
import tempfile
from pathlib import Path
from sqlalchemy import create_engine, text
from sqlalchemy.orm import DeclarativeBase, sessionmaker

from app.core.config import BASE_DIR, get_settings

logger = logging.getLogger(__name__)
settings = get_settings()


class Base(DeclarativeBase):
    pass


def _default_sqlite_path() -> str:
    # Serverless platforms (Vercel) have a read-only project filesystem except /tmp
    if os.environ.get("VERCEL") or os.environ.get("AWS_LAMBDA_FUNCTION_NAME"):
        return (Path(tempfile.gettempdir()) / "schemesense.db").as_posix()
    return (BASE_DIR / "schemesense.db").as_posix()


def _build_engine():
    db_url = os.environ.get("DATABASE_URL") or settings.DATABASE_URL
    if db_url.startswith("postgresql"):
        try:
            eng = create_engine(db_url, pool_pre_ping=True, pool_size=5, max_overflow=10)
            with eng.connect() as conn:
                conn.execute(text("SELECT 1"))
            logger.info("Connected to PostgreSQL database.")
            return eng, "postgresql"
        except Exception as exc:
            logger.warning(
                "PostgreSQL unavailable (%s). Falling back to SQLite for seamless run.",
                exc,
            )
            fallback_url = f"sqlite:///{_default_sqlite_path()}"
            eng = create_engine(fallback_url, connect_args={"check_same_thread": False})
            return eng, "sqlite (fallback)"
    else:
        if os.environ.get("VERCEL") or os.environ.get("AWS_LAMBDA_FUNCTION_NAME"):
            sqlite_url = f"sqlite:///{_default_sqlite_path()}"
        else:
            sqlite_url = db_url
        eng = create_engine(sqlite_url, connect_args={"check_same_thread": False})
        return eng, "sqlite (serverless)" if os.environ.get("VERCEL") else "sqlite"


engine, ACTIVE_DB_DIALECT = _build_engine()
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
