let lpProfileEditOpen = false;
function vProfile() {
  const profile = S.profile || {},
    fullName = String(profile.fullName || "Planner user");
  const initials =
    fullName
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .map((word) => word[0])
      .join("")
      .slice(0, 2)
      .toUpperCase() || "LP";
  const bestStreak = S.habits.reduce(
    (best, habit) => Math.max(best, Number(habit.longestStreak) || 0),
    0,
  );
  const bestHabit = S.habits.find(
    (habit) => (Number(habit.longestStreak) || 0) === bestStreak,
  );
  const densities = [
    { id: "compact", icon: "▤", label: "Compact" },
    { id: "comfortable", icon: "▥", label: "Comfortable" },
    { id: "spacious", icon: "▦", label: "Spacious" },
  ];
  const yearSteps = Array.from({ length: 365 }, (_, index) =>
    addDays(new Date(new Date().getFullYear(), 0, 1), index),
  ).reduce((sum, day) => sum + (getDayPlan(day).steps || 0), 0);
  const joined = profile.joinDate
    ? new Date(profile.joinDate).toLocaleDateString(undefined, {
        month: "long",
        day: "numeric",
        year: "numeric",
      })
    : "Not set";
  const dayPlans = Object.values(S.dayPlans || {});
  const tasks = dayPlans.flatMap((day) => day.todos || []);
  const events = lpAllEvents();
  const transactions = lpAllTransactions();
  const workouts = lpData.workouts || [];
  const totalSteps = dayPlans.reduce(
    (sum, day) => sum + (Number(day.steps) || 0),
    0,
  );
  const totalExpenses = transactions
    .filter((item) => item.type === "expense")
    .reduce((sum, item) => sum + (Number(item.amount) || 0), 0);
  const totalIncome = transactions
    .filter((item) => item.type === "income")
    .reduce((sum, item) => sum + (Number(item.amount) || 0), 0);
  const allDates = [
    ...Object.keys(S.dayPlans || {}),
    ...lpData.journal.map((item) => item.date),
    ...workouts.map((item) => item.date),
    ...transactions.map((item) => item.date),
    ...events.map((item) => item.date),
  ]
    .map((value) => String(value || "").slice(0, 10))
    .filter((value) => /^\d{4}-\d{2}-\d{2}$/.test(value));
  const uniqueDates = [...new Set(allDates)].sort();
  const activityRange = uniqueDates.length
    ? `${lpDate(uniqueDates[0])} – ${lpDate(uniqueDates[uniqueDates.length - 1])}`
    : "No dated activity yet";

  window.lpSaveProfileName = (name) => {
    const nextName = String(name || "").trim();
    if (!nextName) return;
    S.profile = {
      ...S.profile,
      fullName: nextName,
      joinDate: S.profile?.joinDate || new Date().toISOString(),
    };
    saveProfile();
    lpProfileEditOpen = false;
    renderContent();
  };
  window.lpToggleProfileEdit = () => {
    lpProfileEditOpen = !lpProfileEditOpen;
    const form = document.getElementById("lpProfileEditForm");
    const trigger = document.querySelector(".lp-profile-edit-trigger");
    if (trigger)
      trigger.setAttribute("aria-expanded", String(lpProfileEditOpen));
    if (form) {
      form.hidden = !lpProfileEditOpen;
      if (lpProfileEditOpen) form.elements.fullName.focus();
    }
  };

  return `${lpPageHead("PERSONAL SETTINGS", "Profile", "Manage your planner identity, display preferences and local data.")}
    <section class="card lp-card lp-profile-card">
      <div class="lp-profile-identity"><div class="lp-profile-avatar" aria-hidden="true">${lpEsc(initials)}</div><div class="lp-profile-summary"><span class="slabel">YOUR PROFILE</span><h2>${lpEsc(fullName)}</h2><p>Planner started ${lpEsc(joined)}</p></div><button type="button" class="lp-profile-edit-trigger" aria-label="Edit profile name" aria-expanded="${lpProfileEditOpen}" onclick="lpToggleProfileEdit()">✎</button></div>
      <form id="lpProfileEditForm" class="lp-profile-edit" ${lpProfileEditOpen ? "" : "hidden"} onsubmit="event.preventDefault();lpSaveProfileName(this.elements.fullName.value)">
        <label class="lp-field">Display name<input name="fullName" type="text" autocomplete="name" maxlength="80" value="${lpEsc(fullName)}" required></label>
        <button class="btn btn-g" type="submit">Save profile</button>
      </form>
    </section>
    <section class="card lp-card"><div class="lp-card-head">Your activity <span class="lp-card-count">All time · ${uniqueDates.length} active days</span></div><p class="lp-muted lp-profile-activity-range">Activity dates: ${lpEsc(activityRange)}</p><div class="lp-profile-stats">
      <div><span>📅</span><strong>${Object.keys(S.dayPlans).length}</strong><small>Days logged</small></div>
      <div><span>✓</span><strong>${tasks.filter((task) => task.isDone).length}/${tasks.length}</strong><small>Tasks completed / planned</small></div>
      <div><span>🔥</span><strong>${S.habits.length}</strong><small>Habits tracked</small></div>
      <div><span>👟</span><strong>${totalSteps.toLocaleString()}</strong><small>Total steps · ${yearSteps.toLocaleString()} this year</small></div>
      <div><span>🏋</span><strong>${workouts.length}</strong><small>Workouts · ${workouts.reduce((sum, item) => sum + (Number(item.duration) || 0), 0)} total minutes</small></div>
      ${bestHabit ? `<div><span>🏆</span><strong>${bestStreak} days</strong><small>Best streak · ${lpEsc(bestHabit.name)}</small></div>` : ""}
      <div><span>✎</span><strong>${lpData.journal.length}</strong><small>Journal entries</small></div>
      <div><span>▤</span><strong>${lpData.learning.length}</strong><small>Learning items · ${lpData.learning.filter((item) => item.status === "done").length} completed</small></div>
      <div><span>₹</span><strong>${lpMoney(totalIncome)}</strong><small>Total income · ${transactions.filter((item) => item.type === "income").length} records</small></div>
      <div><span>↘</span><strong>${lpMoney(totalExpenses)}</strong><small>Total spending · ${transactions.filter((item) => item.type === "expense").length} records</small></div>
      <div><span>◎</span><strong>${lpData.goals.filter((item) => item.status === "done").length}/${lpData.goals.length}</strong><small>Goals completed / tracked</small></div>
      <div><span>◷</span><strong>${events.length}</strong><small>Calendar events</small></div>
    </div></section>
    <section class="card lp-card"><div class="lp-card-head">Display density</div><p class="lp-muted">Choose how much content is shown on screen.</p><div class="lp-profile-density">${densities.map((density) => `<button class="lp-profile-density-option ${S.density === density.id ? "active" : ""}" onclick="setDensity('${density.id}')" aria-pressed="${S.density === density.id}"><span>${density.icon}</span><strong>${density.label}</strong></button>`).join("")}</div></section>
    <section class="card lp-card"><div class="lp-card-head">Data & backup</div><p class="lp-profile-note">Your planner data is stored locally on this device. Export a backup before clearing browser data or switching devices.</p><div class="lp-profile-actions">
      <button class="btn btn-g" onclick="exportData()">📤 Export data (JSON)</button>
      <button class="btn btn-g" onclick="document.getElementById('importFile').click()">📥 Import data (JSON)</button>
      <input type="file" id="importFile" accept=".json" hidden onchange="importData(this)">
      <button class="btn btn-g lp-profile-danger" onclick="confirmClear()">🗑 Clear all data</button>
    </div></section>
    <section class="card lp-card lp-profile-version"><strong>Life Planner</strong><small>v2.1 · Offline · No account needed</small></section>`;
}
