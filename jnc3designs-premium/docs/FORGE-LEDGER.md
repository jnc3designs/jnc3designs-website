# JNC OS — Forge Ledger

This document records the history of every completed Forge.

The goal is to preserve why each Forge existed, what business problem it solved, what changed, and what comes next.

---

# Forge #059 — Print Farm Status

## Status

✅ Complete

## Business Problem

Mission Control needed to answer one important operational question:

> "Which printer finishes next?"

## Completed

- Added print progress bars.
- Added estimated finish time.
- Improved Print Farm visibility.
- Preserved the existing printer data structure.
- Improved operational awareness.

## Files Updated

- components/PrintFarmStatus.jsx

## Verified

- Saved successfully
- No build errors
- Committed
- Pushed
- Deployed to Vercel

## Notes

This Forge intentionally focused on improving production awareness without adding unnecessary data fields.

---

# Forge #060 — JNC OS Permanent Memory

## Status

🚧 In Progress

## Business Problem

Long-term development conversations can exceed chat limits.

The platform needs permanent documentation inside the repository so future development can continue without reconstructing previous work.

## Planned Deliverables

- CURRENT-STATUS.md
- FORGE-LEDGER.md
- Remaining documentation structure

## Next Brick

Complete the permanent documentation system before beginning external integrations.

# Forge #070

## Title
Project Documentation Standard

## Type
🟢 Foundation Forge

## Objective
Establish a standardized documentation workflow that allows JNC OS development to continue seamlessly across sessions while keeping project status synchronized with the codebase.

## Files Created

- docs/START-HERE.md

## Files Modified

- docs/CURRENT-STATUS.md
- docs/FORGE-LEDGER.md

## Summary

Created a single onboarding document that defines:

- Reading order for project documentation
- Forge workflow
- Engineering rules
- Documentation standards
- Current architecture overview

Updated CURRENT-STATUS.md to reflect the current state of Mission Control and identify the next planned Forge.

## Result

JNC OS now has a permanent project onboarding process.

Future development can resume quickly from any new chat by referencing the project documentation.

## Status

✅ Complete

# Forge #073

## Title

Mission Control Audit – Next Actions

## Type

🟢 Foundation Forge

## Objective

Audit NextActions.jsx and remove duplicated business logic while preserving existing behavior.

## Files Modified

- lib/orderStats.js
- components/NextActions.jsx

## Summary

Extended the Orders Engine to expose reusable collections of active, completed, and active rush orders.

Migrated NextActions.jsx to consume the shared Orders Engine instead of directly querying the orders dataset.

Printer logic intentionally remained local because a Production Engine has not yet been justified.

Critical inventory lookup (≤2) also remained local because it represents different business logic than the Inventory Engine's standard low-stock threshold.

## Result

Mission Control now contains another consumer of the shared Orders Engine while avoiding unnecessary abstractions.

## Status

✅ Complete

# Forge #074

## Title

Mission Control Audit – Print Farm Status

## Type

🟢 Foundation Forge

## Objective

Audit PrintFarmStatus.jsx to determine whether printer data and printer-related logic should be consolidated or promoted into a shared Production Engine.

## Files Modified

- components/PrintFarmStatus.jsx

## Architecture Decision

Adopted `data/printers.js` as the single source of truth for printer information.

Determined that a Production Engine is not yet warranted because printer calculations are not duplicated across multiple components.

## Summary

Removed the embedded printer dataset from PrintFarmStatus and connected the component to the shared printer data source.

Improved user experience by replacing generic progress messages for idle and future printers with contextual activity messages such as "Ready for Job" and "No Active Print."

Added a dashboard indicator clarifying that printer information is currently demonstration data pending future live printer integration.

## Result

Mission Control now maintains one shared printer dataset while avoiding unnecessary architectural complexity.

## Status

✅ Complete

Record:

Created lib/printerStats.js
Migrated CapacityOverview
Migrated SmartAlerts
Migrated NextActions
Established the third foundational business engine
No UI regressions
Deployment verified successfully

Forge #099 — Bridge State Engine

JNC Bridge now persists live printer telemetry into bridge-state.json. This establishes the Bridge as the authoritative source of printer state and prepares Mission Control to consume real-time production data without directly communicating with printers.

---

# Forge #100+ — Live Telemetry Infrastructure

## Status

✅ Complete

