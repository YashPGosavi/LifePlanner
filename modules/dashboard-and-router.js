/* Habit matrix upgrades and final tab/router overrides. */
"use strict";

// Seven-day habit matrix with date-specific check-ins. The existing habit
// streak calculator remains the source of truth and is recalculated on tap.
window.lpToggleHabitDate = (id, date) => {
  S.selDate = new Date(date + "T12:00:00");
  toggleHabitDay(id);
};
function lpHabitMatrixView() {
  const base = lpHabitDashboard(),
    today = new Date();
  today.setHours(12, 0, 0, 0);
  const monday = new Date(today);
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(monday);
    d.setDate(d.getDate() + i);
    return {
      date: lpISO(d),
      label: d.toLocaleDateString(undefined, { weekday: "short" }),
      day: d,
    };
  });
  const matrix = S.habits.length
    ? `<div class="lp-habit-matrix-wrap"><table class="lp-habit-matrix"><thead><tr><th>Habit</th>${days.map((x) => `<th>${x.label}<small>${x.day.getDate()}</small></th>`).join("")}</tr></thead><tbody>${S.habits
        .map(
          (h) =>
            `<tr><th>${lpEsc(h.emoji || "↻")} ${lpEsc(h.name)}</th>${days
              .map((x) => {
                const allowed =
                    habitAllowedOnDate(h, x.day) && x.date <= lpToday(),
                  done = (getDayPlan(x.day).habitsDone || []).includes(h.id);
                return `<td><button class="lp-matrix-check ${done ? "checked" : ""}" ${allowed ? `onclick="lpToggleHabitDate('${h.id}','${x.date}')"` : "disabled"} aria-label="${lpEsc(h.name)} ${x.date}">${done ? "✓" : allowed ? "·" : "—"}</button></td>`;
              })
              .join("")}</tr>`,
        )
        .join("")}</tbody></table></div>`
    : lpEmpty(
        "No habits to display.",
        "Add a habit to start your weekly check-in matrix.",
      );
  return base.replace(
    '</section><section class="card lp-card"><div class="lp-card-head"><span>My habits',
    `</section><section class="card lp-card"><div class="lp-card-head">7-day habit matrix</div>${matrix}</section><section class="card lp-card"><div class="lp-card-head"><span>My habits`,
  );
}
window.lpFilterPlannerRows = (query, filter) => {
  const q = String(query || "").toLowerCase(),
    f = String(filter || "all").toLowerCase();
  document.querySelectorAll(".lp-dashboard-filter-target").forEach((el) => {
    const txt = (el.textContent || "").toLowerCase(),
      done =
        el.classList.contains("is-done") ||
        !!el.querySelector(".lp-check.checked");
    const statusOk =
      f === "all" ||
      (f === "completed" && done) ||
      (f === "pending" && !done) ||
      txt.includes(f);
    el.style.display = txt.includes(q) && statusOk ? "" : "none";
  });
};
function lpWithCommonFilter(html, kind) {
  const bar = `<div class="lp-dashboard-filter"><input type="search" placeholder="Search ${kind}…" aria-label="Search ${kind}" oninput="lpFilterPlannerRows(this.value,this.parentElement.querySelector('select').value)"><select aria-label="Filter ${kind}" onchange="lpFilterPlannerRows(this.parentElement.querySelector('input').value,this.value)">${(kind === "habits" ? ["all", "completed", "pending", "Daily", "Weekdays", "Weekends"] : ["all", "completed", "pending", "Daily", "Weekdays", "Weekends", "Weekly", "Once"]).map((x) => `<option value="${x}">${x === "all" ? "All categories" : x[0].toUpperCase() + x.slice(1)}</option>`).join("")}</select></div>`;
  const start = html.indexOf('<div class="lp-stats-grid"');
  if (start < 0) return html;
  const tokens = /<\/?div\b[^>]*>/g;
  tokens.lastIndex = start;
  let depth = 0,
    match,
    end = -1;
  while ((match = tokens.exec(html))) {
    if (/^<\//i.test(match[0])) depth--;
    else depth++;
    if (depth === 0) {
      end = tokens.lastIndex;
      break;
    }
  }
  if (end < 0) return html;
  return (
    html.slice(0, end) +
    bar +
    html
      .slice(end)
      .replace(
        /class="lp-schedule-row/g,
        'class="lp-dashboard-filter-target lp-schedule-row',
      )
      .replace(
        /class="lp-record(?=[ "])/g,
        'class="lp-dashboard-filter-target lp-record',
      )
  );
}
const lpOriginalHabitView = lpSectionViews.Habits,
  lpOriginalScheduleView = lpSectionViews.Schedule;
lpSectionViews.Habits = () => lpWithCommonFilter(lpHabitMatrixView(), "habits");
lpSectionViews.Schedule = () =>
  lpWithCommonFilter(lpOriginalScheduleView(), "schedule");

