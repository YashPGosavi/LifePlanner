/* Shared planner data, formatting helpers and routine persistence. Classic script: shares script.js globals. */
"use strict";

const LP_KEY = "lp_v2_data";
const lpDefault = () => ({
  goals: [],
  workouts: [],
  learning: [],
  journal: [],
  transactions: [],
  events: [],
  monthlyBudget: 0,
  budgetsByPeriod: {},
});
let lpData;
try {
  const saved = JSON.parse(localStorage.getItem(LP_KEY) || "null");
  lpData = {
    ...lpDefault(),
    ...(saved && typeof saved === "object" ? saved : {}),
  };
  [
    "goals",
    "workouts",
    "learning",
    "journal",
    "transactions",
    "events",
  ].forEach((k) => {
    if (!Array.isArray(lpData[k])) lpData[k] = [];
  });
  if (
    !lpData.budgetsByPeriod ||
    typeof lpData.budgetsByPeriod !== "object" ||
    Array.isArray(lpData.budgetsByPeriod)
  )
    lpData.budgetsByPeriod = {};
} catch {
  lpData = lpDefault();
}

const lpSave = () => {
  try {
    localStorage.setItem(LP_KEY, JSON.stringify(lpData));
  } catch (e) {
    alert("Could not save locally. Your browser storage may be full.");
  }
};
const lpId = () =>
  "lp_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const lpEsc = (value) =>
  String(value ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const lpToday = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
const lpDate = (value) => {
  if (!value) return "No date";
  const d = new Date(String(value).length === 10 ? value + "T12:00:00" : value);
  return Number.isNaN(d.getTime())
    ? "No date"
    : d.toLocaleDateString(undefined, {
        day: "numeric",
        month: "short",
        year: "numeric",
      });
};
const lpMoney = (n) =>
  "₹" + (Number(n) || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 });
const lpNum = (n) => (Number.isFinite(Number(n)) ? Number(n) : 0);
const lpIcon = {
  dashboard:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="8" height="8" rx="1.5"/><rect x="13" y="3" width="8" height="5" rx="1.5"/><rect x="13" y="10" width="8" height="11" rx="1.5"/><rect x="3" y="13" width="8" height="8" rx="1.5"/></svg>',
  goals:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/></svg>',
  fitness:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8v8M3 10v4M18 8v8M21 10v4M6 12h12"/></svg>',
  learning:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 5.5A2.5 2.5 0 0 1 5.5 3H12v18H5.5A2.5 2.5 0 0 0 3 23zM21 5.5A2.5 2.5 0 0 0 18.5 3H12v18h6.5A2.5 2.5 0 0 1 21 23z"/></svg>',
  journal:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 3h14v18H5zM8 7h8M8 11h8M8 15h5"/></svg>',
  finance:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="15" rx="2"/><path d="M3 9h18M7 15h4"/></svg>',
  calendar:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/></svg>',
  analytics:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>',
};

const moduleTabs = [
  ["today", "Today"],
  ["growth", "Growth"],
  ["reports", "Reports"],
];
const primaryIcons = {
  today: lpIcon.dashboard,
  growth: lpIcon.goals,
  reports: lpIcon.analytics,
};
TABS.splice(
  0,
  TABS.length,
  ...moduleTabs.map(([id, label]) => ({ id, label, icon: primaryIcons[id] })),
);

const lpCard = (title, body, extra = "") =>
  `<section class="card lp-card ${extra}"><div class="lp-card-head">${title}</div>${body}</section>`;
const lpEmpty = (message, hint = "Add your first item to get started.") =>
  `<div class="lp-empty"><div>${message}</div><small>${hint}</small></div>`;
const lpBtn = (label, action, primary = true) =>
  `<button class="btn ${primary ? "btn-a" : "btn-g"}" onclick="${action}">${label}</button>`;
const lpField = (
  label,
  name,
  type = "text",
  value = "",
  placeholder = "",
  required = false,
  step = "",
) =>
  `<label class="lp-field"><span>${label}</span><input name="${name}" type="${type}" value="${lpEsc(value)}" placeholder="${lpEsc(placeholder)}" ${required ? "required" : ""} ${step ? `step="${step}"` : ""}></label>`;
const lpArea = (label, name, value = "", placeholder = "") =>
  `<label class="lp-field"><span>${label}</span><textarea name="${name}" rows="4" placeholder="${lpEsc(placeholder)}">${lpEsc(value)}</textarea></label>`;
const lpSelect = (label, name, options, value) =>
  `<label class="lp-field"><span>${label}</span><select name="${name}">${options.map((o) => `<option value="${lpEsc(o)}" ${o === value ? "selected" : ""}>${lpEsc(o)}</option>`).join("")}</select></label>`;
const lpProgress = (value, max, color = "var(--accent)") => {
  const pct = max > 0 ? Math.max(0, Math.min(100, (value / max) * 100)) : 0;
  return `<div class="lp-progress"><span style="width:${pct}%;background:${color}"></span></div>`;
};
const lpStat = (label, value, sub, icon) =>
  `<div class="lp-stat"><div class="lp-stat-top"><span>${icon}</span><small>${label}</small></div><strong>${value}</strong><em>${sub || ""}</em></div>`;
const lpSorted = (arr, key = "createdAt") =>
  [...arr].sort((a, b) =>
    String(b[key] || "").localeCompare(String(a[key] || "")),
  );

function lpTodayPlan() {
  try {
    return getDayPlan(new Date());
  } catch {
    return { todos: [], scheduleItems: [], moneyEntries: [] };
  }
}
// Bring older daily-plan notes into Journal once, without deleting the original records.
function lpMigrateDailyNotesToJournal() {
  let changed = false;
  Object.entries(S.dayPlans || {}).forEach(([date, plan]) => {
    const body = String(plan?.notes || "").trim();
    if (
      !body ||
      lpData.journal.some(
        (entry) => entry.source === "daily-note" && entry.date === date,
      )
    )
      return;
    lpData.journal.push({
      id: lpId(),
      date,
      title: "Daily reflection",
      body,
      tags: "Daily note",
      source: "daily-note",
      createdAt: new Date(date + "T12:00:00").toISOString(),
    });
    changed = true;
  });
  if (changed) lpSave();
}
lpMigrateDailyNotesToJournal();
function lpAllTransactions() {
  const old = [];
  Object.entries(S.dayPlans || {}).forEach(([day, p]) =>
    (p.moneyEntries || []).forEach((e) =>
      old.push({
        ...e,
        date: day,
        legacy: true,
        id: e.id || `${day}_${e.amount}_${e.description || e.note || ""}`,
      }),
    ),
  );
  return [...lpData.transactions.map((t) => ({ ...t, legacy: false })), ...old];
}
function lpAllEvents() {
  const old = [];
  Object.entries(S.dayPlans || {}).forEach(([day, p]) =>
    (p.scheduleItems || []).forEach((e) =>
      old.push({
        ...e,
        date: day,
        legacy: true,
        id: e.id || `${day}_${e.time}_${e.text}`,
      }),
    ),
  );
  return [...lpData.events.map((e) => ({ ...e, legacy: false })), ...old];
}
