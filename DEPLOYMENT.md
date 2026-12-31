# Life Planner — Habit, Fitness Checklist & Insights Update (v7)

## What changed

- Habits now use a dedicated dashboard styled consistently with Schedule: today's due list, completion progress, streaks, add/edit/delete controls, and a separate habit library.
- Schedule continues to open its own daily dashboard with today's completion summary and repeating schedule templates. Both Habit and Schedule sections open directly to their dashboard views.
- Fitness split sessions now support an exercise checklist (one exercise per line). Each exercise can be checked off for the current date, and progress is stored separately for each date and workout session. Sessions without an exercise list can be marked complete as a whole.
- Fitness checklist definitions are saved with the weekly split. Daily completion states are stored in `lp_fitness_split_done` and included in JSON backups/imports.
- Insights now has Weekly, Monthly, Quarterly and Annual views. Each view calculates period-specific income, expenses, net cash flow, workout sessions/minutes, habit completion, task completion, steps and journal entries.
- Expense trend changes its grouping to daily, weekly or monthly depending on the selected period. Expense breakdown groups the selected period by transaction category. A period table shows totals and transaction counts.
- Removed generic recommendation cards from Insights; the page focuses on measured activity and financial data.
- Empty states are more compact throughout the app so unused Today sections take substantially less vertical space.
- Service worker cache updated to `life-planner-v7`.

## Deploy to GitHub Pages

1. Export a backup from your current Life Planner before replacing files.
2. Download and extract this ZIP archive.
3. Open the `LifePlanner-main` folder.
4. Upload its contents to the root of `YashPGosavi/LifePlanner`, replacing matching files.
5. Commit the changes to the branch used by GitHub Pages.
6. After deployment, refresh the site. If an older version remains cached, close and reopen the installed PWA or refresh again after the service worker updates.

## Data compatibility

- Existing local-storage keys, habits, daily plans, finance entries, workout records, and repeating schedules remain intact.
- New fitness checklist definitions are stored in `lp_fitness_split` (existing key, extended with an optional `checklist` array).
- Daily exercise completion states are stored in the new `lp_fitness_split_done` key.
- The new fitness completion key is included in export/import and cleared only when the user explicitly clears all planner data.
- No existing transaction or workout history is rewritten.

## Additional v8 improvements

- Finance now includes a rolling six-month expense trend and category breakdown for the current month.
- New and edited expenses can be classified as essential, non-essential or unclassified. Older transactions are deliberately left unclassified rather than guessed; edit them to add a classification.
- Weekly, monthly, quarterly and annual Insights now compare expense, income and workout counts with the immediately preceding equal-length period.
- Fitness displays a separate persistent history of completed checklist exercises alongside manually logged workouts. When a checklist is reordered or edited, completion history is remapped by matching exercise names where possible.
- Service-worker cache is now `life-planner-v8` so deployed clients fetch the updated app assets.

## Validation performed

- JavaScript syntax validation passed for `script.js` and `modules.js` using Node.js `--check`.
- Reviewed the app's local-storage and backup/import paths; the existing keys and records remain in place, and the new transaction classification is an optional field.
- A headless Chromium smoke-test attempt could not complete in the build environment, so interactive browser testing is not claimed here.
