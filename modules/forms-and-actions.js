/* Modal integration, form persistence, CRUD actions and backup compatibility hooks. */
"use strict";

function lpOpenForm(type, id, preset) {
  const collection = {
    goal: "goals",
    workout: "workouts",
    learning: "learning",
    journal: "journal",
    transaction: "transactions",
    event: "events",
    schedule: "schedules",
    fitnessSchedule: "fitnessSplit",
  }[type];
  const item =
    id && type === "schedule"
      ? lpSchedules.find((x) => x.id === id)
      : id && type === "fitnessSchedule"
        ? lpFitnessSplit.find((x) => x.id === id)
        : id && collection
          ? lpData[collection]?.find((x) => x.id === id)
          : null;
  S.modal = { type: "lp_" + type, id: id || null, preset: preset || null };
  renderModal();
}
window.lpOpenForm = lpOpenForm;
const oldBuildModal = buildModal;
buildModal = function (m) {
  if (!m.type?.startsWith("lp_")) return oldBuildModal(m);
  const type = m.type.slice(3);
  const collection = {
    goal: "goals",
    workout: "workouts",
    learning: "learning",
    journal: "journal",
    transaction: "transactions",
    event: "events",
    schedule: "schedules",
    fitnessSchedule: "fitnessSplit",
  }[type];
  const item =
    m.id && type === "schedule"
      ? lpSchedules.find((x) => x.id === m.id)
      : m.id && type === "fitnessSchedule"
        ? lpFitnessSplit.find((x) => x.id === m.id)
        : m.id && collection
          ? lpData[collection]?.find((x) => x.id === m.id)
          : {};
  const f = item || {};
  let fields = "";
  if (type === "goal")
    fields =
      lpField(
        "Goal title",
        "title",
        "text",
        f.title,
        "e.g. Complete a certification",
        true,
      ) +
      lpSelect(
        "Category",
        "category",
        [
          "Personal",
          "Career",
          "Fitness",
          "Learning",
          "Finance",
          "Health",
          "Other",
        ],
        f.category || "Personal",
      ) +
      lpField(
        "Target value",
        "target",
        "number",
        f.target ?? 1,
        "e.g. 100",
        true,
        "0.01",
      ) +
      lpField(
        "Current progress",
        "current",
        "number",
        f.current ?? 0,
        "0",
        "",
        "0.01",
      ) +
      lpField("Unit", "unit", "text", f.unit || "", "e.g. km, books, kg") +
      lpField("Target date", "due", "date", f.due || "") +
      lpArea(
        "Description",
        "description",
        f.description || "",
        "Why does this goal matter?",
      );
  if (type === "workout")
    fields =
      lpField(
        "Workout / activity",
        "type",
        "text",
        f.type || m.preset || "",
        "e.g. Strength training, running",
        true,
      ) +
      lpField("Date", "date", "date", f.date || lpToday(), "", true) +
      lpField(
        "Duration (minutes)",
        "duration",
        "number",
        f.duration ?? 30,
        "30",
        true,
        "1",
      ) +
      lpField(
        "Total sets completed",
        "sets",
        "number",
        f.sets ?? 0,
        "Optional",
        false,
        "1",
      ) +
      lpField(
        "Distance (km)",
        "distance",
        "number",
        f.distance ?? 0,
        "Optional",
        false,
        "0.01",
      ) +
      lpArea(
        "Notes",
        "notes",
        f.notes || "",
        "Exercises, sets × reps, pace or how it felt",
      );
  if (type === "learning")
    fields =
      lpField(
        "What do you want to learn?",
        "title",
        "text",
        f.title,
        "e.g. Data structures and algorithms",
        true,
      ) +
      lpField(
        "Subject / category",
        "subject",
        "text",
        f.subject || "",
        "e.g. Programming, language, book",
      ) +
      lpField("Due date", "due", "date", f.due || "") +
      lpArea(
        "Notes",
        "notes",
        f.notes || "",
        "Course link, chapter or next step",
      );
  if (type === "journal")
    fields =
      lpField("Date", "date", "date", f.date || lpToday(), "", true) +
      lpField(
        "Title",
        "title",
        "text",
        f.title || "",
        "A title for this entry",
      ) +
      lpArea(
        "Your day",
        "body",
        f.body || "",
        "Write about your day, what happened, what you learned or what you want to remember.",
        true,
      ) +
      lpField(
        "Tags",
        "tags",
        "text",
        f.tags || "",
        "work, fitness, reflection",
      );
  if (type === "transaction") {
    const categories = [
      "Groceries",
      "Dining",
      "Transport",
      "Housing",
      "Utilities",
      "Healthcare",
      "Shopping",
      "Entertainment",
      "Education",
      "Salary",
      "Freelance",
      "Investment",
      "Gifts",
      "Travel",
      "Other",
    ];
    if (f.category && !categories.includes(f.category))
      categories.push(f.category);
    fields =
      lpField(
        "Description",
        "note",
        "text",
        f.note || "",
        "e.g. Groceries, salary",
        true,
      ) +
      lpSelect(
        "Type",
        "type",
        ["expense", "income"],
        f.type || m.preset || "expense",
      ) +
      lpField(
        "Amount (₹)",
        "amount",
        "number",
        f.amount ?? "",
        "0.00",
        true,
        "0.01",
      ) +
      lpSelect("Category", "category", categories, f.category || "Other") +
      lpSelect(
        "Expense type",
        "necessity",
        ["essential", "non-essential", "unclassified"],
        f.necessity || "unclassified",
      ) +
      lpField("Date", "date", "date", f.date || lpToday(), "", true);
  }
  if (type === "event")
    fields =
      lpField(
        "Event title",
        "title",
        "text",
        f.title || "",
        "e.g. Doctor appointment",
        true,
      ) +
      lpField(
        "Date",
        "date",
        "date",
        f.date || lpSelectedDay || lpToday(),
        "",
        true,
      ) +
      lpField("Time", "time", "time", f.time || "09:00") +
      lpArea(
        "Notes",
        "notes",
        f.notes || "",
        "Location, details or preparation",
      );
  if (type === "schedule")
    fields =
      lpField(
        "Activity name",
        "title",
        "text",
        f.title || "",
        "e.g. Gym, study, walk",
        true,
      ) +
      lpField("Time", "time", "time", f.time || "06:30", "", true) +
      lpField(
        "Start date",
        "startDate",
        "date",
        f.startDate || lpToday(),
        "",
        true,
      ) +
      lpSelect(
        "Repeat",
        "repeat",
        ["Once", "Daily", "Weekdays", "Weekends", "Weekly"],
        f.repeat || "Daily",
      ) +
      lpArea(
        "Notes",
        "notes",
        f.notes || "",
        "Optional details or preparation",
      );
  if (type === "fitnessSchedule")
    fields =
      lpField(
        "Workout / split",
        "title",
        "text",
        f.title || "",
        "e.g. Back & biceps, Push day, Zone 2 run",
        true,
      ) +
      lpSelect(
        "Training day",
        "day",
        [
          "Monday",
          "Tuesday",
          "Wednesday",
          "Thursday",
          "Friday",
          "Saturday",
          "Sunday",
        ],
        f.day || m.preset || "Monday",
      ) +
      lpField("Preferred time", "time", "time", f.time || "06:30") +
      lpField(
        "Planned duration (minutes)",
        "plannedMinutes",
        "number",
        f.plannedMinutes ?? 45,
        "45",
        false,
        "1",
      ) +
      lpField(
        "Planned total sets",
        "plannedSets",
        "number",
        f.plannedSets ?? 0,
        "Optional",
        false,
        "1",
      ) +
      lpArea(
        "Exercise checklist (one exercise per line; include sets × reps)",
        "checklistText",
        (f.checklist || []).join("\n"),
        "Bench press — 3 sets × 10 reps\nIncline dumbbell press — 3 × 12\nCable fly — 3 × 15",
      ) +
      lpArea("Plan / focus", "notes", f.notes || "", "Training notes or focus");
  if (type === "budget")
    fields = lpField(
      "Monthly budget (₹)",
      "monthlyBudget",
      "number",
      lpData.monthlyBudget || "",
      "e.g. 25000",
      true,
      "0.01",
    );
  return `<div class="modal-hd"><div class="modal-title">${m.id ? "Edit" : "Add"} ${type === "goal" ? "goal" : type === "workout" ? "workout" : type === "learning" ? "learning item" : type === "journal" ? "journal entry" : type === "transaction" ? "transaction" : type === "event" ? "event" : type === "fitnessSchedule" ? "weekly workout schedule" : type === "schedule" ? "schedule" : "budget"}</div><button class="lp-icon-action" type="button" onclick="closeModal()">×</button></div><form class="lp-form" onsubmit="lpSaveForm(event,'${type}')">${fields}<div class="lp-form-actions"><button class="btn btn-g" type="button" onclick="closeModal()">Cancel</button><button class="btn btn-a" type="submit">Save</button></div></form>`;
};

