# Forge #125 — JNC3 Command Center

## Objective
Replace the vertically stacked Mission Control landing page with a compact, responsive operations interface. Preserve existing authenticated routes, data engines, storefront suspension, and the separate JNC Bridge repository. Do not merge to main or restart the Bridge until verification.

## Scope
- Admin-only navigation shell with the existing logo, Clerk account controls, mobile navigation and overview.
- Compact fleet grid for four registered printers and two clearly unregistered positions. Names, capabilities and IDs for additions must be confirmed before registration.
- Use the existing printer and catalog engines. No demo financial totals on the overview; no simulated telemetry or false live claims.
- Shared FleetPanel for overview and production, one 60-second non-overlapping poll per mounted panel, suspend polling when document is hidden, refresh on visibility.
- Align connection health freshness thresholds to the 60-second publication and read cadence; distinguish last known from fresh status.
- Existing modules remain available; label data sources as demo/static while persistent storage is not implemented.
- No changes to public routes, Clerk configuration, Bridge endpoint, production credentials, or physical printer controls.

## Verification and release gates
- Run the production build with appropriate development credentials in Codespaces.
- In Vercel preview or local development, verify Clerk sign-in, all six admin routes, mobile navigation, original logo, honest empty/error states and no duplicate request intervals.
- Verify public routes and existing storefront redirects remain unchanged.
- Do not use this branch as a live order/customer ledger; next milestone is secure business storage and real CRUD.
- Forge #123 remains open until actual end-to-end telemetry and function usage are verified. Do not restart continuous Bridge publishing based solely on this branch.

## Follow-up
- Implement persistent customer, quote, order and payment records with server-side authorization. Never commit customer records to the public repository.
- Confirm remaining printers, first-use onboarding, and production queue workflow.
- Verify preview environment and access rules before merging.

## Development verification performed
- Next.js 16.5.3 production build passed with build-only placeholder Clerk configuration (no real credentials). All 17 static pages generated; all previous routes remain compiled.
- Five Node fleet tests passed (freshness intervals, missing/future timestamps, stale/offline exclusion, empty fleet and state normalization).
- Generated overview and production HTML inspected for four registered and two unregistered printer positions, data-source notices and navigation.
- Redis configuration warnings are expected in the isolated build environment; authentication, live Redis, end-to-end JNC Bridge, mobile visual QA, Vercel usage and deployment remain unverified.
