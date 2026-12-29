# Mentat Sprint 1 beta

The beta includes password registration and login, a private workspace, profile editing, and tasks with due dates, priorities, filters, and Today counts. Google sign-in, email verification, and recovery testing are deferred. The database restore rehearsal remains open because the local Docker runner ran out of disk space.

## Release checks

1. Confirm both Render services deploy from GitHub `main` and use `mentat-dev`. Review pending migrations before releasing a build that needs them.
2. Check the login page and both `/api/health` and `/api/ready` through the frontend. A cold start can require a retry. A sustained failure needs investigation before release.
3. Use a disposable test account to sign in, reload the dashboard, edit the profile, and create, edit, complete, reopen, and delete a task. Confirm logout redirects a new dashboard request to login.
4. In Render application logs, search for `web_request_failed` or `api_probe_failed`. These custom events contain a route category or probe name. They omit exception text, URLs, payloads, and credentials. Review the events alongside Render's built-in logs.

## Rollback

Record the live Render deployment IDs before release. If smoke checks fail persistently, roll back the affected service to its last working deployment. Leave additive task columns in place during an application rollback. Verify frontend login, API health, readiness, and a signed-in dashboard reload after rollback. Follow [the database recovery runbook](database-recovery.md) for a database incident.