window.lpSaveForm = function (event, type) {
  event.preventDefault();
  const form = event.currentTarget,
    values = Object.fromEntries(new FormData(form).entries());
  const id = S.modal?.id;
  if (type === "budget")
    lpData.monthlyBudget = Math.max(0, lpNum(values.monthlyBudget));
  else {
    const collection = {
      goal: "goals",
      workout: "workouts",
      learning: "learning",
      journal: "journal",
      transaction: "transactions",
      event: "events",
      schedule: "schedules",
      fitnessSchedule: "fitnessSplit",
    }[type];
    if (!collection) return;
    const previous =
      type === "schedule"
        ? id
          ? lpSchedules.find((x) => x.id === id)
          : null
        : type === "fitnessSchedule"
          ? id
            ? lpFitnessSplit.find((x) => x.id === id)
            : null
          : id
            ? lpData[collection]?.find((x) => x.id === id)
            : null;
    let record = {
      ...values,
      ...(previous?.source ? { source: previous.source } : {}),
      id: id || lpId(),
      createdAt: previous?.createdAt || new Date().toISOString(),
    };
    if (type === "goal") {
      record.target = Math.max(0, lpNum(values.target));
      record.current = Math.max(0, lpNum(values.current));
      record.status = previous?.status === "done" ? "done" : "active";
      record.updatedAt = lpToday();
      record.completedAt =
        record.status === "done" ? previous?.completedAt || lpToday() : null;
    }
    if (type === "workout") {
      record.duration = Math.max(0, lpNum(values.duration));
      record.sets = Math.max(0, lpNum(values.sets));
      record.distance = Math.max(0, lpNum(values.distance));
    }
    if (type === "transaction") {
      record.amount = Math.max(0, lpNum(values.amount));
      if (record.type !== "expense") delete record.necessity;
    }
    if (type === "learning") record.status = previous?.status || "active";
    if (type === "schedule") {
      record.repeat = values.repeat || "Once";
      record.startDate = values.startDate || lpToday();
      record.time = values.time || "09:00";
      record.title = values.title || "Schedule item";
      const prior = lpSchedules.find((x) => x.id === id);
      lpSchedules = prior
        ? lpSchedules.map((x) => (x.id === id ? record : x))
        : [...lpSchedules, record];
      lpSaveSchedules();
      closeModal();
      renderContent();
      return;
    }
    if (type === "fitnessSchedule") {
      record.plannedMinutes = Math.max(0, lpNum(values.plannedMinutes));
      record.plannedSets = Math.max(0, lpNum(values.plannedSets));
      record.checklist = String(values.checklistText || "")
        .split(/\r?\n/)
        .map((x) => x.trim())
        .filter(Boolean);
      delete record.checklistText;
      const prior = lpFitnessSplit.find((x) => x.id === id),
        oldChecks = prior?.checklist || [],
        oldIds = prior?.checklistIds || oldChecks.map((_, i) => `legacy_${i}`),
        used = new Set();
      record.checklistIds = record.checklist.map((name) => {
        const oldIndex = oldChecks.findIndex(
          (x, i) => x === name && !used.has(i),
        );
        if (oldIndex >= 0) {
          used.add(oldIndex);
          return oldIds[oldIndex] || lpId();
        }
        return lpId();
      });
      if (prior && oldChecks.length) {
        Object.keys(lpFitnessDone).forEach((key) => {
          const m = key.match(/^(\d{4}-\d{2}-\d{2}):([^:]+):(-?\d+)$/);
          if (!m || m[2] !== id || !lpFitnessDone[key] || Number(m[3]) < 0)
            return;
          const oldIndex = Number(m[3]),
            oldName = oldChecks[oldIndex],
            nextIndex = record.checklist.indexOf(oldName),
            archiveId = oldIds[oldIndex] || `legacy_${oldIndex}`;
          if (nextIndex >= 0)
            lpFitnessDone[`${m[1]}:${id}:${record.checklistIds[nextIndex]}`] =
              true;
          else lpFitnessDone[`${m[1]}:${id}:archived_${archiveId}`] = true;
          delete lpFitnessDone[key];
        });
        lpSaveFitnessDone();
      }
      lpFitnessSplit = prior
        ? lpFitnessSplit.map((x) => (x.id === id ? record : x))
        : [...lpFitnessSplit, record];
      lpSaveFitnessSplit();
      closeModal();
      renderContent();
      return;
    }
    if (previous)
      lpData[collection] = lpData[collection].map((x) =>
        x.id === id ? record : x,
      );
    else lpData[collection].push(record);
  }
  lpSave();
  closeModal();
  renderContent();
};

