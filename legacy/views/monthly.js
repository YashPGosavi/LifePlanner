function vMonthly() {
  const mo = S.moOffset,
    target = new Date();
  target.setMonth(target.getMonth() + mo, 1);
  const y = target.getFullYear(),
    m = target.getMonth(),
    dIM = new Date(y, m + 1, 0).getDate(),
    fWD = new Date(y, m, 1).getDay();
  const days = Array.from({ length: dIM }, (_, i) => new Date(y, m, i + 1)),
    plans = days.map((d) => getDayPlan(d));
  const income = plans.reduce((s, p) => s + sumMoney(p, "income"), 0);
  const expense = plans.reduce((s, p) => s + sumMoney(p, "expense"), 0);
  const habDone = plans.reduce((s, p) => s + p.habitsDone.length, 0);
  const totalSteps = plans.reduce((s, p) => s + (p.steps || 0), 0);
  const sel = S.selCalDay;
  const monthExpenseData = expenseByCategory(plans);

  return `<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:14px;">
	<button class="nav-arrow" onclick="S.moOffset--;S.selCalDay=null;renderContent();">‹</button>
	<div style="text-align:center;"><div style="font-size:18px;font-weight:700;">${target.toLocaleDateString("en-US", { month: "long", year: "numeric" })}</div>${mo !== 0 ? `<button style="font-size:10px;font-family:var(--mono);color:${C.accent};background:${C.accent}18;border:1px solid ${C.accent}30;border-radius:6px;padding:2px 8px;cursor:pointer;margin-top:4px;" onclick="S.moOffset=0;S.selCalDay=null;renderContent();">This Month</button>` : ""}</div>
	<button class="nav-arrow" onclick="if(S.moOffset<0){S.moOffset++;S.selCalDay=null;renderContent();}" style="opacity:${mo < 0 ? 1 : 0.3};">›</button>
</div>
<div class="card card-solo sg4">${statTile("Income", `₹${income.toFixed(0)}`, C.green, "💰")}${statTile("Expenses", `₹${expense.toFixed(0)}`, C.red, "💸")}${statTile("Habits", String(habDone), C.accent, "🔥")}${statTile("Steps", totalSteps >= 1000 ? Math.round(totalSteps / 1000) + "k" : String(totalSteps), C.blue, "👟")}</div>

<!-- Calendar + Day detail -->
<div class="card-pair">
	<div class="card">
		<span class="slabel">Calendar</span>
		<div class="cal-grid" style="margin-bottom:8px;">${["S", "M", "T", "W", "T", "F", "S"].map((d) => `<div class="cal-dlbl">${d}</div>`).join("")}</div>
		<div class="cal-grid">${Array.from({ length: fWD })
      .map(() => "<div></div>")
      .join("")}${days
      .map((date, i) => {
        const pp = plans[i],
          today = isToday(date),
          isSel = sel && date.toDateString() === new Date(sel).toDateString();
        return `<button class="cal-cell" onclick="calSel('${date.toISOString()}','${isSel}')"><div class="cal-num" style="${today ? `background:${C.accent};` : ""}${isSel && !today ? `border:1.5px solid ${C.accent};` : ""}"><span style="font-size:13px;font-weight:${today ? 700 : 400};color:${today ? "#000" : isSel ? C.accent : C.text};">${date.getDate()}</span></div>${pp.mood != null ? `<span style="font-size:9px;">${MOODS[pp.mood]?.emoji}</span>` : ""}${
          pp.habitsDone.length > 0
            ? `<div style="display:flex;gap:1px;">${Array.from({
                length: Math.min(pp.habitsDone.length, 3),
              })
                .map(
                  () =>
                    `<div style="width:4px;height:4px;border-radius:99px;background:${C.accent};"></div>`,
                )
                .join("")}</div>`
            : ""
        }</button>`;
      })
      .join("")}</div>
	</div>
	${
    sel
      ? `<div class="card" style="border-color:${C.accent}40;">${(() => {
          const sp = getDayPlan(new Date(sel)),
            si = (sp.moneyEntries || [])
              .filter((e) => e.type === "income")
              .reduce((a, e) => a + e.amount, 0),
            se = (sp.moneyEntries || [])
              .filter((e) => e.type === "expense")
              .reduce((a, e) => a + e.amount, 0);
          return `<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;"><span class="slabel" style="margin-bottom:0;">${fmt(sel, { weekday: "long", month: "long", day: "numeric" })}</span><button class="today-pill" onclick="jumpToDate('${dk(new Date(sel))}')">View →</button></div>${sp.mood != null ? `<div style="display:flex;align-items:center;gap:8px;margin-bottom:6px;"><span style="font-size:11px;font-family:var(--mono);color:${C.muted};">Mood:</span><span>${MOODS[sp.mood]?.emoji} ${MOODS[sp.mood]?.label}</span></div>` : ""} ${sp.steps ? `<div style="margin-bottom:6px;"><span style="font-size:11px;font-family:var(--mono);color:${C.muted};">Steps:</span> <span style="font-family:var(--mono);color:${C.blue};">👟${sp.steps.toLocaleString()}</span></div>` : ""} ${
            sp.habitsDone.length > 0
              ? `<div style="margin-bottom:6px;"><span style="font-size:11px;font-family:var(--mono);color:${C.muted};">Habits:</span> ${S.habits
                  .filter((h) => sp.habitsDone.includes(h.id))
                  .map((h) => `<span>${h.emoji}</span>`)
                  .join("")}</div>`
              : ""
          } ${(sp.todos || []).filter((t) => t.isDone).length > 0 ? `<div style="margin-bottom:6px;"><span style="font-size:11px;font-family:var(--mono);color:${C.muted};">Tasks done:</span> <span style="color:${C.blue};">${(sp.todos || []).filter((t) => t.isDone).length}</span></div>` : ""} ${sp.notes ? `<div style="font-size:13px;color:${C.muted};margin-top:4px;overflow:hidden;text-overflow:ellipsis;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;">${esc(sp.notes.slice(0, 150))}</div>` : ""} ${si > 0 || se > 0 ? `<div style="display:flex;gap:12px;margin-top:8px;">${si > 0 ? `<span style="font-size:12px;font-family:var(--mono);color:${C.green};">+₹${si.toFixed(0)}</span>` : ""}${se > 0 ? `<span style="font-size:12px;font-family:var(--mono);color:${C.red};">-₹${se.toFixed(0)}</span>` : ""}</div>` : ""}`;
        })()}</div>`
      : `<div class="card" style="display:flex;align-items:center;justify-content:center;min-height:200px;"><div style="text-align:center;color:${C.muted};font-size:13px;font-family:var(--mono);">Tap a day<br>to see details</div></div>`
  }
</div>

<!-- Habit completion + Finance -->
<div class="card-pair">
	<div class="card">
		<span class="slabel">Habit Completion</span>
		${S.habits.length === 0 ? `<div style="font-size:12px;font-family:var(--mono);color:${C.muted};">No habits</div>` : ""}
		${S.habits
      .map((h) => {
        const allowedDays = days.filter((d) => habitAllowedOnDate(h, d));
        const done = allowedDays.filter((d) =>
          (getDayPlan(d).habitsDone || []).includes(h.id),
        ).length;
        const pp = allowedDays.length ? done / allowedDays.length : 0;
        return `<div style="margin-bottom:12px;"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;gap:6px;min-width:0;"><span style="font-size:13px;flex:1;min-width:0;word-break:break-word;overflow-wrap:break-word;white-space:normal;">${h.emoji} ${esc(h.name)}</span><span style="font-size:11px;font-family:var(--mono);color:${h.color};flex-shrink:0;">${done}/${allowedDays.length}</span></div>${pbar(pp, h.color)}</div>`;
      })
      .join("")}
	</div>
	<div class="card">
		<span class="slabel">Finance</span>
		<div style="display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-bottom:12px;">
			<div><div style="font-size:9px;font-family:var(--mono);color:${C.muted};">INCOME</div><div style="font-size:26px;font-weight:700;color:${C.green};font-family:var(--mono);">₹${income.toFixed(0)}</div></div>
			<div><div style="font-size:9px;font-family:var(--mono);color:${C.muted};">EXPENSES</div><div style="font-size:26px;font-weight:700;color:${C.red};font-family:var(--mono);">₹${expense.toFixed(0)}</div></div>
		</div>
		<div style="display:flex;justify-content:space-between;align-items:center;padding-top:12px;border-top:1px solid ${C.border};"><span style="font-size:12px;font-family:var(--mono);color:${C.muted};">Net Balance</span><span style="font-size:20px;font-weight:700;font-family:var(--mono);color:${income - expense >= 0 ? C.green : C.red};">₹${(income - expense).toFixed(0)}</span></div>
	</div>

	<div class="card">
<span class="slabel">Expense Categories</span>

<div style="display:flex;gap:18px;align-items:center;">
	${pieChart(monthExpenseData)}
	<div style="flex:1;">
		${categoryLegend(monthExpenseData)}
	</div>
</div>

</div>
</div>`;
}
