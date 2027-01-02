/* Schedule and workout-checklist persistence/actions. Load after data-and-shared.js. */
"use strict";

// Keep recurring schedule data separate from legacy daily-plan schedule entries.
const LP_SCHEDULE_KEY = "lp_schedule_templates",
  LP_SCHEDULE_DONE_KEY = "lp_schedule_done";
const lpReadJSON = (key, fallback) => {
  try {
    return JSON.parse(localStorage.getItem(key) || "null") || fallback;
  } catch {
    return fallback;
  }
};
let lpSchedules = lpReadJSON(LP_SCHEDULE_KEY, []),
  lpScheduleDone = lpReadJSON(LP_SCHEDULE_DONE_KEY, {});
if (!Array.isArray(lpSchedules)) lpSchedules = [];

const LP_FITNESS_SPLIT_KEY = "lp_fitness_split",
  LP_FITNESS_DONE_KEY = "lp_fitness_split_done";
let lpFitnessSplit = lpReadJSON(LP_FITNESS_SPLIT_KEY, []);
if (!Array.isArray(lpFitnessSplit)) lpFitnessSplit = [];
let lpFitnessDone = lpReadJSON(LP_FITNESS_DONE_KEY, {});
if (
  !lpFitnessDone ||
  typeof lpFitnessDone != "object" ||
  Array.isArray(lpFitnessDone)
)
  lpFitnessDone = {};

const lpSaveFitnessSplit = () =>
  localStorage.setItem(LP_FITNESS_SPLIT_KEY, JSON.stringify(lpFitnessSplit));
const lpSaveFitnessDone = () =>
  localStorage.setItem(LP_FITNESS_DONE_KEY, JSON.stringify(lpFitnessDone));
const lpFitnessDoneKey = (id, date, index) => {
  const split = lpFitnessSplit.find((x) => x.id === id),
    exercise = index >= 0 ? split?.checklistIds?.[index] : null;
  return `${String(date).slice(0, 10)}:${id}:${exercise || index}`;
};
const lpIsFitnessDone = (id, date, index) => {
  const key = lpFitnessDoneKey(id, date, index),
    legacy = `${String(date).slice(0, 10)}:${id}:${index}`;
  return !!(lpFitnessDone[key] || lpFitnessDone[legacy]);
};

window.lpToggleFitnessChecklist = (id, date, index, checked) => {
  const day = String(date).slice(0, 10),
    key = lpFitnessDoneKey(id, day, index),
    legacy = `${day}:${id}:${index}`;
  const next =
    typeof checked === "boolean" ? checked : !lpIsFitnessDone(id, day, index);
  if (next) {
    lpFitnessDone[key] = true;
    lpFitnessDone[legacy] = true;
  } else {
    delete lpFitnessDone[key];
    delete lpFitnessDone[legacy];
  }
  lpSaveFitnessDone();
  lpPersistUnified();
  renderContent();
};

function lpFitnessChecklistBlock(item, date) {
  const checks = Array.isArray(item.checklist)
    ? item.checklist.filter(Boolean)
    : [];
  if (!checks.length) {
    const done = lpIsFitnessDone(item.id, date, -1);
    return `<div class="lp-fitness-session-check"><button type="button" class="lp-check ${done ? "checked" : ""}" aria-label="${done ? "Mark session not done" : "Mark session complete"}" onclick="lpToggleFitnessChecklist('${item.id}','${date}',-1)">${done ? "✓" : ""}</button><span class="${done ? "lp-line-done" : ""}">${done ? "Session completed" : "Mark session complete"}</span></div>`;
  }
  const count = checks.filter((_, i) =>
    lpIsFitnessDone(item.id, date, i),
  ).length;
  return `<div class="lp-fitness-checklist"><div class="lp-fitness-check-head"><small>Workout checklist</small><b>${count}/${checks.length}</b></div>${checks
    .map((label, i) => {
      const done = lpIsFitnessDone(item.id, date, i);
      return `<div class="lp-fitness-check-row"><button type="button" class="lp-check ${done ? "checked" : ""}" aria-label="${done ? "Mark exercise not done" : "Mark exercise done"}: ${lpEsc(label)}" onclick="lpToggleFitnessChecklist('${item.id}','${date}',${i})">${done ? "✓" : ""}</button><span class="${done ? "lp-line-done" : ""}">${lpEsc(label)}</span></div>`;
    })
    .join("")}</div>`;
}

