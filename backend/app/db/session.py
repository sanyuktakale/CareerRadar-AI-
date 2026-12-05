from collections.abc import Generator

from fastapi import Request
from sqlalchemy import Engine, create_engine, text
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session, sessionmaker

from .base import Base


def normalize_database_url(database_url: str) -> str:
    """Normalize standard PostgreSQL URIs to use the installed psycopg v3 driver."""
    trimmed = database_url.strip()
    if trimmed.startswith("postgresql://"):
        return trimmed.replace("postgresql://", "postgresql+psycopg://", 1)
    if trimmed.startswith("postgres://"):
        return trimmed.replace("postgres://", "postgresql+psycopg://", 1)
    return trimmed


def create_db_engine(database_url: str, echo: bool = False) -> Engine:
    """Create a SQLAlchemy engine compatible with both SQLite and PostgreSQL."""
    normalized_url = normalize_database_url(database_url)
    is_sqlite = normalized_url.startswith("sqlite")

    engine_kwargs: dict[str, object] = {
        "echo": echo,
        "future": True,
    }
    if is_sqlite:
        engine_kwargs["connect_args"] = {"check_same_thread": False}
    else:
        engine_kwargs["pool_pre_ping"] = True

    return create_engine(normalized_url, **engine_kwargs)


def create_session_factory(engine: Engine) -> sessionmaker[Session]:
    """Create a SQLAlchemy session factory bound to an engine."""
    return sessionmaker(
        bind=engine,
        autocommit=False,
        autoflush=False,
        expire_on_commit=False,
    )


def init_db(engine: Engine) -> None:
    """Create database tables for all registered ORM models."""
    # Ensure ORM models are imported before metadata creation.
    from . import models  # noqa: F401

    Base.metadata.create_all(bind=engine)


def get_db(request: Request) -> Generator[Session, None, None]:
    """FastAPI dependency yielding a scoped SQLAlchemy session per request."""
    session_factory: sessionmaker[Session] = request.app.state.session_factory
    db = session_factory()
    try:
        yield db
    finally:
        db.close()


def check_db_health(db: Session) -> tuple[bool, str, str | None]:
    """Run a lightweight connectivity check against the active database."""
    dialect = db.bind.dialect.name if db.bind is not None else "unknown"
    try:
        db.execute(text("SELECT 1"))
        return True, dialect, None
    except SQLAlchemyError as exc:
        return False, dialect, exc.__class__.__name__
