# JNC OS — Current Status

## Development branch checkpoint — Forge #141

Branch: `forge-125-command-center`. Forge #141 adds dedicated production business Redis configuration (no legacy fallback), same-owner legacy existence guard for writes/restores, and production setup plan. Forge #140 owner reported phone workflow passed and screenshot confirmed saved checklist and unchanged revision 33 / 31 records. Owner selected clean production setup with no test migration. Dedicated provider configuration, usage/cost, access review and separate locked production verification approval pending. See [Forge #141](FORGE-141-PRODUCTION-PREPARATION.md). Forge #140 adds deployment-local manual rollout checklist, clear environment labels, private route response headers, four anonymous GET probes and stronger production activation interlock (signing key required; both flags true locks both). Forge #139 owner verified protected rehearsal revision 17 / 19 synthetic records / 15 collections, exact readback, overwrite blocked and cleanup; active Preview revision 33 / 31 remains intact. See [Forge #140](FORGE-140-FINAL-READINESS.md). Production deployment and activation not approved. Forge #139 adds protected signed production export and restore-to-missing-key only, dormant pending separate activation, plus Preview synthetic overwrite-protection rehearsal. Forge #138 owner confirmed independent recovery revision 33 / 31 records / 15 collections, exact comparison, no active source read and cleanup. Forge #139 pilot verified; production decisions pending. See [Forge #139](FORGE-139-PROTECTED-RESTORE.md). Forge #138 adds independent file-only temporary recovery from approved Preview test backups, even if source is missing; no active restore. Forge #137 owner confirmed backup checksum/reader match, matched rehearsal revision 33/31 records/15 collections/cleanup and Development mode on Dec 31. Independent pilot passed; usage, privacy/mobile/non-owner, privileged active recovery plan and production approval pending. See [Forge #138](FORGE-138-DISASTER-RECOVERY.md). Forge #137 adds matched current-backup isolated recovery, local reader verification and production Clerk mode guard. Owner Forge #136 screenshots confirmed revision 33/31 records, estimator and signed-out admin + all three direct GET app denials. Matched rehearsal, actual usage, privacy/mobile/non-owner, real-file disaster recovery and production approval pending. See [Forge #137](FORGE-137-OPERATIONAL-LAUNCH.md). Forge #136 adds staged production write activation, owner-scoped storage inspection, anonymous GET smoke checks and an illustrative daily usage estimate. Forge #135 owner confirmed synthetic recovery (revision 17, 15 collections, 19 synthetic records, cleanup confirmed), Preview config present. Access/privacy, actual usage, target production configuration, real-data recovery decision and production approval pending. See [Forge #136](FORGE-136-PRODUCTION-READINESS.md). Forge #134 owner screenshot confirmed backup revision 33, 31 records, checksum and structural checks passed. See [Forge #135](FORGE-135-LAUNCH-PREPARATION.md). Forge #134 adds read-only release review, versioned/checksummed workspace backup verification and owner-only deployed access. Forge #133 owner reported all tests worked; preview backup confirmed; access checks, isolated recovery rehearsal, privacy, usage and production approval remain pending. See [Forge #134](FORGE-134-RELEASE-REVIEW.md). Forge #132 owner verified all three maintenance pilot tests (profile persistence, recurring task/calendar, service completion/expense updates). Forge #133 adds Daily Priorities page and overview from existing private records and authorized fresh printer snapshots, severity/filtering and day-scoped review with source validation. Authenticated priority pilot owner-reported passed. Forge #131 owner verified calendar; #130 expense and retail sale/void; #129 six live printer reports, Bridge main `3bdada4` includes centralized `fe88061`; measured invocation usage still pending. Production remains Forge #124. See [Forge #133](FORGE-133-PRIORITIES.md), [Forge #132](FORGE-132-MAINTENANCE.md), [Forge #131](FORGE-131-CALENDAR.md), [Forge #130](FORGE-130-FINANCES.md), [Forge #129](FORGE-129-BRIDGE.md), [Forge #128](FORGE-128-SCHEDULING.md), [Forge #127](FORGE-127-INVENTORY.md), [Forge #126](FORGE-126-BUSINESS-WORKSPACE.md), [Forge #125](FORGE-125-COMMAND-CENTER.md). Forge #123 remains open.

