# Forge #138 — Independent File Recovery Rehearsal

**Status:** development Preview only. No production merge, activation, migration, active workspace restore or data deletion authorized.

## Owner verification carried forward

December 31, 2026 CT: Forge 137 owner screenshot confirmed downloaded-backup checksum, structure, reader reconstruction and match at Preview revision 33, 31 records. Matched saved-workspace recovery passed (15 collections, 31 records, temporary cleanup confirmed, 12:20:12 PM CT). Clerk key mode Development, owner ID, storage and branch configuration present. Presence/key prefixes are not credentials validation. Actual usage, mobile/privacy/non-owner checks and production environment/release decisions remain pending.

## Independent test

Release Review now has a separate Independent file recovery rehearsal. Unlike local verification or matched recovery, this is an explicitly approved upload of a downloaded Preview **test-only** v1 backup to the owner's own Preview server. No records are automatically transmitted on file selection. Local preflight verifies format, label, checksum, basic structural/reference checks and reconstruction; shows revision, export date and counts. The owner must select explicit consent before sending. The file is held in browser memory while selected, then cleared after the request or when canceled. Do not upload production or real customer backups to Preview, or share backup JSON in chat.

The new same-origin POST is owner-only, Preview-only, requires configured branch scope and explicit consent header. It accepts only JSON with bounded UTF-8 size (2,010,000 bytes max, checked before parsing); exact supported envelope/collection keys, Preview environment label, valid export date, version/checksum and structural checks. The environment field and checksum are not cryptographic proof of provenance, and structural checks are not full business-data validation. The endpoint returns no record content, original storage key, or credential values. No logging of request content in application code. Provider retention, logs and backups are outside the application's control; Preview may share a Redis service with production. Test data only.

The uploaded file is the exclusive recovery source: no read of the active Preview or production business key, no Bridge access, and no comparison to the current revision needed. Store the reconstructed workspace into a unique server-generated isolated temporary key using NX and a 15-minute expiry; read it through the normal workspace reader with a capability restricted to that acquired key, compare every record to the file, delete only that key and confirm absence. Missing temporary data fails even for an empty backup. A storage or validation error cannot report success. Expiry is a fallback, not a provider-wide erasure guarantee. The report shows restored revision, collection counts, record total, exact match and cleanup; it is not persisted.

This demonstrates independent file recovery when the ordinary source key is unavailable, including using a different/older backup. It does not demonstrate production recovery, restoration after a total Redis service outage, an encryption/provenance guarantee, or an authorized active-workspace restore. The application cannot overwrite a business workspace using this endpoint. The original no-upload backup verification, synthetic and matched recovery remain available.

## Owner pilot

1. Open the existing Preview Release Review; verify Forge #138. Use a previous downloaded Preview **test-only** backup (revision 33, 31 records, if unchanged) in the new Independent file recovery rehearsal section. Do not send any backup to chat; no need to modify or delete existing records.
2. Selecting the file must show local verified revision and counts, with action disabled until explicit temporary-copy consent. Confirm this is a test-only backup; check consent and click Run independent file recovery. Expected: independent pass, source downloaded backup file, active workspace read by recovery request No, revision 33 / 15 collections / 31 restored records, exact comparison and cleanup confirmed.
3. Use Check current workspace / Refresh records and confirm original Preview revision/records unchanged. Optionally select a different older Preview test backup if available; its own revision/counts should be restored into temporary storage without consulting active workspace. Do not modify backup checksums or delete the current workspace to simulate loss.
4. Verify invalid JSON is rejected locally without upload, or clear selection to cancel. Never send passwords, actual production records, or secret config. If failure/timeout, stop and inspect summary only; acquired temporary key expires within 15 minutes. Do not manually delete any application storage key.

## Operational recovery and deployment decisions

Before production use as the system of record, keep verified dated exports in protected storage separate from the application's Redis account. Choose a backup frequency that fits acceptable data loss, keep independent protected copies, and preserve a fresh verified export before updates. Avoid emailing/chatting raw customer/payment records.

An actual recovery procedure must be separately approved and tested: freeze business writes, verify owner/target scope and file provenance, validate the intended backup independent of active records, preserve any accessible existing records, restore to an approved empty target or deliberate reviewed replacement with compare-and-set/absence protection, and confirm data, relationships and finances before returning to operations. A production restore requires a narrow privileged workflow; this development endpoint intentionally cannot perform it. Do not manually overwrite keys or test by deleting active data. Restore and activation are separate approvals. Review actual hosting usage, Clerk production domain/owner/credentials, privacy, mobile and rollback access in parallel; do not copy test records to production automatically. Refer to Forge 136/137 for staged lock/activation steps.

## Verification

75 automated tests pass. New tests demonstrate independent file recovery with absent, newer and damaged source keys, preservation of Preview/production/Bridge keys, readback mismatch, empty missing temp read, NX collision, cleanup failure, strict file size/format/labels/checksum checks, malformed streams, owner/scope authorization and same-origin consent. Local optimized build uses placeholder Clerk keys. Authenticated Preview pilot still pending; production was not touched.
