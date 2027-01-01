# Forge #141 — Production Environment Preparation

January 1, 2027 (Central Time). Preview implementation only; no production deploy or account/configuration changes authorized.

## Owner evidence and decision

Forge #140: owner screenshot confirmed checklist item saved Jan 1 at 12:46:03 AM CT; safety gate showed existing Preview revision 33, 31 records, structural checks passed. Owner reported phone Preview worked properly. Export and other manual checks are not independently verified. Jared agreed to start production clean and preserve Preview. This is a data-plan decision, not approval to erase existing records, migrate, merge, deploy, activate writes or incur provider charges.

## Dedicated production business store

Production business reads, mutations, readiness, signed backup export and protected restore select only `JNC_BUSINESS_REDIS_URL` and `JNC_BUSINESS_REDIS_TOKEN`. No fallback to legacy storage. Require the existing `KV_REST_API_URL` and `KV_REST_API_TOKEN` too, since they preserve Bridge and the legacy scope inspection. Reject identical endpoint hostnames (including case/trailing-dot normalization) or identical tokens; only syntactically valid HTTPS origin URLs for the two production endpoints. This is a configuration guard, not proof the databases are physically separate or credentials valid. Verify database identity/provider access and make dedicated credentials available only to Production. Preview continues reading/writing its unchanged branch-owner key via existing KV; Preview recovery rehearsals are unchanged. Bridge GET/POST protocol and existing KV snapshot key are unchanged. No storage is created by this patch.

Production safety check reads the dedicated workspace and uses EXISTS for the exact authenticated owner's production key in the legacy store. Only existence is returned; no old record contents or keys are returned. Missing new key with existing legacy key is NOT a clean start. Every production mutation and restore fails if legacy key exists or cannot be checked; restore still requires signed backup, explicit approval, writes locked, and NX. One additional legacy Redis existence call per production mutation, reflected in the estimator. No cross-database atomicity: restrict all old deployments and writers before activation. Different old owner IDs, other namespaces or legacy records require manual review; never delete a key to bypass the guard. No fallback, scan, copy or migration.

## Provider preparation (owner; no changes yet)

1. Open [Clerk Dashboard](https://dashboard.clerk.com/). Check whether a production instance exists for JNC3Designs and whether jnc3designs.com domain and verification are ready. Do not reveal keys. If not, prepare a production instance with correct domain and sign-in method after reviewing the required DNS/OAuth configuration; keep Preview development instance unchanged. Official guide: https://clerk.com/docs/guides/development/deployment/production. The production user ID may differ from the development one. Use the actual verified production account ID for owner access. No change to DNS or identity until explicitly agreed.
2. Open [Vercel Dashboard](https://vercel.com/dashboard), project jnc3designs-website, Settings → Environment Variables. Inspect environment assignment and names only (do not reveal values). Preserve existing deployment and stable rollback point. Review actual Vercel and Redis usage/limits. Confirm existing Redis and Bridge store; review prices/limits for an additional dedicated business database before provisioning. Upstash guide: https://upstash.com/docs/redis/quickstarts/vercel-functions-app-router. Do not upgrade plans or create paid resources without approval.
3. Once approved, configure these in **Production only** on an approved schedule; keep Preview untouched. Vercel config/secret docs: https://vercel.com/docs/environment-variables/sensitive-environment-variables. Existing deployment environment changes require new deployment; old deployments retain prior configuration. https://vercel.com/docs/environment-variables/managing-environment-variables.

| Name | Type | Value source |
|---|---|---|
| NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY | Config | Production instance pk_live prefix |
| CLERK_SECRET_KEY | Secret | Same production instance sk_live prefix |
| JNC_OWNER_USER_ID | Config | Actual verified production owner ID |
| JNC_BUSINESS_REDIS_URL | Config | Dedicated production Redis REST endpoint |
| JNC_BUSINESS_REDIS_TOKEN | Secret | Dedicated Redis REST token |
| JNC_BACKUP_SIGNING_KEY | Secret | 32 cryptographic random bytes as 64 hex characters. Generate locally only when ready (Mac Terminal: `openssl rand -hex 32`); save securely in a password manager and separately from backup files. Never paste into chat or commit. |
| JNC_ENABLE_PRODUCTION_WRITES | Config | false |
| JNC_ENABLE_PROTECTED_RESTORE | Config | false |

Keep existing KV_REST_API_URL, KV_REST_API_TOKEN and JNC_BRIDGE_API_KEY unchanged. Do not copy Preview owner ID or development keys into Production. Do not redeploy old production code with new keys blindly; review public Clerk behavior, DNS, provider configuration and stable rollback before separately authorizing production verification. New code requires new storage configuration; if missing, production workspace access will report unavailable, not pretend empty. Do not share private records or secrets in screenshots. Review no-owner and signed-out access, public routes, analytics, mobile, quotas, and old deployment restrictions. Only then approve a locked production verification deployment (Forge 142) and later a separate activation (Forge 143).

## Preview acceptance

Open Release review. Verify Forge #141; new Production environment preparation plan displays clean-start decision and names only. Click Check current workspace: revision 33 / 31 records if unedited, structural checks passed. No production check is possible from Preview. Existing provider configuration and actual production database availability are not verified here.

## Barcode roadmap — planned after initial launch

- Forge 144: individual spool identity distinct from product SKU/retail lot; stable unique labels, scanner-friendly focused input (keyboard-HID first, manual entry always), duplicate rejection, receive workflow; Code 128 or QR label choice after verifying real scanner/label printer. Existing inventory totals remain reconciled; no automatic mutation on merely scanning.
- Forge 145: explicit production printer assignment (six slots), transfers between retail and production with traceable movements, manual weighed remaining grams/consumption and sales/void history. No automatic deductions from Bridge telemetry. Test on Preview with synthetic stock before any real production rollout. Camera scanning and direct label-printer integration optional after device verification. No hardware purchase or feature implementation in this Forge.

## Tests

92 automated tests pass: dedicated configuration/no fallback, exact legacy existence guard, Preview non-access, restoration rejection, metering estimate, and all existing workflow/recovery tests. Local Next build uses placeholder Clerk configuration. No real production endpoint, Redis, domain, secrets, billing, or account inspected/modified.
