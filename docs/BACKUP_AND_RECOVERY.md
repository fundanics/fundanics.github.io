# FUNDANICS — Backup and recovery

## What is backed up

The scheduled GitHub Actions workflow exports three Supabase CLI database files:
- `roles.sql`
- `schema.sql`
- `data.sql`

It also downloads every object in the private `research-papers` Storage bucket and writes a manifest containing object paths, byte sizes, MIME types and SHA-256 hashes. The database and Storage exports are packaged into one compressed GitHub Actions artifact.

Supabase Storage objects are not included in a database dump, so the separate Storage export is required.

## One-time GitHub setup

In the repository `fundanics/fundanics.github.io`:

1. Open **Settings → Secrets and variables → Actions → New repository secret**.
2. Add `SUPABASE_DB_URL`: the PostgreSQL connection string from Supabase **Connect**. Prefer the session pooler connection if a direct connection is not reachable from GitHub-hosted runners.
3. Add `SUPABASE_SERVICE_ROLE_KEY`: the legacy service-role JWT from Supabase **Settings → API Keys**. Never commit it or put it in frontend code.
4. Open **Actions → FUNDANICS database and Storage backup → Run workflow**.

The workflow runs every Sunday at 20:30 UTC (Monday 02:00 India time) after the secrets are present. Artifacts are retained for 30 days. Download important backups and keep an additional encrypted copy in a separate account or offline location.

## Restore outline

1. Download and extract the backup artifact into a secure, access-controlled environment.
2. Verify checksums with `sha256sum -c SHA256SUMS.txt`.
3. Restore to a separate test Supabase project first. Do not test restores against production.
4. Use the Supabase CLI / PostgreSQL restore procedure appropriate to the target project's Postgres version. Restore roles, schema, then data in that order.
5. Recreate the Storage bucket before uploading files: bucket ID `research-papers`, **private**, max size **52,428,800 bytes (50 MiB)**, allowed MIME type `application/pdf`. Reapply `supabase/migrations/20261220192000_restrict_published_pdf_reads_to_anon.sql` after restoring the public application schema, then upload files from `storage/research-papers`.
6. Reconfigure Auth settings, API keys, redirect URLs, SMTP, MFA, and secrets. Supabase internal Auth and Storage schemas are not included in this application dump.
7. Verify public catalogue reads, administrator MFA, private draft PDF access, published PDF links, and record counts before switching production traffic.

## Important limitations

- This is a logical application-database and Storage-object backup, not a Supabase-managed point-in-time recovery backup.
- Supabase Free projects do not receive the platform's automatic daily backups; regular off-site exports are recommended.
- GitHub artifact retention is 30 days by design. Download and retain important backups elsewhere.
- The first workflow run is not complete until both repository secrets have been configured and a successful artifact appears in the Actions run.
- Never paste database connection strings or service-role keys into chat, issues, source files, or action logs.