---

# Latest Development Checkpoint

## Date

December 28, 2026

## JNC OS Version

v0.32

## Latest Forge

Forge #124 — Website Refocus / Storefront Simplification

Status: Complete — Production Verified

This checkpoint takes precedence over older milestone
descriptions and historical architecture snapshots below.

## Public Website

The public JNC3Designs website has been refocused on:

- Custom 3D printing
- Functional parts
- Industrial solutions
- Prototyping
- Corporate and bulk orders
- Business branding
- Customer projects
- Custom quote requests

## JNC3 Supply

Public storefront status: Temporarily Suspended

- Public filament ordering removed from the homepage.
- Public storefront navigation removed.
- All `/supply/:path*` routes temporarily redirect to `/`.
- HTTP 307 redirects preserve future reactivation flexibility.
- Existing storefront source code remains intact.
- Product catalog and material data remain intact.
- Internal inventory infrastructure remains intact.
- Overture affiliate functionality remains available.

Storefront suspension is a reversible business decision,
not a permanent architectural removal.

## Production Intelligence

### Forge #121 — Production Queue Foundation

Status: Complete

Primary module:

`lib/productionQueue.js`

Provides prioritized production queue logic based on
active orders, rush status, and due dates.

Git checkpoint: `6d728e4`

### Forge #122 — Printer Capability Engine

Status: Complete

Primary module:

`lib/printerCapabilities.js`

Supporting data:

- `data/printerProfiles.js`
- `data/productionMaterials.js`
- `data/printers.js`

Provides foundational printer, material, and nozzle
compatibility checks.

Automated printer assignment remains a future objective.

Git checkpoint: `e906005`

## Telemetry Optimization

### Forge #123

Status: On Hold — Partially Implemented

JNC Bridge cloud publishing has been centralized.

Current Bridge publishing configuration:

- Initial publishing delay: 15 seconds
- Publishing interval: 60 seconds
- Single fleet-level cloud publisher
- Overlapping request protection

Bridge Git checkpoint: `fe88061`

JNC Bridge was stopped after local verification.

Remaining website optimization:

- Consolidate independent telemetry polling.
- Reduce unnecessary Vercel function invocations.
- Evaluate inactive-tab polling behavior.
- Align telemetry health thresholds with publishing cadence.
- Verify end-to-end fleet telemetry.
- Verify actual Vercel usage reduction.

Forge #124 deployment verified. Resume Forge #123 next.

## Development Environment

- GitHub Codespace restored.
- Existing Vercel project linked.
- Local Clerk Development credentials restored.
- Redis configuration variable names verified.
- Local environment credentials excluded from Git.
- Next.js 16.5.3 production build verified.
- npm audit reported zero vulnerabilities.

Dependency security checkpoint: `24dac01`

## Forge #124 Verification

- Production build passed.
- Runtime tests: 10/10 passed.
- Visual inspection: 20/20 passed.
- Public website routes returned HTTP 200.
- Suspended storefront routes returned HTTP 307.
- Unauthenticated admin access redirected to Clerk sign-in.

## Outstanding Verification

- Independent Redis connectivity verification.
- Vercel Redis environment warnings.
- End-to-end custom quote submission.
- Bridge remote repository synchronization.

## Immediate Development Priority

1. Resume Forge #123 telemetry optimization.
2. Verify Vercel function usage reduction.
3. Verify end-to-end fleet telemetry.
4. Continue Production Queue Intelligence.

---


## Current Forge

### JNC OS Version

v0.32

### Current Milestone

Live Fleet Intelligence

### Architecture Status

Stable Architecture — Live Publishing Temporarily Paused

---

# Architecture Snapshot

## Presentation Layer

