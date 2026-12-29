# Forge #126 — Persistent Business Workspace

## Scope

The Command Center's first practical business workflow supports:

- Create, edit, archive and restore customer profiles.
- Calculate a USD quote with material cost, optional material-dollar round-up, machine/labor rates, additional fees, quantity, markup (300% adds three times cost), discount and design fee. Save a quote and print or save it as PDF via the browser; convert it once into an order.
- Enter an order directly, assign its due date, manual production stage and priority, and track received payments (not payment processing). Void an incorrect payment without removing its history.
- View derived business totals and the saved order queue; export workspace JSON for backup. Export is not a restore/import tool.

The data is stored server-side in Redis rather than browser storage. No seeded customers, quotes, orders or payments. Unavailable storage is explicitly reported. Pricing is before tax; payment records are manually entered and are not an accounting system, invoice processor or Square integration. Inventory, calendar, maintenance and printer controls are not promoted to operational status in this Forge. Bridge and public storefront remain unchanged.

## Storage and authentication

Uses the existing Clerk server auth and `KV_REST_API_URL` / `KV_REST_API_TOKEN` environment variables. Ensure the Vercel Preview environment has the existing authorized Redis configuration; do not put these secrets in public variables or source control. Workspace keys include deployment environment and signed-in account, with preview further scoped to the Git branch. Production access requires configuring `JNC_OWNER_USER_ID` with the approved Clerk owner ID before any production release. Scope checks fail closed when the production owner is absent or mismatched. No preview data is automatically migrated into production.

Every mutation checks authentication, same origin, input validation and revision; a Redis Lua compare-and-set prevents overwriting concurrent edits. Initial storage is a bounded single JSON document per account/environment (2 MB serialized, 1,500 records per business collection). This is a small-business pilot architecture, not a high-volume database or multi-user team system. A later release should provide controlled restore, migration, professional accounting integration and expanded storage. Keep exported backups private.

## Preview pilot acceptance checklist

1. Deploy the existing development branch, with Clerk and Redis Preview environment configured. Sign in using the owner account.
2. Open Customers. Confirm there are no fabricated records and create a synthetic customer.
3. Open Quotes. Create a $5 base-cost quote with a 300% markup and no other fees/discounts; verify $20, save, print, and convert once.
4. Verify the quote cannot create a duplicate order. Create a separate direct order if desired.
5. Record a manual $10 payment and verify the $10 remaining balance. Void an erroneous payment; confirm balance recalculates and history remains.
6. Update the stage, rush priority and due date. Verify the dashboard and production queue reflect saved data. Refresh and sign in on another device to confirm persistence.
7. Verify actions on a signed-out request return an auth error, and no other account can read the owner's workspace.
8. Export a backup; confirm preview is isolated. Do not enter sensitive real customer records until authenticated persistence and access checks have succeeded. Do not merge or migrate without explicit approval.

## Verification

Automated domain tests cover calculation, account/environment scoping, customer/quote/order workflow, duplicate conversion, payment history and invalid inputs; existing printer stats tests remain in place. Local build uses placeholder development Clerk configuration and does not test authenticated remote Redis. Deployment, authenticated preview persistence, and cross-device verification must be tested independently before business use.

## Owner preview verification — December 29, 2026

Jared reported successful creation and saving of a test customer, direct order, quote, quote-to-order conversion, payment update, change to Printing, and persistence after page refresh. Cross-device and security checks remain open. No production merge or data migration.