## Type

🔵 Live Infrastructure

## Objective

Extend JNC Bridge beyond local persistent state and establish the infrastructure required to securely deliver physical printer telemetry to JNC OS.

## Completed

- Preserved JNC Bridge as the local authority for physical printer communication.
- Continued consuming live Bambu printer telemetry over local MQTT.
- Established cloud publishing from JNC Bridge to JNC OS.
- Added authenticated communication between the local Bridge and the production website.
- Connected the live-data pipeline to persistent cloud state.
- Verified that printer telemetry could travel from the physical printer to JNC OS without the website directly communicating with the printer.

## Architecture Established

Physical Bambu Printer  
→ Local MQTT  
→ JNC Bridge  
→ Persistent Bridge State  
→ Cloud Publisher  
→ JNC OS API  
→ Cloud State  
→ Mission Control

## Result

JNC OS gained its first end-to-end physical-machine data pipeline.

The website no longer needs direct LAN access to a printer in order to consume its production state.

## Notes

Individual Forge numbers between Forge #099 and Forge #110 require reconciliation from earlier project records before they should be permanently numbered in this ledger.

---

# Forge #110 — Live Production Dashboard

## Status

✅ Complete

## Type

🟣 Product Forge

## Objective

Expose real printer telemetry inside the JNC OS Production workspace.

## Completed

- Created `components/LivePrinterStatus.jsx`.
- Connected the component to `/api/bridge/printers`.
- Integrated live printer status into `/admin/production`.
- Preserved the existing Production Management sections.
- Displayed actual physical-printer telemetry instead of demonstration-only printer data.

## Live Data Displayed

- Printer name
- Printer state
- Active job
- Print progress
- Remaining time
- Current layer
- Total layers
- Nozzle temperature
- Bed temperature
- Last cloud update

## Files Added

- `components/LivePrinterStatus.jsx`

## Files Modified

- `app/admin/production/page.js`

## Verified

- Next.js production build completed successfully.
- Production route compiled successfully.
- Bridge API route compiled successfully.
- Deployment verified on Vercel.
- Live Bambu P1S telemetry displayed successfully in JNC OS.

## Result

The Production workspace became the first JNC OS interface directly connected to a physical production machine.

---

# Forge #111 — Live Printer Auto Refresh

## Status

✅ Complete

## Type

🟣 Product Forge

## Objective

Allow Mission Control to continuously display current printer telemetry without requiring manual browser refreshes.

## Completed

- Updated `LivePrinterStatus.jsx` to poll the JNC OS printer API automatically.
- Added an initial printer-state load when the component mounts.
- Added automatic refresh every five seconds.
- Added interval cleanup when the component unmounts.
- Preserved the existing live printer UI.
- Verified that printer progress, layer information, temperatures, remaining time, and cloud timestamps update while the page remains open.

## Files Modified

- `components/LivePrinterStatus.jsx`

## Verified

- Next.js production build completed successfully.
- Changes deployed successfully.
- Production dashboard restored after identifying an incorrect Vercel production deployment.
- Live telemetry verified after restarting JNC Bridge.
- Dashboard updates without manually refreshing the browser.

## Operational Discovery

JNC Bridge currently runs as a foreground process on the MacBook.

If the Bridge process stops, the printer continues operating normally, but JNC OS stops receiving new telemetry and continues displaying the last synchronized cloud state.

This establishes a future requirement for an always-on Bridge host or background service.

## Result

The Production dashboard evolved from a live-data viewer into a continuously updating operational interface.

---

# Forge #112 — Multi-Printer Architecture

## Status

✅ Complete

## Type

🔵 Architecture Forge

## Objective

Evolve JNC Bridge from a single-printer connection into a fleet-ready architecture without breaking the working P1S telemetry pipeline.

## Completed

- Converted JNC Bridge from a single-printer architecture into a multi-printer fleet architecture.
- Preserved the known-good P1S telemetry pipeline during the transition.
- Established shared fleet state management.
- Added independent printer telemetry handling.
- Added per-printer `lastSeen` tracking.
- Preserved cloud publishing through the existing JNC OS Bridge API.
- Prepared JNC OS to consume multiple live printer records through one shared telemetry architecture.
- Verified live telemetry across the JNC3Designs printer fleet.

## Printer Fleet

- Bambu P1S
- Bambu P2S
- Bambu X1C
- Bambu H2D

