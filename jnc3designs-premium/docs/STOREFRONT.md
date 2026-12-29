# JNC3 Supply — Storefront Architecture & Recovery Guide

## Document Information

Established: December 28, 2026

Related Forge: #124 — Website Refocus / Storefront Simplification

---

# Current Storefront Status

Temporarily Suspended

Implementation verified locally and in production.

JNC3Designs has temporarily suspended public filament
ordering due to limited recent filament sales.

The public website has been refocused on custom 3D
printing, industrial solutions, corporate orders,
prototyping, and customer projects.

This is a reversible business decision.

JNC3 Supply has not been permanently discontinued.

---

# Engineering Principle

Preserve working infrastructure.

The storefront should remain available for future
reactivation without requiring a complete rebuild.

Do not delete storefront source code, product data,
material data, or internal inventory infrastructure
solely because public sales are suspended.

---

# Suspension Architecture

## Redirect Configuration

Primary configuration file:

`next.config.js`

Public storefront routes are suspended using a
temporary Next.js redirect.

Redirect configuration:

    async redirects() {
      return [
        {
          source: "/supply/:path*",
          destination: "/",
          permanent: false,
        },
      ];
    },

The redirect returns HTTP 307.

This allows the storefront to remain temporarily
unavailable without establishing a permanent redirect.

---

# Suspended Public Routes

| Route | Current Behavior |
| --- | --- |
| `/supply` | Redirect to homepage |
| `/supply/[category]` | Redirect to homepage |
| `/supply/[category]/[product]` | Redirect to homepage |
| `/supply/reserve` | Redirect to homepage |
| `/supply/reserve/success` | Redirect to homepage |

All five route patterns were verified locally.

---

# Preserved Infrastructure

## Storefront Application

Directory:

`app/supply/`

Existing storefront pages remain in the repository.

Preserved functionality includes:

- Storefront homepage
- Material categories
- Product detail pages
- Product presentation
- Reservation form
- Reservation confirmation page

## Storefront Components

Existing components include:

- `components/SupplyHero.jsx`
- `components/ProductCard.jsx`
- `components/TrustPanel.jsx`

These components have not been permanently removed.

## Product and Material Data

Existing product catalog and material data remain intact.

Public storefront material data must remain separate
from production material capability data.

Production material vocabulary:

`data/productionMaterials.js`

Public material data:

`data/materials.js`

Do not overwrite one with the other.

---

# Internal Inventory Infrastructure

Public storefront availability and internal inventory
management are separate business concerns.

The public storefront suspension does not disable:

- Mission Control
- Inventory Summary
- Internal inventory data
- Administrative inventory pages
- Inventory business intelligence

Relevant internal systems include:

- `/admin`
- `/admin/inventory`
- `components/InventorySummary.jsx`
- `lib/inventoryStats.js`

Existing administrative authentication remains intact.

Authenticated inventory functionality should be
verified separately before future storefront changes.

---

# Public Website Refocus

Files modified during Forge #124:

- `app/page.js`
- `components/HeroSection.jsx`
- `next.config.js`

Public website changes include:

- Removed Browse Supply button.
- Removed homepage filament promotions.
- Removed homepage ZYLtech reseller promotion.
- Removed public filament ordering links.
- Highlighted custom and industrial printing.
- Preserved corporate and bulk order services.
- Preserved customer projects.
- Preserved custom quote requests.

---

# Affiliate Functionality

The Overture affiliate link remains available.

Affiliate recommendations are independent of
JNC3 Supply's public filament ordering functionality.

Suspending the storefront does not require removing
the existing affiliate link.

---

# Formspree Integration

The existing external Formspree endpoint remains active.

Custom quote functionality has been preserved.

The storefront redirect prevents normal public access
to the reservation pages through the website.

It does not revoke the external Formspree endpoint
or prevent direct requests to that endpoint.

Any future changes to Formspree must account for
the existing custom quote integration.

Do not disable shared form infrastructure without
first verifying its consumers.

---

# Recovery Checkpoint

Pre-suspension website Git checkpoint:

`24dac01`

Commit description:

Resolve dependency security vulnerabilities

This checkpoint contains the website before the
Forge #124 storefront suspension changes.

Use Git history to inspect previous storefront
navigation and homepage integration.

Example commands:

    git show 24dac01:jnc3designs-premium/app/page.js

    git show 24dac01:jnc3designs-premium/components/HeroSection.jsx

These commands are inspection-only.

Do not blindly restore entire historical files,
as this could overwrite newer website improvements.

---

# Storefront Reactivation Procedure

