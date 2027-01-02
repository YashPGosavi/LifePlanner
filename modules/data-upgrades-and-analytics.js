/* Unified snapshot persistence and analytics. */
"use strict";

// ── v8 implementation upgrades ───────────────────────────────────────────
// Keep the established keys as the source of truth and publish a unified,
// versioned snapshot for portability and future migrations.
const LP_UNIFIED_KEY = "lifePlannerData_v1";
const lpReadSafe = (key) => {
  try {
    return JSON.parse(localStorage.getItem(key) || "null");
  } catch {
    return null;
  }
};
function lpPersistUnified() {
  const snapshot = {
    version: 1,
    updatedAt: new Date().toISOString(),
    schedule: {
      dayPlans: S.dayPlans || {},
      templates: lpSchedules,
      done: lpScheduleDone,
    },
    habits: S.habits || [],
    profile: S.profile || {},
    fitness: {
      split: lpFitnessSplit,
      done: lpFitnessDone,
      workouts: lpData.workouts,
    },
    finance: {
      transactions: lpAllTransactions(),
      monthlyBudget: lpData.monthlyBudget,
      budgetsByPeriod: lpData.budgetsByPeriod || {},
    },
    goals: lpData.goals,
    journal: lpData.journal,
    learning: lpData.learning,
    legacyKeys: {
      lp_dayPlans: lpReadSafe("lp_dayPlans"),
      lp_habits: lpReadSafe("lp_habits"),
      lp_v2_data: lpReadSafe(LP_KEY),
      lp_fitness_split: lpReadSafe(LP_FITNESS_SPLIT_KEY),
      lp_fitness_split_done: lpReadSafe(LP_FITNESS_DONE_KEY),
      lp_schedule_templates: lpReadSafe(LP_SCHEDULE_KEY),
      lp_schedule_done: lpReadSafe(LP_SCHEDULE_DONE_KEY),
    },
  };
  try {
    localStorage.setItem(LP_UNIFIED_KEY, JSON.stringify(snapshot));
  } catch (e) {
    console.warn("Unified snapshot could not be saved", e);
  }
}

// Date helpers: all Insights windows are rolling 7/30/90/365-day windows.
function lpRollingRange(period) {
  const span =
    { daily: 1, weekly: 7, monthly: 30, quarterly: 90, annual: 365 }[period] ||
    30;
  const end = new Date();
  end.setHours(12, 0, 0, 0);
  const start = new Date(end);
  start.setDate(start.getDate() - span + 1);
  return { start, end, span };
}
lpPeriodRange = lpRollingRange;

// Finance has independent period controls and a transaction ledger backed by
// the same transaction collection used by Today and Insights.
let lpFinancePeriod = "monthly";
let lpFinanceLedgerExpanded = false;
let lpFinanceCustomStart = "",
  lpFinanceCustomEnd = "";
function lpFinanceRange(period) {
  if (period === "custom" && lpFinanceCustomStart && lpFinanceCustomEnd)
    return {
      start: new Date(`${lpFinanceCustomStart}T12:00:00`),
      end: new Date(`${lpFinanceCustomEnd}T12:00:00`),
    };
  return lpRollingRange(period === "custom" ? "monthly" : period);
}
window.lpSetFinancePeriod = (p) => {
  lpFinancePeriod = p;
  if (p === "custom" && (!lpFinanceCustomStart || !lpFinanceCustomEnd)) {
    const { start, end } = lpRollingRange("monthly");
    lpFinanceCustomStart = lpISO(start);
    lpFinanceCustomEnd = lpISO(end);
  }
  renderContent();
};
window.lpSetFinanceRange = (startValue, endValue) => {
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
  lpFinanceCustomStart = start;
  lpFinanceCustomEnd = end;
  lpFinancePeriod = "custom";
  lpFinanceLedgerExpanded = false;
  renderContent();
};
window.lpToggleFinanceLedger = () => {
  lpFinanceLedgerExpanded = !lpFinanceLedgerExpanded;
  renderContent();
};
function lpCurrentBudgetPeriod(type, date = new Date(`${lpToday()}T12:00:00`)) {
  const year = date.getFullYear(),
    month = date.getMonth();
  if (type === "monthly")
    return `${year}-${String(month + 1).padStart(2, "0")}`;
  if (type === "quarterly") return `${year}-Q${Math.floor(month / 3) + 1}`;
  return String(year);
}
function lpBudgetPeriodRange(type, period) {
  let year, firstMonth, monthCount;
  if (type === "monthly") {
    const match = String(period).match(/^(\d{4})-(\d{2})$/);
    if (!match) return null;
    year = Number(match[1]);
    firstMonth = Number(match[2]) - 1;
    monthCount = 1;
  } else if (type === "quarterly") {
    const match = String(period).match(/^(\d{4})-Q([1-4])$/);
    if (!match) return null;
    year = Number(match[1]);
    firstMonth = (Number(match[2]) - 1) * 3;
    monthCount = 3;
  } else if (type === "annual" && /^\d{4}$/.test(String(period))) {
    year = Number(period);
    firstMonth = 0;
    monthCount = 12;
  } else return null;
  return {
    start: new Date(year, firstMonth, 1, 12),
    end: new Date(year, firstMonth + monthCount, 0, 12),
  };
}
function lpBudgetPeriodKey(type, period) {
  return `${type}:${period}`;
}
function lpBudgetAmount(type, period) {
  const budgets = lpData.budgetsByPeriod || {},
    key = lpBudgetPeriodKey(type, period);
  if (Object.prototype.hasOwnProperty.call(budgets, key))
    return Math.max(0, lpNum(budgets[key]));
  return type === "monthly" && lpNum(lpData.monthlyBudget) > 0
    ? lpNum(lpData.monthlyBudget)
    : null;
}
function lpBudgetAllowanceForRange(startValue, endValue, type = "monthly") {
  const start = new Date(startValue),
    end = new Date(endValue);
  if (
    Number.isNaN(start.getTime()) ||
    Number.isNaN(end.getTime()) ||
    start > end
  )
    return 0;
  start.setHours(12, 0, 0, 0);
  end.setHours(12, 0, 0, 0);
  const span = Math.round((end - start) / 86400000) + 1;
  const nominalDays = { monthly: 30, quarterly: 90, annual: 365 };
  if (!Object.prototype.hasOwnProperty.call(nominalDays, type)) type = "monthly";
  const period = lpCurrentBudgetPeriod(type, end),
    amount = lpBudgetAmount(type, period);
  return amount === null ? 0 : (amount * span) / nominalDays[type];
}
function lpShiftBudgetPeriod(type, period, offset) {
  if (type === "monthly") {
    const [year, month] = period.split("-").map(Number),
      date = new Date(year, month - 1 + offset, 1, 12);
    return lpCurrentBudgetPeriod("monthly", date);
  }
  if (type === "quarterly") {
    const match = period.match(/^(\d{4})-Q([1-4])$/),
      index = Number(match[1]) * 4 + Number(match[2]) - 1 + offset,
      year = Math.floor(index / 4),
      quarter = index - year * 4 + 1;
    return `${year}-Q${quarter}`;
  }
  return String(Number(period) + offset);
}
function lpBudgetChartSeries(type, anchor, count) {
  const transactions = lpAllTransactions(),
    periods = Array.from({ length: count }, (_, index) =>
      lpShiftBudgetPeriod(type, anchor, index - count + 1),
    );
  return periods.map((period) => {
    const range = lpBudgetPeriodRange(type, period),
      start = lpISO(range.start),
      end = lpISO(range.end),
      exactAmount = lpBudgetAmount(type, period);
    const amount =
      exactAmount !== null
        ? exactAmount
        : lpBudgetAllowanceForRange(range.start, range.end, type) || null;
    const expense = transactions
      .filter(
        (item) =>
          item.type === "expense" &&
          String(item.date || "").slice(0, 10) >= start &&
          String(item.date || "").slice(0, 10) <= end,
      )
      .reduce((sum, item) => sum + lpNum(item.amount), 0);
    const label =
      type === "monthly"
        ? range.start.toLocaleDateString(undefined, {
            month: "short",
            year: "2-digit",
          })
        : type === "quarterly"
          ? period.replace("-", " ")
          : period;
    return { period, label, budget: amount, expense };
  });
}
let lpFinanceBudgetEditorOpen = false;
let lpFinanceBudgetEditorType = "monthly",
  lpFinanceBudgetEditorPeriod = lpCurrentBudgetPeriod("monthly");
