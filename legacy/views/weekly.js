/* ══════════════════════════════════
	 WEEKLY VIEW
══════════════════════════════════ */
function vWeekly() {
  const offset = S.wkOffset,
    refDay = addDays(new Date(), offset * 7),
    sow = startOfWeek(refDay);

  const wdays = Array.from({ length: 7 }, (_, i) => addDays(sow, i)),
    canFwd = offset < 0;
  const weekPlans = wdays.map((d) => getDayPlan(d));
  let totalAllowed = 0,
    totalDone = 0;

  S.habits.forEach((h) => {
    wdays.forEach((d) => {
      if (habitAllowedOnDate(h, d)) {
        totalAllowed++;
        if ((getDayPlan(d).habitsDone || []).includes(h.id)) totalDone++;
      }
    });
  });

  const habRate = totalAllowed ? totalDone / totalAllowed : 0;
  const moodDays = weekPlans.filter((p) => p.mood != null);
  const avgMood =
    moodDays.length > 0
      ? moodDays.reduce((s, p) => s + p.mood, 0) / moodDays.length
      : null;
  const weekSpend = weekPlans.reduce((s, p) => s + sumMoney(p, "expense"), 0);
  const tasksDone = weekPlans.reduce(
    (s, p) => s + (p.todos || []).filter((t) => t.isDone).length,
    0,
  );
  const totalSteps = weekPlans.reduce((s, p) => s + (p.steps || 0), 0);
  const weekExpenseData = expenseByCategory(weekPlans);

  return `<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:14px;">
	<button class="nav-arrow" onclick="S.wkOffset--;renderContent();">‹</button>
	<div style="text-align:center;">
		<div style="font-size:15px;font-weight:700;">${fmt(wdays[0], { month: "short", day: "numeric" })} – ${fmt(wdays[6], { month: "short", day: "numeric", year: "numeric" })}</div>
		${offset !== 0 ? `<button style="margin-top:4px;font-size:10px;font-family:var(--mono);color:${C.accent};background:${C.accent}18;border:1px solid ${C.accent}30;border-radius:6px;padding:2px 8px;cursor:pointer;" onclick="S.wkOffset=0;renderContent();">← This Week</button>` : ""}
	</div>
	<button class="nav-arrow" onclick="if(S.wkOffset<0){S.wkOffset++;renderContent();}" style="opacity:${canFwd ? 1 : 0.3};">›</button>
</div>

<div class="card card-solo sg4">
	<div class="stat-tile" style="background:${C.accent}12;border:1px solid ${C.accent}30;"><div class="stat-icon">🔥</div><div class="stat-val" style="color:${C.accent};">${Math.round(habRate * 100)}%</div><div class="stat-lbl">Habit Rate</div></div>
	<div class="stat-tile" style="background:${C.yellow}12;border:1px solid ${C.yellow}30;"><div class="stat-icon">${avgMood != null ? MOODS[Math.round(avgMood)].emoji : "—"}</div><div class="stat-val" style="color:${C.yellow};font-size:18px;">${avgMood != null ? MOODS[Math.round(avgMood)].label : "—"}</div><div class="stat-lbl">Avg Mood</div></div>
	<div class="stat-tile" style="background:${C.red}12;border:1px solid ${C.red}30;"><div class="stat-icon">💳</div><div class="stat-val" style="color:${C.red};">₹${Math.round(weekSpend)}</div><div class="stat-lbl">Spent</div></div>
	<div class="stat-tile" style="background:${C.blue}12;border:1px solid ${C.blue}30;"><div class="stat-icon">✅</div><div class="stat-val" style="color:${C.blue};">${tasksDone}</div><div class="stat-lbl">Tasks Done</div></div>
</div>

<div class="wk-cols card-solo" style="margin-bottom:14px;">
	${wdays
    .map((date) => {
      const pp = getDayPlan(date),
        today = isToday(date),
        sv = pp.steps || 0,
        sok = sv >= STEPS_GOAL * 0.5;
      return `<div class="wk-col" style="${today ? `border-color:${C.accent};background:linear-gradient(135deg,${C.surface},${C.accent}08);` : ""}" onclick="jumpToDate('${dk(date)}')">
		<div style="font-size:9px;font-family:var(--mono);color:${today ? C.accent : C.muted};font-weight:600;">${fmt(date, { weekday: "short" }).toUpperCase()}</div>
		<div style="font-size:22px;font-weight:700;color:${today ? C.accent : C.text};">${new Date(date).getDate()}</div>
		${pp.mood != null ? `<div style="font-size:18px;">${MOODS[pp.mood]?.emoji}</div>` : `<div style="font-size:16px;opacity:.15;">·</div>`}
		${pp.weather != null ? `<div style="font-size:14px;">${WEATHERS[pp.weather]?.emoji}</div>` : ""}
		${pp.habitsDone.length > 0 ? `<div style="font-size:10px;font-family:var(--mono);color:${C.accent};">🔥${pp.habitsDone.length}</div>` : ""}
		${sv > 0 ? `<div style="font-size:10px;font-family:var(--mono);color:${sok ? C.green : C.muted};">👟${sv >= 1000 ? (sv / 1000).toFixed(1) + "k" : sv}</div>` : ""}
		${(pp.todos || []).filter((t) => t.isDone).length > 0 ? `<div style="font-size:9px;font-family:var(--mono);color:${C.blue};">✅${(pp.todos || []).filter((t) => t.isDone).length}</div>` : ""}
		${(pp.waterGlasses || 0) > 0 ? `<div style="font-size:9px;font-family:var(--mono);color:${C.blue};">💧${pp.waterGlasses}</div>` : ""}
	</div>`;
    })
    .join("")}
</div>

<!-- Habit Matrix + Week Summary -->
<div class="card-pair">
	<div class="card">
		<span class="slabel">Habit Matrix</span>
		${
      S.habits.length === 0
        ? `<div style="font-size:12px;font-family:var(--mono);color:${C.muted};">No habits to show</div>`
        : `
		<div style="display:grid;grid-template-columns:1fr repeat(7,24px) 36px;align-items:center;gap:4px;margin-bottom:10px;">
			<div style="font-size:9px;font-family:var(--mono);color:${C.muted};">HABIT</div>
			${wdays.map((d) => `<div style="text-align:center;font-size:9px;font-family:var(--mono);color:${isToday(d) ? C.accent : C.muted};">${fmt(d, { weekday: "narrow" })}</div>`).join("")}
			<div style="font-size:9px;font-family:var(--mono);color:${C.muted};text-align:center;">%</div>
		</div>
		${S.habits
      .map((h) => {
        const allowedDays = wdays.filter((d) => habitAllowedOnDate(h, d));
        const doneDays = allowedDays.filter((d) =>
          (getDayPlan(d).habitsDone || []).includes(h.id),
        );
        const cnt = doneDays.length;
        const pct = allowedDays.length > 0 ? cnt / allowedDays.length : 0;
        return `<div style="display:grid;grid-template-columns:1fr repeat(7,24px) 36px;align-items:center;gap:4px;margin-bottom:6px;"><div style="flex:1;font-size:12px;display:flex;align-items:center;gap:5px;overflow:hidden;min-width:0;"><span style="flex-shrink:0;">${h.emoji}</span><span style="word-break:break-word;overflow-wrap:break-word;white-space:normal;">${esc(h.name)}</span></div>${wdays
          .map((d) => {
            const allowed = habitAllowedOnDate(h, d);
            const done =
              allowed && (getDayPlan(d).habitsDone || []).includes(h.id);
            return `<div style="width:20px;height:20px;border-radius:5px;background:${!allowed ? C.surface2 : done ? h.color : h.color + "20"};display:flex;align-items:center;justify-content:center;">${done ? `<span style="font-size:10px;font-weight:900;color:#000;">✓</span>` : ""}</div>`;
          })
          .join(
            "",
          )}<div style="width:36px;font-size:10px;font-family:var(--mono);color:${h.color};text-align:center;">${Math.round(pct * 100)}%</div></div>`;
      })
      .join("")}`
    }
	</div>



</div>

	<div class="card">
		<span class="slabel">Week Summary</span>
		<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
			<div style="background:${C.blue}12;border:1px solid ${C.blue}30;border-radius:12px;padding:12px;"><div style="font-size:11px;font-family:var(--mono);color:${C.muted};">TOTAL STEPS</div><div style="font-size:22px;font-weight:700;color:${C.blue};font-family:var(--mono);">${totalSteps >= 1000 ? Math.round(totalSteps / 1000) + "k" : totalSteps}</div></div>
			<div style="background:${C.green}12;border:1px solid ${C.green}30;border-radius:12px;padding:12px;"><div style="font-size:11px;font-family:var(--mono);color:${C.muted};">AVG WATER</div><div style="font-size:22px;font-weight:700;color:${C.green};font-family:var(--mono);">${(weekPlans.reduce((s, p) => s + (p.waterGlasses || 0), 0) / 7).toFixed(1)}<span style="font-size:12px;"> gl</span></div></div>
		</div>
	</div>

		<div class="card">
<span class="slabel">Expense Breakdown</span>

<div style="display:flex;gap:16px;align-items:center;">
	${pieChart(weekExpenseData, 140)}
	<div style="flex:1;">
		${categoryLegend(weekExpenseData)}
	</div>
</div>
</div>`;
}