window.lpDelete = function (collection, id) {
  if (!confirm("Delete this item?")) return;
  if (!Array.isArray(lpData[collection])) return;
  lpData[collection] = lpData[collection].filter((x) => x.id !== id);
  lpSave();
  renderContent();
};
window.lpToggleLearning = function (id) {
  lpData.learning = lpData.learning.map((x) =>
    x.id === id
      ? x.status === "done"
        ? { ...x, status: "active", completedAt: null }
        : { ...x, status: "done", completedAt: lpToday() }
      : x,
  );
  lpSave();
  renderContent();
};
window.lpUpdateGoal = function (id) {
  const goal = lpData.goals.find((x) => x.id === id);
  if (!goal) return;
  const value = prompt(
    `Update progress for "${goal.title}" (target: ${goal.target} ${goal.unit || ""})`,
    String(goal.current || 0),
  );
  if (value === null) return;
  const n = Number(value);
  if (!Number.isFinite(n) || n < 0) {
    alert("Enter a valid non-negative number.");
    return;
  }
  lpData.goals = lpData.goals.map((x) => {
    if (x.id !== id) return x;
    const completed = n >= lpNum(x.target);
    return {
      ...x,
      current: n,
      status: completed ? "done" : "active",
      completedAt: completed ? x.completedAt || lpToday() : null,
      updatedAt: lpToday(),
    };
  });
  lpSave();
  renderContent();
};
window.lpSelectDay = function (day) {
  lpSelectedDay = day;
  renderContent();
};
window.lpCalendarMove = function (delta) {
  lpCalendarOffset += delta;
  renderContent();
};
window.lpQuickAdd = function () {
  const choice = prompt(
    "Quick add: task, schedule, habit, goal, workout, learning, journal or transaction",
  );
  if (!choice) return;
  const type = choice.trim().toLowerCase();
  const aliases = {
    goal: "goal",
    workout: "workout",
    fitness: "workout",
    learning: "learning",
    journal: "journal",
    finance: "transaction",
    transaction: "transaction",
    event: "event",
    calendar: "event",
    schedule: "schedule",
    split: "fitnessSchedule",
  };
  if (type === "task") {
    S.tab = "today";
    S._lpSubtab = "Overview";
    render();
    setTimeout(() => openAddText("todos"), 50);
    return;
  }
  if (type === "habit") {
    S.tab = "today";
    S._lpSubtab = "Habits";
    render();
    setTimeout(() => openHabitModal(), 50);
    return;
  }
  if (aliases[type]) lpOpenForm(aliases[type]);
  else
    alert(
      "Choose task, schedule, habit, goal, workout, split, learning, journal or transaction.",
    );
};

