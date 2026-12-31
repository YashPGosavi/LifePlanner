# Life Planner — Unified daily command centre (refinement)

## What changed
- Combined Home and Plan into one **Today** destination.
- Reduced primary navigation to **Today, Growth and More**.
- Today overview now brings together tasks, habits, existing schedule items, recurring routines, calendar events, goals, learning, monthly fitness/finance snapshots and free-form Day Notes.
- Schedule on Today reads both existing daily-plan schedule entries and recurring schedule templates.
- Removed Mood input from the daily planner and Journal form. Existing historical mood values are left untouched in local storage.
- Removed duplicate exercise-note input from the daily planner.
- Moved step entry and goal tracking to Fitness.
- Added a weekly Fitness Split scheduler: assign a workout to any weekday, add preferred time and notes, edit or remove it, and use “Log session” to record a completed workout.
- Fitness split is saved locally in `lp_fitness_split` and included in JSON backups/imports.

## Safe update
1. Export a backup from the current app before replacing files.
2. Extract this ZIP.
3. Upload the contents of `LifePlanner-main` to the repository root, replacing matching files. Ensure `modules.js` is included.
4. Commit and wait for GitHub Pages. The service-worker cache version has been bumped to refresh assets.

## Data preservation
Existing daily plan, habits, profile, theme, density and v2 module data are not reset. Historical mood, steps and exercise-note values remain in stored records; only the redundant UI inputs were removed. New weekly fitness split data is stored separately.


## Today-first dashboard update
- App startup always opens the Today dashboard, even if the user last viewed Growth or More.
- Removed the extra Today sub-navigation from the first screen. Habits, Schedule and Calendar open from direct dashboard actions and return through a clear Back to Today control.
- Replaced the scattered dashboard grid with a daily command centre: progress, quick actions, a time-sorted agenda combining recurring routines and calendar events, task and habit checklists, day notes, and compact Growth/Finance shortcuts.
- Added responsive mobile layout and reduced the primary navigation grid to three equal destinations: Today, Growth and More.
- Preserved all existing local-storage keys and records. No data reset or migration is required.
- Service-worker cache version bumped to `life-planner-v6` so the revised assets are refreshed after deployment.

## Checks
- `node --check script.js` — passed.
- `node --check modules.js` — passed.
- `node --check service-worker.js` — passed.
- Static regression checks for startup route, primary navigation, agenda composition, and quick-add actions — passed.
- Headless visual browser run was attempted but the local Chromium process timed out in this environment; visual browser verification remains outstanding.
