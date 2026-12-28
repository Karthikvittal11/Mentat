# MENTAT

**v0.1.0 · Early access**

Try the public [sample workspace](http://localhost:3000/demo) or [sign in](http://localhost:3000/login) to open your [private dashboard](http://localhost:3000/dashboard). Signed-in tasks persist in Supabase. Sample data, habit checks and focus timers reset on reload. Local Compose runs the demo and health checks without any cloud credentials.

- Use **Ctrl + K** or **⌘ + K** to find a page or task. Use Escape to close a dialog.
- Use **New task** and tick the checkbox to update daily progress. Select the title to edit the task.
- Set a category, priority (Low, Medium, High) and optional due date. Open **My tasks** to combine text, category, status and priority filters; **Today** on the overview counts tasks due today and overdue.
- Signed-in users can change their display name from **Edit profile** in the sidebar or workspace menu.
- Open MAGI to see example actions. Microphone access and AI services are outside this preview.
- See the [design notes, component sources and browser tests](web/INTERFACE.md).

## Branch workflow

Develop and release from `main`. Each push runs the Foundation workflow. Test account flows and database migrations with `mentat-dev`. Deploy a verified commit to Render and apply its finalized Supabase settings and migrations to `mentat-prod`. Provider settings are managed separately from Git.

## Run it locally

Install Git and Docker with Compose v2. Clone the project once.

```sh
git clone https://github.com/Karthikvittal11/Mentat.git
cd Mentat
docker compose up --build -d
```

Open [System status](http://localhost:3000/status) and choose **Run checks again**. Look for three green indicators. If startup is still in progress, check `docker compose ps` and `docker compose logs api web`. The three services listen on loopback ports 3000, 8000 and 54329. Stop them with `docker compose down`. Local database data persists in a named volume.

Compose uses its own development database with disposable credentials. No cloud account or API key is needed.

## First exercise

1. Run `docker compose stop db`. Refresh the status checks.
2. Open [API health](http://localhost:3000/api/health) and [database readiness](http://localhost:3000/api/ready). The first request returns HTTP 200 because FastAPI is running. The second returns HTTP 503 because the database is unavailable.
3. Run `docker compose start db`. Wait for PostgreSQL to start and check again. Both endpoints should return HTTP 200.

Follow the request through [the status page](web/app/status/page.tsx), [the Next.js probe handler](web/app/api/%5Bprobe%5D/route.ts), [the FastAPI handlers](api/main.py) and [the integration tests](api/tests/test_foundation.py).

## Develop with live reload

Use Node.js 22, Python 3.12 and Docker. Stop the full Compose stack before running the web app and API on the host to free their ports. Copy the example file only on a fresh checkout. Keep any existing local settings.

**Terminal 1 · API** (macOS, Linux or WSL)

```sh
docker compose up -d --wait db
cd api
python3.12 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
cp -n .env.example .env
python -m pytest -q
ruff check .
ruff format --check .
uvicorn main:create_app --factory --reload
```

**Terminal 2 · frontend** (from the repository root)

```sh
cd web
npm ci
npm run lint
npm run check
npm run dev
```

Run `npm run build` in web to check a production build. Run `npm run format` or `ruff format .` in the respective directory to format edits.

## Connect the development Supabase project

The hosted development instance is named **mentat-dev**. Its [readiness migration](supabase/migrations/20261221000000_mentat_ready.sql) is already installed. It returns one constant integer and grants anonymous callers permission to execute only that probe. On another project, apply the SQL in its Supabase SQL editor first.

To use hosted mode, edit the ignored `api/.env` from the live reload setup. Set `SUPABASE_URL` to the project URL and `SUPABASE_PUBLISHABLE_KEY` to its publishable key. Restart FastAPI. The hosted probe takes precedence over the local database URL. It checks Supabase's REST API and PostgreSQL together. No database password, service-role key or user data is needed. Keep all provider configuration out of Git.

## Environment boundaries

| Environment | Database | Web to API |
|---|---|---|
| Local Compose | PostgreSQL in Docker | Internal service name |
| Local live reload | Local database or mentat-dev | Defaults to 127.0.0.1 on port 8000 |
| CI | Disposable PostgreSQL | Docker Compose |
| Render free services | mentat-prod | HTTPS API_URL at runtime |

Use [api/.env.example](api/.env.example) and [web/.env.example](web/.env.example) as templates. For production, set APP_ENV to production, inject configuration through the hosting provider and keep dev credentials out of the configuration. A direct SQLAlchemy production connection requires sslmode=verify-full and the provider CA. Free Render services can sleep when idle. The first request may take a minute.

## Accounts and task storage

1. Apply the [SQL migrations](supabase/migrations) once in filename order in a fresh Supabase project. For the hosted projects compare migration names before replaying anything; the newest file adds task priorities (existing tasks default to Medium). The provider records its own timestamps.
2. Copy web/.env.example to web/.env.local for local Next.js development. Set SITE_URL to the exact origin and use the same project URL and publishable key as the API. Never use a secret or service-role key. For Render set these values at runtime. The web service uses RENDER_EXTERNAL_URL when SITE_URL is unset.
3. In Supabase Auth, keep email confirmation on. Set Site URL to the site origin and allow both exact URLs ending in /auth/callback and /auth/callback?flow=recovery. The callback also checks the PKCE exchange result for password recovery, and session failures return to login with a message instead of redirecting back to the dashboard. The default confirmation template contains a link; open it in the original browser for PKCE. Mentat can accept a six digit confirmation code at /verify-email once enabled. To send codes, add `{{ .Token }}` to the **Confirm signup** email template while retaining `{{ .ConfirmationURL }}` for the link. Supabase projects created on the free plan after June 3, 2026 require custom SMTP before email templates can be edited. Configure and verify custom SMTP, test a real code, then set AUTH_EMAIL_OTP_ENABLED=true. Until then the app shows only the working confirmation link flow. The recovery template still needs its confirmation URL.
4. Default Supabase email delivery only supports team members. Configure [custom SMTP](https://supabase.com/docs/guides/auth/auth-smtp), verify signup and reset links, then set AUTH_EMAIL_MODE=public to remove the notice. Email delivery restrictions are enforced by the provider.
5. To enable Google, add the provider client ID and secret in Supabase Auth. Use the Supabase provider callback URL in Google Cloud, then set GOOGLE_AUTH_ENABLED=true on the web service. No Google secret belongs in the repository.
6. Run the [transactional isolation test](supabase/tests/ownership.sql) on development only. Run npm test in web against a running site. The authenticated test requires TEST_ACCOUNT_EMAIL and TEST_ACCOUNT_PASSWORD for a disposable, confirmed development user. Without them only the public tests run.

The Next.js server validates users with Supabase Auth. HttpOnly cookies carry sessions. Row-level policies and column grants restrict each account to its own profile and tasks. The public health endpoints never forward browser cookies. The two services deploy from the api and web folders using their Dockerfiles. Deploy the API first, then set API_URL to its HTTPS origin on web. Releases use manual deployment from main.

## Learn the foundation

| Tickets | What to learn | Practice |
|---|---|---|
| MNT-001, 006 | Git, branches and folder structure | Run `git status` and `git log --oneline -3`. Find which folder runs each service. |
| MNT-002 | TypeScript, React state and async requests | Change a status label and use the Network panel to find both requests. |
| MNT-003 | Python functions, FastAPI and HTTP | Run the health endpoint from [FastAPI docs](http://localhost:8000/docs). |
| MNT-004 | PostgreSQL and Supabase | Explain why SELECT 1 needs no tables. Try the database exercise above. |
| MNT-005, 010 | Environment variables and secrets | Compare both example files. Check that `git check-ignore api/.env` prints its path. |
| MNT-007, 008 | Formatting, tests and continuous integration | Read [the workflow](.github/workflows/foundation.yml) and run its checks locally. |
| MNT-009 | Containers, networking and volumes | Identify why the API uses db inside Compose and 127.0.0.1 outside it. |

Recommended references include [Next.js](https://nextjs.org/docs/app/getting-started), [FastAPI](https://fastapi.tiangolo.com/tutorial/first-steps/), [Supabase](https://supabase.com/docs/guides/database/overview) and [Docker Compose](https://docs.docker.com/compose/gettingstarted/).
