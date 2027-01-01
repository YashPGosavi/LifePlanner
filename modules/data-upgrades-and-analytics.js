/* Unified snapshot persistence and one-time starter data. */
"use strict";

// ── v8 implementation upgrades ───────────────────────────────────────────
// Keep the established keys as the source of truth and publish a unified,
// versioned snapshot for portability and future migrations.
const LP_UNIFIED_KEY = "lifePlannerData_v1";
const lpReadSafe = key => { try { return JSON.parse(localStorage.getItem(key) || "null"); } catch { return null; } };
function lpPersistUnified() {
  const snapshot = {
    version: 1, updatedAt: new Date().toISOString(),
    schedule: { dayPlans: S.dayPlans || {}, templates: lpSchedules, done: lpScheduleDone },
    habits: S.habits || [], profile: S.profile || {},
    fitness: { split: lpFitnessSplit, done: lpFitnessDone, workouts: lpData.workouts },
    finance: { transactions: lpAllTransactions(), monthlyBudget: lpData.monthlyBudget, budgetsByPeriod: lpData.budgetsByPeriod || {} },
    goals: lpData.goals, journal: lpData.journal, learning: lpData.learning,
    legacyKeys: {
      lp_dayPlans: lpReadSafe("lp_dayPlans"), lp_habits: lpReadSafe("lp_habits"),
      lp_v2_data: lpReadSafe(LP_KEY), lp_fitness_split: lpReadSafe(LP_FITNESS_SPLIT_KEY),
      lp_fitness_split_done: lpReadSafe(LP_FITNESS_DONE_KEY),
      lp_schedule_templates: lpReadSafe(LP_SCHEDULE_KEY), lp_schedule_done: lpReadSafe(LP_SCHEDULE_DONE_KEY)
    }
  };
  try { localStorage.setItem(LP_UNIFIED_KEY, JSON.stringify(snapshot)); } catch (e) { console.warn("Unified snapshot could not be saved", e); }
}

// A one-time, clearly synthetic starter dataset gives an empty first launch
// useful examples. Existing user data is never overwritten or duplicated.
function lpSeedStarterData() {
  if (localStorage.getItem("lp_seed_v1") === "done") return;
  const hasData = (S.habits || []).length || Object.keys(S.dayPlans || {}).length ||
    lpData.goals.length || lpData.workouts.length || lpData.transactions.length || lpSchedules.length || lpFitnessSplit.length;
  if (hasData) { localStorage.setItem("lp_seed_v1", "done"); return; }
  const today = new Date(); today.setHours(12, 0, 0, 0);
  const iso = d => lpISO(d);
  const habits = [
    { id: lpId(), name: "Morning walk", emoji: "🚶", frequency: "Daily", currentStreak: 0, longestStreak: 0 },
    { id: lpId(), name: "Read for 20 minutes", emoji: "📚", frequency: "Daily", currentStreak: 0, longestStreak: 0 },
    { id: lpId(), name: "Drink enough water", emoji: "💧", frequency: "Daily", currentStreak: 0, longestStreak: 0 }
  ];
  S.habits = habits; saveHabits();
  const split = [
    { id: lpId(), day: "Monday", title: "Upper A", time: "07:00", checklist: ["Bench press — 3 × 8", "Lat pulldown — 3 × 10", "Shoulder press — 3 × 10"] },
    { id: lpId(), day: "Tuesday", title: "Lower A", time: "07:00", checklist: ["Goblet squat — 3 × 10", "Romanian deadlift — 3 × 10", "Calf raises — 3 × 15"] },
    { id: lpId(), day: "Wednesday", title: "Zone 2 Cardio", time: "07:00", checklist: ["Brisk walk or cycling — 30 min"] },
    { id: lpId(), day: "Thursday", title: "Upper B", time: "07:00", checklist: ["Incline press — 3 × 10", "Seated row — 3 × 10", "Lateral raise — 3 × 12"] },
    { id: lpId(), day: "Friday", title: "Lower B", time: "07:00", checklist: ["Split squat — 3 × 8", "Hip hinge — 3 × 10", "Plank — 3 × 30 sec"] },
    { id: lpId(), day: "Saturday", title: "Active Recovery", time: "08:00", checklist: ["Easy walk — 20 min", "Mobility — 10 min"] }
  ];
  lpFitnessSplit = split; lpSaveFitnessSplit();
  lpData.goals.push({ id: lpId(), title: "Build a consistent fitness routine", category: "Health", current: 2, target: 12, unit: "weeks", status: "active", createdAt: iso(today) });
  lpData.goals.push({ id: lpId(), title: "Read 6 books", category: "Learning", current: 1, target: 6, unit: "books", status: "active", createdAt: iso(today) });
  lpData.learning.push({ id: lpId(), title: "JavaScript fundamentals", subject: "Programming", status: "active", createdAt: iso(today) });
  for (let offset = 59; offset >= 0; offset--) {
    const d = new Date(today); d.setDate(d.getDate() - offset); const key = iso(d);
    const todos = [{ id: lpId(), text: "Plan the day", isDone: offset % 7 !== 0 }, { id: lpId(), text: "Focused learning session", isDone: offset % 5 !== 0 }];
    const habitsDone = habits.filter((h, i) => (offset + i) % 6 !== 0).map(h => h.id);
    S.dayPlans[key] = { date: key, todos, habitsDone, steps: offset % 4 === 0 ? 4200 : offset % 3 === 0 ? 7800 : 6100, scheduleItems: [], moneyEntries: [], notes: "" };
    if (offset % 2 === 0) lpData.transactions.push({ id: lpId(), date: key, type: "expense", amount: [120, 240, 85, 310][offset % 4], category: ["Food", "Transport", "Groceries", "Health"][offset % 4], necessity: offset % 4 === 0 ? "non-essential" : "essential", note: "Sample daily expense", sample: true });
    if (offset === 30 || offset === 10) lpData.transactions.push({ id: lpId(), date: key, type: "income", amount: 18000, category: "Salary", note: "Sample income", sample: true });
    if (offset % 3 === 0) lpData.workouts.push({ id: lpId(), date: key, type: "Walking", duration: 25, distance: 2.1, notes: "Sample activity", sample: true });
    if (offset % 10 === 0) lpData.journal.push({ id: lpId(), date: key, title: "Daily reflection", body: "Sample entry: record one thing that went well and one thing to improve.", sample: true });
  }
  savePlans(); lpSave(); if (typeof recalculateAllStreaks === "function") recalculateAllStreaks(); localStorage.setItem("lp_seed_v1", "done");
}
lpSeedStarterData();

