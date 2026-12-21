"""Integration tests run only against the disposable local services."""

import re
from uuid import uuid4

import httpx
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import text

from main import app, auth_url, db, origin

pytestmark = pytest.mark.skipif(
    auth_url != "http://127.0.0.1:9999" or db.url.host != "127.0.0.1",
    reason="Local fixtures only",
)
headers = {"Origin": origin, "X-Mentat": "1"}
password = "test-only-very-long-123"
task = {
    "title": "Morning run",
    "due": "2027-03-01",
    "category": "Health",
    "priority": "Medium",
}


def code(email):
    mail = "http://127.0.0.1:8025/api/v1/"
    messages = httpx.get(mail + "messages").json()["messages"]
    item = next(m for m in messages if m["To"][0]["Address"] == email)
    body = httpx.get(mail + "message/" + item["ID"]).json()["HTML"]
    return re.search(r"code is (\d+)", body).group(1)


def register():
    client = TestClient(app, headers=headers)
    email = f"tester-{uuid4()}@example.com"
    creds = {"email": email, "password": password}
    signup = client.post("/api/signup", json=dict(name="Mira", **creds))
    assert signup.status_code == 200, signup.text
    assert client.post("/api/login", json=creds).status_code == 401
    result = client.post("/api/verify", json={"email": email, "code": code(email)})
    assert result.status_code == 200, result.text
    assert "HttpOnly" in result.headers["set-cookie"]
    assert client.get("/api/me").json()["email"] == email
    return client, email


def test_guard():
    client = TestClient(app)
    assert client.get("/api/tasks").status_code == 401
    assert client.post("/api/tasks", json=task).status_code == 403
    assert (
        client.post(
            "/api/tasks",
            headers={**headers, "Origin": "https://other.example"},
            json=task,
        ).status_code
        == 403
    )


def test_signup_reset_and_logout():
    a, email = register()
    a.cookies.delete("access_token")
    assert a.get("/api/me").status_code == 200
    assert a.post("/api/logout").is_success
    assert a.get("/api/me").status_code == 401
    assert a.post("/api/recover", json={"email": email}).is_success
    new_password = password + "!"
    assert a.post(
        "/api/reset",
        json={"email": email, "password": new_password, "code": code(email)},
    ).is_success
    a.post("/api/logout")
    assert (
        a.post("/api/login", json={"email": email, "password": password}).status_code
        == 401
    )
    assert a.post(
        "/api/login", json={"email": email, "password": new_password}
    ).is_success


def test_private_tasks():
    a, _ = register()
    b, _ = register()
    for invalid in ({"title": "  "}, {"due": "2026-02-31"}, {"owner": str(uuid4())}):
        assert a.post("/api/tasks", json={**task, **invalid}).status_code == 422
    result = a.post("/api/tasks", json=task)
    assert result.status_code == 201
    path = "/api/tasks/" + result.json()["id"]
    assert b.get("/api/tasks").json() == []
    assert b.put(path, json=task).status_code == 404
    assert b.delete(path).status_code == 404
    with db.begin() as conn:
        # Direct SQL without a WHERE owner predicate must still isolate rows.
        conn.execute(
            text("select set_config('mentat.user_id',:uid,true)"), {"uid": str(uuid4())}
        )
        assert not conn.execute(text("select id from mentat.tasks")).all()
    assert a.put(path, json={**task, "done": True}).json()["done"]
    assert a.get("/api/tasks").json()[0]["done"]
    assert a.delete(path).is_success
    assert a.get("/api/tasks").json() == []
