# Forge #127 — Smart Filament Inventory

## Scope
The private operational preview tracks each production spool in net grams and each retail lot in full rolls, keeping JNC3Designs and JNC3 Supply counts separate. Existing Forge 126 workspace records are preserved; new empty inventory/movement arrays are added on read, without changing the Redis key or revision until a mutation. The same owner/account isolation, validation and compare-and-set writes apply. There is no public catalog, payment, printer or Square synchronization.

- Add production spools and retail lots with brand, material, color, optional location/label, full net roll weight, purchase cost (optional), verified amount and custom low threshold.
- Import one or many catalog products after explicitly reviewing selected actual roll counts and weights; catalog stock and assumed 1kg roll weight are editable starting points, not verified data. Import is private and duplicate catalog IDs are rejected. Use the original supplier purchase cost, not the public retail price.
- Transfer one full retail roll into production; both balances, inherited purchase cost and movement history update atomically. No double counting.
- Record actual net filament consumed, optionally against an existing order. The job/plate reference is required. Void a mistaken usage entry once to restore grams, subject to full spool capacity. Physical count adjustments are logged separately. No deductions are triggered automatically by order stages, quotes, or printer status; log actual consumption once per completed print or waste event.
- Cost-aware quotes use a selected nonempty production spool with known cost. The server calculates the per-kg rate from the saved roll cost and weight, snapshots it in the quote and never reserves or deducts inventory. Manual pricing is still possible.
- Inventory summary shows remaining production kg, retail rolls, low-stock items, known remaining-stock purchase cost and unknown-cost items. This is estimated material valuation, not accounting cost-of-goods or tax reporting. Movement history shows latest 100; export includes all stored history.

## Pilot checklist
1. Sign in to the same preview/account used for Forge 126; confirm previous customers, orders and quotes are intact.
2. Inventory > Production: add a synthetic 1,000 g roll, 850 g remaining, $20 cost, 200 g threshold.
3. Create a quote selecting that spool; confirm $20/kg is automatically used. Save quote; verify stock remains 850 g.
4. Inventory > Manage > Record consumption: select a test order and deduct 700 g with a unique plate reference. Confirm 150 g in stock, low stock alert and order-linked consumption. Attempt to deduct over remaining; must reject. Void usage and verify balance restored once.
5. Retail: add two test rolls, transfer one to production; check one retail roll remains and a new full production spool appears. Check purchase cost and history; total known stock value should not change from transfer.
6. Import one catalog product after reviewing physical counts; verify duplicate import is prevented and public storefront unchanged. Verify records survive refresh, export backup and avoid entering sensitive production data until access/security checks complete.
7. Check dashboard metrics, low-stock list, and previously saved orders. Do not merge automatically.

## Limits and verification
1,500 inventory records, 5,000 stock movements and 2 MB total serialized workspace cap; archive/rotation and broader database migration are future improvements. Manual measurement and event entry; no automatic printer telemetry consumption. Physical stock adjustments can reconcile stock, not retroactively rewrite historic usage; void an erroneous usage to correct the usage total. No auto tax computation or production migration. Automated tests and local build use placeholder Clerk configuration; actual preview acceptance remains with the owner.

## Owner preview verification — December 29, 2026

Jared provided screenshots confirming the test 850 g ZYLtech PLA Ceramic White spool, $20/kg rate, $17 remaining known cost, opening balance and no initial low-stock alert. He subsequently confirmed recording 700 g consumption and the expected updates. Retail transfer, catalog import, inventory pricing in a quote and additional access checks remain pending.
