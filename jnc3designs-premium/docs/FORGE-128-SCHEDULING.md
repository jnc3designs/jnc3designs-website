# Forge #128 — Production Scheduling

## Scope

A new /admin/schedule page replaces demo production planning with persistent order-linked print jobs. The existing preview workspace is expanded by adding jobs and planner labels on read (no Redis key changes or migration of existing records). All writes use the same Clerk identity, server validation, revision and atomic compare-and-set mechanism as previous Forges.

- Six manual planning slots: existing known P1S, X1C, P2S, H2D and X2D labels; confirm the sixth actual printer name in Configure printer names. All names can be edited. These are not physical device registrations or verified live availability.
- Select an active customer order (including orders awaiting payment with explicit notice), assign a job/plate, planned units, printer, Midland Central Time start and estimated duration. Multiple plates/attempts may be recorded for the same order. Planned units per job cannot exceed order quantity; totals are not treated as fulfillment because failed/repeat plates are possible.
- Daily horizontally scrollable timeline, planned hours, unassigned orders sorted by rush and deadline, past planned finish warnings, estimated deadline warning and active/history tables.
- Same-printer active planned windows cannot overlap; adjacent windows and parallel jobs on other printers are valid. Jobs marked Printing cannot change order/printer/start, but can adjust estimates without overlapping active windows. Only one manual Printing job per printer at a time.
- Manual job status Scheduled → Printing → Completed/Failed/Cancelled; cancellation allowed before start. Actual start/end timestamps are recorded when owner updates status, not telemetry. Closed jobs remain in history. Order stages do not automatically change; finish/cancel active jobs before moving an order to Completed, Cancelled or Ready for pickup. Record actual material usage separately in Inventory.
- Daily times in America/Chicago; estimates use elapsed minutes and handle overnight periods and DST days. Ambiguous/repeated or missing DST local start times are rejected. No automatic printer start, pause, completion, availability inference, or inventory deduction. Timeline shows planned intervals, not measured occupancy; overdue estimates need manual review.

## Owner pilot checklist

1. Open /admin/schedule in the existing preview account and confirm previous orders/spools remain intact. Configure sixth printer's actual name.
2. Choose a test order, assign P1S, start time today or tomorrow and 2h 30m duration. Confirm calculated finish and timeline.
3. Assign a second plate for the same order to a conflicting P1S interval; expect rejection. Schedule it on another printer instead or select a nonoverlapping interval.
4. Refresh; confirm saved jobs and labels persist. Add overnight job if desired and check both days.
5. Mark first job Printing, then Completed; verify history. This records status only and sends no printer commands. Manual order stage remains unchanged.
6. Confirm attempts to close an order with active print jobs are blocked, and actual filament consumption still works through Inventory.
7. Confirm existing dashboard/customer/quote/order records remain intact. Keep preview separate from production and do not rely on planned availability for printer operation.

## Validation and limits

21 automated tests cover the earlier workflows plus Central Time/DST, overlapping intervals, unconfirmed sixth slot, job state transitions, prior workspace compatibility, overnight capacity and deadline checks. Next.js build uses placeholder Clerk configuration; owner authenticated preview checks remain pending. Job cap 1,500 and existing 2 MB shared workspace limit apply. No automatic rescheduling, hardware integration, accounting, or production migration.

## Owner preview verification

Jared confirmed two scheduled jobs, renamed sixth printer and observed both jobs and name persisted after refresh. Conflict and manual outcome checks remain open.
