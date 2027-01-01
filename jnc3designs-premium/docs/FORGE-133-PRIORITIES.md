# Forge #133 — Smart alerts and daily priorities

Development branch: `forge-125-command-center` · December 30, 2026.

## Scope

- Daily Priorities page and top-of-overview summary rank rule-based conditions from existing account-scoped data. Each includes a reason, category, severity and a link to the module that owns the record. Search and category, severity, review filters; no demo records or duplication of source data.
- Urgent: open rush or due/overdue order, active job past planned finish or planned finish after order deadline, due/overdue maintenance, fresh printer attention report.
- Attention: open order due within 3 days or ready for pickup, outstanding balance on completed/ready order, unassigned near-deadline/rush queued or printing order, active scheduled job past planned start, empty production spool/retail lot, maintenance due soon, today's/ongoing/rush or past planned manual events, stale/unavailable printer snapshots or fresh paused/unknown state.
- Plan ahead: other recorded outstanding balances and unassigned queued/printing orders, low stock at or below saved threshold, unknown maintenance meter/baseline, planned calendar entries within 3 days, unconverted quotes at least 7 Central calendar days old (archived customers excluded), unmapped/ambiguous printer names. Thresholds are intentionally conservative owner-review prompts, not proof of stock demand, payment lateness, printer availability or completion.
- Printer alerts use existing exact mappings and dual timestamp freshness. Unavailable/empty/stale telemetry never claims a live printer fault. No restart or control, owner gate remains unchanged. Overview shares the same fleet hook/snapshot with FleetPanel: one initial GET, manual default, existing opt-in visible-tab watch mode only. Daily priorities route has its own single manual-default snapshot hook and local clock. No extra background polling or additional data store.
- Mark saved-record alert reviewed for the current Central Time day and exact condition signature. Server recomputes condition before saving; changed/stale review rejected. Review is reversible, does not close an order, change payment, change stock, record service, cancel event or dismiss alert permanently. Reviewed remains visible by default; relevant change or next local day requires review again. Transient printer conditions are not persisted or reviewable. Only today's review records are retained on the next review write (not an all-time audit log).
- Private workspace normalizes older data, same revision CAS and write limits. No emails, texts, push notifications, AI forecasts, payment or printer commands. No production merge.

## Owner pilot

1. Open preview Daily priorities. Check existing test orders, balances, scheduled jobs, filament, calendar and maintenance records; check severity, source links and category/search filters. Do not expect every condition if sources are already resolved. Printer status may be stale since Bridge is stopped, not a live fault.
2. Pick an existing saved alert, click Mark reviewed today, refresh, verify Reviewed today remains and Undo review works. Source record must be unchanged. No printer alert is marked reviewed.
3. Create an explicitly labeled test rush order with a due date today and a purchase total (or use an existing test order). Expect an urgent order alert and an outstanding-balance alert. Record a test payment in Orders; balance alert disappears. If appropriate close/cancel only test order after resolving payments and active jobs. Do not alter real orders.
4. Test a new low-stock retail lot (threshold 2, 1 roll), then adjust to 3; corresponding alert disappears. Test maintenance by reviewing a due task and recording/correcting a test service if desired. Verify overview summary follows the same source data.
5. Test refresh persistence, navigation on mobile. Check manual printer snapshot status and avoid restarting Bridge just to generate alerts. Review alerts never constitute confirmations of real-world conditions.

## Verification

47 automated tests pass (including prior modules, alert source rules, review scope/change validation, source resolution, stale/unknown telemetry and fresh mapping). Authenticated owner pilot remains pending. Production unchanged.

## Owner verification — December 30, 2026

Owner reported all tests worked. Screenshot showed two urgent past-planned-finish job conditions, two plan-ahead conditions (low stock and outstanding balance), and one reviewed-today condition. Production unchanged.