## Architecture Established

Physical Printer Fleet  
→ Local MQTT Connections  
→ JNC Bridge  
→ Fleet State Engine  
→ Persistent Bridge State  
→ Cloud Publisher  
→ JNC OS Bridge API

## Engineering Principle

The existing working P1S infrastructure was expanded incrementally rather than replaced.

This preserved the known-good telemetry path while allowing JNC Bridge to evolve into fleet infrastructure.

## Result

JNC Bridge is no longer a single-printer proof of concept.

It now provides the foundation for the JNC3Designs printer fleet to communicate with JNC OS through one shared infrastructure layer.

---

# Forge #113 — JNC Bridge Repository Foundation

## Status

✅ Complete

## Type

🟢 Foundation Forge

## Objective

Establish JNC Bridge as an independently version-controlled infrastructure project.

## Completed

- Initialized Git version control for JNC Bridge.
- Created the dedicated `jnc-printer-bridge` GitHub repository.
- Connected the local Bridge repository to GitHub.
- Configured SSH authentication for secure Git operations.
- Established `main` as the tracked production branch.
- Added repository protection for local runtime and sensitive files.

## Repository Protection

Sensitive and generated files are excluded from source control, including:

- `.env`
- `node_modules/`
- `logs/`
- `bridge-state.json`

## Result

JNC Bridge now has its own permanent source-control history independent from the JNC3Designs website repository.

This creates a clean architectural boundary between physical printer infrastructure and JNC OS.

---

# Forge #114 — Printer Fleet Health Foundation

## Status

✅ Complete

## Type

🧠 Intelligence Forge

## Objective

Create a shared Printer Fleet Engine capable of translating raw Bridge telemetry into operational information that Mission Control can consume.

## Files Modified

- `lib/printerStats.js`
- `data/printers.js`
- `components/SmartAlerts.jsx`

## Completed

- Expanded `printerStats.js` into the shared Printer Fleet Engine.
- Added printer connection-health evaluation.
- Added operational-state normalization.
- Added registered-printer and live-telemetry merging.
- Added fleet-level printer collections.
- Added production-capacity calculations.
- Preserved the existing Mission Control printer-stat contract during the migration.

## Connection Health States

- Live
- Stale
- Offline

## Operational States

- Printing
- Ready
- Paused
- Needs Attention
- Unknown

## Fleet Intelligence

The engine can expose:

- Total printers
- Live printers
- Stale printers
- Offline printers
- Printing printers
- Ready printers
- Paused printers
- Printers requiring attention
- Operational printers
- Active production capacity
- Individual printer collections
- Merged fleet state

## Verified

- Merge conflict with concurrent printer-status development was resolved.
- Existing Mission Control consumers remained compatible.
- Next.js production build completed successfully.
- Changes were rebased against the latest remote branch.
- Deployment was pushed successfully.

## Result

Printer telemetry is no longer treated as raw display data.

JNC OS now has a centralized intelligence layer capable of interpreting the operational condition of the physical printer fleet.

---

# Forge #115 — Live Print Farm Status

## Status

✅ Complete

## Type

🟣 Product Forge

## Objective

Replace the remaining demonstration-based Mission Control Print Farm Status with live printer fleet telemetry.

## Files Modified

- `components/PrintFarmStatus.jsx`

## Completed

- Removed the demonstration-only printer status behavior.
- Connected Print Farm Status to the live fleet architecture.
- Replaced the demo-data notice with live telemetry messaging.
- Added live printer operational state.
- Added connection-health display.
- Added actual print progress.
- Added active-job information.
- Added remaining print time.
- Preserved material and completed-job information where available.
- Allowed Mission Control to display multiple live printers through the shared fleet architecture.

## Result

The main Mission Control dashboard no longer presents the printer farm as demonstration production data.

Print Farm Status now represents physical production conditions synchronized through JNC Bridge.

---

# Forge #116 — Live Capacity Intelligence

## Status

✅ Complete

## Type

🧠 Intelligence Forge

## Objective

Connect Mission Control production-capacity calculations to live printer telemetry.

## Files Modified

- `components/CapacityOverview.jsx`

## Completed

- Migrated Capacity Overview to the shared Printer Fleet Engine.
- Connected printing-printer counts to live telemetry.
- Connected available-printer counts to live telemetry.
- Connected active-capacity calculations to current fleet state.
- Removed dependency on static demonstration printer status for production capacity.

