# Life Planner — v18 implementation update

## View architecture (v18)

- Keeps one shared `index.html` shell and the existing vanilla JavaScript/global-handler model; no build step or framework is required.
- On mobile, the primary Today/Growth/Reports/Profile navigation is fixed at the bottom with safe-area spacing; when Today displays a past date, a one-tap Today shortcut returns to the current date.
- Active views are grouped under `views/<view>/<view>.html`, `.js`, and `.css`. `view-loader.js` loads the selected view fragment and route assets over HTTP and keeps the existing rendered markup intact during hydration.
- Classic scripts load in a deterministic order with no bundler: `view-loader.js`, the legacy `script.js`, `legacy/views/daily.js`, `habits.js`, `weekly.js`, `monthly.js`, `annual.js`, `insights.js`, `profile.js`, `legacy/charts.js`, `app-bootstrap.js`, then the six ordered scripts under `modules/`. They share the browser global lexical environment for legacy views, inline event handlers, onboarding, modals, and established local-storage keys. The first legacy render now occurs in `app-bootstrap.js`, after its legacy dependencies have loaded. View scripts remain lazy mount-time enhancements.
- Legacy renderer extraction: `script.js` now contains shared state, rendering entry points, modal and actions; the seven legacy renderers live in `legacy/views/{daily,habits,weekly,monthly,annual,insights,profile}.js`. Expense categorization/chart/insight helpers remain in `legacy/charts.js`; onboarding, viewport setup, first render, resize handling and service-worker registration remain in `app-bootstrap.js`.
- Legacy per-view CSS lives in `styles/legacy-views/{daily,habits,weekly,monthly,annual,insights,profile}.css`; `styles.css` imports these after shared component styles. View-specific newer module CSS (Overview, Habits, Calendar, Fitness, Journal, Finance and Insights) is stored with its lazy-loaded view in `views/<view>/<view>.css`. Shared theme, shell, components, and module compatibility/refinement rules stay in `styles.css`, including the visible native workout checklist checkbox rule.
- Core module order: `data-and-shared.js`, `routines.js`, `base-views.js`, `forms-and-actions.js`, `data-upgrades-and-analytics.js`, then `dashboard-and-router.js`. The former `modules.js` is deprecated and contains no runtime code.
- Responsibilities: shared data and formatting; recurring schedule and workout checklist; standard view renderers; forms and CRUD actions; unified-data persistence and advanced analytics; grouped routing and dashboard enhancements.
- `service-worker.js` precaches the ordered classic scripts, loader, all view assets and all seven extracted legacy stylesheets in cache `life-planner-v25`, so installed/offline use can resolve the same files after the first successful install.

## Included features

### Architecture and persistence

- Keeps the existing vanilla-JavaScript application and all established storage keys (`lp_dayPlans`, `lp_habits`, `lp_v2_data`, `lp_fitness_split`, `lp_fitness_split_done`, `lp_schedule_templates`, and `lp_schedule_done`).
- Publishes a unified `lifePlannerData_v1` snapshot containing schedule/day plans, habits, fitness split and completions, workouts, finance transactions, goals, journal, learning and profile data. Existing keys remain the compatibility source and are not deleted during migration.
- Starts with empty planner collections and does not generate synthetic starter records.

### Responsive shell and Today

- Four top-level destinations—Today, Growth, Reports and Profile—with secondary views grouped under each destination.
- The grouped navigation remains available across desktop and mobile layouts.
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
- Monthly budgets can be set for a specific month, with additional quarterly and annual budgets. Finance shows budget-versus-expense charts for each period type; only expense transactions count, and income is excluded.
- Budget use reads only the matching monthly, quarterly or annual budget for the range's end period, then scales it to the selected rolling window length. Monthly budgets do not become quarterly or annual budgets.
- Budget editing lives in Reports → Finance. The Today finance card shows month totals and the applicable monthly budget, plus transactions for the selected day.
- Income-versus-expense area chart, category donut and amount/percentage breakdown, essential/non-essential/unclassified split, and transaction ledger are synchronized to the same filtered transaction data.
- Existing transactions are not automatically classified; unclassified amounts remain visible until edited.

### Insights

- Weekly, Monthly, Quarterly and Annual controls use rolling 7-, 30-, 90- and 365-day windows.
- Task completion, habit consistency, workout checklist adherence, savings rate and net savings are calculated from stored records and compared with the immediately preceding equal-length period.
- Budget use shows spending against the applicable period-specific expense limit, the remaining or over-budget amount, and previous-period usage.
- Current-versus-previous grouped percentage bars and goals/personal-development progress are included, with journal and dated learning-completion counts.
- Generic recommendation cards are not used.

## Deploy to GitHub Pages

1. Export a JSON backup from your current Life Planner before replacing the deployed files.
2. Extract this ZIP and open `LifePlanner-main`.
3. Upload the contents of that folder to the root of the GitHub Pages repository, replacing matching files.
4. Commit and push the changes to the branch used by GitHub Pages.
5. The service-worker cache is `life-planner-v25`. Reopen the site or installed PWA after the service worker update has activated.

## Validation status

- All 23 JavaScript files passed `node --check`; the ordered classic-script concatenation parsed successfully, and the top-level function declaration scan found no duplicate names.
- The service-worker precache paths for `styles/shared.css`, the extracted legacy view stylesheets, `legacy/charts.js` and `app-bootstrap.js` exist, and `git diff --check` passed.
- Legacy view CSS is extracted into seven ordered stylesheets; the app remains vanilla JavaScript with classic scripts and the existing lazy-loaded `views/` architecture.
