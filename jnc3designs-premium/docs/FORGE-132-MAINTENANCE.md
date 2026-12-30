# Forge #132 — Printer Maintenance Management

Development branch: `forge-125-command-center` · December 30, 2026.

## Scope

- Six stable planning-slot maintenance profiles use current saved planning names. Each supports optional manual cumulative print hours and notes. Unknown hours remain unknown; no telemetry-derived totals, estimated job duration accumulation, physical printer identity changes, or printer commands.
- Owner-defined recurring maintenance tasks (cleaning, lubrication, nozzle/hotend, build plate, belts/motion, filter/ventilation, inspection, other). Specify repeat days and/or print hours plus initial due date and/or initial due meter. No manufacturer-recommended intervals are assumed. Date and hour thresholds are independently evaluated; either can make a task due. Due soon means within 7 days or 10 reported hours. Unknown meter is explicitly identified.
- After service, thresholds are calculated from the latest valid service date and service meter; updating an interval recalculates the next threshold. Service records preserve task title/category, date, meter, parts and notes. Archive/restore tasks and void erroneous service entries with a reason; previous service history remains. Service meter must not exceed verified current manual meter; hourly tasks require a service meter. A task with a latest service missing a meter cannot be converted to hourly tracking; create a separate hourly task with a verified baseline instead.
- Date-based active maintenance tasks project into the calendar, no duplicate event creation. Hour-only tasks appear in maintenance and overview, not the calendar (no invented due dates). Date-based next due moves when service is logged; archived tasks disappear. Calendar manual maintenance events continue independently.
- Optional expense: link an existing unlinked, active overhead Maintenance expense or record one new paid expense atomically with the service. No double counting. Void service corrections leave actual financial records untouched; independently void only erroneous expenses in Finances. Voided expenses are labelled in history. No payment processing or automation.
- New arrays use the same private account/environment workspace, revision CAS, backward-compatible defaults, and record limits. No additional Redis read for overview cards. No production merge or Bridge changes.

## Owner pilot

1. Open preview Printer maintenance; verify six current names. Select P1S and save a **test** manual meter (e.g. 500 h), notes, refresh. Use a blank or verified reading instead if real data has already been entered.
2. Add a test task e.g. Test nozzle inspection: repeat every 30 days and 100 print hours; first due date today and first due meter 500. These are test values, not printer service recommendations. Confirm Due status and date-based calendar entry; verify the other five printers remain independent.
3. Log test service today, 500 h, notes and parts, optionally a new $5 paid maintenance expense. Verify next date is 30 days later, next meter 600 h, history, calendar, Finances; refresh. If linking an existing expense instead, verify the expense total does not increase. Do not record a real payment for a test.
4. Void the erroneous test service with reason; next due should recalculate. The $5 test expense remains until independently voided in Finances. Archive test task; use Show archived to see history; restore if desired. Clear the test meter or enter the verified reading after correcting test services.
5. Verify mobile layout and previous orders, quotes, inventory, finances, schedule and events remain intact.

## Verification

40 automated tests pass, covering six profiles, legacy workspace defaults, unknown meter, dates/hours, recurring service thresholds, calendar projection, atomic expense linkage, correction/archival, invalid service entries, date-only service and history. Authenticated owner pilot pending. Production unchanged.


## Owner verification update — December 30, 2026

Jared reported all three requested tests worked without issues: manual test printer profile save/refresh, recurring date/hour task and calendar, and service completion with updated thresholds, calendar/history and maintenance expense. This confirms those reported workflows, not an independent live inspection or all optional corrections/mobile views. Production remains pending.