## Verified

- Next.js production build completed successfully.
- No build regressions were introduced.
- Changes were committed and deployed successfully.

## Result

Mission Control capacity information now represents actual production conditions rather than manually configured printer states.

---

# Forge #117 — Live Smart Alerts

## Status

✅ Complete

## Type

🧠 Intelligence Forge

## Objective

Allow Smart Alerts to react to actual printer availability.

## Files Modified

- `components/SmartAlerts.jsx`

## Completed

- Connected Smart Alerts to the shared Printer Fleet Engine.
- Replaced static printer availability logic with live telemetry.
- Preserved existing rush-order alerts.
- Preserved existing inventory alerts.
- Added live production-capacity awareness.

## Verified

- Next.js production build completed successfully.
- Changes were committed.
- Changes were pushed successfully.

## Result

Smart Alerts can now combine business conditions with physical production capacity.

Mission Control can identify when live printer capacity is available for additional work.

---

# Forge #118 — Live Next Actions

## Status

✅ Complete

## Type

🧠 Intelligence Forge

## Objective

Allow Mission Control recommendations to identify available physical printers.

## Files Modified

- `components/NextActions.jsx`

## Completed

- Connected Next Actions to live printer fleet intelligence.
- Used the live available-printer collection instead of static printer status.
- Preserved rush-order recommendations.
- Preserved low-inventory recommendations.
- Enabled printer-specific production recommendations.

## Example

When a printer is live and ready, Mission Control can recommend:

`Assign a job to Bambu P2S.`

## Verified

- Next.js production build completed successfully.
- No production build regressions were introduced.

## Result

Next Actions evolved from generic business recommendations into recommendations informed by the physical production floor.

---

# Forge #119 — Live Daily Mission Intelligence

## Status

✅ Complete

## Type

🧠 Intelligence Forge

## Objective

Integrate live printer fleet conditions into Today's Mission so Mission Control can prioritize business and production conditions together.

## Files Modified

- `lib/dailyMission.js`

## Consumer

- `components/DailyBrief.jsx`

## Completed

Daily Mission now combines:

- Active rush orders
- Outstanding balances
- Out-of-stock inventory
- Low inventory
- Printer availability
- Production capacity
- Live printer conditions

The mission system can surface production information alongside existing business priorities.

## Verified

- Next.js production build completed successfully.
- Today's Mission rendered successfully in Mission Control.
- Rush-order priority displayed correctly.
- Outstanding-payment priority displayed correctly.
- Inventory priority displayed correctly.
- Full-production state displayed correctly.

## Result

Mission Control now combines business data with physical production state when determining the day's operational priorities.

This represents the first stage of JNC OS moving from passive monitoring toward operational decision support.

---

# Forge #120 — Live Fleet Intelligence Milestone

## Status

✅ Complete

## Type

🏁 Milestone Forge

## Objective

Complete the transition from single-printer telemetry monitoring to fleet-aware Mission Control intelligence.

## Systems Integrated

- JNC Bridge
- Multi-printer telemetry
- Bridge API
- Printer Fleet Engine
- Print Farm Status
- Capacity Overview
- Smart Alerts
- Next Actions
- Daily Mission

## Architecture

Physical Printer Fleet  
→ Local MQTT  
→ JNC Bridge  
→ Fleet State Engine  
→ Cloud Publisher  
→ JNC OS Bridge API  
→ Printer Fleet Engine  
→ Mission Control Intelligence

## Milestone Result

JNC OS can now consume physical printer telemetry, interpret fleet conditions, calculate production capacity, detect printer availability, and use those conditions when generating operational information.

The system has progressed through three major stages:

**Stage 1 — Demonstration Data**

Mission Control displayed manually defined printer information.

**Stage 2 — Live Telemetry**

JNC OS received real production data from physical printers.

**Stage 3 — Live Fleet Intelligence**

Mission Control now interprets live fleet conditions and incorporates them into business priorities.

## Next Direction

Production Queue Intelligence.

The next architectural objective is to connect:

Orders  
→ Production Priority  
→ Production Queue  
→ Printer Requirements  
→ Live Printer Availability  
→ Recommended Assignment

This will begin transforming JNC OS from a monitoring and decision-support platform into an active production-management system.

