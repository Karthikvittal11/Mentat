import os

import pytest
from fastapi.testclient import TestClient

from main import create_app, database_url


def test_supabase_connection_format():
    url = database_url(
        "postgresql://example.com/postgres?sslmode=verify-full", "production"
    )
    assert url.drivername == "postgresql+psycopg"
    with pytest.raises(ValueError):
        database_url("postgresql://example.com/postgres", "production")


def test_api_is_alive_even_when_db_is_unavailable(monkeypatch):
    monkeypatch.delenv("SUPABASE_URL", raising=False)
    monkeypatch.setenv("APP_ENV", "test")
    monkeypatch.setenv("DATABASE_URL", "postgresql://test:secret@127.0.0.1:1/mentat")
    with TestClient(create_app()) as client:
        assert client.get("/api/health").json() == {"status": "ok"}
        res = client.get("/api/ready")
        assert res.status_code == 503
        assert res.json() == {"status": "unavailable"}
        assert res.headers["cache-control"] == "no-store"


@pytest.mark.skipif(
    not (os.getenv("DATABASE_URL") or os.getenv("SUPABASE_URL")),
    reason="No integration database configured",
)
def test_database():
    with TestClient(create_app()) as client:
        response = client.get("/api/ready")
        assert response.status_code == 200
        assert response.json() == {"status": "ready"}