// Extend the existing backup format without changing any legacy keys or records.
const oldExportData = exportData;
exportData = function () {
  const blob = new Blob(
    [
      JSON.stringify(
        {
          version: 2,
          profile: S.profile,
          dayPlans: S.dayPlans,
          habits: S.habits,
          plannerV2: lpData,
          schedules: lpSchedules,
          scheduleDone: lpScheduleDone,
          fitnessSplit: lpFitnessSplit,
          fitnessSplitDone: lpFitnessDone,
        },
        null,
        2,
      ),
    ],
    { type: "application/json" },
  );
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "lifeplanner-backup.json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};
const oldImportData = importData;
importData = function (input) {
  const file = input.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (e) => {
    try {
      const data = JSON.parse(e.target.result);
      if (data.dayPlans) {
        S.dayPlans = data.dayPlans;
        Object.keys(planCache).forEach((k) => delete planCache[k]);
        savePlans();
      }
      if (data.profile) {
        S.profile = data.profile;
        saveProfile();
      }
      if (Array.isArray(data.habits)) {
        const ids = new Set(S.habits.map((h) => h.id));
        S.habits = [...S.habits, ...data.habits.filter((h) => !ids.has(h.id))];
        saveHabits();
      }
      if (Array.isArray(data.schedules)) {
        lpSchedules = data.schedules;
        lpSaveSchedules();
      }
      if (data.scheduleDone && typeof data.scheduleDone === "object") {
        lpScheduleDone = data.scheduleDone;
        lpSaveSchedules();
      }
      if (Array.isArray(data.fitnessSplit)) {
        lpFitnessSplit = data.fitnessSplit;
        lpSaveFitnessSplit();
      }
      if (data.fitnessSplitDone && typeof data.fitnessSplitDone === "object") {
        lpFitnessDone = data.fitnessSplitDone;
        lpSaveFitnessDone();
      }
      if (data.plannerV2 && typeof data.plannerV2 === "object") {
        const incoming = data.plannerV2;
        [
          "goals",
          "workouts",
          "learning",
          "journal",
          "transactions",
          "events",
        ].forEach((k) => {
          if (Array.isArray(incoming[k])) lpData[k] = incoming[k];
        });
        if (Number.isFinite(Number(incoming.monthlyBudget)))
          lpData.monthlyBudget = Number(incoming.monthlyBudget);
        if (
          incoming.budgetsByPeriod &&
          typeof incoming.budgetsByPeriod === "object" &&
          !Array.isArray(incoming.budgetsByPeriod)
        )
          lpData.budgetsByPeriod = incoming.budgetsByPeriod;
        lpSave();
      }
      recalculateAllStreaks();
      input.value = "";
      alert("Import successful!");
      render();
    } catch (err) {
      alert("Import failed: " + err.message);
    }
  };
  reader.readAsText(file);
};
confirmClear = function () {
  if (
    confirm("Delete all Life Planner data permanently?") &&
    confirm("This cannot be undone.")
  ) {
    [
      "lp_dayPlans",
      "lp_habits",
      "lp_profile",
      "lp_density",
      "lp_theme",
      LP_KEY,
      LP_SCHEDULE_KEY,
      LP_SCHEDULE_DONE_KEY,
      LP_FITNESS_SPLIT_KEY,
      LP_FITNESS_DONE_KEY,
      LP_UNIFIED_KEY,
    ].forEach((k) => localStorage.removeItem(k));
    location.reload();
  }
};

let lpInsightPeriod = "monthly",
  lpInsightOffset = 0,
  lpInsightCustomStart = "",
  lpInsightCustomEnd = "";
window.lpSetInsightPeriod = (period) => {
  lpInsightPeriod = period;
  lpInsightOffset = 0;
  if (period === "custom" && (!lpInsightCustomStart || !lpInsightCustomEnd)) {
    const { start, end } = lpRollingRange("monthly");
    lpInsightCustomStart = lpISO(start);
    lpInsightCustomEnd = lpISO(end);
  }
  renderContent();
};
window.lpSetInsightDateRange = (startValue, endValue) => {
  const start = String(startValue || "").slice(0, 10),
    end = String(endValue || "").slice(0, 10);
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(start) ||
    !/^\d{4}-\d{2}-\d{2}$/.test(end) ||
    start > end
  ) {
    alert("Choose a valid start date that is on or before the end date.");
    return;
  }
  lpInsightCustomStart = start;
  lpInsightCustomEnd = end;
  lpInsightPeriod = "custom";
  lpInsightOffset = 0;
  renderContent();
};
window.lpSetInsightToday = () => {
  lpInsightPeriod = "daily";
  lpInsightOffset = 0;
  renderContent();
};
window.lpResetInsightCurrent = () => {
  lpInsightOffset = 0;
  if (lpInsightPeriod === "custom") {
    const { start, end } = lpRollingRange("monthly");
    lpInsightCustomStart = lpISO(start);
    lpInsightCustomEnd = lpISO(end);
  }
  renderContent();
};
window.lpMoveInsightPeriod = (delta) => {
  lpInsightOffset = Math.max(0, Math.min(36, lpInsightOffset + delta));
  renderContent();
};
function lpPeriodRange(period) {
  const now = new Date(),
    y = now.getFullYear(),
    m = now.getMonth();
  let start, end;
  if (period === "weekly") {
    const monday = new Date(y, m, now.getDate() - ((now.getDay() + 6) % 7));
    start = monday;
    end = new Date(monday);
    end.setDate(end.getDate() + 6);
  } else if (period === "quarterly") {
    const q = Math.floor(m / 3);
    start = new Date(y, q * 3, 1);
    end = new Date(y, q * 3 + 3, 0);
  } else if (period === "annual") {
    start = new Date(y, 0, 1);
    end = new Date(y, 11, 31);
  } else {
    start = new Date(y, m, 1);
    end = new Date(y, m + 1, 0);
  }
  start.setHours(12, 0, 0, 0);
  end.setHours(12, 0, 0, 0);
  return { start, end };
}
const lpISO = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
function lpComprehensiveInsights() {
  const { start, end } = lpPeriodRange(lpInsightPeriod),
    dates = [];
  for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1))
    dates.push(new Date(d));
  const keys = new Set(dates.map(lpISO)),
    plans = dates.map((d) => getDayPlan(d));
  const tx = lpAllTransactions().filter((t) =>
    keys.has(String(t.date || "").slice(0, 10)),
  );
  const expenses = tx.filter((t) => t.type === "expense"),
    incomes = tx.filter((t) => t.type === "income");
  const spend = expenses.reduce((n, t) => n + lpNum(t.amount), 0),
    income = incomes.reduce((n, t) => n + lpNum(t.amount), 0);
  const span = Math.round((end - start) / 86400000) + 1,
    previousEnd = new Date(start);
  previousEnd.setDate(previousEnd.getDate() - 1);
  const previousStart = new Date(previousEnd);
  previousStart.setDate(previousStart.getDate() - span + 1);
  const previousKeys = new Set();
  for (
    let d = new Date(previousStart);
    d <= previousEnd;
    d.setDate(d.getDate() + 1)
  )
    previousKeys.add(lpISO(d));
  const previousTx = lpAllTransactions().filter((t) =>
    previousKeys.has(String(t.date || "").slice(0, 10)),
  );
  const previousSpend = previousTx
      .filter((t) => t.type === "expense")
      .reduce((n, t) => n + lpNum(t.amount), 0),
    previousIncome = previousTx
      .filter((t) => t.type === "income")
      .reduce((n, t) => n + lpNum(t.amount), 0);
  const previousWorkouts = lpData.workouts.filter((w) =>
    previousKeys.has(String(w.date || "").slice(0, 10)),
  ).length;
  const change = (current, previous) =>
    previous === 0
      ? current === 0
        ? "No change"
        : "No prior data"
      : ((current - previous) / previous > 0 ? "+" : "") +
        Math.round(((current - previous) / previous) * 100) +
        "% vs previous";
  const tasks = plans.flatMap((p) => p.todos || []),
    tasksDone = tasks.filter((t) => t.isDone).length;
  let habitPossible = 0,
    habitDone = 0;
  dates.forEach((d) =>
    S.habits.forEach((h) => {
      if (habitAllowedOnDate(h, d)) {
        habitPossible++;
        if ((getDayPlan(d).habitsDone || []).includes(h.id)) habitDone++;
      }
    }),
  );
  const steps = plans.reduce((n, p) => n + lpNum(p.steps), 0),
    workouts = lpData.workouts.filter((w) =>
      keys.has(String(w.date || "").slice(0, 10)),
    );
  const workoutMinutes = workouts.reduce((n, w) => n + lpNum(w.duration), 0),
    journalCount = lpData.journal.filter((j) =>
      keys.has(String(j.date || "").slice(0, 10)),
    ).length;
  let splitChecklistTotal = 0,
    splitChecklistDone = 0;
  dates.forEach((d) => {
    const day = d.toLocaleDateString("en-US", { weekday: "long" }),
      key = lpISO(d);
    lpFitnessSplit
      .filter((x) => x.day === day)
      .forEach((x) => {
        const count =
          Array.isArray(x.checklist) && x.checklist.length
            ? x.checklist.length
            : 1;
        splitChecklistTotal += count;
        for (let i = 0; i < count; i++) {
          const idx = Array.isArray(x.checklist) && x.checklist.length ? i : -1;
          if (lpIsFitnessDone(x.id, key, idx)) splitChecklistDone++;
        }
      });
  });
  const rate = (n, d) => (d ? Math.round((n / d) * 100) : 0);
  const categories = {};
  expenses.forEach((t) => {
    const c = t.category || "Other";
    categories[c] = (categories[c] || 0) + lpNum(t.amount);
  });
  const catRows = Object.entries(categories).sort((a, b) => b[1] - a[1]);
  let buckets = [];
  if (lpInsightPeriod === "weekly")
    buckets = dates.map((d) => ({
      label: d.toLocaleDateString(undefined, { weekday: "short" }),
      keys: [lpISO(d)],
    }));
  else if (lpInsightPeriod === "monthly") {
    for (let i = 0; i < dates.length; i += 7) {
      const chunk = dates.slice(i, i + 7);
      buckets.push({ label: `W${buckets.length + 1}`, keys: chunk.map(lpISO) });
    }
  } else if (lpInsightPeriod === "quarterly") {
    for (let i = 0; i < 3; i++) {
      const chunk = dates.filter((d) => d.getMonth() === start.getMonth() + i);
      buckets.push({
        label:
          chunk[0]?.toLocaleDateString(undefined, { month: "short" }) || "",
        keys: chunk.map(lpISO),
      });
    }
  } else {
    for (let i = 0; i < 12; i++) {
      const chunk = dates.filter((d) => d.getMonth() === i);
      buckets.push({
        label: new Date(start.getFullYear(), i, 1).toLocaleDateString(
          undefined,
          { month: "short" },
        ),
        keys: chunk.map(lpISO),
      });
    }
  }
  const trend = buckets.map((b) => ({
    label: b.label,
    value: expenses
      .filter((t) => b.keys.includes(String(t.date || "").slice(0, 10)))
      .reduce((n, t) => n + lpNum(t.amount), 0),
  }));
  const maxSpend = Math.max(1, ...trend.map((x) => x.value)),
    maxCat = Math.max(1, ...catRows.map((x) => x[1]));
  const periodLabel = `${lpDate(lpISO(start))} – ${lpDate(lpISO(end))}`;
  const trendBars = trend
    .map(
      (b) =>
        `<div class="lp-insight-bar"><b>${b.value ? lpMoney(b.value) : "—"}</b><i style="height:${b.value ? Math.max(3, (b.value / maxSpend) * 100) : 2}%;"></i><small>${lpEsc(b.label)}</small></div>`,
    )
    .join("");
  const categoryRows = catRows.length
    ? catRows
        .map(
          ([name, value]) =>
            `<div class="lp-insight-category"><span>${lpEsc(name)}</span><div class="lp-bar-track"><i style="display:block;width:${(value / maxCat) * 100}%;height:100%;background:var(--accent);border-radius:99px;"></i></div><strong>${lpMoney(value)}</strong></div>`,
        )
        .join("")
    : lpEmpty(
        "No expenses in this period.",
        "Add an expense to build your breakdown.",
      );
  const tableRows = trend
    .map(
      (b) =>
        `<tr><td>${lpEsc(b.label)}</td><td>${lpMoney(b.value)}</td><td>${tx.filter((t) => t.type === "expense" && b.keys.includes(String(t.date || "").slice(0, 10))).length}</td></tr>`,
    )
    .join("");
  const periodNames = {
    weekly: "This week",
    monthly: "This month",
    quarterly: "This quarter",
    annual: "This year",
  };
  const activeCount = lpData.goals.filter((g) => g.status !== "done").length,
    completedGoals = lpData.goals.filter((g) => g.status === "done").length;
  return `${lpPageHead("YOUR PROGRESS", "Insights", "Review activity and spending by period. No generic recommendations—just your recorded data.", '<button class="btn btn-g" onclick="exportData()">↓ Export</button>')}
      <div class="lp-insight-periods">${["weekly", "monthly", "quarterly", "annual"].map((p) => `<button class="${lpInsightPeriod === p ? "active" : ""}" onclick="lpSetInsightPeriod('${p}')">${p[0].toUpperCase() + p.slice(1)}</button>`).join("")}</div>
      <p class="lp-muted lp-insight-range">${periodNames[lpInsightPeriod]} · ${periodLabel}</p>
      <div class="lp-stats-grid">${lpStat("Expenses", lpMoney(spend), `${expenses.length} transactions · ${change(spend, previousSpend)}`, "↘")}${lpStat("Income", lpMoney(income), `${incomes.length} transactions · ${change(income, previousIncome)}`, "↗")}${lpStat("Net cash flow", lpMoney(income - spend), "Income − expenses", "₹")}${lpStat("Workouts", workouts.length, `${workoutMinutes} min · ${change(workouts.length, previousWorkouts)}`, "↗")}</div>
      <div class="lp-stats-grid">${lpStat("Habit completion", `${rate(habitDone, habitPossible)}%`, `${habitDone}/${habitPossible} scheduled completions`, "↻")}${lpStat("Task completion", `${rate(tasksDone, tasks.length)}%`, `${tasksDone}/${tasks.length} tasks`, "✓")}${lpStat("Steps", steps.toLocaleString("en-IN"), `${dates.length ? Math.round(steps / dates.length).toLocaleString("en-IN") : 0} daily average`, "👟")}${lpStat("Journal entries", journalCount, "Entries in this period", "✎")}</div>
      <section class="card lp-card"><div class="lp-card-head"><span>Expense trend</span><span class="lp-card-count">${lpMoney(spend)} total</span></div>${trend.some((x) => x.value > 0) ? `<div class="lp-insight-bars" style="--bar-count:${trend.length}">${trendBars}</div><div class="lp-muted" style="font-size:10px;margin-top:8px;">${lpInsightPeriod === "weekly" ? "Daily spending" : "Spending by " + (lpInsightPeriod === "monthly" ? "week" : "month")}</div>` : lpEmpty("No expense trend to display.", "Transactions recorded in this period will appear here.")}</section>
      <div class="lp-two-col"><section class="card lp-card"><div class="lp-card-head">Expense breakdown</div>${categoryRows}<div class="lp-divider"></div>${(() => {
        const e = expenses
            .filter((t) => t.necessity === "essential")
            .reduce((n, t) => n + lpNum(t.amount), 0),
          ne = expenses
            .filter((t) => t.necessity === "non-essential")
            .reduce((n, t) => n + lpNum(t.amount), 0),
          u = spend - e - ne;
        return `<div class="lp-analytics-total"><strong>${lpMoney(e)}</strong><small>Essential spending</small></div><div class="lp-analytics-total"><strong>${lpMoney(ne)}</strong><small>Non-essential spending</small></div><div class="lp-analytics-total"><strong>${lpMoney(u)}</strong><small>Unclassified spending</small></div>`;
      })()}</section><section class="card lp-card"><div class="lp-card-head">Cash flow</div><div class="lp-analytics-total"><strong>${lpMoney(income)}</strong><small>Total income</small></div><div class="lp-analytics-total"><strong>${lpMoney(spend)}</strong><small>Total expenses</small></div><div class="lp-analytics-total"><strong class="${income - spend >= 0 ? "lp-positive" : "lp-negative"}">${lpMoney(income - spend)}</strong><small>Net cash flow</small></div>${lpData.monthlyBudget ? `<p class="lp-muted">Monthly budget: ${lpMoney(lpData.monthlyBudget)}</p>` : ""}</section></div>
      <section class="card lp-card"><div class="lp-card-head">Spending by period</div>${trend.some((x) => x.value > 0) ? `<div style="overflow-x:auto"><table class="lp-insight-table"><thead><tr><th>Period</th><th>Expenses</th><th>Transactions</th></tr></thead><tbody>${tableRows}</tbody></table></div>` : lpEmpty("No spending recorded yet.")}</section>
      <div class="lp-two-col"><section class="card lp-card"><div class="lp-card-head">Fitness summary</div><div class="lp-analytics-total"><strong>${workouts.length}</strong><small>Sessions logged</small></div><div class="lp-analytics-total"><strong>${workoutMinutes} min</strong><small>Total training time</small></div><div class="lp-analytics-total"><strong>${rate(splitChecklistDone, splitChecklistTotal)}%</strong><small>Workout split checklist · ${splitChecklistDone}/${splitChecklistTotal} completed</small></div><div class="lp-analytics-total"><strong>${steps.toLocaleString("en-IN")}</strong><small>Steps recorded</small></div></section><section class="card lp-card"><div class="lp-card-head">Goals & learning</div><div class="lp-analytics-total"><strong>${activeCount}</strong><small>Active goals</small></div><div class="lp-analytics-total"><strong>${completedGoals}</strong><small>Completed goals (all time)</small></div><div class="lp-analytics-total"><strong>${lpData.learning.filter((x) => x.status === "done").length}</strong><small>Learning items completed (all time)</small></div></section></div>`;
}