---

# Forge Principle

BUILD ONCE. IMPROVE FOREVER.


---

# Forge #121 — Production Queue Foundation

## Status

✅ Complete

## Type

🧠 Intelligence Forge

## Objective

Establish the foundation for organizing active orders into a prioritized production queue.

## Primary Module

- `lib/productionQueue.js`

## Completed

- Established shared production queue logic.
- Prioritized rush orders.
- Incorporated order due dates.
- Assigned production queue positions.
- Preserved existing order and fleet intelligence.

## Verified

- Production build completed successfully.

## Git Checkpoint

`6d728e4` — Add production queue foundation

## Result

JNC OS now has a foundational production queue engine that can support future printer assignment and scheduling intelligence.

---

# Forge #122 — Printer Capability Engine

## Status

✅ Complete

## Type

🧠 Intelligence Forge

## Objective

Establish reusable printer capability intelligence for future production assignments.

## Files

- `data/printers.js`
- `data/printerProfiles.js`
- `data/productionMaterials.js`
- `lib/printerCapabilities.js`

## Completed

- Established shared printer capability profiles.
- Defined supported production materials.
- Established nozzle compatibility checks.
- Added reusable printer and material compatibility functions.
- Preserved the existing public storefront material data.
- Preserved existing printer registry information.

## Verified

- Production build completed successfully.
- Supported material compatibility tested.
- Unsupported nozzle requirements tested.
- Unknown material rejection tested.

## Git Checkpoint

`e906005` — Add printer capability engine

## Result

JNC OS now has foundational capability logic for matching production requirements against registered printers.

Physical printer specifications and material profiles remain subject to further validation.

Automated printer assignment is not yet implemented.

---

# Forge #123 — Telemetry and Vercel Usage Optimization

## Status

⏸️ On Hold — Partially Implemented

## Type

⚙️ Infrastructure Optimization Forge

## Objective

Reduce unnecessary cloud requests and Vercel function invocations while preserving live fleet intelligence.

## Reason

High-frequency telemetry publishing and independent dashboard polling contributed to elevated Vercel function usage.

## JNC Bridge Changes

Implemented in the separate `jnc-printer-bridge` repository.

- Removed independent cloud publishing from printer connectors.
- Centralized fleet publishing.
- Established a 15-second initial publishing delay.
- Established a 60-second publishing interval.
- Added protection against overlapping cloud publishing requests.
- Preserved local MQTT telemetry collection.
- Preserved persistent fleet state.

## Bridge Git Checkpoint

`fe88061` — Centralize printer fleet cloud publishing

## Verified

- JavaScript syntax checks passed.
- Successful cloud publishing observed.
- Bridge changes committed locally.

## Remaining Work

- Consolidate website telemetry polling.
- Reduce duplicate API requests.
- Evaluate polling behavior when dashboard tabs are inactive.
- Align connection health thresholds with the new publishing interval.
- Verify Vercel function usage after optimization.
- Verify end-to-end fleet telemetry.
- Confirm Bridge remote repository synchronization.

## Operational Status

JNC Bridge was stopped following local verification.

Do not resume continuous publishing until the remaining optimization work has been reviewed.

## Next Action

Resume Forge #123 after Forge #124 deployment verification.

---

# Forge #124 — Website Refocus / Storefront Simplification

## Date

December 28, 2026

## Status

✅ Complete — Production Verified

## Type

🌐 Business Strategy and Website Forge

## Objective

Refocus the public JNC3Designs website on custom 3D printing, industrial solutions, corporate orders, and customer projects.

Temporarily suspend public filament ordering due to limited recent filament sales.

## Business Decision

JNC3 Supply is temporarily suspended as a public storefront.

This is not a permanent removal of the supply business or its infrastructure.

## Files Modified

- `app/page.js`
- `components/HeroSection.jsx`
- `next.config.js`

## Completed

- Removed the public Browse Supply button.
- Removed homepage filament sales promotions.
- Removed public filament ordering links.
- Removed the homepage ZYLtech reseller promotion.
- Refocused the homepage on custom 3D printing.
- Added emphasis on functional parts and industrial solutions.
- Preserved corporate and bulk order services.
- Preserved customer projects and gallery.
- Preserved custom quote functionality.
- Preserved the Overture affiliate link.
- Implemented temporary storefront redirects.

## Storefront Suspension Architecture