- Mission Control
- Admin Pages
- Production Dashboard
- Live Print Farm Status
- Capacity Overview
- Smart Alerts
- Next Actions
- Daily Mission

## Business Engines

### Orders Engine

- BusinessMetrics
- PriorityCenter
- SmartAlerts
- NextActions
- DailyMission

### Inventory Engine

- PriorityCenter
- InventorySummary
- DailyBrief
- SmartAlerts
- NextActions
- DailyMission

### Printer Fleet Engine

Primary module:

`lib/printerStats.js`

Responsibilities:

- Merge registered printers with live telemetry
- Determine connection health
- Determine operational state
- Track live printers
- Track stale printers
- Track offline printers
- Identify printing printers
- Identify ready printers
- Identify paused printers
- Identify printers requiring attention
- Calculate live production capacity
- Provide fleet intelligence to Mission Control

## Shared Data

- Orders
- Products
- Printer Registry

---

# Live Printer Architecture

## JNC Bridge

JNC Bridge is the local infrastructure service connecting the physical JNC3Designs printer fleet to JNC OS.

JNC Bridge now supports the multi-printer architecture used by the JNC3Designs print farm.

Current printer fleet:

- Bambu Lab P1S
- Bambu Lab P2S
- Bambu Lab X1C
- Bambu Lab H2D

JNC Bridge maintains printer telemetry and publishes fleet state to JNC OS.

---

# Live Telemetry Pipeline

Current architecture:

Bambu Printer Fleet  
→ Local MQTT  
→ JNC Bridge  
→ Fleet State Engine  
→ Persistent Bridge State  
→ Cloud Publisher  
→ JNC OS Bridge API  
→ Printer Fleet Engine  
→ Mission Control

This architecture separates physical printer communication from JNC OS business intelligence.

---

# JNC Bridge Responsibilities

JNC Bridge currently handles:

- Local Bambu MQTT connections
- Multi-printer telemetry collection
- Printer state normalization
- Per-printer state storage
- Per-printer `lastSeen` timestamps
- Fleet state management
- Cloud publishing
- Local printer/fleet inspection

JNC Bridge operates independently from the JNC OS website repository.

---

# JNC Bridge Repository

JNC Bridge is maintained in its own Git repository.

Repository:

`jnc-printer-bridge`

This separates local printer infrastructure from the main JNC3Designs website and JNC OS application.

Sensitive configuration and runtime state are excluded from Git through `.gitignore`.

Examples include:

- `.env`
- `node_modules/`
- `logs/`
- `bridge-state.json`

---

# JNC OS Bridge API

Route:

`/api/bridge/printers`

Status:

LIVE

The endpoint provides the cloud connection between JNC Bridge and JNC OS.

Mission Control uses this telemetry as the source for live printer intelligence.

---

# Printer Health Intelligence

JNC OS now evaluates printer connection health using telemetry timestamps.

Supported connection states:

## Live

Printer telemetry has been received recently.

## Stale

The printer has stopped reporting within the expected live interval but has not yet exceeded the offline threshold.

## Offline

The printer is no longer reporting valid telemetry to JNC OS.

This allows Mission Control to distinguish between printer operation and communication health.

---

# Printer Operational Intelligence

JNC OS normalizes printer states into operational states.

Current operational states include:

- Printing
- Ready
- Paused
- Needs Attention
- Unknown

Printer connection health and operational state are evaluated independently.

Example:

A printer may be physically idle and operationally ready while still being considered offline if telemetry is no longer reaching JNC OS.

---

# Mission Control Live Fleet Integration

Mission Control now uses live printer telemetry across its primary operational intelligence systems.

## Print Farm Status

Displays the live state of the printer fleet.

Current information can include:

- Printer name
- Operational state
- Connection health
- Active job
- Print progress
- Material
- Remaining print time
- Completed jobs

## Capacity Overview

Uses live fleet state to calculate:

- Printing printers
- Available printers
- Active production capacity

Capacity is based on current live printer telemetry rather than demonstration printer status.

## Smart Alerts

Smart Alerts now evaluates live printer availability.

