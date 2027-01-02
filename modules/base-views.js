/* Original goal, fitness, learning, journal, finance, calendar and analytics views. */
"use strict";

function lpDashboard() {
  const plan = lpTodayPlan();
  const goals = lpData.goals.filter((g) => g.status !== "done");
  const activeLearning = lpData.learning.filter((x) => x.status !== "done");
  const workouts = lpData.workouts.filter(
    (w) => String(w.date || "").slice(0, 7) === lpToday().slice(0, 7),
  );
  const mins = workouts.reduce((n, w) => n + lpNum(w.duration), 0);
  const tx = lpAllTransactions().filter(
    (t) => String(t.date || "").slice(0, 7) === lpToday().slice(0, 7),
  );
  const spent = tx
    .filter((t) => t.type === "expense")
    .reduce((n, t) => n + lpNum(t.amount), 0);
  const done = (plan.todos || []).filter((t) => t.isDone).length,
    total = (plan.todos || []).length;
  const firstGoals = goals
    .slice(0, 3)
    .map(
      (g) =>
        `<div class="lp-list-row"><span class="lp-dot"></span><div class="lp-row-main"><strong>${lpEsc(g.title)}</strong><small>${lpEsc(g.category || "Personal")} · ${lpNum(g.current)} / ${lpNum(g.target)} ${lpEsc(g.unit || "")}</small>${lpProgress(lpNum(g.current), lpNum(g.target))}</div><span class="lp-row-trail">${g.due ? lpDate(g.due) : ""}</span></div>`,
    )
    .join("");
  const nextLearning = activeLearning
    .slice(0, 3)
    .map(
      (x) =>
        `<div class="lp-list-row"><span class="lp-dot lp-blue"></span><div class="lp-row-main"><strong>${lpEsc(x.title)}</strong><small>${lpEsc(x.subject || "Learning")} ${x.due ? "· " + lpDate(x.due) : ""}</small></div><button class="lp-mini" onclick="lpToggleLearning('${x.id}')">Done</button></div>`,
    )
    .join("");
  return `${lpPageHead("YOUR LIFE AT A GLANCE", `Welcome${S.profile?.fullName ? " back, " + lpEsc(S.profile.fullName.split(" ")[0]) : ""}`, new Date().toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long", year: "numeric" }), lpBtn("+ Quick add", "lpQuickAdd()"))}
      <div class="lp-stats-grid">${lpStat("Today's tasks", `${done}/${total}`, total ? `${Math.round((done / total) * 100)}% completed` : "Nothing planned yet", "✓")}${lpStat("Active goals", goals.length, "Keep moving forward", "◎")}${lpStat("Fitness this month", `${mins} min`, `${workouts.length} sessions logged`, "↗")}${lpStat("Spent this month", lpMoney(spent), "Tracked transactions", "₹")}</div>
      <div class="lp-two-col">
        ${lpCard("Today's focus", `<div class="lp-focus"><div><strong>${total - done}</strong><small>tasks remaining</small></div>${lpProgress(done, total)}<p>${plan.notes ? lpEsc(plan.notes) : "Make today count. Add a note or task in Today."}</p><button class="lp-text-btn" onclick="switchTab('daily')">Open daily planner →</button></div>`)}
        ${lpCard("Goals in progress", firstGoals || lpEmpty("No active goals yet."), `lp-card-stretch`)}
        ${lpCard("Learning queue", nextLearning || lpEmpty("Your learning list is clear."))}
        ${lpCard(
          "Quick links",
          `<div class="lp-quick-grid">${moduleTabs
            .slice(1)
            .map(
              ([id, label]) =>
                `<button onclick="switchTab('${id}')"><span>${{ goals: "◎", fitness: "↗", learning: "▤", journal: "✎", finance: "₹", calendar: "▦", analytics: "⌁" }[id]}</span>${label}</button>`,
            )
            .join("")}</div>`,
        )}
      </div>`;
}

function lpGoals() {
  const list = lpSorted(lpData.goals, "createdAt");
  const active = list.filter((g) => g.status !== "done"),
    done = list.filter((g) => g.status === "done");
  return `${lpPageHead("DIRECTION & MILESTONES", "Goals", "Turn long-term ambitions into measurable progress.", lpBtn("+ Add goal", "lpOpenForm('goal')"))}
      <div class="lp-stats-grid">${lpStat("Active", active.length, "Goals in progress", "◎")}${lpStat("Completed", done.length, "Milestones reached", "✓")}${lpStat("Overdue", active.filter((g) => g.due && g.due < lpToday()).length, "Need attention", "!")}${lpStat("Total goals", list.length, "All time", "⌁")}</div>
      ${list.length ? `<div class="lp-item-grid">${list.map((g) => `<article class="lp-item-card"><div class="lp-item-top"><span class="lp-chip">${lpEsc(g.category || "Personal")}</span><div><button class="lp-mini" onclick="lpOpenForm('goal','${g.id}')">Edit</button><button class="lp-icon-action" onclick="lpDelete('goals','${g.id}')" aria-label="Delete goal">×</button></div></div><h3>${lpEsc(g.title)}</h3><p>${lpEsc(g.description || "No description added.")}</p><div class="lp-progress-label"><strong>${lpNum(g.current)} / ${lpNum(g.target)} ${lpEsc(g.unit || "")}</strong><span>${g.target ? Math.round(Math.min(100, (lpNum(g.current) / lpNum(g.target)) * 100)) : 0}%</span></div>${lpProgress(lpNum(g.current), lpNum(g.target))}<div class="lp-item-bottom"><small>${g.due ? "Due " + lpDate(g.due) : "No deadline"} · ${g.status === "done" ? "Completed" : "In progress"}</small><button class="lp-mini" onclick="lpUpdateGoal('${g.id}')">Update progress</button></div></article>`).join("")}</div>` : lpEmpty("No goals added yet.", "Add a goal with a target, current progress and optional deadline.")}`;
}

