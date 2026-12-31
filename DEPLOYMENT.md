# Life Planner — v9 implementation update

## Included in v9

### Architecture and persistence
- Keeps the existing vanilla-JavaScript application and all established storage keys (`lp_dayPlans`, `lp_habits`, `lp_v2_data`, `lp_fitness_split`, `lp_fitness_split_done`, `lp_schedule_templates`, and `lp_schedule_done`).
- Publishes a unified `lifePlannerData_v1` snapshot containing schedule/day plans, habits, fitness split and completions, workouts, finance transactions, goals, journal, learning and profile data. Existing keys remain the compatibility source and are not deleted during migration.
- Generates a one-time 60-day synthetic starter dataset only when the planner is otherwise empty. Seed records are marked as samples and are not re-added on refresh. Clearing all planner data also clears the seed marker so the starter dataset can be generated again.

### Responsive shell and Today
- Six direct navigation destinations: Today, Schedule, Habits, Fitness, Finance and Insights.
- Desktop navigation remains a persistent left sidebar. On mobile the six destinations use a compact fixed bottom navigation strip.
- Today retains a two-column dashboard, moves the habit card to the right column alongside fitness, and adds task, habit and workout completion badges to the day header.
- Existing compact empty-state styling is retained.

### Schedule and Habits
- Both dashboards retain a matching page-head and four-card KPI structure, with search and status/frequency filters.
- Habits include an interactive Monday–Sunday check-in matrix. Check-ins use the existing daily plan storage and the existing streak calculation.
- Schedule and Habits open directly from their navigation destinations.

### Fitness
- Date navigation selects the relevant weekday split and shows exercise-level completion, percentage and Planned / Partially completed / Completed / Missed status.
- A seven-day adherence chart is calculated from checklist completion records.
- Exercise completion records use stable exercise identifiers. When a split is edited, matching exercises retain their completion history; removed exercises' history is archived instead of being discarded or assigned to a different exercise.
- Workout logs remain in the existing `lp_v2_data` collection and appear in the Fitness view and Insights.

### Finance
- Independent Daily, Weekly, Monthly, Quarterly and Annual controls use rolling 1-, 7-, 30-, 90- and 365-day windows.
- Income, expenses, net savings and savings rate are calculated from the transaction ledger. Expense totals include a comparison with the previous equivalent window.
- Income-versus-expense area chart, category donut and amount/percentage breakdown, essential/non-essential/unclassified split, and transaction ledger are synchronized to the same filtered transaction data.
- Existing transactions are not automatically classified; unclassified amounts remain visible until edited.

### Insights
- Weekly, Monthly, Quarterly and Annual controls use rolling 7-, 30-, 90- and 365-day windows.
- Task completion, habit consistency, workout checklist adherence, savings rate and net savings are calculated from stored records and compared with the immediately preceding equal-length period.
- Current-versus-previous grouped percentage bars and goals/personal-development progress are included, with journal and dated learning-completion counts.
- Generic recommendation cards are not used.

## Deploy to GitHub Pages

1. Export a JSON backup from your current Life Planner before replacing the deployed files.
2. Extract this ZIP and open `LifePlanner-main`.
3. Upload the contents of that folder to the root of the GitHub Pages repository, replacing matching files.
4. Commit and push the changes to the branch used by GitHub Pages.
5. The service-worker cache is `life-planner-v9`. Reopen the site or installed PWA after the service worker update has activated.

## Validation performed

- `node --check` passed for `script.js`, `modules.js` and `service-worker.js`.
- Confirmed that the required legacy storage-key names remain in the code and that the unified snapshot includes the requested data domains.
- Confirmed that the one-time seed loop creates 60 dated daily plans and guards against duplicate generation.
- Confirmed that Finance and Insights period windows are 1/7/30/90/365 days and that the workout checklist uses stable exercise IDs for edits.
- A full interactive browser test could not be completed in this build environment; no claim of end-to-end browser testing is made.
