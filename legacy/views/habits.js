function vHabits() {
  const today = new Date(),
    p = getDayPlan(today),
    todaysHabits = S.habits.filter((h) => habitAllowedOnDate(h, today)),
    habDone = (p.habitsDone || []).filter((id) =>
      todaysHabits.some((h) => h.id === id),
    );

  const habPct = todaysHabits.length ? habDone.length / todaysHabits.length : 0;
  const l30 = Array.from({ length: 30 }, (_, i) => addDays(today, -29 + i));

  const cards = S.habits
    .map((h) => {
      const done30 = l30.map((d) => {
        if (!habitAllowedOnDate(h, d)) return null;
        return (getDayPlan(d).habitsDone || []).includes(h.id);
      });
      const isDoneToday = habDone.includes(h.id);
      const allowedDays = done30.filter((v) => v !== null).length;
      const count30 = done30.filter((v) => v === true).length;
      const pct30 = allowedDays ? count30 / allowedDays : 0;
      return `<div class="hb-card" style="${isDoneToday ? `border-color:${h.color}50;` : ""}">
	<div style="display:flex;align-items:flex-start;gap:12px;margin-bottom:14px;">
		<div class="hb-emoji-wrap" style="background:${h.color}18;flex-shrink:0;">${h.emoji}</div>
		<div style="flex:1;min-width:0;">
			<div style="font-size:16px;font-weight:600;word-break:break-word;overflow-wrap:break-word;white-space:normal;">${esc(h.name)}</div>
			<div style="font-size:11px;font-family:var(--mono);color:${C.muted};margin-top:2px;">${h.frequency}</div>
			<div style="display:flex;align-items:center;gap:8px;margin-top:8px;">
				<button onclick="toggleHabitDay('${h.id}')" style="padding:6px 14px;border-radius:9px;border:1.5px solid ${isDoneToday ? h.color : h.color + "40"};background:${isDoneToday ? h.color : "none"};cursor:pointer;font-size:13px;font-weight:700;color:${isDoneToday ? "#000" : h.color};transition:all .2s;">${isDoneToday ? "✓ Done" : "Mark Done"}</button>
				<span class="hb-streak" style="background:${h.color}20;color:${h.color};">🔥 ${h.currentStreak || 0}d</span>
			</div>
		</div>
		<div style="display:flex;flex-direction:column;align-items:center;gap:8px;flex-shrink:0;">
			${ring(pct30, h.color, 54, `<div style="text-align:center;line-height:1.2;"><div style="font-size:10px;font-weight:700;color:${C.text};">${Math.round(pct30 * 100)}%</div><div style="font-size:8px;color:${C.muted};font-family:var(--mono);">30d</div></div>`)}
			<div style="display:flex;gap:6px;">
				<button class="icon-btn" style="font-size:16px;" onclick="openHabitModal('${h.id}')">✎</button>
				<button class="icon-btn" style="font-size:16px;" onclick="deleteHabit('${h.id}')">🗑</button>
			</div>
		</div>
	</div>
	<div style="font-size:9px;font-family:var(--mono);color:${C.muted};letter-spacing:1px;margin-bottom:6px;">LAST 30 DAYS</div>
	<div class="hb-hm">${done30.map((done) => `<div class="hb-hm-cell" style="background:${done === true ? h.color : done === false ? h.color + "20" : C.surface2};"></div>`).join("")}</div>
	<div class="hb-footer"><span>Longest: ${h.longestStreak || 0}d</span><span style="color:${h.color};">${Math.round(pct30 * 100)}% in 30 days</span></div>
	${pbar(pct30, h.color)}
</div>`;
    })
    .join("");

  return `<div class="card card-solo" style="background:linear-gradient(135deg,${C.surface},${C.surface3});">
	<div style="display:flex;align-items:center;gap:16px;">
		${ring(habPct, C.accent, 70, `<div style="text-align:center;"><div style="font-size:18px;font-weight:700;color:${C.text};">${Math.round(habPct * 100)}%</div></div>`)}
		<div style="flex:1;">
			<div style="font-size:18px;font-weight:700;margin-bottom:6px;">${habDone.length}/${S.habits.length} habits today</div>
			${pbar(habPct, C.accent, 8)}
			<div style="font-size:11px;font-family:var(--mono);color:${C.muted};margin-top:6px;">${S.habits.length === 0 ? "Add your first habit below" : habPct === 1 ? "🎉 All done today!" : habPct > 0.5 ? "More than halfway!" : "Let's get started!"}</div>
		</div>
	</div>
</div>
${S.habits.length === 0 ? `<div class="card card-solo" style="text-align:center;padding:32px;color:${C.muted};font-family:var(--mono);font-size:13px;">No habits yet.<br><br>Tap the button below to add your first habit.</div>` : ""}
<div class="habits-grid">${cards}</div>
<button class="btn btn-a btn-full" onclick="openHabitModal()" style="font-size:15px;padding:16px;border-radius:16px;margin-top:4px;">+ Add Habit</button>`;
}