const lpSaveSchedules = () => {
  localStorage.setItem(LP_SCHEDULE_KEY, JSON.stringify(lpSchedules));
  localStorage.setItem(LP_SCHEDULE_DONE_KEY, JSON.stringify(lpScheduleDone));
};
const lpScheduleOccurs = (item, date) => {
  const key = String(date).slice(0, 10),
    start = String(item.startDate || lpToday()).slice(0, 10);
  if (key < start) return false;
  const d = new Date(key + "T12:00:00"),
    s = new Date(start + "T12:00:00");
  if (item.repeat === "Daily") return true;
  if (item.repeat === "Weekdays") return d.getDay() >= 1 && d.getDay() <= 5;
  if (item.repeat === "Weekends") return d.getDay() === 0 || d.getDay() === 6;
  if (item.repeat === "Weekly") return d.getDay() === s.getDay();
  return key === start;
};
const lpScheduleKey = (id, date) => `${String(date).slice(0, 10)}:${id}`;
const lpScheduleIsDone = (id, date) =>
  !!lpScheduleDone[lpScheduleKey(id, date)];

function lpScheduleFor(date) {
  const key = String(date).slice(0, 10);
  const plan = (() => {
    try {
      return getDayPlan(new Date(key + "T12:00:00"));
    } catch {
      return { scheduleItems: [] };
    }
  })();
  const legacy = (plan.scheduleItems || []).map((x, i) => ({
    ...x,
    id: `legacy_${key}_${i}`,
    legacy: true,
    legacyId: x.id || null,
    done: !!x.isDone,
  }));
  const recurring = lpSchedules
    .filter((x) => lpScheduleOccurs(x, key))
    .map((x) => ({ ...x, done: lpScheduleIsDone(x.id, key) }));
  return [...legacy, ...recurring].sort((a, b) =>
    String(a.time || "").localeCompare(String(b.time || "")),
  );
}

window.lpSetScheduleDone = (id, date, done) => {
  if (String(id).startsWith("legacy_")) {
    const index = Number(String(id).split("_").pop()),
      p = getDayPlan(new Date(String(date) + "T12:00:00"));
    if (p.scheduleItems?.[index]) {
      p.scheduleItems[index].isDone = !!done;
      saveDayPlan(p);
    }
    renderContent();
    return;
  }
  const key = lpScheduleKey(id, date);
  if (done) lpScheduleDone[key] = true;
  else delete lpScheduleDone[key];
  lpSaveSchedules();
  renderContent();
};
window.lpDeleteLegacySchedule = (id, date) => {
  if (!confirm("Delete this schedule item?")) return;
  const index = Number(String(id).split("_").pop()),
    p = getDayPlan(new Date(String(date) + "T12:00:00"));
  p.scheduleItems = (p.scheduleItems || []).filter((_, i) => i !== index);
  saveDayPlan(p);
  renderContent();
};
window.lpDeleteSchedule = (id) => {
  if (!confirm("Delete this repeating schedule item?")) return;
  lpSchedules = lpSchedules.filter((x) => x.id !== id);
  Object.keys(lpScheduleDone).forEach((k) => {
    if (k.endsWith(":" + id)) delete lpScheduleDone[k];
  });
  lpSaveSchedules();
  renderContent();
};

window.lpToggleTodayHabit = (id) => toggleHabitDay(id);
window.lpToggleTodayTodo = (id) => {
  const p = getDayPlan(S.selDate);
  p.todos = (p.todos || []).map((x) =>
    x.id === id ? { ...x, isDone: !x.isDone } : x,
  );
  saveDayPlan(p);
  renderContent();
};
window.lpDeleteTodayTodo = (id) => {
  if (!confirm("Remove this task?")) return;
  const p = getDayPlan(S.selDate);
  p.todos = (p.todos || []).filter((x) => x.id !== id);
  saveDayPlan(p);
  renderContent();
};

function lpScheduleStreak(item) {
  let n = 0,
    d = new Date();
  for (let i = 0; i < 30; i++) {
    const key = lpTodayDate(d);
    if (lpScheduleOccurs(item, key)) {
      if (lpScheduleIsDone(item.id, key)) n++;
      else if (i > 0) break;
    }
    d.setDate(d.getDate() - 1);
  }
  return n;
}
function lpTodayDate(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