// Date helpers: all Insights windows are rolling 7/30/90/365-day windows.
function lpRollingRange(period) {
  const span = ({ daily: 1, weekly: 7, monthly: 30, quarterly: 90, annual: 365 })[period] || 30;
  const end = new Date(); end.setHours(12, 0, 0, 0);
  const start = new Date(end); start.setDate(start.getDate() - span + 1);
  return { start, end, span };
}
lpPeriodRange = lpRollingRange;

// Finance has independent period controls and a transaction ledger backed by
// the same transaction collection used by Today and Insights.
let lpFinancePeriod = "monthly";
let lpFinanceLedgerExpanded = false;
let lpFinanceCustomStart = "", lpFinanceCustomEnd = "";
function lpFinanceRange(period) {
  if (period === "custom" && lpFinanceCustomStart && lpFinanceCustomEnd) return { start: new Date(`${lpFinanceCustomStart}T12:00:00`), end: new Date(`${lpFinanceCustomEnd}T12:00:00`) };
  return lpRollingRange(period === "custom" ? "monthly" : period);
}
window.lpSetFinancePeriod = p => {
  lpFinancePeriod = p;
  if (p === "custom" && (!lpFinanceCustomStart || !lpFinanceCustomEnd)) { const { start, end } = lpRollingRange("monthly"); lpFinanceCustomStart = lpISO(start); lpFinanceCustomEnd = lpISO(end); }
  renderContent();
};
window.lpSetFinanceRange = (startValue, endValue) => {
  const start = String(startValue || "").slice(0, 10), end = String(endValue || "").slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(start) || !/^\d{4}-\d{2}-\d{2}$/.test(end) || start > end) { alert("Choose a valid start date that is on or before the end date."); return; }
  lpFinanceCustomStart = start; lpFinanceCustomEnd = end; lpFinancePeriod = "custom"; lpFinanceLedgerExpanded = false; renderContent();
};
window.lpToggleFinanceLedger = () => { lpFinanceLedgerExpanded = !lpFinanceLedgerExpanded; renderContent(); };
window.lpSaveFinanceBudget = () => {
  const field = document.getElementById("lpFinanceBudgetAmount"), amount = Number(field?.value);
  if (!Number.isFinite(amount) || amount < 0) { alert("Enter a budget amount of zero or more."); return; }
  lpData.monthlyBudget = amount;
  lpSave(); renderContent();
};
function lpFinanceView() {
  const { start, end } = lpFinanceRange(lpFinancePeriod), span = Math.round((end - start) / 86400000) + 1, keys = new Set();
  for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) keys.add(lpISO(d));
  const all = lpAllTransactions().filter(t => keys.has(String(t.date || "").slice(0, 10))).sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")));
  const incomeRows = all.filter(t => t.type === "income"), expenseRows = all.filter(t => t.type === "expense");
  const income = incomeRows.reduce((n, t) => n + lpNum(t.amount), 0), expense = expenseRows.reduce((n, t) => n + lpNum(t.amount), 0), net = income - expense;
  const periodBudget = lpNum(lpData.monthlyBudget), budgetRemaining = periodBudget - expense;
  const budgetCard = `<section class="card lp-card lp-finance-budget"><div class="lp-card-head"><span>Global budget</span><span class="lp-card-count">${periodBudget ? `${Math.round(expense / periodBudget * 100)}% of budget used` : "Not set"}</span></div><div class="lp-finance-budget-form"><label class="lp-field" for="lpFinanceBudgetAmount">Budget amount (₹)<input id="lpFinanceBudgetAmount" type="number" min="0" step="0.01" value="${periodBudget || ""}" placeholder="Enter a budget amount"></label><button class="btn btn-g" onclick="lpSaveFinanceBudget()">Save budget</button></div>${periodBudget ? `<div class="lp-progress"><span style="width:${Math.min(100, expense / periodBudget * 100)}%;background:${budgetRemaining < 0 ? "var(--red)" : "var(--accent)"}"></span></div><div class="lp-progress-label"><strong>${lpMoney(expense)} spent · ${lpDate(lpISO(start))} – ${lpDate(lpISO(end))}</strong><span>${budgetRemaining >= 0 ? `${lpMoney(budgetRemaining)} remaining` : `${lpMoney(Math.abs(budgetRemaining))} over budget`}</span></div>` : `<p class="lp-muted">This global budget is compared with spending in the selected date range.</p>`}</section>`;
  const prevEnd = new Date(start); prevEnd.setDate(prevEnd.getDate() - 1); const prevStart = new Date(prevEnd); prevStart.setDate(prevStart.getDate() - span + 1); const prevKeys = new Set(); for (let d = new Date(prevStart); d <= prevEnd; d.setDate(d.getDate() + 1)) prevKeys.add(lpISO(d));
  const prev = lpAllTransactions().filter(t => prevKeys.has(String(t.date || "").slice(0, 10)));
  const prevExpense = prev.filter(t => t.type === "expense").reduce((n, t) => n + lpNum(t.amount), 0);
  const delta = prevExpense ? `${expense >= prevExpense ? "+" : ""}${Math.round((expense - prevExpense) / prevExpense * 100)}% vs previous` : expense ? "No previous-period data" : "No change";
  const savingsRate = income ? Math.round(net / income * 100) : 0;
  const cats = {}; expenseRows.forEach(t => { const c = t.category || "Other"; cats[c] = (cats[c] || 0) + lpNum(t.amount); });
  const catRows = Object.entries(cats).sort((a, b) => b[1] - a[1]), maxCat = Math.max(1, ...catRows.map(x => x[1]));
  const palette = ["var(--accent)", "var(--blue)", "var(--yellow)", "var(--purple)", "var(--pink)", "var(--orange)"];
  let angle = 0; const donutStops = catRows.map(([name, value], i) => { const from = angle; angle += expense ? value / expense * 360 : 0; return `${palette[i % palette.length]} ${from}deg ${angle}deg`; }).join(",");
  const essential = expenseRows.filter(t => t.necessity === "essential").reduce((n, t) => n + lpNum(t.amount), 0), nonessential = expenseRows.filter(t => t.necessity === "non-essential").reduce((n, t) => n + lpNum(t.amount), 0), unknown = Math.max(0, expense - essential - nonessential);
  const bucketCount = lpFinancePeriod === "daily" ? 1 : lpFinancePeriod === "weekly" ? 7 : lpFinancePeriod === "monthly" ? 6 : lpFinancePeriod === "quarterly" ? 3 : lpFinancePeriod === "custom" ? Math.min(7, span) : 12;
  const buckets = Array.from({ length: bucketCount }, () => ({ label: "", income: 0, expense: 0 }));
  all.forEach(t => { const d = new Date(String(t.date).slice(0, 10) + "T12:00:00"); let ix = 0; if (lpFinancePeriod === "weekly") ix = Math.max(0, Math.min(6, Math.floor((d - start) / 86400000))); else if (lpFinancePeriod === "monthly") ix = Math.min(5, Math.floor((d - start) / 5)); else if (lpFinancePeriod === "quarterly") ix = Math.min(2, Math.floor((d - start) / 30)); else if (lpFinancePeriod === "annual") ix = d.getMonth(); else if (lpFinancePeriod === "custom") ix = Math.min(bucketCount - 1, Math.floor((d - start) / 86400000 / span * bucketCount)); const b = buckets[ix]; if (b) { if (t.type === "income") b.income += lpNum(t.amount); else b.expense += lpNum(t.amount); } });
  buckets.forEach((b, i) => b.label = lpFinancePeriod === "daily" ? "Today" : lpFinancePeriod === "weekly" ? new Date(start.getTime() + i * 86400000).toLocaleDateString(undefined, { weekday: "short" }) : lpFinancePeriod === "monthly" ? `D${i * 5 + 1}` : lpFinancePeriod === "quarterly" ? ["M1", "M2", "M3"][i] : lpFinancePeriod === "custom" ? `Part ${i + 1}` : new Date(2000, i, 1).toLocaleDateString(undefined, { month: "short" }));
  const maxTrend = Math.max(1, ...buckets.flatMap(b => [b.income, b.expense]));
  const points = field => buckets.map((b, i) => ({ x: 30 + (buckets.length === 1 ? 0 : i * 540 / (buckets.length - 1)), y: 135 - (b[field] / maxTrend) * 115 }));
  const incomePts = points("income"), expensePts = points("expense"), poly = pts => pts.map(p => `${p.x},${p.y}`).join(" ");
  const areaChart = `<svg class="lp-finance-area" viewBox="0 0 600 160" role="img" aria-label="Income and expense area chart"><line x1="25" y1="140" x2="575" y2="140" stroke="var(--border)"/><polygon points="${incomePts[0].x},140 ${poly(incomePts)} ${incomePts[incomePts.length - 1].x},140" fill="var(--blue)" opacity=".18"/><polyline points="${poly(incomePts)}" fill="none" stroke="var(--blue)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><polygon points="${expensePts[0].x},140 ${poly(expensePts)} ${expensePts[expensePts.length - 1].x},140" fill="var(--accent)" opacity=".16"/><polyline points="${poly(expensePts)}" fill="none" stroke="var(--accent)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>${buckets.map((b, i) => `<text x="${incomePts[i].x}" y="155" text-anchor="middle" fill="var(--muted)" font-size="10">${lpEsc(b.label)}</text>`).join("")}</svg>`;
  const ledgerRows = lpFinanceLedgerExpanded ? all : all.slice(0, 10);
  const ledger = all.length ? ledgerRows.map(t => `<article class="lp-record"><div class="lp-record-icon ${t.type === "income" ? "lp-income" : "lp-expense"}">${t.type === "income" ? "↗" : "↘"}</div><div class="lp-record-main"><strong>${lpEsc(t.note || t.description || t.category || "Transaction")}</strong><small>${lpDate(t.date)} · ${lpEsc(t.category || "Other")} · ${t.type === "expense" ? lpEsc(t.necessity || "unclassified") : "Income"}</small></div><strong class="${t.type === "income" ? "lp-positive" : "lp-negative"}">${t.type === "income" ? "+" : "−"}${lpMoney(t.amount)}</strong>${!t.legacy ? `<button class="lp-mini" onclick="lpOpenForm('transaction','${t.id}')">Edit</button><button class="lp-icon-action" onclick="lpDelete('transactions','${t.id}')">×</button>` : ""}</article>`).join("") : lpEmpty("No transactions in this period.", "Add income or an expense to start your ledger.");
  const ledgerToggle = all.length > 10 ? `<button class="lp-text-btn lp-history-toggle" onclick="lpToggleFinanceLedger()">${lpFinanceLedgerExpanded ? "Show recent 10" : `Show all ${all.length} records`}</button>` : "";
  return `${lpPageHead("MONEY MANAGEMENT", "Finance", "Period-based cash flow and spending analysis, calculated from your transaction ledger.", lpBtn("+ Add transaction", "lpOpenForm('transaction')"))}
    <div class="lp-insight-periods">${["daily", "weekly", "monthly", "quarterly", "annual", "custom"].map(p => `<button class="${lpFinancePeriod === p ? "active" : ""}" onclick="lpSetFinancePeriod('${p}')">${p === "custom" ? "Custom dates" : p[0].toUpperCase() + p.slice(1)}</button>`).join("")}</div>
    ${lpFinancePeriod === "custom" ? `<div class="lp-finance-custom-range"><label>Start date<input id="lpFinanceStart" type="date" value="${lpEsc(lpFinanceCustomStart || lpISO(start))}"></label><label>End date<input id="lpFinanceEnd" type="date" value="${lpEsc(lpFinanceCustomEnd || lpISO(end))}"></label><button class="btn btn-g" onclick="lpSetFinanceRange(document.getElementById('lpFinanceStart').value,document.getElementById('lpFinanceEnd').value)">Apply range</button></div>` : ""}
    ${budgetCard}
    <div class="lp-stats-grid">${lpStat("Total income", lpMoney(income), `${incomeRows.length} records`, "↗")}${lpStat("Total expenses", lpMoney(expense), delta, "↘")}${lpStat("Net savings", lpMoney(net), "Income − expenses", "₹")}${lpStat("Savings rate", `${savingsRate}%`, "Net savings / income", "%")}</div>
    <section class="card lp-card"><div class="lp-card-head">Income vs expenses <span class="lp-card-count">${lpDate(lpISO(start))} – ${lpDate(lpISO(end))}</span></div>${areaChart}<div class="lp-finance-legend"><span><i class="income"></i>Income</span><span><i class="expense"></i>Expenses</span></div></section>
    <div class="lp-two-col"><section class="card lp-card"><div class="lp-card-head">Expense categories</div>${catRows.length ? `<div class="lp-finance-breakdown"><div class="lp-finance-donut" style="background:conic-gradient(${donutStops})"><span>${lpMoney(expense)}</span></div><div class="lp-finance-category-list">${catRows.map(([name, value]) => `<div class="lp-insight-category"><span>${lpEsc(name)}</span><div class="lp-bar-track"><i style="display:block;width:${value / maxCat * 100}%;height:100%;background:${palette[catRows.findIndex(x => x[0] === name) % palette.length]};border-radius:99px"></i></div><strong>${lpMoney(value)} · ${expense ? Math.round(value / expense * 100) : 0}%</strong></div>`).join("")}</div></div>` : lpEmpty("No expenses to break down.")}</section><section class="card lp-card"><div class="lp-card-head">Essential vs non-essential</div><div class="lp-finance-split"><i class="essential" style="width:${expense ? essential / expense * 100 : 0}%"></i><i class="nonessential" style="width:${expense ? nonessential / expense * 100 : 0}%"></i><i class="unknown" style="width:${expense ? unknown / expense * 100 : 0}%"></i></div><div class="lp-analytics-total"><strong>${lpMoney(essential)}</strong><small>Essential · ${expense ? Math.round(essential / expense * 100) : 0}%</small></div><div class="lp-analytics-total"><strong>${lpMoney(nonessential)}</strong><small>Non-essential · ${expense ? Math.round(nonessential / expense * 100) : 0}%</small></div><div class="lp-analytics-total"><strong>${lpMoney(unknown)}</strong><small>Unclassified</small></div></section></div>
    <section class="card lp-card"><div class="lp-card-head">Transaction ledger <span class="lp-card-count">${all.length} records</span></div><div class="lp-card-list">${ledger}</div>${ledgerToggle}</section>`;
}

