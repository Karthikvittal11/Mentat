"""Browser-facing API. The web app proxies /api so cookies stay first-party."""

import logging
import os
from datetime import date
from typing import Literal
from uuid import UUID

import httpx
from dotenv import load_dotenv
from fastapi import Depends, FastAPI, HTTPException, Request, Response
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from pydantic import BaseModel, ConfigDict, EmailStr, Field, SecretStr, field_validator
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded
from slowapi.util import get_remote_address
from sqlalchemy import create_engine, text

load_dotenv()
origin = os.environ["APP_ORIGIN"].rstrip("/")
secure = origin.startswith("https://")
auth_url = os.environ["AUTH_URL"].rstrip("/")
key = os.getenv("SUPABASE_PUBLISHABLE_KEY", "")
if not secure and origin != "http://localhost:3000":
    raise ValueError("Set an HTTPS APP_ORIGIN outside localhost")
if secure and (not key or not auth_url.startswith("https://")):
    raise ValueError("Configure hosted Supabase Auth")
db = create_engine(
    os.environ["DATABASE_URL"],
    pool_pre_ping=True,
    hide_parameters=True,
    connect_args={"prepare_threshold": None},
)
app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)
limiter = Limiter(key_func=get_remote_address)
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)
log = logging.getLogger("mentat")


@app.exception_handler(RequestValidationError)
async def invalid_input(request, exc):
    # Never echo rejected passwords or codes.
    return JSONResponse({"detail": "Check your input and try again."}, 422)


@app.middleware("http")
async def protect(request: Request, call_next):
    if request.method != "GET" and (
        request.headers.get("origin") != origin
        or request.headers.get("x-mentat") != "1"
    ):
        return JSONResponse({"detail": "Untrusted request origin."}, 403)
    response = await call_next(request)
    response.headers["Cache-Control"] = "private, no-store"
    if response.status_code >= 500:
        log.error("Service failure %s on %s", response.status_code, request.method)
    return response


class Email(BaseModel):
    email: EmailStr


class Password(Email):
    password: SecretStr = Field(min_length=12, max_length=72)

    @field_validator("password")
    @classmethod
    def byte_limit(cls, value):
        if len(value.get_secret_value().encode()) > 72:
            raise ValueError("Password exceeds 72 bytes")
        return value


class Signup(Password):
    name: str = Field(min_length=1, max_length=40, pattern=r"\S")


class Code(Email):
    code: str = Field(pattern=r"^[0-9]{6,10}$")


class Reset(Password, Code):
    pass


def auth(path, data=None, token=None, method="POST"):
    headers = {"apikey": key} if key else {}
    if token:
        headers["Authorization"] = f"Bearer {token}"
    try:
        result = httpx.request(
            method, auth_url + path, headers=headers, json=data, timeout=12
        )
    except httpx.HTTPError:
        raise HTTPException(503, "Sign-in service unavailable.")
    if result.status_code == 429:
        raise HTTPException(429, "Too many attempts. Try again later.")
    if result.status_code >= 500:
        raise HTTPException(503, "Sign-in service unavailable.")
    if not result.is_success:
        raise HTTPException(401, "Check your credentials or request a new code.")
    return result.json() if result.content else {}


def set_session(response, session):
    for field, lifetime in [
        ("access_token", session["expires_in"]),
        ("refresh_token", 604800),
    ]:
        response.set_cookie(
            field,
            session[field],
            max_age=lifetime,
            httponly=True,
            secure=secure,
            samesite="lax",
            path="/api",
        )


def identity(request: Request, response: Response):
    token = request.cookies.get("access_token")
    refresh = request.cookies.get("refresh_token")
    if token:
        try:
            return auth("/user", token=token, method="GET")
        except HTTPException as exc:
            if exc.status_code != 401:
                raise
    if not refresh or request.headers.get("x-mentat") != "1":
        raise HTTPException(401, "Sign in to continue.")
    session = auth("/token?grant_type=refresh_token", {"refresh_token": refresh})
    set_session(response, session)
    return session["user"]


@app.get("/api/health")
def health():
    with db.connect() as conn:
        conn.execute(text("select id from mentat.tasks limit 0"))
    return {"ready": True}


