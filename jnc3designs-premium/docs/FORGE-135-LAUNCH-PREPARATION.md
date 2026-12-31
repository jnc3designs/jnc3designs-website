# Forge #135 — Operational Launch Preparation

Status: development branch, not authorized for production deployment. Forge #134 owner screenshot shows a successful backup verification (Preview revision 33, 31 records). It confirms backup format/checksum/basic structural validation, not recovery of that file or every launch gate.

## Recovery rehearsal

Release Review now has a Preview-only, owner-authorized, same-origin POST with no input body. It builds a fixed synthetic workspace through normal business actions (all 15 collections represented), exports and validates a backup, creates a new UUID temporary key in the separate jnc:recovery-drill:v1 namespace using SET NX EX 900, reads through the actual workspace reader and compares all data, then deletes and confirms absence. Only the newly acquired temporary key can be deleted; its expiry provides a fallback if cleanup cannot be confirmed. No access to actual business or Bridge records, no customer backup upload, no live commands, no overwrite, no migration. A failed acquisition, mismatch or cleanup cannot report success. Results are transient on the page. Owner clicks to run the rehearsal; never production. This is an actual synthetic restore through storage, not proof that an arbitrary real backup can be restored; a real-data recovery process must be separately reviewed and authorized.

## Privacy and environment

Public pages live under a public root layout retaining their existing Google Ads tag. Admin is its own authenticated root document, no Ads tag; cross-root navigation creates a fresh document. Existing URLs, public page content, Clerk providers, logo, supply redirects and admin modules remain intact. Verify with browser Network on direct admin load and public-to-admin navigation; inspect other third-party requests and actual deployment separately. Clerk authentication remains present. This is not a full privacy audit.

Release Review reports presence of owner ID, storage variables and (Preview only) branch scope, without revealing values. Presence is not proof of correct production config. No production setting is modified.

## Owner acceptance

1. Open the existing branch Preview /admin/release; confirm existing revision and collections. Run synthetic recovery rehearsal; expect green result, 15 collections represented, exact revision and cleanup confirmation. Refresh: regular workspace revision must remain unchanged if no other edits.
2. Verify the previously downloaded Forge 134 backup locally again; keep private, do not share contents. This remains a separate file check.
3. Sign out or use a private browsing window: verify /admin cannot expose business records and unauthorized business/recovery/telemetry requests do not return data. Sign in as owner. Verify mobile navigation and one saved test workflow. Do not create a new non-owner account unless explicitly desired.
4. Open public homepage, gallery and policies; verify public appearance and supply redirect. In DevTools Network reload /admin/release and check that gtag/js and Google Ads requests are absent from the admin document. Confirm on public-to-admin navigation. Do not expose private records or secrets in screenshots.
5. Review Vercel/Redis usage and limits; actual usage, dependency advisories and billing not verified. Confirm production Clerk environment and owner ID (may be different than Preview), storage and existing Bridge configuration. Do not copy secrets to chat.
6. Decide whether to start clean (recommended) or migrate verified real records with a separately designed process. Existing Preview test workspace and legacy records not deleted. Inspect target production workspace before entering real records; no automatic copy, no assumption of emptiness.
7. Record previous production deployment/Git SHA (main baseline 9391c9867b1680e95a13cb66fecf94df45e674cc); verify rollback access and separately preserve any existing production records. Deploy only after explicit approval, verify signed-out/owner access and public pages before entering real records, then check six printer mappings/read-only telemetry and once-only payment/stock workflows. If failure: stop writes, roll back code/deployment deliberately; deployment rollback is not data rollback.

## Verification

55 automated tests passed (including synthetic restore, permission isolation, collision, corrupt reads, cleanup failure, and root layout separation). Production-shaped build succeeded with placeholder Clerk configuration; no live Redis or Clerk credentials used. Public routes retained in build manifest and public static HTML retains tag. Authenticated Preview rehearsal, device/security/privacy checks, real backup restore, actual usage and production authorization still pending.

## Preview rehearsal request compatibility fix

Owner screenshot showed "Recovery rehearsal accepts no uploaded data" on a button request that sends no payload. The former null-body-only check rejected runtime-provided empty streams. The endpoint now accepts null or truly zero-byte request bodies, checks declared length, and rejects actual content, invalid lengths, stream failures and excessive empty chunks without buffering uploaded data. Authorization, same-origin validation, synthetic-only storage scope, expiry and cleanup are unchanged. Added three regression tests (58 total passed); authenticated Preview rerun required.

## Owner rehearsal confirmation — December 30, 2026

Screenshot confirms the corrected Preview rehearsal passed at 11:16:55 PM CT: revision 17, 15 collections, 19 synthetic records, cleanup confirmed. Owner ID, storage URL/token and Preview branch scope present. This is not a real-data restore or production configuration test.