let lpFinanceBudgetDrafts = {};
let lpFinanceBudgetChartType = "monthly",
  lpFinanceBudgetChartAnchor = lpFinanceBudgetEditorPeriod;
function lpFinanceBudgetDraftKey() {
  return lpBudgetPeriodKey(
    lpFinanceBudgetEditorType,
    lpFinanceBudgetEditorPeriod,
  );
}
function lpCaptureFinanceBudgetDraft() {
  const field = document.getElementById("lpFinanceBudgetAmount");
  if (field) lpFinanceBudgetDrafts[lpFinanceBudgetDraftKey()] = field.value;
}
function lpCommitFinanceBudgetDraft() {
  const field = document.getElementById("lpFinanceBudgetAmount"),
    key = lpFinanceBudgetDraftKey(),
    value = field ? field.value : lpFinanceBudgetDrafts[key],
    amount = Number(value);
  if (
    value === undefined ||
    String(value).trim() === "" ||
    !Number.isFinite(amount) ||
    amount < 0
  )
    return false;
  lpData.budgetsByPeriod = {
    ...(lpData.budgetsByPeriod || {}),
    [key]: amount,
  };
  delete lpFinanceBudgetDrafts[key];
  lpSave();
  return true;
}
window.lpDraftFinanceBudgetAmount = (value) => {
  lpFinanceBudgetDrafts[lpFinanceBudgetDraftKey()] = String(value ?? "");
};
document.addEventListener(
  "click",
  (event) => {
    if (!lpFinanceBudgetEditorOpen) return;
    const editor = document.querySelector(".lp-finance-budget-editor");
    if (editor && !editor.contains(event.target)) {
      lpCaptureFinanceBudgetDraft();
      lpCommitFinanceBudgetDraft();
    }
  },
  true,
);
window.lpToggleFinanceBudgetEditor = () => {
  if (!lpFinanceBudgetEditorOpen) {
    lpFinanceBudgetEditorType = lpFinanceBudgetChartType;
    lpFinanceBudgetEditorPeriod = lpFinanceBudgetChartAnchor;
  } else {
    delete lpFinanceBudgetDrafts[lpFinanceBudgetDraftKey()];
  }
  lpFinanceBudgetEditorOpen = !lpFinanceBudgetEditorOpen;
  renderContent();
};
window.lpSetFinanceBudgetType = (type) => {
  if (!["monthly", "quarterly", "annual"].includes(type)) return;
  const previousKey = lpFinanceBudgetDraftKey(),
    pendingAmount = Object.prototype.hasOwnProperty.call(
      lpFinanceBudgetDrafts,
      previousKey,
    )
      ? lpFinanceBudgetDrafts[previousKey]
      : undefined;
  lpFinanceBudgetEditorType = type;
  lpFinanceBudgetEditorPeriod = lpCurrentBudgetPeriod(type);
  lpFinanceBudgetChartType = type;
  lpFinanceBudgetChartAnchor = lpFinanceBudgetEditorPeriod;
  if (pendingAmount !== undefined) {
    const nextKey = lpFinanceBudgetDraftKey();
    lpFinanceBudgetDrafts[nextKey] = pendingAmount;
    delete lpFinanceBudgetDrafts[previousKey];
  }
  renderContent();
};
window.lpSetFinanceBudgetPeriod = (period) => {
  const previousKey = lpFinanceBudgetDraftKey(),
    pendingAmount = Object.prototype.hasOwnProperty.call(
      lpFinanceBudgetDrafts,
      previousKey,
    )
      ? lpFinanceBudgetDrafts[previousKey]
      : undefined;
  lpFinanceBudgetEditorPeriod = String(period || "");
  lpFinanceBudgetChartType = lpFinanceBudgetEditorType;
  lpFinanceBudgetChartAnchor = lpFinanceBudgetEditorPeriod;
  if (pendingAmount !== undefined) {
    const nextKey = lpFinanceBudgetDraftKey();
    lpFinanceBudgetDrafts[nextKey] = pendingAmount;
    delete lpFinanceBudgetDrafts[previousKey];
  }
  renderContent();
};
window.lpSetFinanceBudgetChartType = (type) => {
  if (!["monthly", "quarterly", "annual"].includes(type)) return;
  lpFinanceBudgetChartType = type;
  lpFinanceBudgetChartAnchor = lpCurrentBudgetPeriod(type);
  renderContent();
};
window.lpSaveFinanceBudgetPeriod = () => {
  const field = document.getElementById("lpFinanceBudgetAmount"),
    amount = Number(field?.value);
  if (
    !field ||
    field.value.trim() === "" ||
    !Number.isFinite(amount) ||
    amount < 0
  ) {
    alert("Enter a budget amount of zero or more.");
    return;
  }
  if (
    !lpBudgetPeriodRange(lpFinanceBudgetEditorType, lpFinanceBudgetEditorPeriod)
  ) {
    alert("Choose a valid budget period.");
    return;
  }
  lpData.budgetsByPeriod = {
    ...(lpData.budgetsByPeriod || {}),
    [lpBudgetPeriodKey(lpFinanceBudgetEditorType, lpFinanceBudgetEditorPeriod)]:
      amount,
  };
  delete lpFinanceBudgetDrafts[
    lpBudgetPeriodKey(lpFinanceBudgetEditorType, lpFinanceBudgetEditorPeriod)
  ];
  lpFinanceBudgetChartType = lpFinanceBudgetEditorType;
  lpFinanceBudgetChartAnchor = lpFinanceBudgetEditorPeriod;
  lpFinanceBudgetEditorOpen = false;
  lpSave();
  renderContent();
};
function lpFinanceBudgetEditor() {
  if (!lpFinanceBudgetEditorOpen) return "";
  const year = Number(lpToday().slice(0, 4)),
    draftKey = lpFinanceBudgetDraftKey(),
    currentAmount = Object.prototype.hasOwnProperty.call(
      lpFinanceBudgetDrafts,
      draftKey,
    )
      ? lpFinanceBudgetDrafts[draftKey]
      : lpBudgetAmount(lpFinanceBudgetEditorType, lpFinanceBudgetEditorPeriod);
  let periodField;
  if (lpFinanceBudgetEditorType === "monthly")
    periodField = `<label class="lp-field">Budget month<input type="month" value="${lpEsc(lpFinanceBudgetEditorPeriod)}" onchange="lpSetFinanceBudgetPeriod(this.value)"></label>`;
  else if (lpFinanceBudgetEditorType === "quarterly") {
    const options = Array.from({ length: 48 }, (_, index) => {
      const q = (index % 4) + 1,
        y = year - 5 + Math.floor(index / 4),
        value = `${y}-Q${q}`;
      return `<option value="${value}" ${value === lpFinanceBudgetEditorPeriod ? "selected" : ""}>Q${q} ${y}</option>`;
    }).join("");
    periodField = `<label class="lp-field">Budget quarter<select onchange="lpSetFinanceBudgetPeriod(this.value)">${options}</select></label>`;
  } else {
    const options = Array.from({ length: 21 }, (_, index) => year - 10 + index)
      .map(
        (y) =>
          `<option value="${y}" ${String(y) === lpFinanceBudgetEditorPeriod ? "selected" : ""}>${y}</option>`,
      )
      .join("");
    periodField = `<label class="lp-field">Budget year<select onchange="lpSetFinanceBudgetPeriod(this.value)">${options}</select></label>`;
  }
  return `<section class="card lp-card lp-finance-budget-editor"><div class="lp-card-head">Set a spending budget</div><div class="lp-finance-budget-editor-fields"><label class="lp-field">Budget period<select onchange="lpSetFinanceBudgetType(this.value)"><option value="monthly" ${lpFinanceBudgetEditorType === "monthly" ? "selected" : ""}>Monthly</option><option value="quarterly" ${lpFinanceBudgetEditorType === "quarterly" ? "selected" : ""}>Quarterly</option><option value="annual" ${lpFinanceBudgetEditorType === "annual" ? "selected" : ""}>Annual</option></select></label>${periodField}<label class="lp-field">Expense budget (₹)<input id="lpFinanceBudgetAmount" type="number" min="0" step="0.01" value="${currentAmount === null ? "" : currentAmount}" placeholder="Enter budget amount" oninput="lpDraftFinanceBudgetAmount(this.value)"></label></div><p class="lp-muted">Budget tracking counts expense transactions only. Income is excluded.</p><div class="lp-finance-budget-editor-actions"><button class="btn btn-g" onclick="lpToggleFinanceBudgetEditor()">Cancel</button><button class="btn btn-a" onclick="lpSaveFinanceBudgetPeriod()">Save budget</button></div></section>`;
}
function lpFinanceBudgetChart() {
  const type = lpFinanceBudgetChartType,
    count = type === "monthly" ? 6 : type === "quarterly" ? 4 : 5,
    series = lpBudgetChartSeries(type, lpFinanceBudgetChartAnchor, count);
  const max = Math.max(
      1,
      ...series.flatMap((item) => [item.budget || 0, item.expense]),
    ),
    anyBudget = series.some((item) => item.budget !== null),
    anyExpense = series.some((item) => item.expense > 0);
  const chart = series
    .map(
      (item) =>
        `<div class="lp-budget-chart-period" aria-label="${lpEsc(item.label)}: budget ${lpMoney(item.budget || 0)}, expenses ${lpMoney(item.expense)}"><div class="lp-budget-chart-bars"><i class="budget" style="height:${Math.max(2, ((item.budget || 0) / max) * 100)}%" title="Budget ${lpMoney(item.budget || 0)}"></i><i class="expense" style="height:${Math.max(2, (item.expense / max) * 100)}%" title="Expenses ${lpMoney(item.expense)}"></i></div><small>${lpEsc(item.label)}</small></div>`,
    )
    .join("");
  return `<section class="card lp-card lp-finance-budget-chart"><div class="lp-card-head"><span>Budget vs expenses</span><span class="lp-card-count">${type[0].toUpperCase() + type.slice(1)} · recent periods</span></div><div class="lp-finance-budget-types">${["monthly", "quarterly", "annual"].map((value) => `<button class="${type === value ? "active" : ""}" onclick="lpSetFinanceBudgetChartType('${value}')">${value[0].toUpperCase() + value.slice(1)}</button>`).join("")}</div>${anyBudget || anyExpense ? `<div class="lp-budget-chart" style="--lp-budget-count:${count}" role="img" aria-label="${type} budget compared with expenses">${chart}</div><div class="lp-finance-legend"><span><i class="budget"></i>Budget</span><span><i class="expense"></i>Expenses</span></div>` : lpEmpty(`No ${type} budget or expense history for these periods.`, `Set ${type} budgets and record expenses to build the comparison.`)}</section>`;
}
function lpFinanceView() {
  const { start, end } = lpFinanceRange(lpFinancePeriod),
    span = Math.round((end - start) / 86400000) + 1,
    keys = new Set();
  for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1))
    keys.add(lpISO(d));
  const all = lpAllTransactions()
    .filter((t) => keys.has(String(t.date || "").slice(0, 10)))
    .sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")));
  const incomeRows = all.filter((t) => t.type === "income"),
    expenseRows = all.filter((t) => t.type === "expense");
  const income = incomeRows.reduce((n, t) => n + lpNum(t.amount), 0),
    expense = expenseRows.reduce((n, t) => n + lpNum(t.amount), 0),
    net = income - expense;
  const budgetType =
      lpFinancePeriod === "quarterly"
        ? "quarterly"
        : lpFinancePeriod === "annual"
          ? "annual"
          : "monthly",
    periodBudget = lpBudgetAllowanceForRange(start, end, budgetType),
    budgetRemaining = periodBudget - expense;
  const budgetCard = `<section class="card lp-card lp-finance-budget"><div class="lp-card-head"><span>Selected period budget use</span><span class="lp-card-count">${periodBudget > 0 ? expense > 0 ? `${Math.round((expense / periodBudget) * 100)}% used` : "No expenses · 0% used" : "No budget set"}</span></div>${periodBudget > 0 ? `<div class="lp-progress"><span style="width:${Math.min(100, (expense / periodBudget) * 100)}%;background:${budgetRemaining < 0 ? "var(--red)" : "var(--accent)"}"></span></div><div class="lp-progress-label"><strong>${lpMoney(expense)} in expenses · ${lpMoney(periodBudget)} allowed</strong><span>${budgetRemaining >= 0 ? `${lpMoney(budgetRemaining)} remaining` : `${lpMoney(Math.abs(budgetRemaining))} over budget`}</span></div>` : `<p class="lp-muted">Set a ${budgetType} budget for this period to compare expenses in this date range.</p>`}<p class="lp-muted lp-finance-budget-note">Income is excluded from budget use.</p></section>`;
  const prevEnd = new Date(start);
  prevEnd.setDate(prevEnd.getDate() - 1);
  const prevStart = new Date(prevEnd);
  prevStart.setDate(prevStart.getDate() - span + 1);
  const prevKeys = new Set();
  for (let d = new Date(prevStart); d <= prevEnd; d.setDate(d.getDate() + 1))
    prevKeys.add(lpISO(d));
  const prev = lpAllTransactions().filter((t) =>
    prevKeys.has(String(t.date || "").slice(0, 10)),
  );
  const prevExpense = prev
    .filter((t) => t.type === "expense")
    .reduce((n, t) => n + lpNum(t.amount), 0);
  const delta = prevExpense
    ? `${expense >= prevExpense ? "+" : ""}${Math.round(((expense - prevExpense) / prevExpense) * 100)}% vs previous`
    : expense
      ? "No previous-period data"
      : "No change";
  const savingsRate = income ? Math.round((net / income) * 100) : 0;
  const cats = {};
  expenseRows.forEach((t) => {
    const c = t.category || "Other";
    cats[c] = (cats[c] || 0) + lpNum(t.amount);
  });
  const catRows = Object.entries(cats).sort((a, b) => b[1] - a[1]),
    maxCat = Math.max(1, ...catRows.map((x) => x[1]));
  const palette = [
    "var(--accent)",
    "var(--blue)",
    "var(--yellow)",
    "var(--purple)",
    "var(--pink)",
    "var(--orange)",
  ];
  let angle = 0;
  const donutStops = catRows
    .map(([name, value], i) => {
      const from = angle;
      angle += expense ? (value / expense) * 360 : 0;
      return `${palette[i % palette.length]} ${from}deg ${angle}deg`;
    })
    .join(",");
  const essential = expenseRows
      .filter((t) => t.necessity === "essential")
      .reduce((n, t) => n + lpNum(t.amount), 0),
    nonessential = expenseRows
      .filter((t) => t.necessity === "non-essential")
      .reduce((n, t) => n + lpNum(t.amount), 0),
    unknown = Math.max(0, expense - essential - nonessential);
  const bucketCount =
    lpFinancePeriod === "daily"
      ? 1
      : lpFinancePeriod === "weekly"
        ? 7
        : lpFinancePeriod === "monthly"
          ? 6
          : lpFinancePeriod === "quarterly"
            ? 3
            : lpFinancePeriod === "custom"
              ? Math.min(7, span)
              : 12;
  const buckets = Array.from({ length: bucketCount }, () => ({
    label: "",
    income: 0,
    expense: 0,
  }));
  all.forEach((t) => {
    const d = new Date(String(t.date).slice(0, 10) + "T12:00:00");
    let ix = 0;
    if (lpFinancePeriod === "weekly")
      ix = Math.max(0, Math.min(6, Math.floor((d - start) / 86400000)));
    else if (lpFinancePeriod === "monthly")
      ix = Math.min(5, Math.floor((d - start) / 5));
    else if (lpFinancePeriod === "quarterly")
      ix = Math.min(2, Math.floor((d - start) / 30));
    else if (lpFinancePeriod === "annual") ix = d.getMonth();
    else if (lpFinancePeriod === "custom")
      ix = Math.min(
        bucketCount - 1,
        Math.floor(((d - start) / 86400000 / span) * bucketCount),
      );
    const b = buckets[ix];
    if (b) {
      if (t.type === "income") b.income += lpNum(t.amount);
      else b.expense += lpNum(t.amount);
    }
  });
  buckets.forEach(
    (b, i) =>
      (b.label =
        lpFinancePeriod === "daily"
          ? "Today"
          : lpFinancePeriod === "weekly"
            ? new Date(start.getTime() + i * 86400000).toLocaleDateString(
                undefined,
                { weekday: "short" },
              )
            : lpFinancePeriod === "monthly"
              ? `D${i * 5 + 1}`
              : lpFinancePeriod === "quarterly"
                ? ["M1", "M2", "M3"][i]
                : lpFinancePeriod === "custom"
                  ? `Part ${i + 1}`
                  : new Date(2000, i, 1).toLocaleDateString(undefined, {
                      month: "short",
                    })),
  );
  const maxTrend = Math.max(
    1,
    ...buckets.flatMap((b) => [b.income, b.expense]),
  );
  const points = (field) =>
    buckets.map((b, i) => ({
      x: 30 + (buckets.length === 1 ? 0 : (i * 540) / (buckets.length - 1)),
      y: 135 - (b[field] / maxTrend) * 115,
    }));
  const incomePts = points("income"),
    expensePts = points("expense"),
    poly = (pts) => pts.map((p) => `${p.x},${p.y}`).join(" ");
  const areaChart = `<svg class="lp-finance-area" viewBox="0 0 600 160" role="img" aria-label="Income and expense area chart"><line x1="25" y1="140" x2="575" y2="140" stroke="var(--border)"/><polygon points="${incomePts[0].x},140 ${poly(incomePts)} ${incomePts[incomePts.length - 1].x},140" fill="var(--blue)" opacity=".18"/><polyline points="${poly(incomePts)}" fill="none" stroke="var(--blue)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><polygon points="${expensePts[0].x},140 ${poly(expensePts)} ${expensePts[expensePts.length - 1].x},140" fill="var(--accent)" opacity=".16"/><polyline points="${poly(expensePts)}" fill="none" stroke="var(--accent)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>${buckets.map((b, i) => `<text x="${incomePts[i].x}" y="155" text-anchor="middle" fill="var(--muted)" font-size="10">${lpEsc(b.label)}</text>`).join("")}</svg>`;
  const ledgerRows = lpFinanceLedgerExpanded ? all : all.slice(0, 10);
  const ledger = all.length
    ? ledgerRows
        .map(
          (t) =>
            `<article class="lp-record"><div class="lp-record-icon ${t.type === "income" ? "lp-income" : "lp-expense"}">${t.type === "income" ? "↗" : "↘"}</div><div class="lp-record-main"><strong>${lpEsc(t.note || t.description || t.category || "Transaction")}</strong><small>${lpDate(t.date)} · ${lpEsc(t.category || "Other")} · ${t.type === "expense" ? lpEsc(t.necessity || "unclassified") : "Income"}</small></div><strong class="${t.type === "income" ? "lp-positive" : "lp-negative"}">${t.type === "income" ? "+" : "−"}${lpMoney(t.amount)}</strong>${!t.legacy ? `<button class="lp-mini" onclick="lpOpenForm('transaction','${t.id}')">Edit</button><button class="lp-icon-action" onclick="lpDelete('transactions','${t.id}')">×</button>` : ""}</article>`,
        )
        .join("")
    : lpEmpty(
        "No transactions in this period.",
        "Add income or an expense to start your ledger.",
      );
  const ledgerToggle =
    all.length > 10
      ? `<button class="lp-text-btn lp-history-toggle" onclick="lpToggleFinanceLedger()">${lpFinanceLedgerExpanded ? "Show recent 10" : `Show all ${all.length} records`}</button>`
      : "";
  const financeHeaderActions = `<div class="lp-finance-header-actions"><button class="btn btn-g" onclick="lpToggleFinanceBudgetEditor()">${lpFinanceBudgetEditorOpen ? "Close budget" : "Set budget"}</button>${lpBtn("+ Add transaction", "lpOpenForm('transaction')")}</div>`;
  return `${lpPageHead("MONEY MANAGEMENT", "Finance", "Period-based cash flow and spending analysis, calculated from your transaction ledger.", financeHeaderActions)}
    <div class="lp-insight-periods">${["daily", "weekly", "monthly", "quarterly", "annual", "custom"].map((p) => `<button class="${lpFinancePeriod === p ? "active" : ""}" onclick="lpSetFinancePeriod('${p}')">${p === "custom" ? "Custom dates" : p[0].toUpperCase() + p.slice(1)}</button>`).join("")}</div>
    ${lpFinancePeriod === "custom" ? `<div class="lp-finance-custom-range"><label>Start date<input id="lpFinanceStart" type="date" value="${lpEsc(lpFinanceCustomStart || lpISO(start))}"></label><label>End date<input id="lpFinanceEnd" type="date" value="${lpEsc(lpFinanceCustomEnd || lpISO(end))}"></label><button class="btn btn-g" onclick="lpSetFinanceRange(document.getElementById('lpFinanceStart').value,document.getElementById('lpFinanceEnd').value)">Apply range</button></div>` : ""}
    ${lpFinanceBudgetEditor()}${lpFinanceBudgetChart()}${budgetCard}
    <div class="lp-stats-grid">${lpStat("Total income", lpMoney(income), `${incomeRows.length} records`, "↗")}${lpStat("Total expenses", lpMoney(expense), delta, "↘")}${lpStat("Net savings", lpMoney(net), "Income − expenses", "₹")}${lpStat("Savings rate", `${savingsRate}%`, "Net savings / income", "%")}</div>
    <section class="card lp-card"><div class="lp-card-head">Income vs expenses <span class="lp-card-count">${lpDate(lpISO(start))} – ${lpDate(lpISO(end))}</span></div>${areaChart}<div class="lp-finance-legend"><span><i class="income"></i>Income</span><span><i class="expense"></i>Expenses</span></div></section>
    <div class="lp-two-col"><section class="card lp-card"><div class="lp-card-head">Expense categories</div>${catRows.length ? `<div class="lp-finance-breakdown"><div class="lp-finance-donut" style="background:conic-gradient(${donutStops})"><span>${lpMoney(expense)}</span></div><div class="lp-finance-category-list">${catRows.map(([name, value]) => `<div class="lp-insight-category"><span>${lpEsc(name)}</span><div class="lp-bar-track"><i style="display:block;width:${(value / maxCat) * 100}%;height:100%;background:${palette[catRows.findIndex((x) => x[0] === name) % palette.length]};border-radius:99px"></i></div><strong>${lpMoney(value)} · ${expense ? Math.round((value / expense) * 100) : 0}%</strong></div>`).join("")}</div></div>` : lpEmpty("No expenses to break down.")}</section><section class="card lp-card"><div class="lp-card-head">Essential vs non-essential</div><div class="lp-finance-split"><i class="essential" style="width:${expense ? (essential / expense) * 100 : 0}%"></i><i class="nonessential" style="width:${expense ? (nonessential / expense) * 100 : 0}%"></i><i class="unknown" style="width:${expense ? (unknown / expense) * 100 : 0}%"></i></div><div class="lp-analytics-total"><strong>${lpMoney(essential)}</strong><small>Essential · ${expense ? Math.round((essential / expense) * 100) : 0}%</small></div><div class="lp-analytics-total"><strong>${lpMoney(nonessential)}</strong><small>Non-essential · ${expense ? Math.round((nonessential / expense) * 100) : 0}%</small></div><div class="lp-analytics-total"><strong>${lpMoney(unknown)}</strong><small>Unclassified</small></div></section></div>
    <section class="card lp-card"><div class="lp-card-head">Transaction ledger <span class="lp-card-count">${all.length} records</span></div><div class="lp-card-list">${ledger}</div>${ledgerToggle}</section>`;
}

