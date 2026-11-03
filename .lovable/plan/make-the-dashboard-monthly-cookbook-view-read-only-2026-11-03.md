# Make the dashboard monthly cookbook view read-only

## What changes
- Month view no longer shows a box for every day of the month (that's what made it cramped).
- Instead, it shows a simple summary for each behavior:
  - Month total vs monthly goal (e.g. "142 / 210"), with a progress bar
  - Totals for each week of the month, side by side, so you can still see your pace
- The completion score and trend chart (last 6 months) stay the same.
- You can't edit in Month view. To log or fix numbers, switch to Week view, which works as it does now.
- The Team tab month view stays as it is (it was already read-only).

## Technical details
- In `Cookbook.tsx`, swap the per-day editable month table for a read-only table: rows = metrics, columns = weeks of the month (week totals computed from `monthDays` grouped by week key) + month total/target with a bar.
- No data or scoring changes; the existing month tests still apply.
