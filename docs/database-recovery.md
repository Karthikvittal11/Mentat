# Mentat database recovery

`mentat-dev` serves the hosted app. Run restore drills in disposable local PostgreSQL or Supabase. Keep Render pointed at the live project during a drill.

## Export and store a backup

Use the [Supabase backup and restore guide](https://supabase.com/docs/guides/platform/migrating-within-supabase/backup-restore) to export roles, schema, and data with the Supabase CLI. Obtain the database connection from the project owner through a secure channel. Keep dumps in encrypted storage with restricted access and record the date, source project, and migration version. Keep the connection string and dump files out of Git.

Record Auth providers, redirect URLs, and Render environment settings separately. Database dumps do not restore provider settings or Storage object contents. Limit local rehearsals to synthetic fixtures unless the restore environment is approved to hold live data.

## Verify a restore

1. Restore into a disposable target using the Supabase guide. Match the source PostgreSQL major version for a full hosted backup drill.
2. Check that the readiness probe returns `1` and that profile and task constraints, grants, and row-level policies exist.
3. Compare row counts with the backup inventory. Run `supabase/tests/ownership.sql` against the isolated target and verify that signed-in users can access only their own tasks and profiles.
4. Record the backup date, restore time, and results. Before a real cutover, test password login, dashboard reload, and task creation against the restored project.

## Restore drill result

Applied the repository migrations to an isolated PostgreSQL instance in memory using PGlite, inserted a synthetic profile and task, then restored a compressed database snapshot into a fresh instance. The readiness probe, profile, task priority and due date, and account isolation checks passed. The drill used a minimal stand-in for Supabase Auth. A full export and restore of the hosted project still needs verification in a separate Supabase target.
