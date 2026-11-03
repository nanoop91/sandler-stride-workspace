# Workspace cookbook mirrors dashboard + monthly view

## 1. Workspace cookbook = your dashboard metrics
- Remove account templates (SMB / Enterprise / Nurture), the template dropdown, "Save as template", and the Account / My week toggle.
- The workspace card lists exactly the metrics set on the dashboard cookbook (Dials, Conversations, etc. — whatever you add/rename/remove there).
- Each metric shows a +/− button and "X logged for this account this week". Tapping + (e.g. 2 dials) adds to that account's tally AND to today's cell on the dashboard cookbook; − undoes it.
- Small line under the card: your overall weekly score, so you see the impact.

## 2. Monthly view on the dashboard cookbook
- Week / Month toggle in the cookbook header.
- Month view: arrows to switch months, each metric shows month total vs monthly target (weekly target × weeks in the month), plus a monthly completion score using the same weights. Trend chart shows the weeks of that month.
- Daily logging stays in Week view; Month view is read-only.

## 3. Monthly view on the Team tab
- Week / Month toggle at top of the Team page.
- Leaderboard chart and comparison table switch to month totals and monthly scores; "vs last week" becomes "vs last month".
- Sample reps get generated sample monthly numbers (still placeholder team data).

## Technical details
- `account-cookbook.ts`: drop templates; store counts per client per week `{clientId: {weekKey: {metricId: n}}}`; metrics read from `load()` of the global cookbook; `log()` keeps calling `creditGlobal`.
- `cookbook.ts`: add `monthWeeks(month)`, `monthTotals(state, month)`, `monthScore(metrics, totals, weeks)`; tests for monthly target scaling and score.
- `team.ts`: add `month` totals + `lastMonthScore` per rep; `repMonthScore()`.
- Update `AccountCookbook.tsx`, `Cookbook.tsx`, `team.tsx`, and the store test that used `accountScore` templates.
