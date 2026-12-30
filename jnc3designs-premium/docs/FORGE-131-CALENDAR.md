# Forge #131 — Business calendar

Development branch: `forge-125-command-center` · December 30, 2026.

## Scope

- Calendar month, week and day views, date navigation, category filters, optional closed records, selected-day agenda, rush indicators and overdue order notice.
- Order deadlines derive from saved orders; print jobs derive from the six-printer schedule and include the planning printer name. Active records appear by default; completed orders and completed/failed jobs can be shown with the closed filter. Cancelled source orders and jobs are excluded. No duplicate calendar records are created for source records.
- Manual market, pickup, delivery, maintenance and other business events: all-day (inclusive end date) or timed (exclusive end), priority, location, notes and optional order association. Create, edit, complete/reopen and cancel; cancelled manual events are retained and visible with the closed filter.
- All times Central (America/Chicago); timed events reject missing/repeated daylight-saving local times. Overnight jobs appear on each overlapping day, not the next day if they end at midnight.
- Shared private account/environment workspace with revision compare-and-set; older data defaults to an empty manual event list. No external calendar synchronization, recurring events, push/email reminders, changes to orders, live printer control, automatic calendar blocking or resource reservation. Maintenance events here are manual reminders, not maintenance-service history.
- Overview displays today's agenda; no additional database request per card. Mobile grid shows entry counts with full selected-day agenda below it.

## Owner pilot

1. Visit the preview Business calendar; select dates with the two previously scheduled test jobs and order deadlines. Verify printer labels and dates match saved source records.
2. Add an all-day test market (choose any date), location and notes. Save and refresh, then navigate Month/Week/Day and verify it persists.
3. Edit that event, change date, then add a timed test pickup linked to the test order. Verify the calendar moves only the selected event and leaves the order unchanged.
4. Mark a test event completed, turn on Include closed, reopen if desired and cancel. Cancelled events remain visible with Include closed on. Test category filters and mobile layout.
5. Check overdue order notice and today's agenda; existing customer/order/quote/inventory/finance records must remain unchanged.

## Verification

34 automated tests pass, including legacy workspace compatibility, event lifecycle, validation, Central Time overnight and DST handling, year navigation, source projection without duplicate entry or mutation. Local build uses placeholder Clerk credentials; authenticated calendar pilot pending. Production remains unchanged.


## Owner verification update — December 30, 2026

Jared completed the three requested pilot checks: existing records, a new market event persisted after refresh and calendar view navigation, and event edit/date changes. All worked properly. This confirms the reported user workflows, not every optional filter or mobile layout. Production merge remains pending.
