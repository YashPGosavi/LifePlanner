# Life Planner v2 — Deployment Notes

## What's included
- Dashboard overview and quick navigation
- Goals with targets, deadlines, progress updates and completion status
- Fitness workout log (activity, date, duration, distance and notes)
- Learning list with due dates and completion tracking
- Journal entries with date, mood, tags and reflections
- Finance transactions, monthly budget and spending overview
- Calendar for new events plus existing daily-planner schedule items
- Analytics across goals, learning, fitness, journal and finance
- Updated local backup/export and import to include v2 module data

## Safe update checklist
1. Open the existing Life Planner and use its Export/Backup option before updating.
2. Keep the backup JSON somewhere safe.
3. Upload the files from this ZIP to the same GitHub Pages source folder, replacing files with the same names.
4. Make sure `modules.js` is uploaded alongside `index.html`, `script.js`, `styles.css` and `service-worker.js`.
5. Wait for GitHub Pages to publish, then reload the app. If the old version remains cached, close and reopen the installed web app once.

## Data preservation
The existing storage keys (`lp_dayPlans`, `lp_habits`, `lp_profile`, `lp_density` and `lp_theme`) are unchanged. New module data is stored separately in `lp_v2_data`. Existing daily planner transactions and schedule entries are shown in Finance and Calendar; they are not copied or deleted.

All data remains in this browser's local storage. It does not automatically sync between devices. Export a backup before clearing browser data, switching browsers or changing devices.
