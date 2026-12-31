# Life Planner — Today Dashboard Update

## What's changed

- The Today page now includes directly manageable sections for Tasks, Habits, Schedule, Fitness, Finance, Learning, Journal and Goals.
- Tasks have a visible remove control; habits have edit and remove controls.
- Fitness shows today's steps, monthly workout totals and today's planned split. From Today you can log a workout or add a workout to the current weekday's split.
- Finance shows monthly income, expenses and remaining budget, with quick Expense, Income and Budget actions.
- Learning items can be completed, edited or removed from Today, and new learning items can be added there.
- The Day Notes area has been replaced with a Journal entry editor. It saves directly to Journal for the current date.
- Existing daily-plan notes are copied into Journal once during startup. Original daily-plan data is left intact.
- Service-worker cache version is incremented so deployed clients can fetch the updated files.

## Deploy to GitHub Pages

1. Export a backup from your current Life Planner before replacing files.
2. Download and extract the ZIP archive.
3. Open the `LifePlanner-main` folder.
4. Upload its contents to the root of `YashPGosavi/LifePlanner`, replacing files with matching names.
5. Commit the changes to the branch used by GitHub Pages.
6. After deployment, refresh the site. If an older version remains cached, close and reopen the installed PWA or refresh again after the service worker updates.

## Data compatibility

The update keeps the existing local-storage keys and legacy daily planner records. Daily notes are migrated into `lp_v2_data.journal` with a `source: "daily-note"` marker so the Today editor can update the same journal entry. Existing notes are not deleted from the original daily-plan records. Tasks, habits, workouts, finance entries, learning items, goals and schedules continue to use their existing stores.
