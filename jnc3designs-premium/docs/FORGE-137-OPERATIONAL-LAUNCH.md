# Forge #137 — Operational Launch Preparation

**Status:** development implementation. No production deployment, migration, activation or active-workspace restore approved.

## Owner verification carried forward

December 30, 2026 CT: Forge 136 owner screenshots show existing Preview workspace revision 33, 31 records, structural checks passed. Usage estimator changed to 8 Bridge hours: 765 API requests, 785 Redis client calls, 480 Bridge writes, 240 watch reads per day (illustrative, not metered). Browser test of credential-free requests was inconclusive; owner then signed out and reopened /admin, which redirected to Clerk sign-in (Development mode). Direct GET of business, telemetry and readiness APIs returned their application's explicit "Sign in required." responses. No private records were shown. This confirms only the tested Preview signed-out GET/navigation cases, not non-owner, mutation authorization, production access or an independent security audit.

Forge 135 synthetic recovery passed: revision 17, 15 collections, 19 synthetic records, temporary cleanup confirmed. Forge 134 downloaded Preview export verification passed. Prior pilot records are not automatically real business records.

## Current-backup recovery rehearsal

Release Review verifies the selected downloaded v1 JSON backup entirely in the browser, reconstructs it using the application workspace decoder, rechecks its hash and compares checksum/revision to the loaded current workspace. Older/different backups can be checked locally without any storage changes. An exact current Preview match enables an explicit confirmation checkbox and a manual rehearsal button.

Only 2 metadata fields (revision and SHA-256 checksum) are sent to an authenticated, owner-only, same-origin Preview POST, with a bounded request body. No records or arbitrary storage names are accepted. Server independently reads the exact owner/branch key, reconstructs export, checks revision/checksum equality and rejects absent, stale or mismatching workspace before writing. The server uses the verified matching saved workspace, not uploaded data. It makes a unique NX temporary recovery copy with 900-second expiry, reads via normal workspace reader, verifies deep equality, deletes that acquired key and verifies absence. Failure cannot report success. No active workspace writes, no printer commands and no production business key read/write. Preview may use shared Redis infrastructure: the owner explicitly consents to the short-lived additional copy of their saved Preview records there; provider backups/retention are not controlled by this function. No real backup file leaves the browser. The separate synthetic rehearsal remains available.

The result demonstrates an exact matched-snapshot recovery rehearsal, not restoration from an older file or recovery of a missing source. SHA-256 checks integrity only; it does not authenticate provenance or encrypt data. Active-workspace real-data recovery is deliberately not enabled. Before sustained production reliance, agree to and test a separately authorized recovery procedure for actual backup files into isolated storage even when the original source is unavailable. Any subsequent recovery into an active key requires a fresh backup of existing records, explicit approval, authorization, concurrency protection, verified source, restore-to-empty or carefully reviewed conflict strategy, verification and rollback; do not hand-edit Redis or overwrite the active key based on this rehearsal.

## Production authentication guard

Release Review displays only mode derived from Clerk public and server secret key prefixes: Development, Production, or Mixed/unconfirmed (never key values). Production business writes now require both the explicit server-side production activation flag and production-mode Clerk key prefixes. Mode is a configuration signal, not proof of valid/matched keys, domain or correct account. Preview behavior is unchanged. This is an extra guard chosen for real business records, not a change to any current Vercel or Clerk setting. For launch, review the actual production instance, verified domain, enabled sign-in methods, invitation/signup policy and owner ID. Production user IDs may differ from Development; do not assume same ID. Keep Preview keys and records isolated.

Official Clerk setup: https://clerk.com/docs/guides/development/deployment/production

## Owner pilot

1. In the existing Preview Release Review confirm Forge 137 and revision 33/31 records if no additional edits. Download verified-format backup; choose the saved JSON under Verify a downloaded backup. Expected: checksum and reader reconstruction pass; current workspace matches.
2. In Matched backup recovery rehearsal check the explicit temporary-copy approval and click Run matched backup recovery. Expected: revision 33, 15 collections, 31 saved records, cleanup confirmed. Refresh normal workspace; prior records and revision remain unchanged. Do not upload or share the JSON in chat. If the snapshot changes between checking and rehearsing, download a fresh backup; do not delete test data.
3. Confirm Clerk key mode displays Development in Preview (matches owner screenshot). No change to keys or settings for Preview testing. Optionally confirm backup verifier rejects an unrelated or modified test JSON file. Signed-out, non-owner, stale checksum, wrong revision and production requests should not be allowed to create a temporary copy.
4. Review Vercel and Redis actual usage period/limits; screenshots of summaries only, no token/API key values. Separately verify admin privacy, mobile UI and public routes. Decide clean startup (recommended) versus reviewed real-record migration; no automatic copy from Preview.
5. Before entering real records, review recovery plan, production Clerk account/domain and owner setup, provider storage and Bridge publisher settings, previous deployment and rollback access; explicitly approve read-only staged production deployment. Only after live checks and a separate activation decision enable the write flag and redeploy the approved code. See Forge 136 staged procedure; live-key-mode requirement here supersedes the earlier flag-only gate.

## Local verification

68 automated tests pass, including local exact-file verification, stale/mismatched/unavailable source rejection before writes, authorization, strict bounded proof request, exact temporary round-trip, active data preservation and production Clerk mode gating. Local optimized build uses placeholder Clerk configuration. Real authenticated Preview rehearsal, provider usage, privacy, non-owner access, production configuration and operational approval remain pending.

## Owner confirmation — December 31, 2026 CT

Owner screenshots show checksum and reader reconstruction matches revision 33 / 31 records, matched rehearsal successful at 12:20:12 PM CT with 15 collections and cleanup confirmed. Clerk Development mode and owner/storage/branch presence confirmed for Preview. Forge 138 adds a separately approved independent file-upload rehearsal for Preview test data only; the 137 no-upload verification and matched rehearsal remain unchanged. Production configuration, usage and independent recovery remain to be reviewed.
