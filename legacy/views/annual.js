function vAnnual() {
  const y = S.annYear,
    thisYear = new Date().getFullYear();
  const ys = new Date(y, 0, 1),
    ye = y === thisYear ? new Date() : new Date(y, 11, 31);
  const totalDays = Math.floor((ye - ys) / 864e5) + 1;
  const allDays = Array.from({ length: totalDays }, (_, i) => addDays(ys, i)),
    allPlans = allDays.map((d) => S.dayPlans[dk(d)] || emptyPlan(d));
  const totalSteps = allPlans.reduce((s, p) => s + (p.steps || 0), 0);
  const totalIncome = allPlans.reduce((s, p) => s + sumMoney(p, "income"), 0);
  const totalExpense = allPlans.reduce((s, p) => s + sumMoney(p, "expense"), 0);
  const daysLogged = allPlans.filter((p) => S.dayPlans[p.id]).length;
  const habitsCompleted = allPlans.reduce((s, p) => s + p.habitsDone.length, 0);
  const moodDays = allPlans.filter((p) => p.mood != null);
  const avgMood =
    moodDays.length > 0
      ? moodDays.reduce((s, p) => s + p.mood, 0) / moodDays.length
      : null;
  const bestStreakH = S.habits.reduce(
    (b, h) =>
      (h.longestStreak || 0) > b.val
        ? { name: h.name, val: h.longestStreak || 0 }
        : b,
    { name: "—", val: 0 },
  );
  const yearExpenseData = expenseByCategory(allPlans);

  const heatDays = allDays;
  const heatWeeks = [];
  for (let i = 0; i < heatDays.length; i += 7)
    heatWeeks.push(heatDays.slice(i, i + 7));
  const monthData = Array.from({ length: 12 }, (_, mi) => {
    const mDays = Array.from(
      { length: new Date(y, mi + 1, 0).getDate() },
      (_, i) => new Date(y, mi, i + 1),
    );
    const mPlans = mDays.map((d) => getDayPlan(d));
    return {
      name: MONTHS_S[mi],
      steps: mPlans.reduce((s, p) => s + (p.steps || 0), 0),
      income: mPlans.reduce((s, p) => s + sumMoney(p, "income"), 0),
      expense: mPlans.reduce((s, p) => s + sumMoney(p, "expense"), 0),
      habits: mPlans.reduce((s, p) => s + p.habitsDone.length, 0),
      moodDays: mPlans.filter((p) => p.mood != null),
    };
  });
  const maxSteps = Math.max(...monthData.map((m) => m.steps), 1),
    maxHabits = Math.max(...monthData.map((m) => m.habits), 1),
    maxExpense = Math.max(...monthData.map((m) => m.expense), 1);
  const ranked = S.habits
    .map((h) => {
      const allowedDays = allDays.filter((d) => habitAllowedOnDate(h, d));
      const done = allowedDays.filter((d) =>
        (getDayPlan(d).habitsDone || []).includes(h.id),
      ).length;
      const pct = allowedDays.length ? done / allowedDays.length : 0;
      return { h, done, pct };
    })
    .sort((a, b) => b.done - a.done);

  function actColor(plan) {
    const intensity =
      S.habits.length > 0 ? plan.habitsDone.length / S.habits.length : 0;
    const hasAny =
      plan.habitsDone.length > 0 ||
      plan.mood != null ||
      plan.steps > 0 ||
      plan.notes;
    if (!hasAny) return `${C.muted}18`;
    return `rgba(200,241,53,${0.2 + intensity * 0.8})`;
  }
  function moodColor(plan) {
    if (plan.mood === null || plan.mood === undefined) return null;
    return (
      ["#8B1A1A", "#8B4A1A", "#6B6A1A", "#2A6B3A", "#1A8B4A"][plan.mood] || null
    );
  }

  return `<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:14px;">
	<button class="nav-arrow" onclick="S.annYear--;renderContent();">‹</button>
	<div style="font-size:20px;font-weight:700;">${y} Annual Report</div>
	<button class="nav-arrow" onclick="if(S.annYear<${thisYear}){S.annYear++;renderContent();}" style="opacity:${y < thisYear ? 1 : 0.3};">›</button>
</div>
<div class="card card-solo sg4">${statTile("Days Logged", String(daysLogged), C.accent, "📅")}${statTile("Total Steps", totalSteps >= 1000 ? Math.round(totalSteps / 1000) + "k" : String(totalSteps), C.blue, "👟")}${statTile("Habits Done", String(habitsCompleted), C.green, "🔥")}${statTile("Net Money", `₹${Math.round(totalIncome - totalExpense)}`, totalIncome >= totalExpense ? C.green : C.red, "💰")}</div>
<div class="sg2">${statTile("Avg Mood", avgMood != null ? `${MOODS[Math.round(avgMood)]?.emoji} ${(avgMood + 1).toFixed(1)}` : "—", C.yellow, "😊")}${statTile("Best Streak", `${bestStreakH.val}d`, C.orange, "🏆")}</div>

<div class="card card-solo">
	<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;"><span class="slabel" style="margin-bottom:0;">Activity Heatmap</span><div style="display:flex;gap:4px;align-items:center;"><span style="font-size:9px;font-family:var(--mono);color:${C.muted};">LESS</span>${[0.1, 0.3, 0.55, 0.75, 1].map((v) => `<div style="width:10px;height:10px;border-radius:2px;background:rgba(200,241,53,${v});"></div>`).join("")}<span style="font-size:9px;font-family:var(--mono);color:${C.muted};">MORE</span></div></div>
	<div class="annual-hm">${heatWeeks
    .map(
      (week) =>
        `<div class="annual-col">${week
          .map((day) => {
            const pp = getDayPlan(day),
              bg = actColor(pp),
              isTdy = isToday(day);
            return `<div class="ahm-cell" style="background:${bg};${isTdy ? `outline:1.5px solid ${C.accent};outline-offset:1px;` : ""}"></div>`;
          })
          .join("")}</div>`,
    )
    .join("")}</div>
</div>

<div class="card card-solo">
	<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;"><span class="slabel" style="margin-bottom:0;">Mood Heatmap</span>
		<div style="display:flex;gap:5px;">${MOODS.map((m) => `<div style="display:flex;align-items:center;gap:4px;"><div style="width:8px;height:8px;border-radius:99px;background:${m.color};"></div><span style="font-size:8px;font-family:var(--mono);color:${C.muted};">${m.label}</span></div>`).join("")}</div>
	</div>
	<div class="annual-hm">${heatWeeks
    .map(
      (week) =>
        `<div class="annual-col">${week
          .map((day) => {
            const pp = getDayPlan(day),
              mc = moodColor(pp),
              isTdy = isToday(day);
            return `<div class="ahm-cell" style="background:${mc || C.muted + "18"};${isTdy ? `outline:1.5px solid ${C.green};outline-offset:1px;` : ""}"></div>`;
          })
          .join("")}</div>`,
    )
    .join("")}</div>
</div>

<div class="card card-solo stat-val"><span class="slabel">Month-by-Month</span><div class="ann-months">${monthData
    .map((m, mi) => {
      const isCurrent = mi === new Date().getMonth() && y === thisYear;
      const mAvgMood =
        m.moodDays.length > 0
          ? m.moodDays.reduce((s, p) => s + p.mood, 0) / m.moodDays.length
          : null;
      return `<div class="ann-month-card" style="${isCurrent ? `border-color:${C.accent}40;` : ""}"><div class="ann-month-name" style="${isCurrent ? `color:${C.accent};` : ""}">${m.name}</div><div class="ann-bar-row"><span class="ann-bar-label" style="color:${C.blue};">👟</span><div class="ann-bar-track"><div class="ann-bar-fill" style="width:${(m.steps / maxSteps) * 100}%;background:${C.blue};"></div></div><span class="ann-bar-val" style="color:${C.blue};">${m.steps >= 1000 ? Math.round(m.steps / 1000) + "k" : m.steps}</span></div><div class="ann-bar-row"><span class="ann-bar-label" style="color:${C.accent};">🔥</span><div class="ann-bar-track"><div class="ann-bar-fill" style="width:${(m.habits / maxHabits) * 100}%;background:${C.accent};"></div></div><span class="ann-bar-val" style="color:${C.accent};">${m.habits}</span></div><div class="ann-bar-row"><span class="ann-bar-label" style="color:${C.red};">💸</span><div class="ann-bar-track"><div class="ann-bar-fill" style="width:${(m.expense / maxExpense) * 100}%;background:${C.red};"></div></div><span class="ann-bar-val" style="color:${C.red};">₹${Math.round(m.expense)}</span></div>${mAvgMood != null ? `<div style="text-align:center;margin-top:6px;font-size:16px;">${MOODS[Math.round(mAvgMood)]?.emoji || ""}</div>` : '<div style="margin-top:10px;height:20px;"></div>'}</div>`;
    })
    .join("")}</div></div>

<!-- Habit performance + Mood distribution -->
<div class="card-pair">
	<div class="card">
		<span class="slabel">Habit Performance — ${y}</span>
		${ranked.length === 0 ? `<div style="font-size:12px;font-family:var(--mono);color:${C.muted};">No habits tracked</div>` : ""}
		${ranked.map(({ h, done, pct }, i) => `<div style="margin-bottom:12px;"><div style="display:flex;align-items:center;gap:8px;margin-bottom:4px;min-width:0;"><span style="font-size:12px;font-family:var(--mono);color:${C.muted};width:20px;flex-shrink:0;">#${i + 1}</span><span style="flex-shrink:0;">${h.emoji}</span><span style="flex:1;font-size:13px;word-break:break-word;overflow-wrap:break-word;white-space:normal;">${esc(h.name)}</span><span style="font-size:11px;font-family:var(--mono);color:${h.color};flex-shrink:0;">${done}d · ${Math.round(pct * 100)}%</span></div>${pbar(pct, h.color)}</div>`).join("")}
	</div>
	<div class="card">
		<span class="slabel">Mood Distribution</span>
		<div style="display:flex;gap:8px;align-items:flex-end;height:100px;">${MOODS.map(
      (mood) => {
        const cnt = allPlans.filter((p) => p.mood === mood.id).length,
          h =
            moodDays.length > 0 ? Math.max((cnt / moodDays.length) * 70, 2) : 2;
        return `<div style="flex:1;display:flex;flex-direction:column;align-items:center;gap:4px;justify-content:flex-end;"><div style="font-size:9px;font-family:var(--mono);color:${C.muted};">${cnt}</div><div style="width:100%;height:${h}px;background:${mood.color};border-radius:3px 3px 0 0;"></div><div style="font-size:16px;">${mood.emoji}</div></div>`;
      },
    ).join("")}</div>
	</div>
</div>

<div class="card card-solo stat-val"><span class="slabel">Finance — ${y}</span><div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:12px;margin-bottom:12px;"><div style="text-align:center;"><div style="font-size:9px;font-family:var(--mono);color:${C.muted};">INCOME</div><div style="font-size:16px;font-weight:700;color:${C.green};font-family:var(--mono);">₹${Math.round(totalIncome)}</div></div><div style="text-align:center;"><div style="font-size:9px;font-family:var(--mono);color:${C.muted};">EXPENSES</div><div style="font-size:16px;font-weight:700;color:${C.red};font-family:var(--mono);">₹${Math.round(totalExpense)}</div></div><div style="text-align:center;"><div style="font-size:9px;font-family:var(--mono);color:${C.muted};">NET</div><div style="font-size:16px;font-weight:700;color:${totalIncome >= totalExpense ? C.green : C.red};font-family:var(--mono);">₹${Math.round(totalIncome - totalExpense)}</div></div></div>${pbar(totalExpense / (totalIncome || 1), C.red, 8)}<div style="display:flex;justify-content:space-between;margin-top:4px;font-size:10px;font-family:var(--mono);color:${C.muted};"><span>Savings: ${totalIncome > 0 ? Math.round((1 - totalExpense / totalIncome) * 100) : 0}%</span><span>${Math.round((totalExpense / (totalIncome || 1)) * 100)}% spent</span></div></div>
<div class="card card-solo">
<span class="slabel">Yearly Expense Breakdown</span>

<div style="display:flex;gap:24px;align-items:center;flex-wrap:wrap;">
	${pieChart(yearExpenseData, 180)}

	<div style="flex:1;">
		${categoryLegend(yearExpenseData)}
	</div>
</div>

</div>
`;
}
