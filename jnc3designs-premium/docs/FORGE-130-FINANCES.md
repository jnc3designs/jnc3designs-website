# Forge #130 — Finances & Profitability

Development branch: `forge-125-command-center` · December 30, 2026.

## Operational scope

- Private finance screen and overview snapshot use the existing Clerk-scoped saved business workspace, with the same revision compare-and-set and backward-compatible new arrays.
- Month (Central Time; USD) shows recorded order payments by payment date and retail sales by sale date, expenses by paid date and receipts minus paid expenses. Outstanding order balances are across all dates. This is not a bank balance, tax report, or net profit.
- Manual expense ledger: inventory purchases, direct job costs (linked to an order), overhead. Do not record material consumption again as a cash outflow; log actual purchased inventory as expense once. Existing stock and historical payments are not fabricated or imported as expenses.
- Paid retail sale records price before sales tax, quantity, lot, date, method and reference; atomic stock deduction and purchase-cost snapshot. Public catalog is unaffected. Do not duplicate an order payment. Void data entry errors with reason and atomic roll restoration; no real refund, payment processing, sales tax tracking or bank synchronization.
- Monthly known cost of logged production usage (by Central Time record timestamp) and retail goods sold (by sale date) separate from cashflow. Unknown costs flagged, old cost snapshots are immutable.
- Lifetime per-order contract contribution before unallocated costs: total contract price less recorded linked filament cost and direct paid non-filament expenses. Not net profit, no implied full cost capture; unrecorded usage, overhead, labor, taxes etc. may be missing. Quote cost estimate is shown separately.
- Monthly CSV includes recorded payments, expenses and retail sales, with void status, dates, amounts, references and recorded retail costs. It does not export the entire business database or usage ledger; use existing inventory backup for full workspace.
- Production website and Bridge unchanged.

## Owner pilot

1. Open the preview, visit Finances in navigation; existing test order payments should appear for their recorded month. Select correct month if needed.
2. Record a $5 test overhead expense, verify expense total and cash difference decrease $5. Refresh; void with reason and confirm history remains, totals revert.
3. Add a test retail lot with 3 rolls costing $10 each. Record one retail sale at $15 (before tax), verify retail receipts increase $15, known stock cost sold $10 and 2 rolls remain. Refresh; void sale and confirm 3 rolls restored, totals revert, movement history retained. Do not use real payments for a correction test.
4. Record test production usage linked to a test order; verify known material cost, then void usage. Record a linked direct expense and confirm contribution updates; verify inventory purchase is not assigned as a direct cost.
5. Export CSV, verify rows and void markers, month filtering and refresh. Avoid putting real customer records in shared files. Verify on small screens. Test records are not automatically purged.

## Verification

30 automated tests passed including older workspace compatibility, retail stock/void atomicity, cost snapshots, unknown costs, cash versus allocation, invalid expenses and cross-month Central Time. Local Next.js build passed with placeholder Clerk build credentials. Authenticated pilot remains pending. No production merge or Bridge restart.


## Owner verification update — December 30, 2026

Jared confirmed test expense saved and persisted after refresh; creating a retail inventory lot, recording a sale, and voiding the sale all updated correctly. Linked expense/usage calculations, CSV export and mobile verification were not independently confirmed. Preview pilot passed for the reported workflows; production migration remains pending.
