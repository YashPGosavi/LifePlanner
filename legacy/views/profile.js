function vProfile() {
  const p = S.profile,
    initials = p.fullName
      .split(" ")
      .map((w) => w[0])
      .join("")
      .slice(0, 2)
      .toUpperCase();
  const bestStreak = S.habits.reduce(
    (b, h) => ((h.longestStreak || 0) > b ? h.longestStreak || 0 : b),
    0,
  );
  const bestH = S.habits.find((h) => h.longestStreak === bestStreak);
  const densities = [
    { id: "compact", icon: "▤", label: "Compact" },
    { id: "comfortable", icon: "▥", label: "Comfortable" },
    { id: "spacious", icon: "▦", label: "Spacious" },
  ];
  const yearSteps = Array.from({ length: 365 }, (_, i) =>
    addDays(new Date(new Date().getFullYear(), 0, 1), i),
  ).reduce((s, d) => s + (getDayPlan(d).steps || 0), 0);
  const bestStreakLabel = bestH
    ? `${bestH.longestStreak || 0}d · ${(bestH.name || "").slice(0, 16)}${(bestH.name || "").length > 16 ? "…" : ""}`
    : null;

  return `
<div class="card-pair">
  <div class="card">
    <div style="display:flex;align-items:center;gap:14px;">
      <div class="profile-ava">${initials}</div>
      <div style="min-width:0;">
        <div style="font-size:18px;font-weight:600;word-break:break-word;overflow-wrap:break-word;white-space:normal;">${esc(p.fullName)}</div>
        <div style="font-size:11px;font-family:var(--mono);color:${C.muted};">Joined ${fmt(p.joinDate, { month: "short", day: "numeric", year: "numeric" })}</div>
      </div>
    </div>
  </div>
  <div class="card">
    <span class="slabel">Your Stats</span>
    ${[
      ["📅", "Days logged", Object.keys(S.dayPlans).length],
      ["🔥", "Habits tracked", S.habits.length],
      ["👟", "Steps this year", yearSteps.toLocaleString()],
      bestH ? ["🏆", "Best streak", bestStreakLabel] : null,
    ]
      .filter(Boolean)
      .map(
        ([icon, label, value]) =>
          `<div class="stat-row"><span style="font-size:14px;">${icon} ${label}</span><span style="font-size:13px;color:${C.muted};font-family:var(--mono);word-break:break-word;overflow-wrap:break-word;white-space:normal;max-width:120px;">${value}</span></div>`,
      )
      .join("")}
  </div>
</div>

<div class="card card-solo">
  <span class="slabel">View Density</span>
  <div style="display:flex;gap:8px;">
    ${densities.map((d) => `<button onclick="setDensity('${d.id}')" style="flex:1;display:flex;flex-direction:column;align-items:center;gap:6px;padding:12px 8px;border-radius:12px;border:1.5px solid ${S.density === d.id ? C.accent : C.border};background:${S.density === d.id ? C.accent + "18" : "none"};cursor:pointer;"><span style="font-size:20px;color:${S.density === d.id ? C.accent : C.muted};">${d.icon}</span><span style="font-size:11px;font-family:var(--mono);font-weight:700;color:${S.density === d.id ? C.accent : C.muted};">${d.label.toUpperCase()}</span></button>`).join("")}
  </div>
</div>

<div class="card card-solo">
  <span class="slabel">Data & Backup</span>
  <div style="font-size:11px;color:${C.muted};margin-bottom:14px;padding:10px;background:${C.surface2};border-radius:8px;line-height:1.6;">✅ All data stored <strong style="color:${C.text};">locally on your device</strong>. No server, no account.</div>
  <button class="btn btn-g btn-full" style="margin-bottom:8px;" onclick="exportData()">📤 Export Data (JSON)</button>
  <button class="btn btn-g btn-full" style="margin-bottom:8px;color:${C.accent};border-color:${C.accent}40;" onclick="document.getElementById('importFile').click()">📥 Import Data (JSON)</button>
  <input type="file" id="importFile" accept=".json" style="display:none;" onchange="importData(this)"/>
  <button class="btn btn-g btn-full" onclick="confirmClear()" style="background:${C.red}20;border:1px solid ${C.red}40;color:${C.red};border-radius:10px;padding:10px 16px;cursor:pointer;font-size:14px;width:100%;text-align:left;">🗑 Clear All Data</button>
</div>
<div class="card card-solo" style="text-align:center;"><div style="font-size:13px;font-weight:600;margin-bottom:4px;">Life Planner</div><div style="font-size:10px;font-family:var(--mono);color:${C.muted};">v2.1 · Offline · No account needed</div></div>`;
}