// Fitness date navigation and seven-day adherence are derived from checklist
// completions, not manually logged workouts alone.
let lpFitnessDate = lpToday();
window.lpMoveFitnessDate = (delta) => {
  const d = new Date(lpFitnessDate + "T12:00:00");
  d.setDate(d.getDate() + delta);
  lpFitnessDate = lpISO(d);
  renderContent();
};
window.lpSetFitnessToday = () => {
  lpFitnessDate = lpToday();
  renderContent();
};
function lpFitnessView() {
  const d = new Date(lpFitnessDate + "T12:00:00"),
    day = d.toLocaleDateString("en-US", { weekday: "long" }),
    sessions = lpFitnessSplit.filter((x) => x.day === day);
  let total = 0,
    done = 0;
  sessions.forEach((x) => {
    const n = x.checklist?.length || 1;
    total += n;
    for (let i = 0; i < n; i++)
      if (lpIsFitnessDone(x.id, lpFitnessDate, x.checklist?.length ? i : -1))
        done++;
  });
  const status = !sessions.length
    ? "Planned"
    : done === total && total
      ? "Completed"
      : done
        ? "Partially completed"
        : lpFitnessDate < lpToday()
          ? "Missed"
          : "Planned";
  const last7 = Array.from({ length: 7 }, (_, i) => {
    const x = new Date(lpFitnessDate + "T12:00:00");
    x.setDate(x.getDate() - 6 + i);
    const key = lpISO(x),
      nm = x.toLocaleDateString("en-US", { weekday: "long" }),
      ss = lpFitnessSplit.filter((s) => s.day === nm);
    let t = 0,
      c = 0;
    ss.forEach((s) => {
      const n = s.checklist?.length || 1;
      t += n;
      for (let j = 0; j < n; j++)
        if (lpIsFitnessDone(s.id, key, s.checklist?.length ? j : -1)) c++;
    });
    return {
      label: x.toLocaleDateString(undefined, { weekday: "short" }),
      pct: t ? Math.round((c / t) * 100) : 0,
    };
  });
  const week = last7
    .map(
      (x) =>
        `<div class="lp-adherence-day"><b>${x.pct}%</b><i style="height:${Math.max(3, x.pct)}%"></i><small>${x.label}</small></div>`,
    )
    .join("");
  const monthKey = lpFitnessDate.slice(0, 7),
    monthWorkouts = lpData.workouts.filter(
      (w) => String(w.date || "").slice(0, 7) === monthKey,
    ),
    loggedMinutes = monthWorkouts.reduce((n, w) => n + lpNum(w.duration), 0),
    loggedSets = monthWorkouts.reduce((n, w) => n + lpNum(w.sets), 0);
  const content = sessions.length
    ? sessions
        .map(
          (x) =>
            `<article class="lp-fitness-session"><div class="lp-card-head"><strong>${lpEsc(x.title)}</strong><span class="lp-status">${status}</span></div><small>${lpEsc(x.time || "Any time")}${x.plannedMinutes ? ` · ${lpNum(x.plannedMinutes)} min planned` : ""}${x.plannedSets ? ` · ${lpNum(x.plannedSets)} sets` : ""} ${x.notes ? "· " + lpEsc(x.notes) : ""}</small>${lpFitnessChecklistBlock(x, lpFitnessDate)}<div class="lp-session-actions"><button class="lp-mini" onclick="lpOpenForm('fitnessSchedule','${x.id}')">Edit split</button></div></article>`,
        )
        .join("")
    : lpEmpty(
        "No workout planned for this day.",
        "Add a workout split for this weekday.",
      );
  const base = lpFitness();
  return `${lpPageHead("TRAINING & ACTIVITY", "Fitness", "Track the planned session by date, complete individual exercises and review weekly adherence.", lpBtn("+ Log workout", "lpOpenForm('workout')"))}
    <div class="lp-stats-grid">${lpStat("Training time", `${loggedMinutes} min`, "Logged this month", "◷")}${lpStat("Sets completed", loggedSets, "From workout logs", "↗")}${lpStat("Sessions logged", monthWorkouts.length, "This month", "✓")}</div>
    <section class="card lp-card"><div class="lp-fitness-date"><button class="lp-mini" onclick="lpMoveFitnessDate(-1)" aria-label="Previous day">‹</button><div><strong>${lpDate(lpFitnessDate)}</strong><small>${day} · ${status}</small>${lpFitnessDate !== lpToday() ? `<button class="lp-mini lp-fitness-today" onclick="lpSetFitnessToday()">Today</button>` : ""}</div><button class="lp-mini" onclick="lpMoveFitnessDate(1)" aria-label="Next day">›</button></div><div class="lp-progress-label"><strong>${done}/${total} exercises</strong><span>${total ? Math.round((done / total) * 100) : 0}% complete</span></div>${lpProgress(done, total)}<div class="lp-fitness-day-list">${content}</div></section>
    <section class="card lp-card"><div class="lp-card-head">7-day workout adherence</div><div class="lp-adherence-chart">${week}</div></section>
    <section class="card lp-card"><div class="lp-card-head">Edit weekly split</div>${base.match(/<section class="card lp-card"><div class="lp-card-head">My weekly workout split[\s\S]*?<\/section>/)?.[0] || ""}</section>
    ${lpFitnessChecklistHistorySection()}
    <section class="card lp-card"><div class="lp-card-head">Workout history <span class="lp-card-count">${lpData.workouts.length} logged sessions</span></div>${lpWorkoutHistoryRows(lpSorted(lpData.workouts, "date"))}</section>`;
}

