# Mentat Sprint 1 beta

The beta includes password registration and login, a private workspace, profile editing, and tasks with due dates, priorities, filters, and Today counts. Google sign-in, email verification, and recovery testing are deferred. A full hosted database export was restored to an isolated local Supabase stack; row counts and ownership checks passed under MNT-040.

Sprint 1 is closed for the personal beta with 39 stories Done and three stories Deferred: MNT-019, MNT-020, and MNT-021. Deferred stories are not counted as completed.

## Verified beta build

On 29 December 2026, the live web deployment `dep-dcpveplckfvc73d06q4g` (commit `da9f275`) and API deployment `dep-dcpaqesipgvc73a5u390` were live on Render, both configured from `main`. The web login page, API health, and readiness returned HTTP 200 after the free services warmed up. A disposable account passed registration, logout, password login, private-route redirect, dashboard reload, profile edit persistence, and task creation, filtering, completion, reopening, and deletion. The first signup attempt timed out during a cold start; the immediate repeat passed. This is a beta smoke check, not a load or deliverability test.

Beta URL: https://mentat-web-kv11.onrender.com

## Release checks

1. Confirm both Render services deploy from GitHub `main` and use `mentat-dev`. Review pending migrations before releasing a build that needs them.
2. Check the login page and both `/api/health` and `/api/ready` through the frontend. A cold start can require a retry. A sustained failure needs investigation before release.
3. Use a disposable test account to sign in, reload the dashboard, edit the profile, and create, edit, complete, reopen, and delete a task. Confirm logout redirects a new dashboard request to login.
4. In Render application logs, search for `web_request_failed` or `api_probe_failed`. These custom events contain a route category or probe name. They omit exception text, URLs, payloads, and credentials. Review the events alongside Render's built-in logs.

## Rollback

Record the live Render deployment IDs before release. If smoke checks fail persistently, roll back the affected service to its last working deployment. Leave additive task columns in place during an application rollback. Verify frontend login, API health, readiness, and a signed-in dashboard reload after rollback. Follow [the database recovery runbook](database-recovery.md) for a database incident.