Mission Control can identify when production capacity is available instead of relying on static printer data.

## Next Actions

Next Actions now uses live fleet intelligence when recommending production work.

When a live printer is ready, Mission Control can recommend assigning the next job to that specific printer.

## Daily Mission

Today's Mission now consumes live printer telemetry.

Daily Mission can combine:

- Rush orders
- Outstanding payments
- Inventory conditions
- Printer errors
- Paused printers
- Offline printers
- Stale telemetry
- Available printer capacity
- Full production capacity

This allows Mission Control to generate business priorities using both operational business data and physical production conditions.

---

# Production Workspace

Route:

`/admin/production`

## Print Farm Activity

LIVE

Displays actual printer telemetry from JNC Bridge.

## Print Queue

Foundation Implemented — Forge #121

Shared production queue logic is available. Production scheduling and queued-job management UI remain planned.

## Maintenance

Planned

Future tracking for:

- Nozzle changes
- Lubrication
- Printer maintenance
- Maintenance schedules
- Printer service history

## Production Metrics

Planned

Future production intelligence including:

- Printer utilization
- Completed jobs
- Production hours
- Material usage
- Fleet performance

---

# Printer Fleet

Current JNC3Designs fleet architecture:

| Printer | JNC OS Status |
| --- | --- |
| Bambu P1S | Registered — Live status unverified |
| Bambu P2S | Registered — Live status unverified |
| Bambu X1C | Registered — Live status unverified |
| Bambu H2D | Registered — Live status unverified |

The architecture is now operating as a multi-printer fleet rather than a single-printer proof of concept.

---

# Recently Completed Forges

## Forge #106 — Begin Cloud Publisher Integration

Established the Cloud Publisher foundation for transmitting printer state from JNC Bridge to JNC OS.

## Live Telemetry Integration

Completed the first end-to-end telemetry path between a physical Bambu printer and JNC OS.

## Forge #110 — Live Production Dashboard

Connected the JNC OS Production workspace to live printer telemetry.

## Forge #111 — Live Printer Auto Refresh

Added automatic telemetry refresh behavior to the Production dashboard.

## Multi-Printer Fleet Expansion

Expanded JNC Bridge beyond the original P1S proof of concept.

The JNC3Designs printer fleet can now report through the shared bridge architecture.

## Printer Fleet Health Foundation

Added fleet-level printer intelligence including:

- Live state
- Stale state
- Offline state
- Operational state
- Fleet merging
- Capacity calculations

## Mission Control Live Fleet Integration

Connected live printer telemetry to:

- Print Farm Status
- Capacity Overview
- Smart Alerts
- Next Actions
- Daily Mission

Mission Control now uses physical production conditions when generating operational information and recommendations.

---

# Current Operational Requirement

JNC Bridge currently depends on local JNC3Designs infrastructure remaining active.

For live telemetry to continue reaching JNC OS, the bridge service must remain running and maintain network access to the printer fleet.

Future infrastructure should move JNC Bridge to a dedicated always-on host.

Potential infrastructure includes:

- Mini PC
- Home server
- Dedicated JNC Bridge host

---

# Current Milestone

JNC OS has moved beyond its original live-printer proof of concept.

The system now has a functioning multi-printer telemetry architecture.

Physical printer state flows into JNC OS and is consumed by Mission Control business intelligence.

JNC OS is no longer only monitoring the print farm.

It is beginning to reason about production conditions and use those conditions when determining business priorities.

---

# Next Direction

## Production Queue Intelligence

The next major production milestone is connecting orders and live printer capacity into a unified production queue.

Target architecture:

Orders  
→ Production Priority  
→ Production Queue  
→ Printer Capability  
→ Available Printer  
→ Recommended Assignment  
→ Live Production

Future production intelligence may consider:

- Rush status
- Due date
- Order priority
- Printer availability
- Printer capability
- Build volume
- Material requirements
- Nozzle requirements
- Estimated job duration
- Current printer workload

The objective is to evolve Mission Control from production monitoring into production management.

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