All public routes matching `/supply/:path*` redirect to the homepage using HTTP 307.

The temporary redirect is implemented in `next.config.js`.

## Preserved Infrastructure

- Public storefront source code
- Product catalog data
- Material data
- Product components
- Reservation pages
- Internal inventory infrastructure
- Mission Control
- Administrative routes
- Clerk authentication architecture
- JNC Bridge API

## Security Maintenance

Resolved reported dependency vulnerabilities before implementing the website refocus.

- Updated dependency lockfile.
- Next.js updated from 16.3.0 to 16.5.3.
- npm audit reported zero vulnerabilities at verification.

Security Git checkpoint:

`24dac01` — Resolve dependency security vulnerabilities

## Development Environment Recovery

- Recreated GitHub Codespace.
- Reconnected the existing Vercel project.
- Restored local environment configuration.
- Restored Clerk Development credentials.
- Confirmed correct Redis environment variable names.
- Verified local environment file exclusion from Git.
- Resolved local public-page HTTP 500 errors.

No production authentication configuration changes were required.

## Verification

- Production build passed.
- All 17 static pages generated.
- Four public page runtime tests passed.
- Five storefront redirect tests passed.
- Unauthenticated admin protection test passed.
- All 20 desktop and mobile visual inspection checks passed.

Total runtime verification: 10/10.

Total visual verification: 20/20.

## Known Limitations

- Actual Redis connectivity was not independently verified.
- Vercel Redis environment warnings require separate review.
- External Formspree functionality remains active intentionally.
- Custom quote submission was not tested end to end.

## Result

The production-verified public website is focused on custom manufacturing and printing services while preserving the existing supply infrastructure for future reactivation.

## Next Action

Resume Forge #123 — Telemetry and Vercel Usage Optimization.

---

# Forge Principle

BUILD ONCE. IMPROVE FOREVER.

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


---

# Forge #125 — JNC3 Command Center

Status: implemented on development branch, pending authenticated preview and production approval.