function lpFitness() {
  const list = lpSorted(lpData.workouts, "date"),
    month = list.filter(
      (w) => String(w.date || "").slice(0, 7) === lpToday().slice(0, 7),
    );
  const minutes = month.reduce((n, w) => n + lpNum(w.duration), 0),
    distance = month.reduce((n, w) => n + lpNum(w.distance), 0);
  const todayPlan = lpTodayPlan(),
    steps = lpNum(todayPlan.steps),
    stepGoal = 10000;
  const days = [
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
    "Sunday",
  ];
  const checklistHistory = lpFitnessChecklistHistory();
  const todayName = new Date().toLocaleDateString("en-US", { weekday: "long" });
  const todaySplit = lpFitnessSplit.filter((x) => x.day === todayName);
  const splitRows = days
    .map((day) => {
      const entries = lpFitnessSplit
        .filter((x) => x.day === day)
        .sort((a, b) =>
          String(a.time || "").localeCompare(String(b.time || "")),
        );
      return `<div class="lp-split-day"><strong>${day}</strong><div class="lp-split-items">${entries.length ? entries.map((x) => `<div class="lp-split-item"><div><b>${lpEsc(x.title)}</b><small>${lpEsc(x.time || "Any time")}${x.plannedMinutes ? ` · ${lpNum(x.plannedMinutes)} min planned` : ""}${x.plannedSets ? ` · ${lpNum(x.plannedSets)} sets` : ""}${x.notes ? " · " + lpEsc(x.notes) : ""}</small></div><button class="lp-mini" onclick="lpOpenForm('fitnessSchedule','${x.id}')">Edit</button><button class="lp-icon-action" onclick="lpDeleteFitnessSplit('${x.id}')">×</button></div>`).join("") : '<span class="lp-muted">Rest day / no session planned</span>'}</div><button class="lp-text-btn" onclick="lpOpenForm('fitnessSchedule',null,'${day}')">+ Add</button></div>`;
    })
    .join("");
  return `${lpPageHead("TRAINING & ACTIVITY", "Fitness", "Track your daily steps, plan your weekly training split and log completed sessions.", lpBtn("+ Log workout", "lpOpenForm('workout')"))}
      <div class="lp-stats-grid">${lpStat("Steps today", steps.toLocaleString("en-IN"), `Goal ${stepGoal.toLocaleString()}`, "👟")}${lpStat("Sessions this month", month.length, "Workouts logged", "↗")}${lpStat("Training time", `${minutes} min`, "This month", "◷")}${lpStat("Distance", `${distance.toFixed(1)} km`, "This month", "⌁")}</div>
      <section class="card lp-card"><div class="lp-card-head">Daily steps <span>${Math.min(100, Math.round((steps / stepGoal) * 100))}% of goal</span></div><div class="lp-progress"><span style="width:${Math.min(100, (steps / stepGoal) * 100)}%"></span></div><div class="lp-steps-control"><input aria-label="Steps today" type="number" min="0" max="99999" value="${steps || ""}" placeholder="Enter today's step count" onblur="lpSetFitnessSteps(this.value)" onkeydown="if(event.key==='Enter')this.blur()"><span>/ ${stepGoal.toLocaleString()} steps</span></div><div class="lp-step-presets">${[2000, 5000, 7500, 10000].map((n) => `<button class="lp-mini" onclick="lpSetFitnessSteps(${n})">${n.toLocaleString()}</button>`).join("")}</div></section>
      <section class="card lp-card"><div class="lp-card-head">My weekly workout split <span>${lpFitnessSplit.length} planned sessions</span></div><p class="lp-muted">Set your training days and rest days to match your own split. Each session repeats every week.</p><div class="lp-split-list">${splitRows}</div><button class="btn btn-g" onclick="lpOpenForm('fitnessSchedule')">+ Schedule workout</button></section>
      ${todaySplit.length ? `<section class="card lp-card"><div class="lp-card-head">Today's planned training · ${todayName}</div>${todaySplit.map((x) => `<div class="lp-record"><div class="lp-record-icon">🏋️</div><div class="lp-record-main"><strong>${lpEsc(x.title)}</strong><small>${lpEsc(x.time || "Any time")}${x.notes ? " · " + lpEsc(x.notes) : ""}</small>${lpFitnessChecklistBlock(x, lpToday())}</div><button class="lp-mini" onclick="lpOpenForm('workout')">Log session</button></div>`).join("")}</section>` : ""}
      <section class="card lp-card"><div class="lp-card-head">Workout history <span>${list.length} logged sessions</span></div>${lpWorkoutHistoryRows(list)}</section>
      ${lpFitnessChecklistHistorySection(checklistHistory)}`;
}

let lpFitnessHistoryExpanded = { workouts: false, checklists: false };
window.lpToggleFitnessHistory = (kind) => {
  if (!Object.prototype.hasOwnProperty.call(lpFitnessHistoryExpanded, kind))
    return;
  lpFitnessHistoryExpanded[kind] = !lpFitnessHistoryExpanded[kind];
  renderContent();
};
function lpHistoryToggle(kind, count) {
  if (count <= 10) return "";
  const expanded = lpFitnessHistoryExpanded[kind];
  return `<button class="lp-text-btn lp-history-toggle" onclick="lpToggleFitnessHistory('${kind}')">${expanded ? "Show recent 10" : `View all ${count} records`}</button>`;
}
function lpWorkoutHistoryRows(list) {
  if (!list.length)
    return lpEmpty(
      "No manually logged workouts yet.",
      "Log a completed session to add duration and activity details.",
    );
  const rows = lpFitnessHistoryExpanded.workouts ? list : list.slice(0, 10);
  return `<div class="lp-card-list">${rows.map((w) => `<article class="lp-record"><div class="lp-record-icon">🏃</div><div class="lp-record-main"><strong>${lpEsc(w.type)}</strong><small>${lpDate(w.date)} · ${lpNum(w.duration)} min${lpNum(w.sets) ? ` · ${lpNum(w.sets)} sets` : ""}${lpNum(w.distance) ? ` · ${lpNum(w.distance)} km` : ""}${w.notes ? " · " + lpEsc(w.notes) : ""}</small></div><button class="lp-mini" onclick="lpOpenForm('workout','${w.id}')">Edit</button><button class="lp-icon-action" onclick="lpDelete('workouts','${w.id}')">×</button></article>`).join("")}</div>${lpHistoryToggle("workouts", list.length)}`;
}
function lpFitnessChecklistHistory() {
  const grouped = new Map();
  Object.keys(lpFitnessDone)
    .filter((key) => lpFitnessDone[key])
    .forEach((key) => {
      const match = key.match(/^(\d{4}-\d{2}-\d{2}):([^:]+):(.+)$/);
      if (!match) return;
      const [, date, id, rawExercise] = match,
        plan = lpFitnessSplit.find((item) => item.id === id);
      const numericIndex = /^-?\d+$/.test(rawExercise)
        ? Number(rawExercise)
        : null;
      const exerciseId =
        numericIndex !== null && numericIndex >= 0
          ? plan?.checklistIds?.[numericIndex]
          : null;
      const exerciseKey =
        exerciseId ||
        (numericIndex !== null ? `index:${numericIndex}` : rawExercise);
      const rowKey = `${date}:${id}`;
      if (!grouped.has(rowKey))
        grouped.set(rowKey, {
          date,
          id,
          title: plan?.title || "Workout checklist",
          exercises: new Set(),
        });
      grouped.get(rowKey).exercises.add(exerciseKey);
    });
  return [...grouped.values()]
    .map((row) => ({ ...row, count: row.exercises.size }))
    .sort((a, b) => b.date.localeCompare(a.date));
}
function lpFitnessChecklistHistorySection(
  history = lpFitnessChecklistHistory(),
) {
  const rows = lpFitnessHistoryExpanded.checklists
    ? history
    : history.slice(0, 10);
  return `<section class="card lp-card"><div class="lp-card-head">Completed workout checklists <span>${history.length} sessions</span></div>${history.length ? `<div class="lp-card-list">${rows.map((x) => `<article class="lp-record"><div class="lp-record-icon">✓</div><div class="lp-record-main"><strong>${lpEsc(x.title)}</strong><small>${lpDate(x.date)} · ${x.count} exercise${x.count === 1 ? "" : "s"} checked off</small></div></article>`).join("")}</div>${lpHistoryToggle("checklists", history.length)}` : lpEmpty("No checklist completions yet.", "Tick exercises in your planned session to build this history.")}</section>`;
}
window.lpSetFitnessSteps = (value) => {
  setSteps(Math.max(0, Math.min(99999, Number(value) || 0)));
};
window.lpSaveDayNotes = (value, date) => {
  const day = String(date).slice(0, 10),
    body = String(value || "");
  const existing = lpData.journal.find(
    (j) => j.source === "daily-note" && j.date === day,
  );
  if (existing) {
    if (!body.trim())
      lpData.journal = lpData.journal.filter((j) => j.id !== existing.id);
    else existing.body = body;
  } else if (body.trim()) {
    lpData.journal.push({
      id: lpId(),
      date: day,
      title: "Daily reflection",
      body,
      tags: "Daily note",
      source: "daily-note",
      createdAt: new Date().toISOString(),
    });
  }
  lpSave();
  if (typeof lpPersistUnified === "function") lpPersistUnified();
};
window.lpDeleteFitnessSplit = (id) => {
  if (!confirm("Remove this workout from your weekly split?")) return;
  lpFitnessSplit = lpFitnessSplit.filter((x) => x.id !== id);
  lpSaveFitnessSplit();
  renderContent();
};

function lpLearning() {
  const list = lpSorted(lpData.learning, "createdAt"),
    open = list.filter((x) => x.status !== "done"),
    done = list.filter((x) => x.status === "done");
  return `${lpPageHead("SKILLS & KNOWLEDGE", "Learning", "Keep courses, books and skills moving forward.", lpBtn("+ Add learning item", "lpOpenForm('learning')"))}
      <div class="lp-stats-grid">${lpStat("In progress", open.length, "Items to work on", "▤")}${lpStat("Completed", done.length, "Finished items", "✓")}${lpStat("Overdue", open.filter((x) => x.due && x.due < lpToday()).length, "Past due date", "!")}${lpStat("Total", list.length, "Learning items", "⌁")}</div>
      ${list.length ? `<div class="lp-card-list">${list.map((x) => `<article class="lp-record ${x.status === "done" ? "lp-complete" : ""}"><button class="lp-check ${x.status === "done" ? "checked" : ""}" onclick="lpToggleLearning('${x.id}')">${x.status === "done" ? "✓" : ""}</button><div class="lp-record-main"><strong>${lpEsc(x.title)}</strong><small>${lpEsc(x.subject || "General")} · ${x.due ? "Due " + lpDate(x.due) : "No deadline"}${x.notes ? " · " + lpEsc(x.notes) : ""}</small></div><button class="lp-mini" onclick="lpOpenForm('learning','${x.id}')">Edit</button><button class="lp-icon-action" onclick="lpDelete('learning','${x.id}')">×</button></article>`).join("")}</div>` : lpEmpty("Nothing in your learning queue.", "Add a book, course, certification or skill you want to learn.")}`;
}

function lpJournal() {
  const list = lpSorted(lpData.journal, "date");
  const tags = [
    ...new Set(
      list.flatMap((j) =>
        String(j.tags || "")
          .split(/[,#]/)
          .map((t) => t.trim())
          .filter(Boolean),
      ),
    ),
  ].sort((a, b) => a.localeCompare(b));
  let initialVisibleCount = 0;
  const initialMatchingCount = list.filter(
    (j) =>
      lpJournalMatchesDate(j.date) &&
      (!lpJournalActiveTag ||
        String(j.tags || "")
          .toLowerCase()
          .split(/[,#]/)
          .map((x) => x.trim())
          .includes(lpJournalActiveTag)) &&
      `${j.title || ""} ${j.body || ""} ${j.tags || ""}`
        .toLowerCase()
        .includes(lpJournalSearchQuery),
  ).length;
  const entries = list.length
    ? list
        .map((j) => {
          const matches =
            lpJournalMatchesDate(j.date) &&
            (!lpJournalActiveTag ||
              String(j.tags || "")
                .toLowerCase()
                .split(/[,#]/)
                .map((x) => x.trim())
                .includes(lpJournalActiveTag)) &&
            `${j.title || ""} ${j.body || ""} ${j.tags || ""}`
              .toLowerCase()
              .includes(lpJournalSearchQuery);
          const visibleByFilter =
            matches && (lpJournalExpanded || initialVisibleCount < 10);
          if (visibleByFilter) initialVisibleCount++;
          return `<article class="lp-journal-entry lp-journal-filter-item" data-date="${lpEsc(String(j.date || "").slice(0, 10))}" data-tags="${lpEsc(String(j.tags || "").toLowerCase())}" data-search="${lpEsc(`${j.title || ""} ${j.body || ""} ${j.tags || ""}`.toLowerCase())}" style="${visibleByFilter ? "" : "display:none"}"><div class="lp-journal-meta"><span>${lpDate(j.date)}</span><button class="lp-mini" onclick="lpOpenForm('journal','${j.id}')">Edit</button><button class="lp-icon-action" onclick="lpDelete('journal','${j.id}')">×</button></div><h3>${lpEsc(j.title || "Daily reflection")}</h3><p>${lpEsc(j.body).replace(/\n/g, "<br>")}</p>${j.tags ? `<small class="lp-tags">${lpEsc(j.tags)}</small>` : ""}</article>`;
        })
        .join("")
    : lpEmpty(
        "Your story starts here.",
        "Write a few lines about what happened, what you learned or what matters today.",
      );
  const chips = tags.length
    ? `<div class="lp-journal-filter" id="lpJournalFilters"><button class="active" onclick="lpFilterJournal('')">All</button>${tags.map((t) => `<button onclick="lpFilterJournal('${lpEsc(t).replace(/'/g, "&#39;")}')">#${lpEsc(t)}</button>`).join("")}</div>`
    : "";
  const period = lpJournalPeriod;
  return `${lpPageHead("REFLECTION & MEMORY", "Journal", "Capture thoughts, lessons, wins and daily reflections.", lpBtn("+ New entry", "lpOpenForm('journal')"))}<div class="lp-journal-note">Your journal stays on this device. Entries are included in your Life Planner backup.</div>${list.length ? `<div class="lp-dashboard-filter lp-journal-search"><input type="search" placeholder="Search journal entries or tags…" oninput="lpFilterJournalSearch(this.value)"><select aria-label="Journal date range" onchange="lpSetJournalPeriod(this.value)"><option value="all" ${period === "all" ? "selected" : ""}>All history</option><option value="weekly" ${period === "weekly" ? "selected" : ""}>Weekly</option><option value="monthly" ${period === "monthly" ? "selected" : ""}>Monthly</option><option value="quarterly" ${period === "quarterly" ? "selected" : ""}>Quarterly</option><option value="annual" ${period === "annual" ? "selected" : ""}>Annual</option><option value="date" ${period === "date" ? "selected" : ""}>Specific date</option></select><input class="lp-journal-date" type="date" aria-label="Choose journal date" value="${lpEsc(lpJournalSpecificDate)}" style="${period === "date" ? "" : "display:none"}" onchange="lpSetJournalDate(this.value)"></div>${chips}<div class="lp-journal-list">${entries}</div><div class="lp-journal-history-footer"><span id="lpJournalCount">${initialMatchingCount} matching ${initialMatchingCount === 1 ? "entry" : "entries"}</span><button class="lp-text-btn" id="lpJournalHistoryToggle" onclick="lpToggleJournalHistory()" ${initialMatchingCount <= 10 ? "hidden" : ""}>${lpJournalExpanded ? "Show recent 10" : `Show all ${initialMatchingCount}`}</button></div>` : entries}`;
}
let lpJournalActiveTag = "",
  lpJournalSearchQuery = "",
  lpJournalPeriod = "all",
  lpJournalSpecificDate = "",
  lpJournalExpanded = false;
function lpJournalMatchesDate(value) {
  const dateKey = String(value || "").slice(0, 10);
  if (lpJournalPeriod === "all") return true;
  if (lpJournalPeriod === "date")
    return !!lpJournalSpecificDate && dateKey === lpJournalSpecificDate;
  if (!dateKey) return false;
  const item = new Date(`${dateKey}T12:00:00`),
    today = new Date();
  today.setHours(12, 0, 0, 0);
  if (lpJournalPeriod === "weekly") {
    const start = new Date(today);
    start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
    const end = new Date(start);
    end.setDate(end.getDate() + 6);
    return item >= start && item <= end;
  }
  if (lpJournalPeriod === "monthly")
    return (
      item.getFullYear() === today.getFullYear() &&
      item.getMonth() === today.getMonth()
    );
  if (lpJournalPeriod === "quarterly")
    return (
      item.getFullYear() === today.getFullYear() &&
      Math.floor(item.getMonth() / 3) === Math.floor(today.getMonth() / 3)
    );
  return item.getFullYear() === today.getFullYear();
}
function lpApplyJournalFilters() {
  let visibleCount = 0,
    matchingCount = 0;
  document.querySelectorAll(".lp-journal-filter-item").forEach((el) => {
    const values = (el.dataset.tags || "").split(/[,#]/).map((x) => x.trim());
    const matches =
      lpJournalMatchesDate(el.dataset.date) &&
      (!lpJournalActiveTag || values.includes(lpJournalActiveTag)) &&
      (el.dataset.search || "").includes(lpJournalSearchQuery);
    if (matches) matchingCount++;
    const show = matches && (lpJournalExpanded || visibleCount < 10);
    if (show) visibleCount++;
    el.style.display = show ? "" : "none";
  });
  document
    .querySelectorAll("#lpJournalFilters button")
    .forEach((b) =>
      b.classList.toggle(
        "active",
        lpJournalActiveTag
          ? b.textContent.trim().toLowerCase() ===
              ("#" + lpJournalActiveTag).toLowerCase()
          : b.textContent.trim() === "All",
      ),
    );
  const count = document.getElementById("lpJournalCount"),
    toggle = document.getElementById("lpJournalHistoryToggle");
  if (count)
    count.textContent = `${matchingCount} matching ${matchingCount === 1 ? "entry" : "entries"}`;
  if (toggle) {
    toggle.hidden = matchingCount <= 10;
    toggle.textContent = lpJournalExpanded
      ? "Show recent 10"
      : `Show all ${matchingCount}`;
  }
}
window.lpSetJournalPeriod = (period) => {
  lpJournalPeriod = period;
  lpJournalExpanded = false;
  const dateInput = document.querySelector(".lp-journal-date");
  if (dateInput) dateInput.style.display = period === "date" ? "" : "none";
  lpApplyJournalFilters();
};
window.lpSetJournalDate = (date) => {
  lpJournalSpecificDate = String(date || "");
  lpJournalExpanded = false;
  lpApplyJournalFilters();
};
window.lpToggleJournalHistory = () => {
  lpJournalExpanded = !lpJournalExpanded;
  lpApplyJournalFilters();
};
window.lpFilterJournal = function (tag) {
  lpJournalActiveTag = String(tag || "").toLowerCase();
  lpApplyJournalFilters();
};
window.lpFilterJournalSearch = function (query) {
  lpJournalSearchQuery = String(query || "")
    .trim()
    .toLowerCase();
  lpApplyJournalFilters();
};

function lpFinance() {
  const all = lpAllTransactions().sort((a, b) =>
    String(b.date || "").localeCompare(String(a.date || "")),
  );
  const month = all.filter(
    (t) => String(t.date || "").slice(0, 7) === lpToday().slice(0, 7),
  );
  const income = month
    .filter((t) => t.type === "income")
    .reduce((n, t) => n + lpNum(t.amount), 0);
  const expense = month
    .filter((t) => t.type === "expense")
    .reduce((n, t) => n + lpNum(t.amount), 0);
  const budget = lpNum(lpData.monthlyBudget),
    expenses = all.filter((t) => t.type === "expense");
  const categories = {};
  expenses
    .filter((t) => String(t.date || "").slice(0, 7) === lpToday().slice(0, 7))
    .forEach((t) => {
      const k = t.category || "Other";
      categories[k] = (categories[k] || 0) + lpNum(t.amount);
    });
  const catMax = Math.max(1, ...Object.values(categories));
  const categoryRows = Object.entries(categories)
    .sort((a, b) => b[1] - a[1])
    .map(
      ([k, v]) =>
        `<div class="lp-insight-category"><span>${lpEsc(k)}</span><div class="lp-bar-track"><i style="display:block;width:${(v / catMax) * 100}%;height:100%;background:var(--accent);border-radius:99px"></i></div><strong>${lpMoney(v)}</strong></div>`,
    )
    .join("");
  const essential = expenses
      .filter((t) => t.necessity === "essential")
      .reduce((n, t) => n + lpNum(t.amount), 0),
    nonessential = expenses
      .filter((t) => t.necessity === "non-essential")
      .reduce((n, t) => n + lpNum(t.amount), 0),
    unclassified = expense - essential - nonessential;
  const now = new Date(),
    trend = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1),
      key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    trend.push({
      label: d.toLocaleDateString(undefined, { month: "short" }),
      value: expenses
        .filter((t) => String(t.date || "").slice(0, 7) === key)
        .reduce((n, t) => n + lpNum(t.amount), 0),
    });
  }
  const maxTrend = Math.max(1, ...trend.map((x) => x.value));
  const trendHtml = `<div class="lp-insight-bars" style="--bar-count:6">${trend.map((x) => `<div class="lp-insight-bar"><b>${x.value ? lpMoney(x.value) : "—"}</b><i style="height:${x.value ? Math.max(3, (x.value / maxTrend) * 100) : 2}%"></i><small>${x.label}</small></div>`).join("")}</div>`;
  return `${lpPageHead("MONEY MANAGEMENT", "Finance", "Track income, expenses, categories and essential versus non-essential spending.", lpBtn("+ Add transaction", "lpOpenForm('transaction')"))}
      <div class="lp-stats-grid">${lpStat("Income", lpMoney(income), "This month", "↗")}${lpStat("Expenses", lpMoney(expense), "This month", "↘")}${lpStat("Net", lpMoney(income - expense), "Income minus expenses", "₹")}${lpStat("Budget left", budget ? lpMoney(budget - expense) : "Not set", budget ? "Monthly budget" : "Set a monthly budget", "◷")}</div>
      <section class="card lp-card"><div class="lp-card-head">Monthly budget <button class="lp-text-btn" onclick="lpOpenForm('budget')">Set budget</button></div>${budget ? `${lpProgress(expense, budget, "var(--blue)")}<div class="lp-progress-label"><strong>${lpMoney(expense)} spent</strong><span>${Math.round((expense / budget) * 100)}% of ${lpMoney(budget)}</span></div>` : `<p class="lp-muted">Set a monthly budget to see how your spending compares.</p>`}</section>
      <section class="card lp-card"><div class="lp-card-head">Expense trend · last 6 months</div>${trendHtml}</section>
      <div class="lp-two-col"><section class="card lp-card"><div class="lp-card-head">This month's categories</div>${categoryRows || lpEmpty("No expenses this month.", "Add an expense to build your breakdown.")}</section><section class="card lp-card"><div class="lp-card-head">Essential vs non-essential</div><div class="lp-analytics-total"><strong>${lpMoney(essential)}</strong><small>Essential</small></div><div class="lp-analytics-total"><strong>${lpMoney(nonessential)}</strong><small>Non-essential</small></div><div class="lp-analytics-total"><strong>${lpMoney(unclassified)}</strong><small>Not classified yet</small></div><p class="lp-muted">Classify each expense when adding or editing it. Existing transactions remain unclassified until you update them.</p></section></div>
      ${
        all.length
          ? `<div class="lp-card-list">${all
              .slice(0, 100)
              .map(
                (t) =>
                  `<article class="lp-record"><div class="lp-record-icon ${t.type === "income" ? "lp-income" : "lp-expense"}">${t.type === "income" ? "↗" : "↘"}</div><div class="lp-record-main"><strong>${lpEsc(t.note || t.description || t.category || "Transaction")}</strong><small>${lpDate(t.date)} · ${lpEsc(t.category || "Other")}${t.type === "expense" ? " · " + (t.necessity ? lpEsc(t.necessity) : "Unclassified") : ""}${t.legacy ? " · Existing daily planner entry" : ""}</small></div><strong class="${t.type === "income" ? "lp-positive" : "lp-negative"}">${t.type === "income" ? "+" : "−"}${lpMoney(t.amount)}</strong>${!t.legacy ? `<button class="lp-mini" onclick="lpOpenForm('transaction','${t.id}')">Edit</button><button class="lp-icon-action" onclick="lpDelete('transactions','${t.id}')">×</button>` : ""}</article>`,
              )
              .join("")}</div>`
          : lpEmpty(
              "No transactions recorded yet.",
              "Add income and expenses here. Existing daily planner transactions will also appear.",
            )
      }`;
}

let lpCalendarOffset = 0,
  lpSelectedDay = lpToday();
function lpCalendar() {
  const now = new Date(),
    first = new Date(now.getFullYear(), now.getMonth() + lpCalendarOffset, 1),
    year = first.getFullYear(),
    month = first.getMonth();
  const start = (first.getDay() + 6) % 7,
    days = new Date(year, month + 1, 0).getDate(),
    labels = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const all = lpAllEvents();
  let cells = "";
  for (let i = 0; i < start; i++)
    cells += '<div class="lp-cal-cell blank"></div>';
  for (let day = 1; day <= days; day++) {
    const key = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    const has = all.some((e) => String(e.date || "").slice(0, 10) === key);
    cells += `<button class="lp-cal-cell ${key === lpToday() ? "today" : ""} ${key === lpSelectedDay ? "selected" : ""}" onclick="lpSelectDay('${key}')">${day}${has ? "<i></i>" : ""}</button>`;
  }
  const selected = all
    .filter((e) => String(e.date || "").slice(0, 10) === lpSelectedDay)
    .sort((a, b) => String(a.time || "").localeCompare(String(b.time || "")));
  return `${lpPageHead("DATES & PLANS", "Calendar", "See your upcoming events and the schedule from your daily planner.", lpBtn("+ Add event", "lpOpenForm('event')"))}
      <section class="card lp-card"><div class="lp-calendar-head"><button class="lp-mini" onclick="lpCalendarMove(-1)">←</button><h2>${first.toLocaleDateString(undefined, { month: "long", year: "numeric" })}</h2><button class="lp-mini" onclick="lpCalendarMove(1)">→</button></div><div class="lp-calendar-grid">${labels.map((x) => `<div class="lp-cal-label">${x}</div>`).join("")}${cells}</div></section>
      <section class="card lp-card"><div class="lp-card-head">${lpDate(lpSelectedDay)} <button class="lp-text-btn" onclick="lpOpenForm('event')">+ Add</button></div>${selected.length ? selected.map((e) => `<div class="lp-record"><div class="lp-record-icon">◷</div><div class="lp-record-main"><strong>${lpEsc(e.title || e.text || "Event")}</strong><small>${lpEsc(e.time || "All day")}${e.notes ? " · " + lpEsc(e.notes) : ""}${e.legacy ? " · Daily planner" : ""}</small></div>${!e.legacy ? `<button class="lp-mini" onclick="lpOpenForm('event','${e.id}')">Edit</button><button class="lp-icon-action" onclick="lpDelete('events','${e.id}')">×</button>` : ""}</div>`).join("") : lpEmpty("Nothing scheduled for this day.", "Choose another date or add an event.")}</section>`;
}

let lpAnalyticsPeriod = "monthly",
  lpAnalyticsCustomStart = "",
  lpAnalyticsCustomEnd = "";
window.lpSetAnalyticsPeriod = (period) => {
  lpAnalyticsPeriod = period;
  if (
    period === "custom" &&
    (!lpAnalyticsCustomStart || !lpAnalyticsCustomEnd)
  ) {
    const { start, end } = lpAnalyticsRange("monthly");
    lpAnalyticsCustomStart = lpISO(start);
    lpAnalyticsCustomEnd = lpISO(end);
  }
  renderContent();
};
window.lpSetAnalyticsRange = (startValue, endValue) => {
  const start = String(startValue || "").slice(0, 10),
    end = String(endValue || "").slice(0, 10);
  const isDate = (value) =>
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    !Number.isNaN(new Date(`${value}T12:00:00`).getTime()) &&
    lpISO(new Date(`${value}T12:00:00`)) === value;
  if (!isDate(start) || !isDate(end) || start > end) {
    alert("Choose a valid start date that is on or before the end date.");
    return;
  }
  lpAnalyticsCustomStart = start;
  lpAnalyticsCustomEnd = end;
  lpAnalyticsPeriod = "custom";
  renderContent();
};
function lpAnalyticsRange(period) {
  const today = new Date();
  today.setHours(12, 0, 0, 0);
  if (period === "custom" && lpAnalyticsCustomStart && lpAnalyticsCustomEnd)
    return {
      start: new Date(`${lpAnalyticsCustomStart}T12:00:00`),
      end: new Date(`${lpAnalyticsCustomEnd}T12:00:00`),
    };
  let start,
    end = new Date(today);
  if (period === "weekly") {
    start = new Date(today);
    start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
    end = new Date(start);
    end.setDate(end.getDate() + 6);
  } else if (period === "monthly") {
    start = new Date(today.getFullYear(), today.getMonth(), 1, 12);
    end = new Date(today.getFullYear(), today.getMonth() + 1, 0, 12);
  } else if (period === "quarterly") {
    const quarterMonth = Math.floor(today.getMonth() / 3) * 3;
    start = new Date(today.getFullYear(), quarterMonth, 1, 12);
    end = new Date(today.getFullYear(), quarterMonth + 3, 0, 12);
  } else if (period === "annual") {
    start = new Date(today.getFullYear(), 0, 1, 12);
    end = new Date(today.getFullYear(), 11, 31, 12);
  } else if (period === "all") {
    const dated = [
      ...Object.keys(S.dayPlans || {}),
      ...lpData.workouts.map((item) => item.date),
      ...lpData.journal.map((item) => item.date),
      ...lpAllTransactions().map((item) => item.date),
      ...lpAllEvents().map((item) => item.date),
      ...lpData.learning.map(
        (item) => item.completedAt || item.updatedAt || item.createdAt,
      ),
      ...lpData.goals.flatMap((item) => [
        item.createdAt,
        item.completedAt,
        item.updatedAt,
      ]),
    ]
      .map((value) => String(value || "").slice(0, 10))
      .filter((date) => /^\d{4}-\d{2}-\d{2}$/.test(date))
      .sort();
    start = dated.length ? new Date(`${dated[0]}T12:00:00`) : new Date(today);
    end = dated.length
      ? new Date(`${dated[dated.length - 1]}T12:00:00`)
      : new Date(today);
  } else {
    start = new Date(today.getFullYear(), today.getMonth(), 1, 12);
    end = new Date(today.getFullYear(), today.getMonth() + 1, 0, 12);
  }
  return { start, end };
}
function lpAnalytics() {
  const { start, end } = lpAnalyticsRange(lpAnalyticsPeriod);
  const startKey = lpISO(start),
    endKey = lpISO(end),
    inRange = (value) => {
      const key = String(value || "").slice(0, 10);
      return key >= startKey && key <= endKey;
    };
  const workouts = lpData.workouts.filter((w) => inRange(w.date));
  const goalsCompletedInRange = lpData.goals.filter(
    (g) =>
      g.status === "done" &&
      inRange(g.completedAt || g.updatedAt || g.createdAt),
  ).length;
  const goalsStartedInRange = lpData.goals.filter((g) =>
    inRange(g.createdAt),
  ).length;
  const journalInRange = lpData.journal.filter((j) => inRange(j.date)).length;
  const rangeLearning = lpData.learning.filter(
    (x) =>
      x.status === "done" &&
      inRange(x.completedAt || x.updatedAt || x.createdAt),
  ).length;
  const rangeDayPlans = Object.keys(S.dayPlans || {}).filter(inRange).length;
  const stepsInRange = Object.entries(S.dayPlans || {}).reduce(
    (sum, [date, plan]) => sum + (inRange(date) ? lpNum(plan.steps) : 0),
    0,
  );
  const tx = lpAllTransactions().filter((t) => inRange(t.date));
  const spend = tx
    .filter((t) => t.type === "expense")
    .reduce((n, t) => n + lpNum(t.amount), 0);
  const income = tx
    .filter((t) => t.type === "income")
    .reduce((n, t) => n + lpNum(t.amount), 0);
  const cats = {};
  tx.filter((t) => t.type === "expense").forEach(
    (t) =>
      (cats[t.category || "Other"] =
        (cats[t.category || "Other"] || 0) + lpNum(t.amount)),
  );
  const max = Math.max(1, ...Object.values(cats));
  const bars = Object.entries(cats)
    .sort((a, b) => b[1] - a[1])
    .map(
      ([c, v]) =>
        `<div class="lp-analytics-bar-row"><span title="${lpEsc(c)}">${lpEsc(c)}</span><div class="lp-bar-track"><i style="width:${(v / max) * 100}%"></i></div><strong>${lpMoney(v)}</strong></div>`,
    )
    .join("");
  const transactionDates = lpAllTransactions().map((item) =>
    String(item.date || "").slice(0, 10),
  );
  const activeDateSet = new Set(
    [
      ...Object.keys(S.dayPlans || {}),
      ...lpData.journal.map((item) => String(item.date || "").slice(0, 10)),
      ...lpData.workouts.map((item) => String(item.date || "").slice(0, 10)),
      ...transactionDates,
      ...lpAllEvents().map((item) => String(item.date || "").slice(0, 10)),
      ...lpData.learning.map((item) =>
        String(
          item.completedAt || item.updatedAt || item.createdAt || "",
        ).slice(0, 10),
      ),
      ...lpData.goals.flatMap((item) =>
        [item.createdAt, item.completedAt, item.updatedAt].map((value) =>
          String(value || "").slice(0, 10),
        ),
      ),
    ].filter((date) => /^\d{4}-\d{2}-\d{2}$/.test(date)),
  );
  const orderedDates = [...activeDateSet].sort(),
    firstDate = orderedDates[0],
    lastDate = orderedDates[orderedDates.length - 1];
  const dateSpan = firstDate
    ? Math.round(
        (new Date(`${lastDate}T12:00:00`) - new Date(`${firstDate}T12:00:00`)) /
          86400000,
      ) + 1
    : 0;
  const trackedRecords =
    Object.keys(S.dayPlans || {}).length +
    S.habits.length +
    lpData.goals.length +
    lpData.workouts.length +
    lpData.learning.length +
    lpData.journal.length +
    lpAllTransactions().length +
    lpAllEvents().length;
  const activityDates = firstDate
    ? `${lpDate(firstDate)} – ${lpDate(lastDate)}`
    : "No dated activity yet";
  const selectedDates = [...activeDateSet].filter(
    (date) => date >= startKey && date <= endKey,
  );
  const rangeWorkouts = workouts.length;
  const rangeTransactions = tx.length;
  const rangeEvents = lpAllEvents().filter((item) => inRange(item.date)).length;
  const rangeGoals = lpData.goals.filter(
    (item) =>
      inRange(item.createdAt) ||
      (item.status === "done" &&
        inRange(item.completedAt || item.updatedAt || item.createdAt)),
  ).length;
  const rangeRecords =
    rangeDayPlans +
    journalInRange +
    rangeWorkouts +
    rangeTransactions +
    rangeEvents +
    rangeLearning +
    rangeGoals;
  const selectedDateSpan = selectedDates.length
    ? Math.round(
        (new Date(`${selectedDates[selectedDates.length - 1]}T12:00:00`) -
          new Date(`${selectedDates[0]}T12:00:00`)) /
          86400000,
      ) + 1
    : 0;
  const periodLabel =
    lpAnalyticsPeriod === "all"
      ? "All activity"
      : `${lpDate(startKey)} – ${lpDate(endKey)}`;
  const periodControls = `<div class="lp-insight-periods lp-analytics-periods">${["all", "weekly", "monthly", "quarterly", "annual", "custom"].map((period) => `<button class="${lpAnalyticsPeriod === period ? "active" : ""}" onclick="lpSetAnalyticsPeriod('${period}')">${period === "all" ? "All" : period === "custom" ? "Custom dates" : period[0].toUpperCase() + period.slice(1)}</button>`).join("")}</div>${lpAnalyticsPeriod === "custom" ? `<div class="lp-analytics-custom-range"><label>Start date<input id="lpAnalyticsStart" type="date" value="${lpEsc(lpAnalyticsCustomStart || startKey)}"></label><label>End date<input id="lpAnalyticsEnd" type="date" value="${lpEsc(lpAnalyticsCustomEnd || endKey)}"></label><button class="btn btn-g" onclick="lpSetAnalyticsRange(document.getElementById('lpAnalyticsStart').value,document.getElementById('lpAnalyticsEnd').value)">Apply range</button></div>` : ""}`;
  return `${lpPageHead("SELECTED PERIOD", "Analytics", "Review totals and category breakdowns for the date range you choose.", '<button class="btn btn-g" onclick="exportData()">↓ Export backup</button>')}
      ${periodControls}<p class="lp-muted lp-analytics-range">Selected range: ${lpEsc(periodLabel)} · ${selectedDates.length} active days</p>
      <section class="card lp-card lp-analytics-coverage"><div class="lp-card-head">Selected range coverage <span class="lp-card-count">${lpDate(startKey)} – ${lpDate(endKey)}</span></div><div class="lp-analytics-coverage-grid"><div><strong>${rangeRecords.toLocaleString()}</strong><small>Dated records in range</small></div><div><strong>${selectedDates.length.toLocaleString()}</strong><small>Distinct active days</small></div><div><strong>${selectedDateSpan.toLocaleString()}</strong><small>Days between first and last activity</small></div></div><p class="lp-muted">All-time archive: ${trackedRecords.toLocaleString()} tracked records across ${activeDateSet.size.toLocaleString()} active days (${dateSpan.toLocaleString()} days from ${lpEsc(activityDates)}).</p></section>
      <div class="lp-stats-grid">${lpStat("Goals completed", goalsCompletedInRange, `Selected range · ${lpDate(startKey)} – ${lpDate(endKey)}`, "◎")}${lpStat("Learning completed", rangeLearning, `Selected range · ${lpDate(startKey)} – ${lpDate(endKey)}`, "▤")}${lpStat("Fitness time", `${workouts.reduce((n, w) => n + lpNum(w.duration), 0)} min`, `Selected range · ${workouts.length} sessions`, "↗")}${lpStat("Journal entries", journalInRange, `Selected range · ${journalInRange} entries`, "✎")}</div>
      <div class="lp-two-col"><section class="card lp-card"><div class="lp-card-head">Money · selected range</div><div class="lp-analytics-total"><strong>${lpMoney(spend)}</strong><small>Expenses · ${tx.filter((item) => item.type === "expense").length} records</small></div><div class="lp-analytics-total"><strong>${lpMoney(income - spend)}</strong><small>Net cash flow · ${periodLabel}</small></div></section><section class="card lp-card"><div class="lp-card-head">Goals · selected range</div><div class="lp-analytics-total"><strong>${goalsCompletedInRange}</strong><small>Completed during this range</small></div><div class="lp-analytics-total"><strong>${goalsStartedInRange}</strong><small>Created during this range</small></div></section><section class="card lp-card"><div class="lp-card-head">Daily steps · selected range</div><div class="lp-analytics-total"><strong>${stepsInRange.toLocaleString("en-IN")}</strong><small>${rangeDayPlans} logged ${rangeDayPlans === 1 ? "day" : "days"}</small></div></section><section class="card lp-card"><div class="lp-card-head">Spending by category · selected range</div>${bars || lpEmpty("No expense data in this range.")}</section><section class="card lp-card"><div class="lp-card-head">Your data & backup</div><p class="lp-muted">Planner records are stored in this browser on this device. Export a backup before clearing browser data or switching devices.</p><button class="btn btn-g" onclick="exportData()">Export all planner data</button></section></div>`;
}

function lpHabitDashboard() {
  const date = lpToday(),
    today = new Date(),
    plan = lpTodayPlan();
  const habits = S.habits.filter((h) => habitAllowedOnDate(h, today));
  const done = plan.habitsDone || [],
    completed = habits.filter((h) => done.includes(h.id)).length;
  const rows = habits
    .map((h) => {
      const checked = done.includes(h.id);
      return `<div class="lp-schedule-row ${checked ? "is-done" : ""}"><button class="lp-check ${checked ? "checked" : ""}" onclick="lpToggleTodayHabit('${h.id}')">${checked ? "✓" : ""}</button><span class="lp-habit-emoji">${lpEsc(h.emoji || "↻")}</span><div class="lp-record-main"><strong>${lpEsc(h.name)}</strong><small>${lpEsc(h.frequency || "Daily")} · ${h.currentStreak || 0} day streak</small></div><button class="lp-mini" onclick="openHabitModal('${h.id}')">Edit</button><button class="lp-icon-action" onclick="deleteHabit('${h.id}')" aria-label="Delete habit">×</button></div>`;
    })
    .join("");
  const library = S.habits
    .map(
      (h) =>
        `<article class="lp-record"><div class="lp-record-icon">${lpEsc(h.emoji || "↻")}</div><div class="lp-record-main"><strong>${lpEsc(h.name)}</strong><small>${lpEsc(h.frequency || "Daily")} · Current streak ${h.currentStreak || 0} days · Best ${h.longestStreak || 0} days</small></div><button class="lp-mini" onclick="openHabitModal('${h.id}')">Edit</button><button class="lp-icon-action" onclick="deleteHabit('${h.id}')">×</button></article>`,
    )
    .join("");
  return `${lpPageHead("DAILY CONSISTENCY", "Habits", "A simple daily checklist with the same layout and controls as your Schedule.", lpBtn("+ Add habit", "openHabitModal()"))}
      <div class="lp-stats-grid">${lpStat("Today's habits", habits.length, "Due today", "↻")}${lpStat("Completed", `${completed}/${habits.length}`, habits.length ? `${Math.round((completed / habits.length) * 100)}% complete` : "No habits due", "✓")}${lpStat("Active habits", S.habits.length, "In your tracker", "◎")}${lpStat("Best streak", `${Math.max(0, ...S.habits.map((h) => lpNum(h.longestStreak)))} days`, "Across all habits", "🔥")}</div>
      <section class="card lp-card"><div class="lp-card-head"><span>Today · ${lpDate(date)}</span><span class="lp-card-count">${completed}/${habits.length} complete</span></div>${lpProgress(completed, habits.length)}<div class="lp-card-list">${rows || lpEmpty("No habits due today.", "Add a habit or change its frequency.")}</div><button class="lp-add-inline" onclick="openHabitModal()">＋ Add a habit</button></section>
      <section class="card lp-card"><div class="lp-card-head"><span>My habits</span><span class="lp-card-count">${S.habits.length} total</span></div>${library || lpEmpty("No habits created yet.", "Your habits will appear here after you add them.")}</section>`;
}

function lpSchedulePage() {
  const date = lpToday(),
    items = lpScheduleFor(date),
    recurring = lpSchedules;
  const done = items.filter((x) => x.done).length;
  const rows = items.length
    ? items
        .map(
          (x) =>
            `<div class="lp-schedule-row ${x.done ? "is-done" : ""}"><button class="lp-check ${x.done ? "checked" : ""}" onclick="lpSetScheduleDone('${x.id}','${date}',${!x.done})">${x.done ? "✓" : ""}</button><div class="lp-schedule-time">${lpEsc(x.time || "—")}</div><div class="lp-record-main"><strong>${lpEsc(x.title || x.text || "Schedule item")}</strong><small>${x.legacy ? "Existing daily plan" : `${lpEsc(x.repeat || "Once")} · ${lpScheduleStreak(x)} day streak`}${x.notes ? " · " + lpEsc(x.notes) : ""}</small></div>${!x.legacy ? `<button class="lp-mini" onclick="lpOpenForm('schedule','${x.id}')">Edit</button><button class="lp-icon-action" onclick="lpDeleteSchedule('${x.id}')">×</button>` : `<button class="lp-icon-action" onclick="lpDeleteLegacySchedule('${x.id}','${date}')">×</button>`}</div>`,
        )
        .join("")
    : lpEmpty(
        "Nothing scheduled today.",
        "Add a one-time or repeating item to build your routine.",
      );
  const library = recurring.length
    ? recurring
        .map(
          (x) =>
            `<div class="lp-record"><div class="lp-record-icon">◷</div><div class="lp-record-main"><strong>${lpEsc(x.title)}</strong><small>${lpEsc(x.time)} · ${lpEsc(x.repeat)} · Starts ${lpDate(x.startDate)}</small></div><button class="lp-mini" onclick="lpOpenForm('schedule','${x.id}')">Edit</button><button class="lp-icon-action" onclick="lpDeleteSchedule('${x.id}')">×</button></div>`,
        )
        .join("")
    : lpEmpty(
        "No routines yet.",
        "Create repeating schedule items just like habits.",
      );
  return `${lpPageHead("DAILY ROUTINE", "Schedule", "Plan recurring activities, mark them complete and build consistency.", lpBtn("+ Add schedule", "lpOpenForm('schedule')"))}<div class="lp-stats-grid">${lpStat("Today's items", items.length, "Scheduled for today", "◷")}${lpStat("Completed", `${done}/${items.length}`, items.length ? `${Math.round((done / items.length) * 100)}% complete` : "Nothing scheduled", "✓")}${lpStat("Repeating routines", recurring.length, "Saved schedule templates", "↻")}${lpStat("Completion", items.length ? `${Math.round((done / items.length) * 100)}%` : "—", "Today's consistency", "⌁")}</div><section class="card lp-card"><div class="lp-card-head">Today · ${lpDate(date)} <span class="lp-muted">${done}/${items.length}</span></div>${lpProgress(done, items.length)}<div class="lp-card-list">${rows}</div></section><section class="card lp-card"><div class="lp-card-head">My schedule routines <button class="lp-text-btn" onclick="lpOpenForm('schedule')">+ Add</button></div>${library}</section>`;
}

function lpPageHead(kicker, title, desc, action) {
  return `<div class="lp-page-head"><div><div class="slabel">${kicker}</div><h1>${title}</h1><p>${desc}</p></div>${action || ""}</div>`;
}

function lpUnifiedDashboard() {
  const selected = new Date(S.selDate || new Date());
  selected.setHours(12, 0, 0, 0);
  const date = lpISO(selected),
    isToday = date === lpToday(),
    plan = getDayPlan(selected),
    todos = plan.todos || [];
  const habits = S.habits.filter((h) => habitAllowedOnDate(h, selected)),
    habitDone = plan.habitsDone || [];
  const schedules = lpScheduleFor(date);
  const events = lpAllEvents().filter(
    (x) => !x.legacy && String(x.date || "").slice(0, 10) === date,
  );
  const agenda = [
    ...schedules.map((x) => ({
      ...x,
      kind: "routine",
      sortTime: x.time || "99:99",
    })),
    ...events.map((x) => ({
      ...x,
      kind: "event",
      sortTime: x.time || "99:99",
    })),
  ].sort((a, b) => String(a.sortTime).localeCompare(String(b.sortTime)));
  const goals = lpData.goals.filter((x) => x.status !== "done"),
    learning = lpData.learning.filter((x) => x.status !== "done");
  const month = date.slice(0, 7),
    workouts = lpData.workouts.filter(
      (x) => String(x.date || "").slice(0, 7) === month,
    );
  const minutes = workouts.reduce((n, x) => n + lpNum(x.duration), 0);
  const tx = lpAllTransactions().filter(
    (x) => String(x.date || "").slice(0, 7) === month,
  );
  const expense = tx
    .filter((x) => x.type === "expense")
    .reduce((n, x) => n + lpNum(x.amount), 0);
  const income = tx
    .filter((x) => x.type === "income")
    .reduce((n, x) => n + lpNum(x.amount), 0);
  const budget = lpNum(lpData.monthlyBudget),
    steps = lpNum(plan.steps),
    stepGoal = 10000;
  const todayName = selected.toLocaleDateString("en-US", { weekday: "long" });
  const todaySplit = lpFitnessSplit
    .filter((x) => x.day === todayName)
    .sort((a, b) => String(a.time || "").localeCompare(String(b.time || "")));
  const tasksDone = todos.filter((x) => x.isDone).length,
    habitsCompleted = habits.filter((h) => habitDone.includes(h.id)).length;
  const routineDone = schedules.filter((x) => x.done).length;
  const fitnessChecklistTotal = todaySplit.reduce(
    (n, x) =>
      n +
      (Array.isArray(x.checklist) && x.checklist.length
        ? x.checklist.length
        : 1),
    0,
  );
  const fitnessChecklistCompleted = todaySplit.reduce(
    (n, x) =>
      n +
      (Array.isArray(x.checklist) && x.checklist.length
        ? x.checklist.filter((_, i) => lpIsFitnessDone(x.id, date, i)).length
        : lpIsFitnessDone(x.id, date, -1)
          ? 1
          : 0),
    0,
  );
  const total =
    todos.length + habits.length + schedules.length + fitnessChecklistTotal;
  const completed =
    tasksDone + habitsCompleted + routineDone + fitnessChecklistCompleted;
  const percent = total ? Math.round((completed / total) * 100) : 0;
  const hour = new Date().getHours(),
    greeting =
      hour < 12
        ? "Good morning"
        : hour < 17
          ? "Good afternoon"
          : "Good evening";
  const dateLabel = selected.toLocaleDateString(undefined, {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  const agendaRows = agenda
    .map((x) => {
      if (x.kind === "event")
        return `<div class="lp-agenda-row"><span class="lp-agenda-time">${lpEsc(x.time || "All day")}</span><span class="lp-agenda-marker event">◆</span><div class="lp-agenda-main"><strong>${lpEsc(x.title || x.text || "Event")}</strong><small>Calendar event${x.notes ? " · " + lpEsc(x.notes) : ""}</small></div>${x.legacy ? "" : `<button class="lp-mini" onclick="lpOpenForm('event','${x.id}')">Edit</button>`}</div>`;
      return `<div class="lp-agenda-row ${x.done ? "is-done" : ""}"><span class="lp-agenda-time">${lpEsc(x.time || "Any time")}</span><button class="lp-check ${x.done ? "checked" : ""}" aria-label="Mark ${lpEsc(x.title || x.text)} ${x.done ? "not done" : "done"}" onclick="lpSetScheduleDone('${x.id}','${date}',${!x.done})">${x.done ? "✓" : ""}</button><div class="lp-agenda-main"><strong>${lpEsc(x.title || x.text || "Routine")}</strong><small>${x.legacy ? "Existing schedule" : "Routine"}${x.repeat ? " · " + lpEsc(x.repeat) : ""}${x.notes ? " · " + lpEsc(x.notes) : ""}</small></div>${!x.legacy ? `<button class="lp-mini" onclick="lpOpenForm('schedule','${x.id}')">Edit</button>` : ""}</div>`;
    })
    .join("");
  const todoRows = todos
    .map(
      (x) =>
        `<div class="lp-list-row"><button class="lp-check ${x.isDone ? "checked" : ""}" aria-label="Mark task ${lpEsc(x.text)} ${x.isDone ? "not done" : "done"}" onclick="lpToggleTodayTodo('${x.id}')">${x.isDone ? "✓" : ""}</button><div class="lp-row-main ${x.isDone ? "lp-line-done" : ""}"><strong>${lpEsc(x.text)}</strong></div><button class="lp-icon-action lp-remove-action" title="Remove task" aria-label="Remove task" onclick="lpDeleteTodayTodo('${x.id}')">×</button></div>`,
    )
    .join("");
  const habitRows = habits
    .map(
      (h) =>
        `<div class="lp-list-row"><button class="lp-check ${habitDone.includes(h.id) ? "checked" : ""}" aria-label="Mark habit ${lpEsc(h.name)} ${habitDone.includes(h.id) ? "not done" : "done"}" onclick="lpToggleTodayHabit('${h.id}')">${habitDone.includes(h.id) ? "✓" : ""}</button><div class="lp-row-main"><strong>${lpEsc(h.name)}</strong><small>${lpEsc(h.frequency || "Daily")} · ${h.currentStreak || 0} day streak</small></div><button class="lp-mini" onclick="openHabitModal('${h.id}')">Edit</button><button class="lp-icon-action lp-remove-action" title="Remove habit" aria-label="Remove habit" onclick="deleteHabit('${h.id}')">×</button></div>`,
    )
    .join("");
  const learningRows = learning
    .slice(0, 4)
    .map(
      (x) =>
        `<div class="lp-list-row"><button class="lp-check" aria-label="Complete ${lpEsc(x.title)}" onclick="lpToggleLearning('${x.id}')"></button><div class="lp-row-main"><strong>${lpEsc(x.title)}</strong><small>${lpEsc(x.subject || "Learning")}${x.due ? " · Due " + lpDate(x.due) : ""}</small></div><button class="lp-mini" onclick="lpOpenForm('learning','${x.id}')">Edit</button><button class="lp-icon-action lp-remove-action" title="Remove learning item" onclick="lpDelete('learning','${x.id}')">×</button></div>`,
    )
    .join("");
  const latestTx = tx
    .slice()
    .sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")))
    .slice(0, 2);
  const recentTx = latestTx
    .map(
      (t) =>
        `<div class="lp-list-row"><span class="lp-dot ${t.type === "income" ? "lp-blue" : ""}"></span><div class="lp-row-main"><strong>${lpEsc(t.note || t.description || t.category || "Transaction")}</strong><small>${lpDate(t.date)} · ${lpEsc(t.category || "Other")}</small></div><strong class="${t.type === "income" ? "lp-positive" : "lp-negative"}">${t.type === "income" ? "+" : "−"}${lpMoney(t.amount)}</strong></div>`,
    )
    .join("");
  const dailyJournal = lpData.journal.find(
    (j) => j.source === "daily-note" && j.date === date,
  );
  const journalBody = dailyJournal?.body || "";
  const splitLabel = todaySplit.length
    ? todaySplit.map((x) => lpEsc(x.title)).join(" · ")
    : "No workout planned today";
  return `<section class="lp-today-hero"><div class="lp-today-heading"><div><div class="slabel">HOME · YOUR DAY, AT A GLANCE</div><h1>${greeting}${S.profile?.fullName ? ", " + lpEsc(S.profile.fullName.split(" ")[0]) : ""}</h1><p>${dateLabel}</p></div><div class="lp-home-date-nav">${!isToday ? `<button class="lp-today-jump" onclick="goToday()" aria-label="Return to today">Today</button>` : ""}<button class="lp-mini" onclick="navDate(-1)" aria-label="Previous day">‹</button><button class="lp-today-date" onclick="openJumpDate()" aria-label="Choose date">${isToday ? "Today" : lpDate(date)} <span>⌄</span></button><button class="lp-mini" onclick="navDate(1)" aria-label="Next day" ${isToday ? "disabled" : ""}>›</button></div></div><div class="lp-today-progress"><div class="lp-today-progress-top"><strong>${isToday ? "Today's" : "Selected day's"} progress</strong><b>${percent}%</b></div><div class="lp-progress"><span style="width:${percent}%"></span></div><small>${completed} of ${total} items completed${total ? " · Keep going" : " · Add your first task to get started"}</small></div><div class="lp-today-actions"><button class="primary" onclick="openAddText('todos')"><span>＋</span> Task</button><button onclick="lpOpenForm('schedule')"><span>◷</span> Schedule</button><button onclick="openHabitModal()"><span>↻</span> Habit</button><button onclick="lpOpenForm('workout')"><span>↗</span> Workout</button></div></section>
      <div class="lp-today-layout"><div class="lp-today-main-column"><section class="card lp-card lp-today-card"><div class="lp-card-head"><span>${isToday ? "Today's" : "Selected day's"} agenda</span><button class="lp-text-btn" onclick="lpSetSection('today','Schedule')">Manage schedule →</button></div>${agendaRows ? `<div class="lp-agenda-list">${agendaRows}</div>` : lpEmpty("Nothing scheduled yet.", "Add a routine or calendar event to plan your day.")}<button class="lp-add-inline" onclick="lpOpenForm('schedule')">＋ Add to schedule</button></section>
        <section class="card lp-card lp-today-card"><div class="lp-card-head"><span>Tasks</span><span class="lp-card-count">${tasksDone}/${todos.length} done</span></div>${todoRows || lpEmpty("No tasks for today.", "Add the important things you want to finish.")}<button class="lp-add-inline" onclick="openAddText('todos')">＋ Add a task</button></section>
        <section class="card lp-card lp-today-card"><div class="lp-card-head"><span>Habits</span><span class="lp-card-head-actions"><span class="lp-card-count">${habitsCompleted}/${habits.length} done</span><button class="lp-text-btn" onclick="lpSetSection('today','Habits')">Manage habits →</button></span></div>${habitRows || lpEmpty("No habits set up yet.", "Create a daily or weekly habit to track consistency.")}<button class="lp-add-inline" onclick="openHabitModal()">＋ Add a habit</button></section>
        <section class="card lp-card lp-today-card"><div class="lp-card-head"><span>Learning</span><span class="lp-card-count">${learning.length} in progress</span></div>${learningRows || lpEmpty("No active learning items.", "Add a course, book or skill you want to work on.")}<button class="lp-add-inline" onclick="lpOpenForm('learning')">＋ Add learning item</button><button class="lp-text-btn" onclick="lpSetSection('growth','Learning')">Open learning list →</button></section></div><div class="lp-today-side-column">
        <section class="card lp-card lp-today-card lp-manage-card"><div class="lp-card-head"><span>Fitness</span><button class="lp-text-btn" onclick="lpSetSection('growth','Fitness')">Details →</button></div><div class="lp-manage-metrics"><div><strong>${steps.toLocaleString("en-IN")}</strong><small>Steps today</small></div><div><strong>${workouts.length}</strong><small>Workouts this month</small></div><div><strong>${minutes} min</strong><small>Training this month</small></div></div><div class="lp-steps-control lp-today-steps"><input aria-label="Today's steps" type="number" min="0" max="99999" value="${steps || ""}" placeholder="Steps" onchange="lpSetFitnessSteps(this.value)"><span>/ ${stepGoal.toLocaleString("en-IN")}</span></div><div class="lp-progress"><span style="width:${Math.min(100, (steps / stepGoal) * 100)}%"></span></div><div class="lp-today-split"><strong>${todaySplit.length ? "Today's workout" : "Training plan"}</strong><small>${splitLabel}</small></div>${todaySplit.map((x) => lpFitnessChecklistBlock(x, date)).join("")}<div class="lp-inline-actions"><button class="lp-mini" onclick="lpOpenForm('workout')">＋ Log workout</button><button class="lp-mini" onclick="lpOpenForm('fitnessSchedule',null,'${todayName}')">＋ Plan session</button><button class="lp-mini" onclick="lpSetSection('growth','Fitness')">Edit split</button></div></section>
        <section class="card lp-card lp-today-card lp-manage-card"><div class="lp-card-head"><span>Finance</span><button class="lp-text-btn" onclick="lpSetSection('reports','Finance')">Details →</button></div><div class="lp-manage-metrics"><div><strong>${lpMoney(income)}</strong><small>Income this month</small></div><div><strong>${lpMoney(expense)}</strong><small>Expenses this month</small></div><div><strong>${budget ? lpMoney(budget - expense) : "Not set"}</strong><small>${budget ? "Budget remaining" : "Monthly budget"}</small></div></div>${budget ? `<div class="lp-progress"><span style="width:${Math.min(100, (expense / budget) * 100)}%"></span></div>` : `<p class="lp-muted lp-compact-hint">Set a monthly budget to track spending.</p>`}${recentTx || `<p class="lp-muted lp-compact-hint">No transactions recorded this month.</p>`}<div class="lp-inline-actions"><button class="lp-mini" onclick="lpOpenForm('transaction',null,'expense')">＋ Expense</button><button class="lp-mini" onclick="lpOpenForm('transaction',null,'income')">＋ Income</button><button class="lp-mini" onclick="lpOpenForm('budget')">Budget</button></div></section>
        <section class="card lp-card lp-today-card"><div class="lp-card-head"><span>Journal · ${isToday ? "Today's" : "Selected day's"} entry</span><button class="lp-text-btn" onclick="lpSetSection('growth','Journal')">All entries →</button></div><p class="lp-muted">Write about your day. This saves directly as a Journal entry.</p><textarea class="lp-day-notes" aria-label="Today's journal entry" placeholder="What happened today? What did you learn? What do you want to remember?" oninput="lpSaveDayNotes(this.value,'${date}')">${lpEsc(journalBody)}</textarea><div class="lp-journal-save-hint">Auto-saved to Journal</div></section>
        <section class="card lp-card lp-today-card"><div class="lp-card-head"><span>Goals to keep in view</span><button class="lp-text-btn" onclick="lpSetSection('growth','Goals')">All goals →</button></div>${
          goals
            .slice(0, 3)
            .map(
              (g) =>
                `<div class="lp-list-row"><span class="lp-dot"></span><div class="lp-row-main"><strong>${lpEsc(g.title)}</strong><small>${lpNum(g.current)} / ${lpNum(g.target)} ${lpEsc(g.unit || "")}</small>${lpProgress(lpNum(g.current), lpNum(g.target))}</div></div>`,
            )
            .join("") || `<p class="lp-muted">No active goals yet.</p>`
        }</section></div></div>`;
}
const lpSections = {
  today: ["Overview", "Habits", "Schedule", "Calendar"],
  growth: ["Goals", "Fitness", "Learning", "Journal"],
  reports: ["Analytics", "Finance", "Insights"],
  profile: ["Profile"],
};
const lpSectionViews = {
  Overview: () => lpUnifiedDashboard(),
  Habits: () => lpHabitDashboard(),
  Schedule: () => lpSchedulePage(),
  Calendar: () => lpCalendar(),
  Goals: () => lpGoals(),
  Fitness: () => lpFitness(),
  Learning: () => lpLearning(),
  Analytics: () => lpAnalytics(),
  Journal: () => lpJournal(),
  Finance: () => lpFinance(),
  Insights: () => lpComprehensiveInsights(),
  Profile: () => vProfile(),
};
window.lpSetSection = (group, section) => {
  S.tab = group;
  S._lpSubtab = section;
  if (group === "today" && section === "Habits") S.selDate = new Date();
  render();
};
function lpGroupPage(group) {
  const list = lpSections[group],
    section = list.includes(S._lpSubtab) ? S._lpSubtab : list[0];
  S._lpSubtab = section;
  if (group === "profile")
    return `<div class="lp-section-content">${lpSectionViews.Profile()}</div>`;
  if (group === "today") {
    if (section === "Overview")
      return `<div class="lp-section-content">${lpUnifiedDashboard()}</div>`;
    return `<div class="lp-back-row"><button onclick="lpSetSection('today','Overview')">← Back to Today</button></div><div class="lp-section-content">${lpSectionViews[section]()}</div>`;
  }
  return `<div class="lp-section-nav" role="navigation" aria-label="${group} sections">${list.map((x) => `<button class="${section === x ? "active" : ""}" onclick="lpSetSection('${group}','${x}')">${x}</button>`).join("")}</div><div class="lp-section-content">${lpSectionViews[section]()}</div>`;
}
const lpViews = {
  today: () => lpGroupPage("today"),
  growth: () => lpGroupPage("growth"),
  reports: () => lpGroupPage("reports"),
  profile: () => lpGroupPage("profile"),
};
const lpOldRenderContent = renderContent;
renderContent = function () {
  if (!lpViews[S.tab]) return lpOldRenderContent();
  const el = document.getElementById("content");
  el.className = `density-${S.density}`;
  el.innerHTML = `<div class="page lp-page">${lpViews[S.tab]()}</div>`;
  renderModal();
};
