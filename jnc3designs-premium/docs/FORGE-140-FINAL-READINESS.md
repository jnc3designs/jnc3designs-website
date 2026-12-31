# Forge #140 — Final operational readiness

December 31, 2026 · Preview implementation only. Production deployment and activation require separate owner approval.

## Owner verification carried forward

Forge #139 screenshots show protected restore rehearsal passed December 31 at 1:42:42 PM Central Time: revision 17, 19 synthetic records across all 15 collections, exact readback, second restore blocked, cleanup confirmed, no active workspace changed. Subsequent Launch safety gate showed existing Preview revision 33, 31 records and passing structural checks. Forge #139 Preview pilot is owner-verified. This does not establish actual production recovery.

## New controls

- Release review now contains a deployment-local manual operational checklist. The Preview checklist covers workspace/backup, mobile, public routes/analytics separation, signed-out and non-owner access, actual hosting/Redis usage, and target/rollback planning. Production checklist is separate. The prior Forge #139 evidence is displayed as historical evidence only, not prechecked evidence for a new deployment.
- Review selections and proposed data plan stay in this browser, tied to the deployment identifier (unique deployment ID or generated deployment hostname) and environment. If unavailable, selections are not persisted. Exported JSON contains only checklist labels, owner-entered review timestamps, deployment identifier and the proposed data plan. It explicitly records no launch approval. No Redis write, no business revision change, no credentials or record contents.
- Production edit gate now requires live Clerk key prefixes, configured owner and storage credentials, a valid-format 32-byte backup signing key in `JNC_BACKUP_SIGNING_KEY`, exact `JNC_ENABLE_PRODUCTION_WRITES=true`, and restoration not enabled. If both restore and edit flags are true, both are locked. Production key format/presence is not evidence that the credentials are correct or signing key was securely generated. Verify deployment scope and actual access separately.
- Signed-backup GET now included in anonymous smoke tests; all four endpoints must deny signed-out access. Preview protection or redirect remains inconclusive; direct signed-out manual GETs recommended.
- Private admin and bridge routes request no-store, no-referrer and noindex response headers; public routes unchanged. Confirm deployed response headers and actual analytics behavior as part of the release review.
- Header labels distinguish Preview test workspace from Production locked or edit-enabled mode; mobile displays environment too. Responsive adjustments wrap checklist buttons and avoid cramped layout. Actual authenticated mobile device testing remains pending.

## Preview test

1. Refresh the branch Preview, verify sidebar Forge #140 and environment badge. Open Release review. Check current workspace remains at revision 33 and 31 records if unedited.
2. In the checklist mark a genuinely reviewed item (current workspace/backup if freshly verified), choose a proposed data setup, refresh and confirm persistence; uncheck to undo. Download the review summary and confirm it contains only manual metadata, no business records. No launch approval is recorded.
3. On a real mobile device, verify navigation and the read-only workflow through quote/order/fleet views; return to Release review. Perform remaining manual checks when practical. For the signed-out API smoke test, an inconclusive Vercel protection response is not evidence of app-level denial. Direct manual URLs: /api/admin/business, /api/bridge/printers, /api/admin/readiness, /api/admin/signed-backup. No signed-in non-owner test without a separately approved non-owner account.
4. Compare actual Vercel and Redis usage with plan limits. No provider access or charges assumed. Recommend clean production setup if target workspace is truly absent and business owner approves; do not migrate test records or delete any existing production key.

## Launch sequence — not authorized yet

- Confirm owner decision: clean workspace, or review of existing real data / separate migration plan. No data migration is implied.
- Review production Clerk instance, secure signing-key retention, production scope/storage and provider limits, Bridge configuration, rollback and old deployment access. Use only deployment-specific server-side credentials; do not share secrets in chat. Keep both activation flags unset or false.
- Separately approve production verification deployment while both writes and restoration are locked. Recheck target workspace; inspect unexpected existing records, never overwrite or erase them. Verify owner and non-owner access, public site, private analytics, mobile and read-only fleet.
- Only after independent review and separate approval enable ordinary production business writes, with restore flag disabled. Verify one controlled real workflow, download signed production backup, keep signing key and backup separately protected. Old deployments may have different flag settings; rollback code does not rollback data.

## Verification

87 automated tests pass (including activation prerequisites, flag conflict, deployment-scoped review sanitization and header configuration). Local Next production build passes with placeholder development-mode Clerk configuration. The local browser executable was unavailable, so authenticated/mobile render and interaction tests must be performed in deployed Preview by the owner. No production configuration, data, billing, Bridge, authentication or deployment changed.