// Fitness date navigation and seven-day adherence are derived from checklist
// completions, not manually logged workouts alone.
let lpFitnessDate = lpToday();
window.lpMoveFitnessDate = delta => { const d = new Date(lpFitnessDate + "T12:00:00"); d.setDate(d.getDate() + delta); lpFitnessDate = lpISO(d); renderContent(); };
function lpFitnessView() {
  const d = new Date(lpFitnessDate + "T12:00:00"), day = d.toLocaleDateString("en-US", { weekday: "long" }), sessions = lpFitnessSplit.filter(x => x.day === day);
  let total = 0, done = 0;
  sessions.forEach(x => { const n = x.checklist?.length || 1; total += n; for (let i = 0; i < n; i++) if (lpIsFitnessDone(x.id, lpFitnessDate, x.checklist?.length ? i : -1)) done++; });
  const status = !sessions.length ? "Planned" : done === total && total ? "Completed" : done ? "Partially completed" : lpFitnessDate < lpToday() ? "Missed" : "Planned";
  const last7 = Array.from({ length: 7 }, (_, i) => { const x = new Date(lpFitnessDate + "T12:00:00"); x.setDate(x.getDate() - 6 + i); const key = lpISO(x), nm = x.toLocaleDateString("en-US", { weekday: "long" }), ss = lpFitnessSplit.filter(s => s.day === nm); let t = 0, c = 0; ss.forEach(s => { const n = s.checklist?.length || 1; t += n; for (let j = 0; j < n; j++) if (lpIsFitnessDone(s.id, key, s.checklist?.length ? j : -1)) c++; }); return { label: x.toLocaleDateString(undefined, { weekday: "short" }), pct: t ? Math.round(c / t * 100) : 0 }; });
  const week = last7.map(x => `<div class="lp-adherence-day"><b>${x.pct}%</b><i style="height:${Math.max(3, x.pct)}%"></i><small>${x.label}</small></div>`).join("");
  const monthKey = lpFitnessDate.slice(0, 7), monthWorkouts = lpData.workouts.filter(w => String(w.date || "").slice(0, 7) === monthKey), loggedMinutes = monthWorkouts.reduce((n, w) => n + lpNum(w.duration), 0), loggedSets = monthWorkouts.reduce((n, w) => n + lpNum(w.sets), 0);
  const content = sessions.length ? sessions.map(x => `<article class="lp-fitness-session"><div class="lp-card-head"><strong>${lpEsc(x.title)}</strong><span class="lp-status">${status}</span></div><small>${lpEsc(x.time || "Any time")}${x.plannedMinutes ? ` · ${lpNum(x.plannedMinutes)} min planned` : ""}${x.plannedSets ? ` · ${lpNum(x.plannedSets)} sets` : ""} ${x.notes ? "· " + lpEsc(x.notes) : ""}</small>${lpFitnessChecklistBlock(x, lpFitnessDate)}<div class="lp-session-actions"><button class="lp-mini" onclick="lpOpenForm('fitnessSchedule','${x.id}')">Edit split</button></div></article>`).join("") : lpEmpty("No workout planned for this day.", "Add a workout split for this weekday.");
  const base = lpFitness();
  return `${lpPageHead("TRAINING & ACTIVITY", "Fitness", "Track the planned session by date, complete individual exercises and review weekly adherence.", lpBtn("+ Log workout", "lpOpenForm('workout')"))}
    <div class="lp-stats-grid">${lpStat("Training time", `${loggedMinutes} min`, "Logged this month", "◷")}${lpStat("Sets completed", loggedSets, "From workout logs", "↗")}${lpStat("Sessions logged", monthWorkouts.length, "This month", "✓")}</div>
    <section class="card lp-card"><div class="lp-fitness-date"><button class="lp-mini" onclick="lpMoveFitnessDate(-1)">‹</button><div><strong>${lpDate(lpFitnessDate)}</strong><small>${day} · ${status}</small></div><button class="lp-mini" onclick="lpMoveFitnessDate(1)">›</button></div><div class="lp-progress-label"><strong>${done}/${total} exercises</strong><span>${total ? Math.round(done / total * 100) : 0}% complete</span></div>${lpProgress(done, total)}<div class="lp-fitness-day-list">${content}</div></section>
    <section class="card lp-card"><div class="lp-card-head">7-day workout adherence</div><div class="lp-adherence-chart">${week}</div></section>
    <section class="card lp-card"><div class="lp-card-head">Edit weekly split</div>${base.match(/<section class="card lp-card"><div class="lp-card-head">My weekly workout split[\s\S]*?<\/section>/)?.[0] || ""}</section>
    ${lpFitnessChecklistHistorySection()}
    <section class="card lp-card"><div class="lp-card-head">Workout history <span class="lp-card-count">${lpData.workouts.length} logged sessions</span></div>${lpWorkoutHistoryRows(lpSorted(lpData.workouts, "date"))}</section>`;
}

