# Forge #134 — Operational Release Review

Status: development release candidate; no production launch approval. December 30, 2026.

Forge #133 owner reported all tests worked; screenshot confirms two past-planned-finish alerts, low-stock and outstanding-balance alerts, and one reviewed-today condition. This is owner pilot evidence, not independent live verification of every rule.

## Implemented
- Release review shows saved workspace revision, storage size, all collection counts and basic structural, identity, reference, payment and stock checks. Counts include voided / archived history.
- Versioned JSON download with SHA-256 over serialized workspace, local file verification, no file upload. Not encrypted or authenticated; not a full semantic audit, and not a restore test. Existing raw JSON exports remain unchanged.
- Deployed admin layout and business API enforce the same owner access check; preview requires actual branch scope rather than a shared fallback. Existing correctly scoped owner keys stay unchanged. Development remains account-scoped.
- Bridge production POST uses a constant-time comparison for equal-length keys, bounded streaming body, named-printer shape checks, generic errors and no-cache responses. No publisher protocol, key or datastore change; preview POST remains forbidden. Production acceptance still requires an authorized check after approved deployment.
- No changes to public website layout, logo, storefront, pricing, or printer bridge repository. No deletion, migration, production deploy, or live printer command.

## Before launch
1. Owner signs into branch Preview. Confirm existing test records and printer mappings still present. Check release page record counts, download backup and select that exact JSON locally; verify checksum and counts. Keep private backups protected and off chat. A deliberately modified copy should fail. Refresh and confirm revision unchanged.
2. Signed-out and non-owner sessions must not load pages or business / telemetry APIs. Preview owner config is already used for telemetry; Production must have its correct Clerk owner ID (may differ), Redis settings and existing bridge key configured for that environment. Confirm actual Git branch isolation. Never reveal secrets. Verify direct and navigation access. Do not enter sensitive real customer records until access/privacy review is complete.
3. Recovery drill: actual restoration into an isolated workspace is not implemented in this forge. Build/test separately, with explicit authorization and conflict safeguards; no overwrite of existing data. A checksum pass is not a recovery guarantee. Preserve preview test history; do not bulk-delete it.
4. Recommend clean production workspace, after checking it is actually empty. Manually enter confirmed real customer/stock/production records and map exact six bridge names. If real records exist in preview or old admin, separately scope migration and reconcile before transfer. Preview and production keys differ; no automatic copying. Legacy demo records are not migrated.
5. Review Vercel and Redis usage dashboards and budget; actual rates/charges not verified. Existing bridge publishes one fleet snapshot per minute when running, about 1,440/day continuously; visible watch mode can add up to the same number per tab/day. Workspace reads one bounded document; mutation reads it and atomically replaces it. No new background jobs. Review root-level Google Ads tag (currently also initialized on admin) and remove/isolate private-area tracking before sensitive records. Review dependency advisories and production config.
6. Test mobile navigation and key end-to-end workflows; check telemetry fresh/stale transitions with authorized bridge only, no automated control. Obtain explicit release approval.
7. Before any merge, record current production deployment and Git SHA, backup any actual production records separately, and verify rollback access. Current main baseline 9391c9867b1680e95a13cb66fecf94df45e674cc. Deployment rollback does not restore Redis data. If rollout fails, revert deployment/code deliberately, stop writes and recover data separately. Do not discard data as part of rollback.

## Local verification
49 automated domain tests passed; production-shaped build uses placeholder Clerk settings, not live auth or Redis. Authenticated preview checks, recovery, measured usage, privacy review, and production verification remain pending.

## Owner verification — December 30, 2026

Owner screenshot confirms Preview revision 33, 31 records, backup checksum and structural checks passed. Actual recovery remained untested at this checkpoint.
