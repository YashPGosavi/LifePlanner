function vInsights() {
  const l30 = Array.from({ length: 30 }, (_, i) => addDays(new Date(), -i)),
    p30 = l30.map((d) => getDayPlan(d));
  const habRate =
    S.habits.length > 0
      ? p30.reduce((s, p) => s + p.habitsDone.length, 0) /
        (S.habits.length * 30)
      : 0;
  const allT = p30.reduce((s, p) => s + (p.todos || []).length, 0),
    doneT = p30.reduce(
      (s, p) => s + (p.todos || []).filter((i) => i.isDone).length,
      0,
    );
  const taskRate = allT > 0 ? doneT / allT : 0,
    noteDays = p30.filter(
      (p) => String(p.notes || "").trim().length > 0,
    ).length,
    noteRate = noteDays / 30;
  const spend = p30.reduce((s, p) => s + sumMoney(p, "expense"), 0);
  const totalSteps30 = p30.reduce((s, p) => s + (p.steps || 0), 0),
    stepsGoalDays = p30.filter((p) => (p.steps || 0) >= STEPS_GOAL).length;
  const expData = expenseByCategory(p30);
  const topCat = topExpenseCategory(expData);
  const spendInsight = spendingInsight(expData);
  const insights = [];
  if (S.habits.length > 0) {
    if (habRate > 0.8)
      insights.push({
        title: "🏆 Excellent Habits!",
        body: `${Math.round(habRate * 100)}% completion!`,
        type: "success",
        icon: "🏆",
      });
    else if (habRate > 0.5)
      insights.push({
        title: "📈 Good Habit Rate",
        body: `${Math.round(habRate * 100)}% completion. Keep going!`,
        type: "warning",
        icon: "📈",
      });
    else
      insights.push({
        title: "⚠️ Habits Need Attention",
        body: `Only ${Math.round(habRate * 100)}%.`,
        type: "danger",
        icon: "⚠️",
      });
  }
  if (stepsGoalDays > 20)
    insights.push({
      title: "🚶 Step Goal Crusher!",
      body: `Hit ${STEPS_GOAL.toLocaleString()} on ${stepsGoalDays}/30 days!`,
      type: "success",
      icon: "👟",
    });
  else if (stepsGoalDays < 5 && totalSteps30 > 0)
    insights.push({
      title: "👟 Walk More",
      body: `Only ${stepsGoalDays} days hitting step goal.`,
      type: "warning",
      icon: "🚶",
    });
  if (spend > 1000)
    insights.push({
      title: "💸 High Spending",
      body: `₹${Math.round(spend)} in 30 days.`,
      type: "danger",
      icon: "💳",
    });
  else if (spend > 0)
    insights.push({
      title: "✅ Spending in Check",
      body: `₹${Math.round(spend)} in 30 days.`,
      type: "success",
      icon: "✅",
    });
  if (noteDays > 5)
    insights.push({
      title: "✍️ Reflection habit",
      body: `You wrote about ${noteDays} of the last 30 days. Keep capturing what matters.`,
      type: "success",
      icon: "✍️",
    });
  const gw = p30.filter((p) => (p.waterGlasses || 0) >= 6).length;
  if (gw > 20)
    insights.push({
      title: "💧 Great Hydration!",
      body: `${gw}/30 days with 6+ glasses.`,
      type: "success",
      icon: "💧",
    });
  else if (gw < 10)
    insights.push({
      title: "💧 Drink More Water",
      body: `Only ${gw} days with enough hydration.`,
      type: "warning",
      icon: "💧",
    });
  if (taskRate > 0.75)
    insights.push({
      title: "✅ High Productivity",
      body: `${Math.round(taskRate * 100)}% of tasks done!`,
      type: "success",
      icon: "📋",
    });
  if (insights.length === 0)
    insights.push({
      title: "📊 Start Logging!",
      body: "Insights appear as you log daily.",
      type: "info",
      icon: "📊",
    });
  const iC = {
    success: C.green,
    warning: C.yellow,
    danger: C.red,
    info: C.blue,
  };
  const ranked = S.habits
    .map((h) => {
      const allowedDays = l30.filter((d) => habitAllowedOnDate(h, d));
      const done = allowedDays.filter((d) =>
        (getDayPlan(d).habitsDone || []).includes(h.id),
      ).length;
      const pct = allowedDays.length ? done / allowedDays.length : 0;
      return { h, d: done, pct };
    })
    .sort((a, b) => b.d - a.d);

  return `<div class="card card-solo"><span class="slabel">30-Day Overview</span><div style="display:flex;justify-content:space-around;flex-wrap:wrap;gap:12px;">${[
    ["Habits", habRate, C.accent],
    ["Tasks", taskRate, C.blue],
    ["Day notes", noteRate, C.yellow],
    ["Steps", stepsGoalDays / 30, C.green],
  ]
    .map(
      ([l, p, col]) =>
        `<div style="display:flex;flex-direction:column;align-items:center;gap:6px;">${ring(p, col, 68, `<span style="font-size:13px;font-weight:700;color:${C.text};">${Math.round(p * 100)}%</span>`)}<span style="font-size:9px;font-family:var(--mono);color:${C.muted};">${l}</span></div>`,
    )
    .join("")}</div></div>

<div class="sg2">${statTile("30d Steps", totalSteps30 >= 1000 ? Math.round(totalSteps30 / 1000) + "k" : String(totalSteps30), C.blue, "👟")}${statTile("Goal Days", `${stepsGoalDays}/30`, C.green, "🎯")}</div>
${insights.map((ins) => `<div class="ins-card" style="border:1px solid ${iC[ins.type]}40;"><div class="ins-icon-wrap" style="background:${iC[ins.type]}20;">${ins.icon}</div><div><div style="font-size:14px;font-weight:600;margin-bottom:4px;">${ins.title}</div><div style="font-size:12px;font-family:var(--mono);color:${C.muted};">${ins.body}</div></div></div>`).join("")}

	${(() => {
    const typeColors = {
      success: C.green,
      warning: C.yellow,
      danger: C.red,
      info: C.blue,
    };

    const color = typeColors[spendInsight.type] || C.blue;

    return `
	<div class="ins-card" style="border:1px solid ${color}40;">
		<div class="ins-icon-wrap" style="background:${color}20;">💳</div>

		<div>
			<div style="font-size:14px;font-weight:600;margin-bottom:4px;">
				${spendInsight.title}
			</div>

			<div style="font-size:12px;font-family:var(--mono);color:${C.muted};">
				${spendInsight.body}
			</div>
		</div>
	</div>`;
  })()}

<!-- Habit leaderboard -->
<div class="card-pair">
	<div class="card">
		<span class="slabel">Habit Leaderboard — 30 Days</span>
		${ranked.length === 0 ? `<div style="font-size:12px;font-family:var(--mono);color:${C.muted};">No habits yet</div>` : ""}
		${ranked.map(({ h, d, pct }, i) => `<div style="margin-bottom:12px;"><div style="display:flex;align-items:center;gap:8px;margin-bottom:4px;min-width:0;"><span style="font-size:12px;font-family:var(--mono);color:${C.muted};width:20px;flex-shrink:0;">#${i + 1}</span><span style="flex-shrink:0;">${h.emoji}</span><span style="flex:1;font-size:13px;word-break:break-word;overflow-wrap:break-word;white-space:normal;">${esc(h.name)}</span><span style="font-size:11px;font-family:var(--mono);color:${h.color};flex-shrink:0;">${d}/${l30.filter((d) => habitAllowedOnDate(h, d)).length}</span></div>${pbar(pct, h.color)}</div>`).join("")}
	</div>
  
	<div class="card card-solo"><span class="slabel">Expense Trend (30 Days)</span>${expenseTrendChart(p30)}</div>

	<div class="card card-solo">
			<span class="slabel">Expense Breakdown (30 Days)</span> 
			<div style="display:flex;gap:20px;align-items:center;flex-wrap:wrap;">${pieChart(expData)}<div style="flex:1;">${categoryLegend(expData)}</div>
	</div>

</div>
</div>`;
}
