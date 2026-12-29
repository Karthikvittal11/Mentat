# Mentat database recovery

`mentat-dev` serves the hosted app. Run restore drills in disposable local PostgreSQL or Supabase. Keep Render pointed at the live project during a drill.

## Export and store a backup

Use the [Supabase backup and restore guide](https://supabase.com/docs/guides/platform/migrating-within-supabase/backup-restore) to export roles, schema, and data with the Supabase CLI. Obtain the database connection from the project owner through a secure channel. Keep dumps in encrypted storage with restricted access and record the date, source project, and migration version. Keep the connection string and dump files out of Git.

Record Auth providers, redirect URLs, and Render environment settings separately. Database dumps do not restore provider settings or Storage object contents. Limit local rehearsals to synthetic fixtures unless the restore environment is approved to hold live data.

## Verify a restore

1. Restore into a disposable target using the Supabase guide. Match the source PostgreSQL major version for a full hosted backup drill.
2. Check that the readiness probe returns `1` and that profile and task constraints, grants, and row-level policies exist.
3. Compare row counts with the backup inventory. On a local Supabase target, default table grants can remain after the schema import. Check the four privileges in `supabase/tests/ownership.sql`. If they differ from the source, run `supabase/restore/reapply_grants.sql` on the isolated target, then rerun the ownership test. Never use this restore script on the live project as part of a drill.
4. Record the backup date, restore time, and results. Before a real cutover, test password login, dashboard reload, and task creation against the restored project.

## Restore drill result

Applied the repository migrations to an isolated PostgreSQL instance in memory using PGlite, inserted a synthetic profile and task, then restored a compressed database snapshot into a fresh instance. The readiness probe, profile, task priority and due date, and account isolation checks passed. The drill used a minimal stand-in for Supabase Auth.

On 30 December 2026 IST, the owner exported `mentat-dev` roles, schema and data with Supabase CLI 3.8.0 and restored them to a separate local Supabase stack. The restored row counts matched the hosted source: 17 Auth users, 11 profiles and 1 task. RLS was enabled on profiles and tasks. The first ownership test reached its grant check but failed because all four tested privileges were broader on the local target (`t|t|t|t`) than on the hosted source (`f|f|f|f`). After applying `supabase/restore/reapply_grants.sql` to the local target, `supabase/tests/ownership.sql` completed with `ROLLBACK` and no error. This verified the isolated restore and account isolation. The owner should move the SQL files from the Desktop to encrypted, restricted storage and remove unencrypted copies after confirming that copy is usable.