current_user = Depends(identity)


@app.get("/api/me")
def profile(user=current_user):
    return {
        "email": user["email"],
        "name": user["user_metadata"].get("name") or user["email"].split("@")[0],
    }


@app.post("/api/signup")
@limiter.limit("8/minute")
def signup(request: Request, form: Signup):
    auth(
        "/signup",
        {
            "email": form.email,
            "password": form.password.get_secret_value(),
            "data": {"name": form.name.strip()},
        },
    )
    return {"sent": True}


@app.post("/api/verify")
@limiter.limit("10/minute")
def verify(request: Request, form: Code, response: Response):
    set_session(
        response,
        auth("/verify", {"type": "signup", "email": form.email, "token": form.code}),
    )
    return {"ok": True}


@app.post("/api/login")
@limiter.limit("12/minute")
def login(request: Request, form: Password, response: Response):
    set_session(
        response,
        auth(
            "/token?grant_type=password",
            {"email": form.email, "password": form.password.get_secret_value()},
        ),
    )
    return {"ok": True}


@app.post("/api/recover")
@limiter.limit("5/minute")
def recover(request: Request, form: Email):
    try:
        auth("/recover", {"email": form.email})
    except HTTPException as exc:
        if exc.status_code != 401:
            raise
    return {"sent": True}


@app.post("/api/reset")
@limiter.limit("10/minute")
def reset(request: Request, form: Reset, response: Response):
    session = auth(
        "/verify", {"type": "recovery", "email": form.email, "token": form.code}
    )
    auth(
        "/user",
        {"password": form.password.get_secret_value()},
        session["access_token"],
        "PUT",
    )
    set_session(response, session)
    return {"ok": True}


@app.post("/api/logout")
def logout(request: Request, response: Response):
    token = request.cookies.get("access_token")
    try:
        if token:
            auth("/logout?scope=local", token=token)
    except HTTPException:
        log.warning("Could not revoke remote session during local logout")
    for field in ("access_token", "refresh_token"):
        response.delete_cookie(field, path="/api", secure=secure, httponly=True)
    return {"ok": True}


class Task(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    title: str = Field(min_length=1, max_length=160)
    category: Literal["Work", "Personal", "Health", "Study"]
    priority: Literal["Low", "Medium", "High"]
    due: date
    done: bool = False


def query(user, sql, **values):
    owner = UUID(user["id"])
    with db.begin() as conn:
        # Transaction-local so the next request cannot inherit this identity.
        conn.execute(
            text("select set_config('mentat.user_id', :uid, true)"), {"uid": str(owner)}
        )
        rows = conn.execute(text(sql), {"owner": owner, **values})
        return [dict(row) for row in rows.mappings()]


fields = "id,title,category,priority,due,done"


@app.get("/api/tasks")
@limiter.limit("180/minute")
def tasks(request: Request, user=current_user):
    return query(
        user,
        f"select {fields} from mentat.tasks where owner=:owner order by created_at desc",
    )


@app.post("/api/tasks", status_code=201)
@limiter.limit("60/minute")
def create(request: Request, form: Task, user=current_user):
    return query(
        user,
        f"""insert into mentat.tasks(owner,title,category,priority,due,done)
    values(:owner,:title,:category,:priority,:due,:done) returning {fields}""",
        **form.model_dump(),
    )[0]


@app.put("/api/tasks/{task_id}")
@limiter.limit("90/minute")
def update(request: Request, task_id: UUID, form: Task, user=current_user):
    rows = query(
        user,
        f"""update mentat.tasks set title=:title,category=:category,priority=:priority,due=:due,done=:done
        where id=:id and owner=:owner returning {fields}""",
        id=task_id,
        **form.model_dump(),
    )
    if not rows:
        raise HTTPException(404, "Task not found.")
    return rows[0]


@app.delete("/api/tasks/{task_id}")
@limiter.limit("60/minute")
def remove(request: Request, task_id: UUID, user=current_user):
    if not query(
        user,
        "delete from mentat.tasks where id=:id and owner=:owner returning id",
        id=task_id,
    ):
        raise HTTPException(404, "Task not found.")
    return {"ok": True}
