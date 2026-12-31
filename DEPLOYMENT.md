# Life Planner — Unified dashboard update

## What's changed
- Simplified primary navigation to **Home, Plan, Growth and More**.
- Home is a single overview of today's tasks, habits, recurring schedule, goals, learning, fitness, finance and upcoming events.
- Plan groups Today, Habits, Schedule and Calendar.
- Growth groups Goals, Fitness, Learning and Analytics.
- More groups Journal, Finance, Insights and Profile.
- Schedule now supports one-time, daily, weekdays, weekends and weekly routines, completion tracking, streaks, editing and deletion.
- Existing schedule items, habits, daily plans, transactions and all other local records remain in their existing storage locations.
- Schedule templates and their daily completion history are stored separately in `lp_schedule_templates` and `lp_schedule_done`.
- Export/import includes the recurring schedule templates and completion history.

## Safe update checklist
1. Open the current Life Planner and export a backup first.
2. Download and extract this ZIP.
3. Upload the extracted files to the same GitHub Pages source folder, replacing files with the same names.
4. Confirm `modules.js` is uploaded with the other project files.
5. Wait for GitHub Pages to publish. Close and reopen the installed app if an old cached version remains.

## Data preservation
The existing storage keys (`lp_dayPlans`, `lp_habits`, `lp_profile`, `lp_density` and `lp_theme`) are unchanged. Existing v2 data remains in `lp_v2_data`. New schedule templates and completion records use separate keys and do not overwrite existing daily schedule entries. All data remains local to this browser/device; export backups before changing devices or clearing browser data.