// Full rolling-period comparison dashboard, with all percentages calculated
// from stored records in current and immediately preceding equal windows.
function lpInsightsView() {
  const baseRange =
    lpInsightPeriod === "custom" && lpInsightCustomStart && lpInsightCustomEnd
      ? {
          start: new Date(`${lpInsightCustomStart}T12:00:00`),
          end: new Date(`${lpInsightCustomEnd}T12:00:00`),
        }
      : lpRollingRange(
          lpInsightPeriod === "custom" ? "monthly" : lpInsightPeriod,
        );
  const start = new Date(baseRange.start),
    end = new Date(baseRange.end),
    span = Math.round((end - start) / 86400000) + 1;
  if (lpInsightOffset) {
    start.setDate(start.getDate() - span * lpInsightOffset);
    end.setDate(end.getDate() - span * lpInsightOffset);
  }
  const dates = [];
  for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1))
    dates.push(new Date(d));
  const keys = new Set(dates.map(lpISO));
  const prevEnd = new Date(start);
  prevEnd.setDate(prevEnd.getDate() - 1);
  const prevStart = new Date(prevEnd);
  prevStart.setDate(prevStart.getDate() - span + 1);
  const prevDates = [];
  for (let d = new Date(prevStart); d <= prevEnd; d.setDate(d.getDate() + 1))
    prevDates.push(new Date(d));
  const prevKeys = new Set(prevDates.map(lpISO));
  const metric = (keySet) => {
    const plans = [...keySet].map((k) => getDayPlan(new Date(k + "T12:00:00")));
    const tasks = plans.flatMap((p) => p.todos || []),
      td = tasks.filter((t) => t.isDone).length;
    let hp = 0,
      hd = 0;
    keySet.forEach((k) => {
      const d = new Date(k + "T12:00:00");
      S.habits.forEach((h) => {
        if (habitAllowedOnDate(h, d)) {
          hp++;
          if ((getDayPlan(d).habitsDone || []).includes(h.id)) hd++;
        }
      });
    });
    let wt = 0,
      wd = 0;
    keySet.forEach((k) => {
      const d = new Date(k + "T12:00:00"),
        day = d.toLocaleDateString("en-US", { weekday: "long" });
      lpFitnessSplit
        .filter((x) => x.day === day)
        .forEach((x) => {
          const n = x.checklist?.length || 1;
          wt += n;
          for (let i = 0; i < n; i++)
            if (lpIsFitnessDone(x.id, k, x.checklist?.length ? i : -1)) wd++;
        });
    });
    const tx = lpAllTransactions().filter((t) =>
      keySet.has(String(t.date || "").slice(0, 10)),
    );
    const inc = tx
        .filter((t) => t.type === "income")
        .reduce((n, t) => n + lpNum(t.amount), 0),
      exp = tx
        .filter((t) => t.type === "expense")
        .reduce((n, t) => n + lpNum(t.amount), 0),
      net = inc - exp;
    return {
      task: tasks.length ? (td / tasks.length) * 100 : 0,
      habit: hp ? (hd / hp) * 100 : 0,
      workout: wt ? (wd / wt) * 100 : 0,
      net,
      savings: inc ? (net / inc) * 100 : 0,
      inc,
      exp,
      taskN: tasks.length,
      habitN: hp,
      workoutN: wt,
      workoutDone: wd,
    };
  };
  const cur = metric(keys),
    prev = metric(prevKeys),
    fmtPct = (x) => `${Math.round(x)}%`,
    delta = (a, b) =>
      b === 0
        ? a === 0
          ? "0%"
          : "—"
        : `${a - b >= 0 ? "+" : ""}${Math.round(a - b)} pp`,
    moneyDelta = (a, b) =>
      b === 0
        ? a === 0
          ? "0%"
          : "—"
        : `${a >= b ? "+" : ""}${Math.round(((a - b) / Math.abs(b)) * 100)}%`;
  const budgetType =
    lpInsightPeriod === "quarterly"
      ? "quarterly"
      : lpInsightPeriod === "annual"
        ? "annual"
        : "monthly";
  const periodBudget = lpBudgetAllowanceForRange(start, end, budgetType),
    previousPeriodBudget = lpBudgetAllowanceForRange(
      prevStart,
      prevEnd,
      budgetType,
    );
  const rows = [
    ["Task completion", cur.task, prev.task, delta(cur.task, prev.task)],
    ["Habit consistency", cur.habit, prev.habit, delta(cur.habit, prev.habit)],
    [
      "Workout adherence",
      cur.workout,
      prev.workout,
      delta(cur.workout, prev.workout),
    ],
    [
      "Savings rate",
      cur.savings,
      prev.savings,
      delta(cur.savings, prev.savings),
    ],
  ];
  const compare = rows
    .map(
      ([name, a, b, change]) =>
        `<div class="lp-compare-row"><span>${name}</span><div class="lp-compare-bars"><i style="width:${Math.max(0, Math.min(100, a))}%"></i><i style="width:${Math.max(0, Math.min(100, b))}%"></i></div><b>${fmtPct(a)} / ${fmtPct(b)}</b><small>${change}</small></div>`,
    )
    .join("");
  const tx = lpAllTransactions().filter((t) =>
      keys.has(String(t.date || "").slice(0, 10)),
    ),
    income = tx
      .filter((t) => t.type === "income")
      .reduce((n, t) => n + lpNum(t.amount), 0),
    expense = tx
      .filter((t) => t.type === "expense")
      .reduce((n, t) => n + lpNum(t.amount), 0),
    net = income - expense;
  const budgetUsedPct = periodBudget > 0 ? (expense / periodBudget) * 100 : 0,
    previousBudgetUsedPct =
      previousPeriodBudget > 0 ? (prev.exp / previousPeriodBudget) * 100 : 0,
    budgetRemaining = periodBudget - expense;
  const budgetComparison =
    periodBudget > 0 && previousPeriodBudget > 0
      ? `<div class="lp-compare-row"><span>Budget used</span><div class="lp-compare-bars"><i style="width:${Math.max(0, Math.min(100, budgetUsedPct))}%"></i><i style="width:${Math.max(0, Math.min(100, previousBudgetUsedPct))}%"></i></div><b>${fmtPct(budgetUsedPct)} / ${fmtPct(previousBudgetUsedPct)}</b><small>${delta(budgetUsedPct, previousBudgetUsedPct)} vs previous</small></div>`
      : "";
  const previousBudgetSummary =
    previousPeriodBudget > 0
      ? `${lpMoney(prev.exp)} spent · ${lpMoney(previousPeriodBudget)} allowed · ${Math.round(previousBudgetUsedPct)}% used`
      : `${lpMoney(prev.exp)} spent · no previous-period budget configured`;
  const budgetAnalysis =
    periodBudget > 0
      ? `<section class="card lp-card lp-insight-budget"><div class="lp-card-head"><span>Spending budget analysis</span><span class="lp-card-count">${expense === 0 ? "No spending yet" : budgetRemaining >= 0 ? "Within budget" : "Over budget"}</span></div><p class="lp-muted">Current ${span}-day window compared with the previous equal-length window. Only expense transactions count; income is excluded.</p><div class="lp-progress"><span style="width:${Math.min(100, budgetUsedPct)}%;background:${budgetRemaining < 0 ? "var(--red)" : "var(--accent)"}"></span></div><div class="lp-progress-label"><strong>${lpMoney(expense)} spent · ${lpMoney(periodBudget)} allowed</strong><span>${budgetRemaining >= 0 ? `${lpMoney(budgetRemaining)} left` : `${lpMoney(Math.abs(budgetRemaining))} over`}</span></div><div class="lp-manage-metrics"><div><strong>${Math.round(budgetUsedPct)}%</strong><small>Current budget used</small></div><div><strong>${previousPeriodBudget > 0 ? `${Math.round(previousBudgetUsedPct)}%` : "—"}</strong><small>Previous budget used</small></div><div><strong>${lpMoney(periodBudget)}</strong><small>Current allowance</small></div></div><p class="lp-muted">Previous window: ${previousBudgetSummary}</p><button class="lp-text-btn" onclick="lpSetSection('reports','Finance')">Edit budget in Finance →</button></section>`
      : `<section class="card lp-card lp-insight-budget"><div class="lp-card-head">Spending budget analysis</div><p class="lp-muted">No ${budgetType} budget allowance is configured for the current ${span}-day window. ${previousBudgetSummary}. Only expense transactions count; income is excluded.</p><button class="lp-text-btn" onclick="lpSetSection('reports','Finance')">Set budget in Finance →</button></section>`;
  const goals = lpData.goals
    .map((g) => {
      const pct = g.target
        ? Math.max(0, Math.min(100, (lpNum(g.current) / lpNum(g.target)) * 100))
        : 0;
      return `<div class="lp-goal-progress"><div><strong>${lpEsc(g.title)}</strong><span>${Math.round(pct)}%</span></div>${lpProgress(pct, 100)}<small>${lpNum(g.current)} / ${lpNum(g.target)} ${lpEsc(g.unit || "")}</small></div>`;
    })
    .join("");
  const journal = lpData.journal.filter((j) =>
      keys.has(String(j.date || "").slice(0, 10)),
    ).length,
    learning = lpData.learning.filter(
      (x) =>
        x.status === "done" &&
        keys.has(
          String(x.completedAt || x.updatedAt || x.createdAt || "").slice(
            0,
            10,
          ),
        ),
    ).length;
  return `${lpPageHead("PERIOD COMPARISON", "Insights", "Compare your habits, tasks, fitness and finances with the previous equal period.", '<button class="btn btn-g" onclick="exportData()">↓ Export</button>')}
    <div class="lp-insight-periods">${["daily", "weekly", "monthly", "quarterly", "annual", "custom"].map((p) => `<button class="${lpInsightPeriod === p ? "active" : ""}" onclick="lpSetInsightPeriod('${p}')">${p === "custom" ? "Custom dates" : p[0].toUpperCase() + p.slice(1)}</button>`).join("")}</div>
    ${lpInsightPeriod === "custom" ? `<div class="lp-insight-custom-range"><label>Start date<input id="lpInsightStart" type="date" value="${lpEsc(lpInsightCustomStart || lpISO(baseRange.start))}"></label><label>End date<input id="lpInsightEnd" type="date" value="${lpEsc(lpInsightCustomEnd || lpISO(baseRange.end))}"></label><button class="btn btn-g" onclick="lpSetInsightDateRange(document.getElementById('lpInsightStart').value,document.getElementById('lpInsightEnd').value)">Apply range</button></div>` : ""}
    <p class="lp-muted lp-insight-range">Showing ${span} ${span === 1 ? "day" : "days"} · ${lpDate(lpISO(start))} – ${lpDate(lpISO(end))} · compared with ${lpDate(lpISO(prevStart))} – ${lpDate(lpISO(prevEnd))}</p>
    <div class="lp-stats-grid">${lpStat("Net savings", lpMoney(net), `${moneyDelta(net, prev.net)} vs previous · ${income ? Math.round((net / income) * 100) : 0}% savings rate`, "₹")}${lpStat("Income", lpMoney(income), `${moneyDelta(income, prev.inc)} vs previous`, "↗")}${lpStat("Expenses", lpMoney(expense), `${moneyDelta(expense, prev.exp)} vs previous`, "↘")}${lpStat("Task completion", fmtPct(cur.task), `${cur.taskN} tasks in period`, "✓")}</div>
    ${budgetAnalysis}
    <section class="card lp-card"><div class="lp-card-head">Current vs previous period</div><div class="lp-compare-legend"><span><i></i>Current</span><span><i></i>Previous</span></div>${compare}${budgetComparison}</section>
    <section class="card lp-card"><div class="lp-card-head">Goals & personal development</div>${goals || lpEmpty("No goals defined yet.", "Add a goal with a measurable target to see progress here.")}<div class="lp-divider"></div><div class="lp-manage-metrics"><div><strong>${journal}</strong><small>Journal entries in period</small></div><div><strong>${learning}</strong><small>Learning completions with dated records</small></div><div><strong>${lpData.learning.length}</strong><small>Learning items tracked</small></div></div></section>`;
}