- Responsive admin-only navigation and compact overview, original logo and existing authentication.
- Reuses catalog and printer business engines; demo and static data explicitly labeled.
- One shared fleet panel for overview and production, 60-second foreground polling with manual refresh and no overlapping requests.
- Four registered printers and two unregistered positions; do not infer printer identities.
- Existing public storefront redirects, admin URLs and Bridge API preserved.
- See [Forge #125 scope and verification](FORGE-125-COMMAND-CENTER.md).

Production remains at Forge #124.


---

# Forge #126 — Persistent Business Workspace

Status: Development implementation; authenticated preview storage verification pending.

- Customer directory with archive/restore, quote calculator and saved quotes.
- Quote-to-order conversion, direct orders, stages, deadlines and rush priority.
- Manual received payments, void corrections, balance calculation, real record-derived dashboard and order queue.
- Clerk-authenticated Redis workspace scoped to account and deployment environment; optimistic revision checks with atomic writes.
- Preview records are not automatically migrated to production. No live printer commands, Square charges, storefront edits or production merge.

See [Forge #126](FORGE-126-BUSINESS-WORKSPACE.md) for setup and pilot verification.


---

# Forge #127 — Smart Filament Inventory

Status: Development implementation; authenticated inventory pilot pending.

Forge #126 owner preview verification: saved customer, order and quote; refresh persistence; quote conversion, payment and Printing stage update all confirmed by Jared.

- Separate production spools (net grams) and retail lots (full rolls).
- Review/import existing Supply catalog; actual costs optional and never inferred from retail price.
- Atomic transfers, adjustments, ordered usage and usage reversal history.
- Saved material cost option for quotes and real inventory metrics on overview.
- Existing saved records transparently upgraded within the same workspace key and revision system. No public catalog changes or production merge. No automatic printer deductions or live telemetry changes.

See [Forge #127](FORGE-127-INVENTORY.md).


---

# Forge #128 — Production Scheduling

Status: Development implementation; owner preview pilot pending.

- Persistent six-slot planning fleet; fifth X2D based on known equipment, sixth awaiting owner confirmation, with editable planning labels (not actual bridge registration).
- Daily Central Time timeline, overnight intervals, duration and finish estimates, active order assignment and per-job status.
- Validate overlaps on a printer, block simultaneous manual Printing states, flag deadlines/overdue estimates.
- Multiple jobs can be assigned to one order; manually recorded outcomes remain independent from order stage and filament consumption.
- Preserve previous workspace data and the public site. No printer controls, live Bridge changes, or production merge.

See [Forge #128](FORGE-128-SCHEDULING.md).


---

# Forge #129 — Read-only Bridge Integration and Efficiency

Status: Development implementation; controlled live verification pending.

- Inspected the separate Bridge repository and confirmed its remote main is the earlier connector-driven publishing implementation. Documented optimized local checkpoint fe88061 not verified on the host; service remains stopped per prior project notes.
- Owner-only GET with allowlisted fields; preview deployment rejects Bridge POST. Shared existing snapshot is read only after owner authorization.
- Persistent exact-name mapping to six independently named planning slots; duplicate and ambiguous names excluded. No automatic physical identity association.
- Cloud receipt AND per-printer timestamps required for freshness; ETA from reported remaining minutes and observation timestamp.
- Manual default refresh, explicit 60s visible-tab watch mode, local aging, and shared account-keyed private workspace fetches.
- No control commands, Bridge source edits, publishing restart, automatic inventory usage, or production merge.

See [Forge #129](FORGE-129-BRIDGE.md).


---

# Forge #130 — Finances & Profitability

Status: Development implementation; authenticated finance pilot pending.

Forge #129 owner verified six live read-only fleet reports in Preview; Bridge source committed and pushed as `3bdada4` (includes centralized publishing `fe88061`). Vercel function usage measurement remains outstanding.

- Private monthly cash ledger from real recorded receipts and expenses; no duplicate order payments.
- Paid retail sales atomically reduce private stock; void corrects ledger and restores stock.
- Known material costs and linked direct expenses, lifetime order contribution before other costs, separate quote estimates and monthly CSV.
- No bank, payment processor, automated tax, printer control, production merge or public catalog changes.

See [Forge #130](FORGE-130-FINANCES.md).


---

# Forge #131 — Business Calendar

Status: Development implementation; authenticated calendar pilot pending.

Forge #130 owner verified expense persistence, retail lot creation, sale deduction and void restoration.

- Month, week and day calendar; source-derived customer deadlines and print jobs, color-coded category and priority filters.
- Persistent manual markets, pickups, deliveries, maintenance and business events with Central Time, optional order linking, editing, completion/reopen and cancellation history.
- Today's agenda on overview, overdue order notice, responsive selected-day agenda.
- No external calendar sync, automatic reminders, printer reservations, production merge or automatic order status changes.

See [Forge #131](FORGE-131-CALENDAR.md).


---

# Forge #132 — Printer Maintenance Management

Status: Development implementation; authenticated maintenance pilot pending.

Forge #131 owner verified all three calendar tests (existing records, new event persistence and view navigation, edit date).

- Six persistent slot-based profiles; manually recorded meters, owner-defined date/hour maintenance intervals and due states.
- Service log with parts/notes, recurrence, archive/restore and correction history.
- Date-based calendar projection, overview indicators and atomic optional paid expense creation or existing expense linkage.
- No automatic meter inference, printer commands, manufacturer interval assumptions, duplicate calendar events, or production merge.

See [Forge #132](FORGE-132-MAINTENANCE.md).


---

# Forge #133 — Smart Alerts & Daily Priorities

Status: Development implementation; authenticated daily-priority pilot pending.

Forge #132 owner verified the three requested maintenance tests.

- Daily priorities from actual saved orders, payments, jobs, inventory, maintenance, calendar and quotes with urgent/attention/planning severity.
- Read-only fresh printer alerts, grouped unknown/stale or unconfigured states; overview reuses one fleet snapshot hook.
- Source links, filters/search and persisted exact-condition, day-scoped review and undo. No source mutation or permanent dismissal.
- No external notifications, live control, forecasts, payment handling or production merge.

See [Forge #133](FORGE-133-PRIORITIES.md).

---

# Forge #134 — Operational Release Review

Status: development implementation; authenticated release review, recovery drill and approval pending. Forge #133 owner reported all tests worked.

- Release review, versioned checksum backup and local verification.
- Deployed owner-only access, fail-closed preview branch scope, Bridge request hardening.
- No production merge, restore, deletion or migration.

See [Forge #134](FORGE-134-RELEASE-REVIEW.md).

---

# Forge #135 — Operational Launch Preparation

Status: development implementation; owner preview recovery rehearsal, access/privacy checks, usage, and release approval pending. Forge #134 owner confirmed backup verification (revision 33, 31 records).

- Preview-only synthetic isolated backup recovery, NX/expiry and verified cleanup.
- Public analytics root separated from private admin document; unchanged URL paths.
- Environment presence checks and rollout/rollback instructions, no live migration or merge.

See [Forge #135](FORGE-135-LAUNCH-PREPARATION.md).

---

# Forge #136 — Production Readiness & Staged Activation

Status: Preview implementation; rollout not approved. Forge #135 owner confirmed synthetic recovery and cleanup.

- Production business writes default locked; owner activation requires an explicit production environment flag and separate deployment.
- Owner-only scoped storage inspection, anonymous API GET smoke test, estimated daily usage.
- No real restore, migration, production merge, printer command or configuration change.

See [Forge #136](FORGE-136-PRODUCTION-READINESS.md).

---

# Forge #137 — Operational Launch Preparation

Status: development implementation. Forge #136 owner confirmed preview integrity, estimator and signed-out navigation and three direct GET denials.

- Local downloaded backup reader reconstruction and matched saved-workspace temporary recovery with explicit owner consent, no file upload, expiry and verified cleanup.
- Production Clerk key-mode configuration indicator and additional production write gate.
- No active data restore, migration, production merge or printer commands; actual disaster recovery workflow and launch decisions pending.

See [Forge #137](FORGE-137-OPERATIONAL-LAUNCH.md).

---

# Forge #138 — Independent File Recovery Rehearsal

Status: development implementation; owner Preview file recovery passed revision 33 / 31 records / 15 collections, exact comparison, no active source read and cleanup; post-rehearsal active workspace confirmation pending. Forge #137 owner confirmed matched recovery and Clerk mode.

- Explicitly approved Preview test-backup upload to own server, strict bounded validation, isolated NX/expiry temporary recovery and verified cleanup without reading active workspace.
- File-only source supports older backups and absent or damaged source keys; reports collection counts and exact match, not record contents.
- Existing local verifier and no-upload matched rehearsal retained; no active restore, production merge, migration, deletion or printer commands.

See [Forge #138](FORGE-138-DISASTER-RECOVERY.md).

---

# Forge #139 — Protected Operational Restoration

Status: Preview owner verified December 31, 2026: protected restore revision 17 / 19 synthetic records / 15 collections, exact readback, overwrite blocked, cleanup confirmed; current workspace revision 33 / 31 records unchanged. Separate production approval pending.

- Server-signed production-only backup format and owner-scoped atomic restore-to-missing-key, disabled until explicit approval and configured live Clerk/signing key, with normal business writes locked.
- Preview synthetic drill uses same core with temporary NX/TTL, exact readback and second restore rejected; cleanup verified.
- No actual active restore, production deployment, migration, flag change, or printer commands.

See [Forge #139](FORGE-139-PROTECTED-RESTORE.md).

---

# Forge #140 — Final Operational Readiness

Status: Preview owner verified checklist save, unchanged revision 33 / 31 records and structural checks; phone worked per owner Jan 1, 2027. Other manual checks and separate production approval pending.

- Deployment-local manual readiness checklist, review export and proposed data setup; no business mutations or implicit launch approval.
- Production writes require owner, storage, live Clerk and valid-format backup signing key; simultaneous restore/edit flags lock both.
- Environment identification in desktop/mobile header, private response headers, anonymous checks include signed export.
- 87 automated tests and local Next build passed. Actual mobile/account/provider verification pending. No production configuration or deployment changed.

See [Forge #140](FORGE-140-FINAL-READINESS.md).

---

# Forge #141 — Production Environment Preparation

Status: clean-start data plan owner agreed; implementation on Preview only. Provider configuration, cost review and production verification pending.

- Dedicated production business Redis URL/token required; no fallback to legacy/Bridge storage; Preview existing storage preserved.
- Owner-scoped legacy key existence check prevents production write/restore if existing or unconfirmed.
- Production environment preparation panel, provider setup plan and barcode roadmap; no new resources, authentication changes, merge, deployment, or data mutation.
- 92 automated tests passed; actual production verification not performed.

See [Forge #141](FORGE-141-PRODUCTION-PREPARATION.md).