## Phase 1 — Business Readiness

Before reopening:

- Confirm filament inventory availability.
- Confirm current suppliers.
- Review product pricing.
- Review product descriptions.
- Confirm pickup and fulfillment procedures.
- Confirm payment and reservation procedures.
- Review applicable shop policies.

## Phase 2 — Application Review

Inspect:

- `app/supply/`
- Existing product catalog data
- Existing material data
- Storefront components
- Reservation integration
- Internal inventory functionality

Confirm that product availability and pricing are
accurate before exposing the storefront publicly.

## Phase 3 — Restore Public Access

Review `next.config.js`.

Remove only the temporary storefront redirect
introduced during Forge #124.

Preserve unrelated configuration and redirects.

Restore appropriate storefront navigation in
`components/HeroSection.jsx` or the current
website navigation architecture.

Restore selected storefront promotional content
in `app/page.js` where appropriate.

Do not remove newer custom printing or industrial
service improvements.

## Phase 4 — Local Verification

Run:

    npm run build

Verify:

- Homepage loads successfully.
- Storefront homepage loads successfully.
- Material categories load successfully.
- Product detail pages load successfully.
- Reservation form loads successfully.
- Reservation confirmation page works.
- Product availability is accurate.
- Desktop and mobile layouts work.
- Custom quote functionality remains intact.
- Administrative authentication remains intact.
- Internal inventory remains accessible.

Perform a controlled reservation submission test.

Confirm the external form integration before launch.

## Phase 5 — Production Deployment

- Review Git changes.
- Run `git diff --check`.
- Commit the reactivation Forge.
- Push changes to GitHub.
- Verify Vercel deployment.
- Verify production storefront routes.
- Verify production reservation functionality.
- Update project documentation.

---

# Suspension Verification

Forge #124 local verification results:

- Production build passed.
- All 17 static pages generated.
- Public page runtime tests: 4/4 passed.
- Storefront redirect tests: 5/5 passed.
- Admin authentication protection: Passed.
- Total runtime tests: 10/10 passed.
- Visual inspection: 20/20 passed.

---

# Outstanding Verification

At the time of this documentation:

- Actual Redis connectivity was not independently verified.
- End-to-end custom quote submission was not tested.
- External Formspree infrastructure remains active.

---

# Future Development

JNC3 Supply may be reactivated when business demand,
inventory availability, and fulfillment readiness
justify reopening public filament sales.

Future improvements may include:

- Improved inventory synchronization
- Online payment integration
- Local pickup scheduling
- Automated product availability
- Improved order management
- Supplier and purchasing intelligence

These are potential future objectives, not currently
implemented storefront capabilities.

---

# Related Documentation

- `CURRENT-STATUS.md`
- `FORGE-LEDGER.md`
- `START-HERE.md`
- `ARCHITECTURE.md`
- `DATA-MODEL.md`

---

# Forge Principle

BUILD ONCE. IMPROVE FOREVER.

Preserve the foundation.
Improve when needed.
Reactivate when ready.

⚒️ JNC3Designs / JNC OS

---

# Forge #124 — Production Closure

Date: December 28, 2026

Status: Complete — Production Verified

Implementation Git checkpoint: `964716a`

Dependency security checkpoint: `24dac01`

Canonical production domain:

https://www.jnc3designs.com

## Deployment

- GitHub main synchronized.
- Vercel Production deployment reached Ready.
- Deployment duration: 14 seconds.
- Dependency security deployment also verified.

## Production Acceptance

- Four public pages returned HTTP 200.
- Five storefront routes returned HTTP 307 to the homepage.
- Production public route tests: 9/9 passed.
- Production visual inspection: 9/9 passed.
- Authenticated administrative verification: 7/7 passed.

## Administrative Verification

- Clerk sign-in page loaded.
- Authentication succeeded.
- Mission Control loaded.
- Orders workspace loaded.
- Inventory workspace loaded.
- Production workspace loaded.
- Forge workspace loaded.

Unauthenticated curl requests to the production admin
route returned HTTP 404. Browser authentication and
authenticated workspace access were subsequently verified.

The exact reason for the different curl response was
not independently established.

## Outstanding Infrastructure Verification

- Independent Redis connectivity verification.
- Vercel Redis environment warnings.
- End-to-end custom quote submission.
- Bridge remote repository synchronization.
- Telemetry polling optimization.

These remain separate follow-up items.

## Next Forge

Resume Forge #123 — Telemetry and Vercel Usage Optimization.

JNC Bridge remains intentionally stopped.

BUILD ONCE. IMPROVE FOREVER.
