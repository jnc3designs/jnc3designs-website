# JNC OS – Start Here

## Development branch handoff

For the `forge-125-command-center` branch, read [Forge #141 production preparation](FORGE-141-PRODUCTION-PREPARATION.md), [Forge #140 final rollout readiness](FORGE-140-FINAL-READINESS.md), [Forge #139 protected restoration](FORGE-139-PROTECTED-RESTORE.md), [Forge #138 disaster recovery](FORGE-138-DISASTER-RECOVERY.md), [Forge #137 operational launch](FORGE-137-OPERATIONAL-LAUNCH.md), [Forge #136 production readiness](FORGE-136-PRODUCTION-READINESS.md), [Forge #135 launch preparation](FORGE-135-LAUNCH-PREPARATION.md), [Forge #134 release review](FORGE-134-RELEASE-REVIEW.md), [Forge #133 priority pilot](FORGE-133-PRIORITIES.md), [Forge #132 maintenance pilot](FORGE-132-MAINTENANCE.md), [Forge #131 calendar pilot](FORGE-131-CALENDAR.md), [Forge #130 finance pilot](FORGE-130-FINANCES.md), [Forge #129 Bridge verification](FORGE-129-BRIDGE.md), [Forge #128 scheduling pilot](FORGE-128-SCHEDULING.md), [Forge #127 inventory pilot](FORGE-127-INVENTORY.md), [Forge #126 setup and pilot checklist](FORGE-126-BUSINESS-WORKSPACE.md) and [Forge #125 scope and verification](FORGE-125-COMMAND-CENTER.md) alongside CURRENT-STATUS.md. This branch starts the operational-release track; the production checkpoint below is unchanged.

Welcome to the JNC OS project.

This document is the primary entry point for anyone continuing development of JNC OS and Mission Control.

---

# Read in This Order

1. CURRENT-STATUS.md
2. FORGE-LEDGER.md
3. ARCHITECTURE.md
4. DATA-MODEL.md
5. TECH-STACK.md
6. FORGING-PHILOSOPHY.md
7. JNC-OS-VISION.md

Always begin with CURRENT-STATUS.md.

It represents the most current operational state of the project.

---

# Latest Development Handoff

## Checkpoint

December 28, 2026

## Current Forge

Forge #124 — Website Refocus / Storefront Simplification

Complete. Production deployment verified.

## Important Business Decision

JNC3 Supply public filament ordering is temporarily suspended.

All public storefront routes redirect to the homepage.

Storefront source code, product data, material data,
and internal inventory infrastructure are preserved.

Do not delete the existing storefront infrastructure.

See `STOREFRONT.md` for suspension and reactivation procedures.

## Development Progress

- Forge #120: Live Fleet Intelligence — Complete
- Forge #121: Production Queue Foundation — Complete
- Forge #122: Printer Capability Engine — Complete
- Forge #123: Telemetry Optimization — Partially Implemented
- Forge #124: Website Refocus — Complete

## Immediate Next Steps

1. Resume Forge #123 telemetry optimization.
2. Verify Vercel function usage reduction.
3. Verify end-to-end fleet telemetry.
4. Resume Production Queue Intelligence development.

## Important Infrastructure Note

JNC Bridge was stopped after verification of its centralized
60-second fleet publishing implementation.

Do not restart continuous publishing until the remaining
website telemetry optimization has been reviewed.

## Repository Locations

Website and JNC OS:

`/workspaces/jnc3designs-website/jnc3designs-premium`

Environment: GitHub Codespaces

JNC Bridge:

`~/jnc-printer-bridge`

Environment: Local Mac Terminal

## Codespace Recovery

When creating a new Codespace:

1. Confirm repository location and Git status.
2. Install dependencies using `npm ci`.
3. Link the existing Vercel project when necessary.
4. Pull the appropriate Development environment variables.
5. Restore matching Clerk Development credentials if missing.
6. Verify that `.env.local` is ignored by Git.
7. Run `npm run build`.
8. Verify public routes and admin authentication protection.

Never commit or share secret credentials.

Do not modify production credentials to resolve local
development configuration problems.

---

# Current JNC OS Version

v0.32

## Current Milestone

Live Fleet Intelligence

## Next Major Direction

Complete Telemetry Optimization (Forge #123), then continue Production Queue Intelligence.

---

# Development Philosophy

Mission Control is built around a simple principle:

**Components display data.**

**Business engines calculate and interpret data.**

Business logic belongs inside reusable engines.

Components should remain presentation-focused whenever practical.

External infrastructure should remain separated from website presentation and business logic.

---

# Current Architecture

JNC OS currently contains three foundational business engines.

## Orders Engine

Primary module:

`lib/orderStats.js`

Provides shared order intelligence to Mission Control.

## Inventory Engine

Primary module:

`lib/inventoryStats.js`

Provides shared inventory intelligence to Mission Control.

## Printer Fleet Engine

Primary module:

`lib/printerStats.js`

Provides shared live printer intelligence including:

- Fleet merging
- Connection health
- Operational state
- Printer availability
- Printer attention states
- Fleet capacity

---

# Live Production Architecture

JNC OS is connected to the physical JNC3Designs printer fleet through JNC Bridge.

Current architecture:

Bambu Printer Fleet  
→ Local MQTT  
→ JNC Bridge  
→ Fleet State Engine  
→ Cloud Publisher  
→ JNC OS Bridge API  
→ Printer Fleet Engine  
→ Mission Control

Current printer fleet:

- Bambu P1S
- Bambu P2S
- Bambu X1C
- Bambu H2D

---

# Mission Control

Mission Control currently combines business data and live production telemetry.

Major systems include:

- Today's Mission
- Business Metrics
- Priority Center
- Inventory Summary
- Print Farm Status
- Print Farm Capacity
- Smart Alerts
- Next Actions

Live printer telemetry is consumed by:

- Print Farm Status
- Capacity Overview
- Smart Alerts
- Next Actions
- Daily Mission

---

# Production Workspace

Route:

`/admin/production`

The Production workspace provides direct visibility into live printer telemetry.

Current live information includes:

- Printer state
- Active job
- Progress
- Remaining time
- Layer information
- Nozzle temperature
- Bed temperature

Future production systems will expand this workspace into production scheduling and management.

---

# Forge Workflow

Every Forge should contain:

## Objective

Why are we making this change?

## Scope

Exactly which files will change.

## Expected Result

What should happen after the change?

## Implementation

Make the smallest change necessary to accomplish the objective.

## Verification

Confirm:

- Saved
- Production build passes
- Deployment succeeds when applicable
- UI works
- Existing systems remain operational

## Documentation

When architecture, project status, or major functionality changes, update the appropriate documentation.

At minimum review:

- CURRENT-STATUS.md
- FORGE-LEDGER.md

For architectural changes also review:

- ARCHITECTURE.md
- START-HERE.md

---

# Engineering Rules

Before making changes ask:

1. Why?
2. What problem does it solve?
3. Is there a simpler solution?
4. Does an existing engine already provide this logic?
5. Will this preserve working infrastructure?

Avoid unnecessary refactoring.

Respect existing architecture.

Do not duplicate business logic across components.

Do not redesign working live infrastructure without a clear reason.

Expand stable systems incrementally.

Build before committing.

Verify before moving to the next Forge.

---

# Repository Boundaries

## JNC3Designs Website / JNC OS

Contains:

- Website
- Mission Control
- Business engines
- Production workspace
- JNC OS Bridge API
- Administrative tools

## JNC Bridge

Separate infrastructure project and Git repository.

Contains:

- Physical printer communication
- Local MQTT connections
- Fleet telemetry
- Bridge state
- Cloud publishing

Sensitive Bridge configuration must never be committed to source control.

---

# Current Direction

The Live Fleet Intelligence milestone establishes the physical production layer of JNC OS.

The next major architecture objective is:

## Production Queue Intelligence

Target direction:

Orders  
→ Production Priority  
→ Production Queue  
→ Printer Requirements  
→ Live Printer Availability  
→ Recommended Assignment  
→ Live Production

This should be developed incrementally on top of the existing Orders Engine and Printer Fleet Engine.

---

# Forge Principle

BUILD ONCE. IMPROVE FOREVER.

Forge by Forge.

Feature by Feature.

Always leave the project better than you found it.

⚒️ LET'S KEEP FORGING.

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
