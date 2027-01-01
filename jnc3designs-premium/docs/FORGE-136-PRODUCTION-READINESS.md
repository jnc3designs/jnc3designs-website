# Forge #136 — Production Readiness & Staged Activation

Status: development branch only. No production launch authorization. Forge #135 owner screenshot confirmed synthetic recovery at December 30, 2026 11:16:55 PM CT: revision 17, all 15 collections, 19 synthetic records, cleanup confirmed. Preview owner/storage/branch configuration present. Earlier verified real Preview export: revision 33, 31 records. No actual real-data restore has been tested or enabled.

## Safety gate

Production business mutations reject by default at the API and storage writer; exact server-side `JNC_ENABLE_PRODUCTION_WRITES=true` is required in the Production environment. A banner and client mutation guard show the lock; forms remain visible for inspection. Preview remains editable. This gate controls new business writes on the deployed build only, not Bridge publication, other deployments, legacy code or provider access. No secret values are displayed. Unknown Vercel deployment scope fails closed.

Release Review exposes a read-only owner-scoped check with current environment and record aggregates, distinguishing an uninitialized key from a saved workspace and a failed storage check. It does not read other environments or write data. Anonymous smoke test sends three credential-free GETs (business, telemetry, readiness), expects the application's explicit signed-out denial, does not display records, and treats redirects or platform protection as inconclusive. It does not test signed-in non-owner authorization or every route.

Usage estimator is hypothetical: centralized Bridge fleet publish per minute, visible watch per minute per tab, workspace reads and mutations. Default 24h Bridge + 4h watch in one tab + 25 workspace reads + 20 edits = 1,725 API requests, 1,745 Redis client calls daily (GET + EVAL per edit). EVAL performs internal operations; actual provider metering, failures, other traffic, client refreshes and retry costs differ. Measure actual usage and limits on provider dashboards rather than assuming affordability.

## Preview acceptance

1. Open Release Review, check current workspace: expect existing Preview key and preserved revision/records (33/31 if no other edits). Structural checks should pass. Verify normal editing still works.
2. Run signed-out access test: expect three app-level denials; if inconclusive, manually check in private browsing. Unexpected success blocks rollout. Separately verify signed-out admin navigation and, where an approved test account exists, non-owner access.
3. Review daily estimate and actual recent Vercel/Redis usage and limits. Confirm Watch mode remains off unless needed; no Bridge restart necessary.
4. Verify mobile navigation and public homepage/gallery/policies/supply redirect. Inspect Network for public ads tag not loading on admin, including public-to-admin navigation. No private records or secrets in shared screenshots.

## Staged production launch (not authorized yet)

1. Confirm actual production Clerk owner ID (may differ from Preview), storage configuration and existing Bridge publisher credential in Vercel. Preserve existing production data and access to previous deployment. Do not enable the production write flag. Review hosting/storage usage, dependency/security checks, public UI and rollback strategy. Confirm owner approval before merging or deploying.
2. Deploy reviewed commit with writes locked. Sign in as production owner; run workspace check. If existing key found, export and review before any changes. If storage fails, stop; do not assume empty. Preview records remain separate; no implicit migration.
3. Recheck signed-out/non-owner denial, public routes and admin privacy, mobile workflows and mapped read-only fleet telemetry. Old deployment URLs and legacy access must be reviewed separately. No printer commands or bridge changes required.
4. Choose clean workspace (recommended if appropriate after inspection) or separately approved migration of verified records. Decide whether real-data recovery must be implemented before launch or whether to accept the documented limitation temporarily. Synthetic recovery is not a substitute for real recovery. No deletion, overwrite or import is performed here.
5. Only after explicit operational approval, set server-only `JNC_ENABLE_PRODUCTION_WRITES=true` in Production and redeploy the approved code. Verify the gate and a carefully controlled first workflow. If errors, stop edits. Remove/disable flag and redeploy to lock business writes again; this is not instantaneous and does not lock old deployments or the Bridge. Deliberate rollback to previous deployment is possible if approved; code rollback does not revert Redis records. Never automatically restore or delete business records.

## Verification

Automated readiness tests exercise default lock, explicit activation, Preview behavior, unknown scope, exact owner key, storage failure, no credential exposure and deterministic estimator. Actual authenticated Preview acceptance, target configuration and owner approval are pending.

## Owner confirmation — December 30, 2026 CT

Workspace revision 33/31 records unchanged, structural checks passed. Eight-hour Bridge estimate 765 API requests and 785 Redis client calls. Credential-free smoke test inconclusive, then explicit signed-out app denials for all three direct GET endpoints and Clerk login redirect from /admin were confirmed in screenshots. Preview navigation and these GET checks passed; actual provider usage, non-owner and production checks remain pending. Forge 137 adds a production Clerk key-mode guard to the explicit activation flag.
