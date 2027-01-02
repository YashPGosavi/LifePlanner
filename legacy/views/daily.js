function vDaily() {
  const d = S.selDate,
    p = getDayPlan(d);
  const tmr = new Date();
  tmr.setHours(23, 59, 59, 999);
  const isT = isToday(d),
    canFwd = d < tmr;
  const todaysHabits = S.habits.filter((h) => habitAllowedOnDate(h, d));
  const habDone = (p.habitsDone || []).filter((id) =>
    todaysHabits.some((h) => h.id === id),
  );
  const habPct = todaysHabits.length ? habDone.length / todaysHabits.length : 0;
  const todos = p.todos || [],
    doneTodos = todos.filter((i) => i.isDone).length;
  const schedItems = p.scheduleItems || [];

  const schedHTML =
    schedItems.length === 0
      ? `<div style="font-size:12px;font-family:var(--mono);color:${C.muted};text-align:center;padding:10px 0;">No events — tap + to add</div>`
      : schedItems
          .map(
            (item, i) =>
              `<div class="sched-item"><div class="sched-badge">${esc(item.time)}</div><div class="sched-text">${esc(item.text)}</div><button class="sched-del" onclick="deleteSchedItem(${i})">✕</button></div>`,
          )
          .join("");

  const entries = p.moneyEntries || [];
  const inc = sumMoney(p, "income");
  const exp = sumMoney(p, "expense");
  const net = inc - exp;

  return `
<!-- Date nav -->
<div class="card card-solo">
	<div class="date-nav">
		<button class="nav-arrow" onclick="navDate(-1)">‹</button>
		<div style="flex:1;text-align:center;">
			<div style="font-weight:700;font-size:16px;color:${isT ? C.accent : C.text};">${isT ? "Today" : fmt(d, { weekday: "long" })}</div>
			<div style="font-size:12px;color:${C.muted};font-family:var(--mono);">${fmt(d, { month: "long", day: "numeric", year: "numeric" })}</div>
		</div>
		<div style="display:flex;flex-direction:column;align-items:center;gap:4px;">
			${!isT ? `<button class="today-pill" onclick="goToday()">Today</button>` : ""}
			<button class="nav-arrow" onclick="navDate(1)" style="opacity:${canFwd ? 1 : 0.3};">›</button>
		</div>
	</div>
	${!isT ? `<div style="margin-top:10px;padding:8px 12px;background:${C.accent}12;border:1px solid ${C.accent}28;border-radius:10px;font-size:12px;color:${C.accent};font-family:var(--mono);text-align:center;">📅 Viewing ${fmt(d, { weekday: "short", month: "short", day: "numeric" })}</div>` : ""}
</div>

<!-- Weather -->
<div class="card card-solo"><span class="slabel">Weather</span><div style="display:flex;gap:6px;">${WEATHERS.map((w) => `<button onclick="setWeather(${w.id})" style="flex:1;background:${p.weather === w.id ? C.accent + "18" : "none"};border:1.5px solid ${p.weather === w.id ? C.accent : C.border};border-radius:12px;padding:10px 4px;cursor:pointer;transition:all .2s;"><div style="font-size:20px;">${w.emoji}</div><div style="font-size:8px;font-family:var(--mono);color:${p.weather === w.id ? C.accent : C.muted};margin-top:4px;">${w.label}</div></button>`).join("")}</div></div>

<!-- Schedule + To-Do -->
<div class="card-pair">
	<div class="card">
		<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
			<span class="slabel" style="margin-bottom:0;">📅 Schedule</span>
			<button style="color:${C.accent};font-size:22px;line-height:1;padding:0 4px;font-weight:300;" onclick="openSchedModal()">+</button>
		</div>
		${schedHTML}
	</div>
	<div class="card">
		<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
			<span class="slabel" style="margin-bottom:0;">✅ To-Do${todos.length > 0 ? ` <span style="color:${C.accent};">${doneTodos}/${todos.length}</span>` : ""}
			</span>
			<button style="color:${C.accent};font-size:22px;line-height:1;padding:0 4px;font-weight:300;" onclick="openAddText('todos')">+</button>
		</div>
		${todos.length > 0 && doneTodos > 0 ? `<div style="margin-bottom:10px;">${pbar(doneTodos / todos.length, C.accent)}</div>` : ""}
		${todos.length === 0 ? `<div style="font-size:12px;font-family:var(--mono);color:${C.muted};text-align:center;padding:8px 0;">Tap + to add tasks</div>` : ""}
		${(todos || []).map((it) => `<div class="cl-item"><button class="cl-check" onclick="toggleCL('todos','${it.id}')" style="${it.isDone ? `background:${C.accent};border-color:${C.accent};color:#000;` : `border-color:${C.accent}40;`}">${it.isDone ? "✓" : ""}</button><span style="flex:1;font-size:14px;min-width:0;word-break:break-word;overflow-wrap:break-word;white-space:normal;${it.isDone ? `color:${C.muted};text-decoration:line-through;` : ""}">${esc(it.text)}</span><button class="icon-btn" onclick="deleteCL('todos','${it.id}')">✕</button></div>`).join("")}
	</div>
</div>

<!-- Habits Today + Steps -->
<div class="card-pair">
	<div class="card">
		<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
			<span class="slabel" style="margin-bottom:0;">Habits Today</span>
			${ring(habPct, C.accent, 44, `<span style="font-size:10px;font-weight:700;color:${C.text};">${Math.round(habPct * 100)}%</span>`)}
		</div>
		${S.habits.length === 0 ? `<div style="font-size:12px;font-family:var(--mono);color:${C.muted};">Add habits in Habits tab →</div>` : ""}
		${S.habits
      .filter((h) => habitAllowedOnDate(h, d))
      .map((h) => {
        const done = habDone.includes(h.id);
        return `<div style="display:flex;align-items:center;gap:12px;padding:8px 0;border-bottom:1px solid rgba(42,42,50,.4);min-width:0;overflow:hidden;"><button onclick="toggleHabitDay('${h.id}')" style="width:24px;height:24px;border-radius:8px;border:1.5px solid ${done ? h.color : h.color + "40"};background:${done ? h.color : "none"};cursor:pointer;display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:900;color:#000;flex-shrink:0;transition:all .2s;">${done ? "✓" : ""}</button><span style="font-size:16px;flex-shrink:0;">${h.emoji}</span><span style="flex:1;font-size:14px;word-break:break-word;overflow-wrap:break-word;white-space:normal;">${esc(h.name)}</span><span style="background:${h.color}20;border-radius:99px;padding:3px 9px;font-size:12px;font-weight:700;font-family:var(--mono);color:${h.color};flex-shrink:0;">🔥${h.currentStreak || 0}d</span></div>`;
      })
      .join("")}
	</div>
</div>

<!-- Water -->
<div class="card card-solo"><span class="slabel">Water · ${p.waterGlasses || 0}/8</span><div class="water-row">${[...Array(8)].map((_, i) => `<span class="water-cup${i < (p.waterGlasses || 0) ? " filled" : ""}" onclick="setWater(${i + 1})">💧</span>`).join("")}</div><div style="margin-top:8px;">${pbar((p.waterGlasses || 0) / 8, C.blue)}</div></div>

<!-- Money -->
<div class="card card-solo stat-val">
	<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
		<span class="slabel" style="margin-bottom:0;">💰 Money</span>
		<button style="color:${C.green};font-size:22px;padding:0 4px;font-weight:300;" onclick="openAddMoney()">+</button>
	</div>
	<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;margin-bottom:${entries.length ? 12 : 0}px;">
		${[
      ["IN", `₹${inc.toFixed(2)}`, C.green],
      ["OUT", `₹${exp.toFixed(2)}`, C.red],
      ["NET", `₹${net.toFixed(2)}`, net >= 0 ? C.green : C.red],
    ]
      .map(
        ([l, v, col]) =>
          `<div style="text-align:center;background:${col}12;border:1px solid ${col}30;border-radius:10px;padding:10px 8px;"><div style="font-size:9px;font-family:var(--mono);color:${C.muted};">${l}</div><div style="font-size:14px;font-weight:700;color:${col};font-family:var(--mono);">${v}</div></div>`,
      )
      .join("")}
	</div>
	${entries.map((e) => `<div class="money-row"><div style="width:8px;height:8px;border-radius:99px;background:${e.type === "income" ? C.green : C.red};flex-shrink:0;"></div><span style="flex:1;font-size:13px;word-break:break-word;overflow-wrap:break-word;white-space:normal;">${esc(e.description)}</span>${e.category ? `<span style="font-size:10px;font-family:var(--mono);background:${C.surface2};padding:2px 6px;border-radius:6px;color:${C.muted};">${esc(e.category)}</span>` : ""}<span style="font-size:14px;font-weight:700;font-family:var(--mono);color:${e.type === "income" ? C.green : C.red};flex-shrink:0;">₹${e.type === "income" ? "+" : "-"}${e.amount.toFixed(2)}</span><button class="icon-btn" onclick="deleteMoney('${e.id}')">✕</button></div>`).join("")}
</div>

<!-- Notes -->
<div class="card card-solo">
	<span class="slabel">Notes</span>
	<textarea placeholder="Thoughts, reflections…" style="min-height:90px;" oninput="saveNote(this.value)">${esc(p.notes || "")}</textarea>
</div>`;
}