// Full rolling-period comparison dashboard, with all percentages calculated
// from stored records in current and immediately preceding equal windows.
function lpInsightsView() {
  const baseRange = lpInsightPeriod === "custom" && lpInsightCustomStart && lpInsightCustomEnd
    ? { start: new Date(`${lpInsightCustomStart}T12:00:00`), end: new Date(`${lpInsightCustomEnd}T12:00:00`) }
    : lpRollingRange(lpInsightPeriod === "custom" ? "monthly" : lpInsightPeriod);
  const start = new Date(baseRange.start), end = new Date(baseRange.end), span = Math.round((end - start) / 86400000) + 1;
  if (lpInsightOffset) { start.setDate(start.getDate() - span * lpInsightOffset); end.setDate(end.getDate() - span * lpInsightOffset); }
  const dates = []; for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) dates.push(new Date(d));
  const keys = new Set(dates.map(lpISO)); const prevEnd = new Date(start); prevEnd.setDate(prevEnd.getDate() - 1); const prevStart = new Date(prevEnd); prevStart.setDate(prevStart.getDate() - span + 1); const prevDates = []; for (let d = new Date(prevStart); d <= prevEnd; d.setDate(d.getDate() + 1)) prevDates.push(new Date(d)); const prevKeys = new Set(prevDates.map(lpISO));
  const metric = keySet => { const plans = [...keySet].map(k => getDayPlan(new Date(k + "T12:00:00"))); const tasks = plans.flatMap(p => p.todos || []), td = tasks.filter(t => t.isDone).length; let hp = 0, hd = 0; keySet.forEach(k => { const d = new Date(k + "T12:00:00"); S.habits.forEach(h => { if (habitAllowedOnDate(h, d)) { hp++; if ((getDayPlan(d).habitsDone || []).includes(h.id)) hd++; } }); }); let wt = 0, wd = 0; keySet.forEach(k => { const d = new Date(k + "T12:00:00"), day = d.toLocaleDateString("en-US", { weekday: "long" }); lpFitnessSplit.filter(x => x.day === day).forEach(x => { const n = x.checklist?.length || 1; wt += n; for (let i = 0; i < n; i++) if (lpIsFitnessDone(x.id, k, x.checklist?.length ? i : -1)) wd++; }); }); const tx = lpAllTransactions().filter(t => keySet.has(String(t.date || "").slice(0, 10))); const inc = tx.filter(t => t.type === "income").reduce((n, t) => n + lpNum(t.amount), 0), exp = tx.filter(t => t.type === "expense").reduce((n, t) => n + lpNum(t.amount), 0), net = inc - exp; return { task: tasks.length ? td / tasks.length * 100 : 0, habit: hp ? hd / hp * 100 : 0, workout: wt ? wd / wt * 100 : 0, net, savings: inc ? net / inc * 100 : 0, inc, exp, taskN: tasks.length, habitN: hp, workoutN: wt, workoutDone: wd }; };
  const cur = metric(keys), prev = metric(prevKeys), fmtPct = x => `${Math.round(x)}%`, delta = (a, b) => b === 0 ? (a === 0 ? "0%" : "—") : `${a - b >= 0 ? "+" : ""}${Math.round(a - b)} pp`, moneyDelta = (a, b) => b === 0 ? (a === 0 ? "0%" : "—") : `${a >= b ? "+" : ""}${Math.round((a - b) / Math.abs(b) * 100)}%`;
  const rows = [["Task completion", cur.task, prev.task, delta(cur.task, prev.task)], ["Habit consistency", cur.habit, prev.habit, delta(cur.habit, prev.habit)], ["Workout adherence", cur.workout, prev.workout, delta(cur.workout, prev.workout)], ["Savings rate", cur.savings, prev.savings, delta(cur.savings, prev.savings)]];
  const compare = rows.map(([name, a, b, change]) => `<div class="lp-compare-row"><span>${name}</span><div class="lp-compare-bars"><i style="width:${Math.max(0, Math.min(100, a))}%"></i><i style="width:${Math.max(0, Math.min(100, b))}%"></i></div><b>${fmtPct(a)} / ${fmtPct(b)}</b><small>${change}</small></div>`).join("");
  const tx = lpAllTransactions().filter(t => keys.has(String(t.date || "").slice(0, 10))), income = tx.filter(t => t.type === "income").reduce((n, t) => n + lpNum(t.amount), 0), expense = tx.filter(t => t.type === "expense").reduce((n, t) => n + lpNum(t.amount), 0), net = income - expense;
  const goals = lpData.goals.map(g => { const pct = g.target ? Math.max(0, Math.min(100, lpNum(g.current) / lpNum(g.target) * 100)) : 0; return `<div class="lp-goal-progress"><div><strong>${lpEsc(g.title)}</strong><span>${Math.round(pct)}%</span></div>${lpProgress(pct, 100)}<small>${lpNum(g.current)} / ${lpNum(g.target)} ${lpEsc(g.unit || "")}</small></div>`; }).join("");
  const journal = lpData.journal.filter(j => keys.has(String(j.date || "").slice(0, 10))).length, learning = lpData.learning.filter(x => x.status === "done" && keys.has(String(x.completedAt || x.updatedAt || x.createdAt || "").slice(0, 10))).length;
  return `${lpPageHead("PERIOD COMPARISON", "Insights", "Compare your habits, tasks, fitness and finances with the previous equal period.", '<button class="btn btn-g" onclick="exportData()">↓ Export</button>')}
    <div class="lp-insight-periods">${["daily", "weekly", "monthly", "quarterly", "annual", "custom"].map(p => `<button class="${lpInsightPeriod === p ? "active" : ""}" onclick="lpSetInsightPeriod('${p}')">${p === "custom" ? "Custom dates" : p[0].toUpperCase() + p.slice(1)}</button>`).join("")}</div>
    ${lpInsightPeriod === "custom" ? `<div class="lp-insight-custom-range"><label>Start date<input id="lpInsightStart" type="date" value="${lpEsc(lpInsightCustomStart || lpISO(baseRange.start))}"></label><label>End date<input id="lpInsightEnd" type="date" value="${lpEsc(lpInsightCustomEnd || lpISO(baseRange.end))}"></label><button class="btn btn-g" onclick="lpSetInsightDateRange(document.getElementById('lpInsightStart').value,document.getElementById('lpInsightEnd').value)">Apply range</button></div>` : ""}
    <p class="lp-muted lp-insight-range">Showing ${span} ${span === 1 ? "day" : "days"} · ${lpDate(lpISO(start))} – ${lpDate(lpISO(end))} · compared with ${lpDate(lpISO(prevStart))} – ${lpDate(lpISO(prevEnd))}</p>
    <div class="lp-stats-grid">${lpStat("Net savings", lpMoney(net), `${moneyDelta(net, prev.net)} vs previous · ${income ? Math.round(net / income * 100) : 0}% savings rate`, "₹")}${lpStat("Income", lpMoney(income), `${moneyDelta(income, prev.inc)} vs previous`, "↗")}${lpStat("Expenses", lpMoney(expense), `${moneyDelta(expense, prev.exp)} vs previous`, "↘")}${lpStat("Workout adherence", fmtPct(cur.workout), `${cur.workoutDone}/${cur.workoutN} exercises`, "↗")}</div>
    <section class="card lp-card"><div class="lp-card-head">Current vs previous period</div><div class="lp-compare-legend"><span><i></i>Current</span><span><i></i>Previous</span></div>${compare}</section>
    <div class="lp-stats-grid">${lpStat("Task completion", fmtPct(cur.task), `${cur.taskN} tasks in period`, "✓")}${lpStat("Habit consistency", fmtPct(cur.habit), `${Math.round(cur.habit / 100 * cur.habitN)}/${cur.habitN} habit-days`, "↻")}${lpStat("Workout adherence", fmtPct(cur.workout), `${cur.workoutDone}/${cur.workoutN} exercise check-ins`, "🏋")}${lpStat("Net savings", lpMoney(net), "Selected date range", "₹")}</div>
    <section class="card lp-card"><div class="lp-card-head">Goals & personal development</div>${goals || lpEmpty("No goals defined yet.", "Add a goal with a measurable target to see progress here.")}<div class="lp-divider"></div><div class="lp-manage-metrics"><div><strong>${journal}</strong><small>Journal entries in period</small></div><div><strong>${learning}</strong><small>Learning completions with dated records</small></div><div><strong>${lpData.learning.length}</strong><small>Learning items tracked</small></div></div></section>`;
}
