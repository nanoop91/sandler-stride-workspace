# Simplify the monthly cookbook view

## What changes
- Remove the week columns (W1, W2, …) from Month view.
- Each behavior shows one row: name, month total vs monthly goal (e.g. "42 / 210"), and a wide progress bar that turns light blue once the goal is hit.
- Score and 6-month trend chart stay as they are. Month view stays read-only; logging happens in Week view.

## Technical details
- In `Cookbook.tsx`, drop `weeksOfMonth` and the per-week cells; render rows of name + `t/tg` + full-width bar using existing `monthTotals` / `monthTarget`.