// Four clear destinations: today planning, personal growth, reports, and account settings.
TABS.splice(
  0,
  TABS.length,
  {
    id: "today",
    group: "today",
    section: "Overview",
    label: "Today",
    icon: lpIcon.dashboard,
  },
  {
    id: "growth",
    group: "growth",
    section: "Goals",
    label: "Growth",
    icon: lpIcon.goals,
  },
  {
    id: "reports",
    group: "reports",
    section: "Analytics",
    label: "Reports",
    icon: lpIcon.analytics,
  },
  {
    id: "profile",
    group: "profile",
    section: "Profile",
    label: "Profile",
    icon: SVG_ICONS.profile,
  },
);
window.switchTab = (id) => {
  const tab = TABS.find((t) => t.id === id);
  if (!tab) return;
  S.tab = tab.group;
  S._lpSubtab = tab.section;
  S.modal = null;
  render();
};
lpSectionViews.Finance = lpFinanceView;
lpSectionViews.Fitness = lpFitnessView;
lpSectionViews.Insights = lpInsightsView;
// Keep old secondary destinations reachable from their relevant core view.
const lpOldSetSection = window.lpSetSection;
window.lpSetSection = (group, section) => {
  S.tab = group;
  S._lpSubtab = section;
  render();
};
const lpRenderContentBeforeUnified = renderContent;
renderContent = function () {
  lpPersistUnified();
  lpRenderContentBeforeUnified();
  const page = document.querySelector(".lp-page");
  if (page && S._lpSubtab === "Overview") {
    const main = page.querySelector(".lp-today-main-column"),
      side = page.querySelector(".lp-today-side-column");
    const habitCard = main?.children?.[2];
    if (habitCard && side) side.prepend(habitCard);
    const hero = page.querySelector(".lp-today-hero");
    if (hero && !hero.querySelector(".lp-status-strip")) {
      const selected = new Date(S.selDate || new Date());
      selected.setHours(12, 0, 0, 0);
      const selectedKey = lpISO(selected),
        plan = getDayPlan(selected),
        tasks = plan.todos || [],
        due = S.habits.filter((h) => habitAllowedOnDate(h, selected)),
        habitDone = due.filter((h) =>
          (plan.habitsDone || []).includes(h.id),
        ).length;
      const day = selected.toLocaleDateString("en-US", { weekday: "long" }),
        sessions = lpFitnessSplit.filter((x) => x.day === day);
      let total = 0,
        done = 0;
      sessions.forEach((x) => {
        const n = x.checklist?.length || 1;
        total += n;
        for (let i = 0; i < n; i++)
          if (lpIsFitnessDone(x.id, selectedKey, x.checklist?.length ? i : -1))
            done++;
      });
      const strip = document.createElement("div");
      strip.className = "lp-status-strip";
      strip.innerHTML = `<span>Tasks <b>${tasks.filter((x) => x.isDone).length}/${tasks.length}</b></span><span>Habits <b>${habitDone}/${due.length}</b></span><span>Workout <b>${total ? Math.round((done / total) * 100) : 0}%</b></span>`;
      hero.appendChild(strip);
    }
  }
};

// Keep the existing renderer and its global inline-handler contract intact,
// while loading each active route's HTML/CSS/JS fragment on demand.
const lpRenderWithViewFragments = renderContent;
renderContent = function () {
  lpRenderWithViewFragments();
  const groups = {
    today: {
      Overview: "overview",
      Habits: "habits",
      Schedule: "schedule",
      Calendar: "calendar",
    },
    growth: {
      Goals: "goals",
      Fitness: "fitness",
      Learning: "learning",
      Journal: "journal",
    },
    reports: {
      Analytics: "analytics",
      Finance: "finance",
      Insights: "insights",
    },
    profile: { Profile: "profile" },
  };
  const view = groups[S.tab]?.[S._lpSubtab] || "overview";
  const target = document.getElementById("content");
  if (target && window.LPViewLoader) LPViewLoader.mount(view, target);
};

// Migrate the selected tab only; all existing planner records remain untouched.
const oldTabMap = {
  daily: ["today", "Overview"],
  dashboard: ["today", "Overview"],
  planner: ["today", "Overview"],
  habits: ["today", "Habits"],
  weekly: ["reports", "Analytics"],
  monthly: ["today", "Calendar"],
  annual: ["reports", "Analytics"],
  insights: ["reports", "Insights"],
  finance: ["reports", "Finance"],
  more: ["reports", "Analytics"],
  journal: ["growth", "Journal"],
  profile: ["profile", "Profile"],
};
if (oldTabMap[S.tab]) {
  const [tab, sub] = oldTabMap[S.tab];
  S.tab = tab;
  if (sub) S._lpSubtab = sub;
}
if (!["today", "growth", "reports", "profile"].includes(S.tab)) S.tab = "today";
S.tab = "today";
S._lpSubtab = "Overview";
if (S.profile) render();
