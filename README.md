# MENTAT

**Sprint 1 · Epic 2 · Interface preview**

Open the landing page at [localhost:3000](http://localhost:3000). Try the guided tour, or visit the [demo workspace](http://localhost:3000/dashboard). The [login](http://localhost:3000/login) and [registration](http://localhost:3000/signup) screens have disabled fields. No credentials are collected. Task and habit changes and the timer live in memory. Reload to reset the sample data. The appearance preference stays in this browser.

- Use **Ctrl + K** or **⌘ + K** to find a page or task. Use Escape to close a dialog.
- Use **New task** and tick the checkbox to update daily progress. Select the title to edit the task.
- Open MAGI to see example actions. Microphone access and AI services are outside this preview.
- See the [design notes, component sources and browser tests](web/INTERFACE.md).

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

Follow the request through [the status page](web/app/status/page.tsx), [the Next.js proxy](web/next.config.mjs), [the FastAPI handlers](api/main.py) and [the integration tests](api/tests/test_foundation.py).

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
| Future production | Separate Supabase project | HTTPS API_URL set at frontend build time |

Use [api/.env.example](api/.env.example) and [web/.env.example](web/.env.example) as templates. For production, set APP_ENV to production, inject configuration through the hosting provider and keep dev credentials out of the configuration. A direct SQLAlchemy production connection requires sslmode=verify-full and the provider CA. No production infrastructure is provisioned.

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
