"""MNT-003 / MNT-004. Liveness checks the process. Readiness checks PostgreSQL."""

import os
from contextlib import asynccontextmanager

import httpx
from dotenv import load_dotenv
from fastapi import FastAPI, Response
from sqlalchemy import create_engine, text
from sqlalchemy.engine import make_url
from sqlalchemy.exc import SQLAlchemyError

load_dotenv()


def database_url(value: str, environment: str):
    if environment not in {"development", "test", "production"}:
        raise ValueError("Unknown APP_ENV")
    url = make_url(value)
    if url.drivername not in {"postgresql", "postgres", "postgresql+psycopg"}:
        raise ValueError("Use a PostgreSQL connection URL")
    if environment == "production" and url.query.get("sslmode") != "verify-full":
        raise ValueError("Production requires a verified database TLS connection")
    return url.set(drivername="postgresql+psycopg")


def create_app() -> FastAPI:
    environment = os.getenv("APP_ENV", "development")
    hosted = os.getenv("SUPABASE_URL", "").rstrip("/")
    if hosted and (
        not hosted.startswith("https://") or not os.getenv("SUPABASE_PUBLISHABLE_KEY")
    ):
        raise ValueError("Provide the HTTPS Supabase URL and publishable key")
    url = None if hosted else database_url(os.environ["DATABASE_URL"], environment)
    database = (
        None
        if hosted
        else create_engine(
            url,
            pool_pre_ping=True,
            pool_size=3,
            max_overflow=1,
            pool_timeout=4,
            hide_parameters=True,
            # Supabase transaction pooling does not support prepared statements.
            connect_args={"connect_timeout": 5, "prepare_threshold": None},
        )
    )

    @asynccontextmanager
    async def lifespan(app):
        yield
        if database is not None:
            database.dispose()

    app = FastAPI(
        title="MENTAT",
        lifespan=lifespan,
        docs_url=None if environment == "production" else "/docs",
    )

    @app.get("/api/health")
    def health():
        return {"status": "ok"}

    @app.get("/api/ready")
    def ready(response: Response):
        response.headers["Cache-Control"] = "no-store"
        try:
            if database is None:
                result = httpx.get(
                    hosted + "/rest/v1/rpc/mentat_ready",
                    headers={"apikey": os.environ["SUPABASE_PUBLISHABLE_KEY"]},
                    timeout=6,
                )
                result.raise_for_status()
                if result.text.strip() != "1":
                    raise ValueError("Unexpected database response")
            else:
                with database.connect() as conn:
                    conn.execute(text("select 1")).scalar_one()
        except (SQLAlchemyError, httpx.HTTPError, ValueError):
            # Keep connection details and provider errors out of public responses.
            response.status_code = 503
            return {"status": "unavailable"}
        return {"status": "ready"}

    return app
