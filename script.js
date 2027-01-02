/* Legacy application core: shared state, helpers, navigation, modal and actions.
  View renderers are kept in focused files under legacy/views/. */
// C is a Proxy — theme-sensitive keys read live CSS variables so light/dark
// mode works without any hardcoded colour strings in the view templates.
const _Cstatic = {
  accent: "#C8F135",
  blue: "#35C8F1",
  yellow: "#F1C135",
  red: "#F14C35",
  green: "#35F18C",
  pink: "#FF6B9D",
  purple: "#C835F1",
  orange: "#F18C35",
};
const _CcssMap = {
  bg: "--bg",
  surface: "--surface",
  surface2: "--surface2",
  surface3: "--surface3",
  border: "--border",
  text: "--text",
  muted: "--muted",
};
const C = new Proxy(_Cstatic, {
  get(target, key) {
    if (_CcssMap[key]) {
      return getComputedStyle(document.documentElement)
        .getPropertyValue(_CcssMap[key])
        .trim();
    }
    return target[key];
  },
});

const CATEGORY_COLORS = {
  Food: C.red,
  Transport: C.orange,
  Shopping: C.purple,
  Bills: C.blue,
  Entertainment: C.pink,
  Health: C.green,
  Education: C.yellow,
  Home: C.accent,
  Travel: C.blue,
  Other: C.muted,
};

// SVG icons for tabs — cleaner, theme-aware, no emoji rendering inconsistency
const SVG_ICONS = {
  daily: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="5"/><line x1="12" y1="2" x2="12" y2="4"/><line x1="12" y1="20" x2="12" y2="22"/><line x1="2" y1="12" x2="4" y2="12"/><line x1="20" y1="12" x2="22" y2="12"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>`,
  habits: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>`,
  weekly: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/><rect x="7" y="14" width="3" height="3" rx="0.5" fill="currentColor" stroke="none"/><rect x="11" y="14" width="3" height="3" rx="0.5" fill="currentColor" stroke="none"/></svg>`,
  monthly: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/><line x1="8" y1="15" x2="16" y2="15"/><line x1="8" y1="19" x2="12" y2="19"/></svg>`,
  annual: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/><line x1="2" y1="20" x2="22" y2="20"/></svg>`,
  insights: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 8v4l3 3"/><line x1="12" y1="16" x2="12" y2="18" stroke-width="2"/></svg>`,
  profile: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>`,
};

const MOOD_SVG = {
  awful: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
  <circle cx="12" cy="12" r="9"/>
  <line x1="9" y1="10" x2="9" y2="10"/>
  <line x1="15" y1="10" x2="15" y2="10"/>
  <path d="M8 16c1.5-2 6.5-2 8 0"/>
  </svg>`,

  bad: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
  <circle cx="12" cy="12" r="9"/>
  <line x1="9" y1="10" x2="9" y2="10"/>
  <line x1="15" y1="10" x2="15" y2="10"/>
  <line x1="9" y1="16" x2="15" y2="16"/>
  </svg>`,

  okay: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
  <circle cx="12" cy="12" r="9"/>
  <line x1="9" y1="10" x2="9" y2="10"/>
  <line x1="15" y1="10" x2="15" y2="10"/>
  <line x1="8" y1="15" x2="16" y2="15"/>
  </svg>`,

  good: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
  <circle cx="12" cy="12" r="9"/>
  <line x1="9" y1="10" x2="9" y2="10"/>
  <line x1="15" y1="10" x2="15" y2="10"/>
  <path d="M8 15c2 2 6 2 8 0"/>
  </svg>`,

  great: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
  <circle cx="12" cy="12" r="9"/>
  <circle cx="9" cy="10" r="1"/>
  <circle cx="15" cy="10" r="1"/>
  <path d="M8 14c2.5 3 5.5 3 8 0"/>
  </svg>`,
};

const TABS = [
  { id: "daily", label: "Today", icon: SVG_ICONS.daily },
  { id: "habits", label: "Habits", icon: SVG_ICONS.habits },
  { id: "weekly", label: "Week", icon: SVG_ICONS.weekly },
  { id: "monthly", label: "Month", icon: SVG_ICONS.monthly },
  { id: "annual", label: "Annual", icon: SVG_ICONS.annual },
  { id: "insights", label: "Insights", icon: SVG_ICONS.insights },
  { id: "profile", label: "Profile", icon: SVG_ICONS.profile },
];
const MOODS = [
  { id: 0, emoji: "😭", label: "Awful", color: "#EF4444" },
  { id: 1, emoji: "😔", label: "Bad", color: "#F97316" },
  { id: 2, emoji: "😐", label: "Okay", color: "#EAB308" },
  { id: 3, emoji: "🙂", label: "Good", color: "#90EE90" },
  { id: 4, emoji: "😄", label: "Great", color: "#22C55E" },
];
const WEATHERS = [
  { id: 0, emoji: "☀️", label: "Sunny" },
  { id: 1, emoji: "⛅", label: "Partly" },
  { id: 2, emoji: "☁️", label: "Cloudy" },
  { id: 3, emoji: "🌧️", label: "Rainy" },
  { id: 4, emoji: "❄️", label: "Snowy" },
];
const HABIT_EMOJIS = [
  "✨",
  "🏃",
  "📚",
  "💧",
  "🧘",
  "💪",
  "🎯",
  "🌱",
  "✍️",
  "🍎",
  "😴",
  "🎨",
  "🎵",
  "💊",
  "🚶",
  "🔥",
  "🥗",
  "💻",
  "🏋️",
  "🧹",
  "🎾",
  "🚴",
];
const HABIT_COLORS = [
  "#C8F135",
  "#35C8F1",
  "#F1C135",
  "#F14C35",
  "#35F18C",
  "#C835F1",
  "#F18C35",
  "#FF6B9D",
];
const FREQ = ["Daily", "Weekdays", "Weekends"];
const STEPS_GOAL = 10000;
const MONTHS_S = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

const lsGet = (k) => {
  try {
    return JSON.parse(localStorage.getItem(k) || "null");
  } catch {
    return null;
  }
};
const lsSet = (k, v) => localStorage.setItem(k, JSON.stringify(v));

function emptyPlan(date) {
  return {
    id: dk(date),
    date: new Date(date).toISOString(),
    mood: null,
    weather: null,
    todos: [],
    habitsDone: [],
    waterGlasses: 0,
    steps: 0,
    exerciseNote: "",
    notes: "",
    moneyEntries: [],
    scheduleItems: [],
  };
}

const MONEY_CATEGORIES = {
  expense: [
    "Food",
    "Transport",
    "Shopping",
    "Bills",
    "Entertainment",
    "Health",
    "Education",
    "Home",
    "Travel",
    "Other",
  ],
  income: [
    "Salary",
    "Business",
    "Freelance",
    "Investment",
    "Gift",
    "Refund",
    "Other",
  ],
};

const S = {
  dayPlans: lsGet("lp_dayPlans") || {},
  habits: lsGet("lp_habits") || [],
  profile: lsGet("lp_profile") || null,
  tab: "daily",
  selDate: new Date(),
  wkOffset: 0,
  moOffset: 0,
  annYear: new Date().getFullYear(),
  modal: null,
  selCalDay: null,
  _mType: "expense",
  _mForm: { description: "", amount: "", category: "" },
  _hForm: { emoji: "✨", color: C.accent, frequency: "Daily" },
  density: lsGet("lp_density") || "comfortable",
  theme: lsGet("lp_theme") || "system", // "system" | "light" | "dark"
};

const planCache = {};
const savePlans = () => lsSet("lp_dayPlans", S.dayPlans);
const saveHabits = () => lsSet("lp_habits", S.habits);
const saveProfile = () => lsSet("lp_profile", S.profile);
const saveDensity = () => lsSet("lp_density", S.density);
const saveTheme = () => lsSet("lp_theme", S.theme);

function applyTheme() {
  const root = document.documentElement;
  if (S.theme === "light") {
    root.setAttribute("data-theme", "light");
  } else if (S.theme === "dark") {
    root.setAttribute("data-theme", "dark");
  } else {
    // system: remove attribute, let CSS media query decide
    root.removeAttribute("data-theme");
  }
}

function updateFavicon() {
  // Determine effective theme (system resolves via media query)
  let effective = S.theme;
  if (effective === "system") {
    effective = window.matchMedia("(prefers-color-scheme: dark)").matches
      ? "dark"
      : "light";
  }
  const suffix = effective === "light" ? "-light" : "-dark";

  // Update <link rel="icon">
  let link = document.querySelector('link[rel="icon"]');
  if (!link) {
    link = document.createElement("link");
    link.rel = "icon";
    document.head.appendChild(link);
  }
  link.href = `appIcon${suffix}.png`;
  link.type = "image/png";

  // Update apple-touch-icon
  let apple = document.querySelector('link[rel="apple-touch-icon"]');
  if (apple) apple.href = `appIcon${suffix}.png`;
}

function cycleTheme() {
  const order = ["system", "light", "dark"];
  S.theme = order[(order.indexOf(S.theme) + 1) % order.length];

  saveTheme();
  applyTheme();
  updateFavicon();

  const btn = document.getElementById("themeToggle");
  if (btn) btn.innerHTML = themeIcon();
  renderContent();
}
const THEME_ICONS = {
  light: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round">
    <circle cx="12" cy="12" r="4"/>
    <line x1="12" y1="2" x2="12" y2="5"/>
    <line x1="12" y1="19" x2="12" y2="22"/>
    <line x1="2" y1="12" x2="5" y2="12"/>
    <line x1="19" y1="12" x2="22" y2="12"/>
    <line x1="4.5" y1="4.5" x2="6.5" y2="6.5"/>
    <line x1="17.5" y1="17.5" x2="19.5" y2="19.5"/>
    <line x1="4.5" y1="19.5" x2="6.5" y2="17.5"/>
    <line x1="17.5" y1="6.5" x2="19.5" y2="4.5"/>
  </svg>`,

  dark: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round">
    <path d="M21 12.8A9 9 0 1 1 11.2 3 7 7 0 0 0 21 12.8z"/>
  </svg>`,

  system: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round">
    <rect x="3" y="4" width="18" height="14" rx="2"/>
    <line x1="8" y1="20" x2="16" y2="20"/>
  </svg>`,
};

function themeIcon() {
  if (S.theme === "light") return THEME_ICONS.light;
  if (S.theme === "dark") return THEME_ICONS.dark;
  return THEME_ICONS.system;
}
const getDayPlan = (d) => {
  const k = dk(d);
  if (planCache[k]) return planCache[k];
  const p = S.dayPlans[k]
    ? { ...emptyPlan(d), ...S.dayPlans[k] }
    : emptyPlan(d);
  planCache[k] = p;
  return p;
};
function saveDayPlan(p) {
  S.dayPlans[p.id] = p;
  planCache[p.id] = p;
  savePlans();
}
function patchDay(d, patch) {
  const p = { ...getDayPlan(d), ...patch };
  saveDayPlan(p);
}

function dk(date) {
  const d = new Date(date);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
function addDays(date, n) {
  const d = new Date(date);
  d.setDate(d.getDate() + n);
  return d;
}
function isToday(date) {
  const t = new Date(),
    d = new Date(date);
  return (
    t.getFullYear() === d.getFullYear() &&
    t.getMonth() === d.getMonth() &&
    t.getDate() === d.getDate()
  );
}
function startOfWeek(date) {
  const d = new Date(date);
  d.setDate(d.getDate() - d.getDay());
  return d;
}
function uid() {
  return crypto.randomUUID?.() || Math.random().toString(36).slice(2);
}
function fmt(date, opts) {
  return new Date(date).toLocaleDateString("en-US", opts);
}
function esc(s) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function fmtTime(t24) {
  try {
    const [h, m] = t24.split(":");
    const hr = parseInt(h);
    return `${hr % 12 || 12}:${m} ${hr >= 12 ? "PM" : "AM"}`;
  } catch {
    return t24;
  }
}

function render() {
  applyTheme();
  if (!S.profile) {
    renderOnboard();
    return;
  }
  const ds = fmt(new Date(), {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
  document.getElementById("hdDate").textContent = ds;
  const hf = document.getElementById("header-footer");
  if (window.innerWidth >= 768) {
    hf.style.display = "block";
    hf.textContent = ds;
  } else {
    hf.style.display = "none";
  }
  const themeBtn = document.getElementById("themeToggle");
  if (themeBtn) themeBtn.innerHTML = themeIcon();

  document.getElementById("tabs").innerHTML = TABS.map(
    (t) =>
      `<button class="tab-btn${(t.group ? S.tab === t.group : S.tab === t.id) ? " active" : ""}" onclick="switchTab('${t.id}')"><span class="ti">${t.icon}</span><span class="tl">${t.label}</span></button>`,
  ).join("");
  updateFavicon();
  renderContent();
}

function switchTab(id) {
  S.tab = id;
  S.modal = null;
  render();
}

function renderContent() {
  const views = {
    daily: vDaily,
    habits: vHabits,
    weekly: vWeekly,
    monthly: vMonthly,
    annual: vAnnual,
    insights: vInsights,
    profile: vProfile,
  };
  const el = document.getElementById("content");
  el.className = `density-${S.density}`;
  el.innerHTML = `<div class="page">${(views[S.tab] || vDaily)()}</div>`;
  renderModal();
}

/* ── Helpers ── */
function ring(progress, color, size, center) {
  const r = (size - 10) / 2,
    c = 2 * Math.PI * r,
    dash = c * Math.min(progress, 1);
  return `<div style="position:relative;width:${size}px;height:${size}px;flex-shrink:0;"><svg width="${size}" height="${size}" style="transform:rotate(-90deg)"><circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${color}26" stroke-width="8"/><circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${color}" stroke-width="8" stroke-dasharray="${dash} ${c}" stroke-linecap="round"/></svg><div style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;">${center || ""}</div></div>`;
}
function pbar(p, color, h) {
  h = h || 5;
  return `<div style="background:${color}26;border-radius:99px;height:${h}px;overflow:hidden;"><div style="width:${Math.min(p, 1) * 100}%;height:100%;background:${color};border-radius:99px;transition:width .6s ease;"></div></div>`;
}
function statTile(title, value, color, icon) {
  return `<div class="stat-tile" style="background:${color}12;border:1px solid ${color}30;"><div class="stat-icon">${icon}</div><div class="stat-val" style="color:${color};">${value}</div><div class="stat-lbl">${title}</div></div>`;
}

/* ══════════════════════════════════
   MODAL
══════════════════════════════════ */
function renderModal() {
  document.getElementById("modalOverlay")?.remove();
  if (!S.modal) return;
  const div = document.createElement("div");
  div.id = "modalOverlay";
  div.className = "modal-bg";
  div.onclick = (e) => {
    if (e.target === div) {
      const modal = S.modal;
      if (modal?.type?.startsWith("lp_")) {
        const form = div.querySelector("form.lp-form");
        if (form?.reportValidity()) form.requestSubmit();
        return;
      }
      if (modal?.type === "addText") {
        const value = document.getElementById("mText")?.value.trim();
        if (value) submitText();
        else closeModal();
        return;
      }
      if (modal?.type === "addSched") {
        const text = document.getElementById("mSchedText")?.value.trim(),
          time = document.getElementById("mSchedTime")?.value || "09:00";
        if (text) submitSched();
        else if (time === "09:00") closeModal();
        return;
      }
      if (modal?.type === "addMoney") {
        const hasInput = ["mMoneyDesc", "mMoneyAmt", "mMoneyCat"].some(
          (id) => Boolean(document.getElementById(id)?.value),
        );
        if (hasInput) submitMoney();
        else closeModal();
        return;
      }
      if (modal?.type === "addHabit" || modal?.type === "editHabit") {
        _saveHbName();
        if (S._hForm._name?.trim()) submitHabit(modal.habit?.id || "");
        else closeModal();
        return;
      }
      if (modal?.type === "jumpDate") {
        const value = document.getElementById("mJumpDate")?.value;
        if (value && value !== dk(S.selDate)) submitJumpDate();
        else closeModal();
        return;
      }
      closeModal();
    }
  };
  div.innerHTML = `<div class="modal-sheet">${buildModal(S.modal)}</div>`;
  document.body.appendChild(div);
  setTimeout(() => div.querySelector("[autofocus]")?.focus(), 80);
}
function closeModal() {
  S.modal = null;
  renderModal();
}
function buildModal(m) {
  if (m.type === "addText")
    return `<div class="modal-hd"><div class="modal-title">Add Task</div><button style="font-size:22px;color:${C.muted};" onclick="closeModal()">×</button></div><input autofocus type="text" id="mText" placeholder="Enter task…" onkeydown="if(event.key==='Enter')submitText()"/><div style="display:flex;gap:10px;margin-top:14px;"><button class="btn btn-g" style="flex:1;" onclick="closeModal()">Cancel</button><button class="btn btn-a" style="flex:1;" onclick="submitText()">Add</button></div>`;
  if (m.type === "addSched")
    return `<div class="modal-hd"><div class="modal-title">Add Schedule Item</div><button style="font-size:22px;color:${C.muted};" onclick="closeModal()">×</button></div><div class="form-lbl" style="margin-top:0;">TIME</div><input type="time" id="mSchedTime" value="09:00" style="margin-bottom:10px;"/><div class="form-lbl">WHAT</div><input autofocus type="text" id="mSchedText" placeholder="e.g. Team meeting, Gym, Lunch…" onkeydown="if(event.key==='Enter')submitSched()"/><div style="display:flex;gap:10px;margin-top:16px;"><button class="btn btn-g" style="flex:1;" onclick="closeModal()">Cancel</button><button class="btn btn-a" style="flex:1;" onclick="submitSched()">Add</button></div>`;
  if (m.type === "addMoney") {
    const isInc = S._mType === "income",
      form = S._mForm || {},
      categories = MONEY_CATEGORIES[S._mType],
      selectedCategory = categories.includes(form.category) ? form.category : "";
    return `<div class="modal-hd"><div class="modal-title">Add Transaction</div><button style="font-size:22px;color:${C.muted};" onclick="closeModal()">×</button></div><div style="display:flex;gap:8px;margin-bottom:14px;"><button onclick="S._mType='expense';renderModal();" style="flex:1;padding:10px 0;border-radius:8px;border:1.5px solid ${!isInc ? C.red : C.border};background:${!isInc ? C.red + "20" : "none"};color:${!isInc ? C.red : C.muted};cursor:pointer;font-weight:600;font-size:13px;">Expense</button><button onclick="S._mType='income';renderModal();" style="flex:1;padding:10px 0;border-radius:8px;border:1.5px solid ${isInc ? C.green : C.border};background:${isInc ? C.green + "20" : "none"};color:${isInc ? C.green : C.muted};cursor:pointer;font-weight:600;font-size:13px;">Income</button></div><input autofocus type="text" id="mMoneyDesc" value="${esc(form.description || "")}" oninput="S._mForm.description=this.value" placeholder="Description" style="margin-bottom:10px;"/><input type="number" id="mMoneyAmt" value="${esc(form.amount || "")}" oninput="S._mForm.amount=this.value" placeholder="Amount" min="0" step="0.01" inputmode="decimal" style="margin-bottom:10px;"/><div class="form-lbl">CATEGORY</div>
<select id="mMoneyCat" style="margin-bottom:16px;" onchange="S._mForm.category=this.value">
  <option value="" disabled ${selectedCategory ? "" : "selected"}>Select Category</option>
  ${categories
    .map((c) => `<option value="${c}" ${selectedCategory === c ? "selected" : ""}>${c}</option>`)
    .join("")}
</select>
<div style="display:flex;gap:10px;"><button class="btn btn-g" style="flex:1;" onclick="closeModal()">Cancel</button><button class="btn btn-a" style="flex:1;" onclick="submitMoney()">Add</button></div>`;
  }
  if (m.type === "addHabit" || m.type === "editHabit") {
    const h = m.habit || {},
      f = S._hForm;
    return `<div class="modal-hd"><div class="modal-title">${m.type === "editHabit" ? "Edit Habit" : "New Habit"}</div><button style="font-size:22px;color:${C.muted};" onclick="closeModal()">×</button></div><div class="form-lbl" style="margin-top:0;">NAME & ICON</div><div style="display:flex;gap:8px;margin-bottom:10px;"><input type="text" id="hbEmoji" value="${f.emoji}" style="width:54px;flex-shrink:0;" oninput="S._hForm.emoji=this.value"/><input autofocus type="text" id="hbName" value="${esc(S._hForm._name != null ? S._hForm._name : h ? h.name || "" : "")}" placeholder="Habit name" style="flex:1;"/></div><div class="emoji-grid">${HABIT_EMOJIS.map((e) => `<button class="ep-btn" onclick="pickE('${e}')" style="background:${f.emoji === e ? f.color + "30" : "none"};border-color:${f.emoji === e ? f.color : "transparent"};">${e}</button>`).join("")}</div><div class="form-lbl">COLOR</div><div class="color-row">${HABIT_COLORS.map((col) => `<button class="cp-dot" onclick="pickC('${col}')" style="background:${col};border-color:${f.color === col ? "white" : "transparent"};"></button>`).join("")}</div><div class="form-lbl">FREQUENCY</div><div style="display:flex;gap:8px;margin-bottom:18px;">${FREQ.map((fr) => `<button onclick="pickF('${fr}')" style="flex:1;padding:10px 0;border-radius:8px;border:1.5px solid ${f.frequency === fr ? f.color : C.border};background:${f.frequency === fr ? f.color + "20" : "none"};color:${f.frequency === fr ? f.color : C.muted};cursor:pointer;font-size:12px;font-weight:600;">${fr}</button>`).join("")}</div><div style="display:flex;gap:10px;"><button class="btn btn-g" style="flex:1;" onclick="closeModal()">Cancel</button><button class="btn" style="flex:1;background:${f.color};color:#000;" onclick="submitHabit('${h.id || ""}')">${m.type === "editHabit" ? "Save" : "Add"}</button></div>`;
  }
  if (m.type === "jumpDate")
    return `<div class="modal-hd"><div class="modal-title">Go to Date</div><button style="font-size:22px;color:${C.muted};" onclick="closeModal()">×</button></div><div class="form-lbl" style="margin-top:0;">SELECT DATE</div><input type="date" id="mJumpDate" value="${dk(S.selDate)}" max="${dk(new Date())}" style="margin-bottom:16px;font-size:15px;"/><div style="display:flex;gap:10px;"><button class="btn btn-g" style="flex:1;" onclick="closeModal()">Cancel</button><button class="btn btn-a" style="flex:1;" onclick="submitJumpDate()">Go</button></div>`;
  return "";
}

/* ══════════════════════════════════
   ACTIONS
══════════════════════════════════ */
function navDate(n) {
  const next = addDays(S.selDate, n);
  const tmr = new Date();
  tmr.setHours(23, 59, 59, 999);
  if (n > 0 && next > tmr) return;
  S.selDate = next;
  renderContent();
}
function goToday() {
  S.selDate = new Date();
  renderContent();
}
function jumpToDate(isoKey) {
  const parts = isoKey.split("-");
  S.selDate = new Date(
    parseInt(parts[0]),
    parseInt(parts[1]) - 1,
    parseInt(parts[2]),
  );
  S.tab = "daily";
  render();
}
function openJumpDate() {
  S.modal = { type: "jumpDate" };
  renderModal();
}
function submitJumpDate() {
  const v = document.getElementById("mJumpDate")?.value;
  if (!v) return;
  const parts = v.split("-");
  S.selDate = new Date(
    parseInt(parts[0]),
    parseInt(parts[1]) - 1,
    parseInt(parts[2]),
  );
  closeModal();
  renderContent();
}
function setMood(id) {
  const p = getDayPlan(S.selDate);
  patchDay(S.selDate, { mood: p.mood === id ? null : id });
  renderContent();
}
function setWeather(id) {
  const p = getDayPlan(S.selDate);
  patchDay(S.selDate, { weather: p.weather === id ? null : id });
  renderContent();
}
function setWater(n) {
  const p = getDayPlan(S.selDate);
  patchDay(S.selDate, { waterGlasses: p.waterGlasses === n ? n - 1 : n });
  renderContent();
}
function setSteps(n) {
  patchDay(S.selDate, { steps: Math.max(0, n) });
  renderContent();
}

// saveNote/saveExercise: persist only, no render — textarea keeps focus
function saveNote(v) {
  patchDay(S.selDate, { notes: v });
}
function saveExercise(v) {
  patchDay(S.selDate, { exerciseNote: v });
}
function toggleCL(field, id) {
  const p = getDayPlan(S.selDate);
  p[field] = (p[field] || []).map((i) =>
    i.id === id ? { ...i, isDone: !i.isDone } : i,
  );
  saveDayPlan(p);
  renderContent();
}
function deleteCL(field, id) {
  const p = getDayPlan(S.selDate);
  p[field] = (p[field] || []).filter((i) => i.id !== id);
  saveDayPlan(p);
  renderContent();
}
function openAddText(field) {
  S.modal = { type: "addText", field };
  renderModal();
}
function submitText() {
  const text = document.getElementById("mText")?.value.trim();
  if (!text) return;
  const p = getDayPlan(S.selDate);
  p[S.modal.field] = [
    ...(p[S.modal.field] || []),
    { id: uid(), text, isDone: false },
  ];
  saveDayPlan(p);
  closeModal();
  renderContent();
}
function openSchedModal() {
  S.modal = { type: "addSched" };
  renderModal();
}
function submitSched() {
  const time = document.getElementById("mSchedTime")?.value || "09:00";
  const text = document.getElementById("mSchedText")?.value.trim();
  if (!text) return;
  const p = getDayPlan(S.selDate);
  const items = [
    ...(p.scheduleItems || []),
    { id: uid(), time: fmtTime(time), text, _raw: time },
  ];
  items.sort((a, b) => a._raw.localeCompare(b._raw));
  p.scheduleItems = items;
  saveDayPlan(p);
  closeModal();
  renderContent();
}
function deleteSchedItem(idx) {
  const p = getDayPlan(S.selDate);
  p.scheduleItems = (p.scheduleItems || []).filter((_, i) => i !== idx);
  saveDayPlan(p);
  renderContent();
}
function openAddMoney() {
  S._mType = "expense";
  S._mForm = { description: "", amount: "", category: "" };
  S.modal = { type: "addMoney" };
  renderModal();
}

function submitMoney() {
  const desc = document.getElementById("mMoneyDesc")?.value.trim();
  const amt = parseFloat(document.getElementById("mMoneyAmt")?.value);
  const cat = document.getElementById("mMoneyCat")?.value;

  // VALIDATION
  if (!desc || !amt || amt <= 0) {
    alert("Enter description and valid amount");
    return;
  }

  if (!cat) {
    const sel = document.getElementById("mMoneyCat");
    sel.style.border = "2px solid red";
    sel.focus();
    return;
  }

  const p = getDayPlan(S.selDate);

  p.moneyEntries = [
    ...(p.moneyEntries || []),
    {
      id: uid(),
      type: S._mType,
      description: desc,
      amount: amt,
      category: cat,
    },
  ];

  saveDayPlan(p);
  S._mForm = { description: "", amount: "", category: "" };
  closeModal();
  renderContent();
}

function deleteMoney(id) {
  const p = getDayPlan(S.selDate);
  p.moneyEntries = (p.moneyEntries || []).filter((e) => e.id !== id);
  saveDayPlan(p);
  renderContent();
}
function toggleHabitDay(habitId) {
  const d = S.selDate,
    p = getDayPlan(d),
    h = S.habits.find((x) => x.id === habitId);
  if (!h) return;
  if (!habitAllowedOnDate(h, d)) return;
  const was = (p.habitsDone || []).includes(habitId);
  p.habitsDone = was
    ? p.habitsDone.filter((i) => i !== habitId)
    : [...(p.habitsDone || []), habitId];
  saveDayPlan(p);
  S.habits = S.habits.map((h) => {
    if (h.id !== habitId) return h;
    const newStreak = calcHabitStreak(habitId);
    return {
      ...h,
      currentStreak: newStreak,
      longestStreak: Math.max(h.longestStreak || 0, newStreak),
    };
  });
  saveHabits();
  renderContent();
}
function habitAllowedOnDate(habit, date) {
  const d = new Date(date).getDay();
  if (habit.frequency === "Daily") return true;
  if (habit.frequency === "Weekdays") return d >= 1 && d <= 5;
  if (habit.frequency === "Weekends") return d === 0 || d === 6;
  return true;
}
function calcHabitStreak(habitId) {
  const habit = S.habits.find((h) => h.id === habitId);
  if (!habit) return 0;
  let streak = 0,
    d = new Date();
  const limit = new Date(S.profile?.joinDate || 0);
  while (d >= limit) {
    const p = getDayPlan(d);
    if (!habitAllowedOnDate(habit, d)) {
      d = addDays(d, -1);
      continue;
    }
    if ((p.habitsDone || []).includes(habitId)) {
      streak++;
      d = addDays(d, -1);
    } else {
      break;
    }
  }
  return streak;
}
function sumMoney(plan, type) {
  return (plan.moneyEntries || [])
    .filter((e) => e.type === type)
    .reduce((a, e) => a + e.amount, 0);
}
function openHabitModal(id) {
  const h = id ? S.habits.find((x) => x.id === id) : null;
  S._hForm = {
    emoji: h?.emoji || "✨",
    color: h?.color || HABIT_COLORS[0],
    frequency: h?.frequency || "Daily",
    _name: h?.name || "",
  };
  S.modal = { type: id ? "editHabit" : "addHabit", habit: h };
  renderModal();
}
function _saveHbName() {
  const el = document.getElementById("hbName");
  if (el) S._hForm._name = el.value;
}
function pickE(e) {
  document.activeElement?.blur();
  _saveHbName();
  S._hForm.emoji = e;
  const el = document.getElementById("hbEmoji");
  if (el) el.value = e;
  renderModal();
}
function pickC(c) {
  document.activeElement?.blur();
  _saveHbName();
  S._hForm.color = c;
  renderModal();
}
function pickF(f) {
  document.activeElement?.blur();
  _saveHbName();
  S._hForm.frequency = f;
  renderModal();
}
function deleteHabit(id) {
  if (!confirm("Delete this habit?")) return;
  S.habits = S.habits.filter((h) => h.id !== id);
  const todayKey = dk(new Date());
  if (S.dayPlans[todayKey]) {
    S.dayPlans[todayKey].habitsDone = (
      S.dayPlans[todayKey].habitsDone || []
    ).filter((h) => h !== id);
  }
  saveHabits();
  savePlans();
  recalculateAllStreaks();
  renderContent();
}
function submitHabit(editId) {
  const name = document.getElementById("hbName")?.value.trim();
  if (!name) return;
  const f = S._hForm;
  if (editId) {
    S.habits = S.habits.map((h) =>
      h.id === editId
        ? { ...h, name, emoji: f.emoji, color: f.color, frequency: f.frequency }
        : h,
    );
  } else {
    S.habits.push({
      id: uid(),
      name,
      emoji: f.emoji || "✨",
      color: f.color || HABIT_COLORS[0],
      frequency: f.frequency || "Daily",
      currentStreak: 0,
      longestStreak: 0,
      order: S.habits.length,
    });
  }
  saveHabits();
  closeModal();
  renderContent();
}
function calSel(iso, isSel) {
  S.selCalDay = isSel === "true" ? null : iso;
  renderContent();
}
function setDensity(d) {
  S.density = d;
  saveDensity();
  renderContent();
}
function exportData() {
  const blob = new Blob(
    [
      JSON.stringify(
        { profile: S.profile, dayPlans: S.dayPlans, habits: S.habits },
        null,
        2,
      ),
    ],
    { type: "application/json" },
  );
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "lifeplanner-backup.json";
  a.click();
}
function importData(input) {
  const file = input.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (e) => {
    try {
      const data = JSON.parse(e.target.result);
      if (data.dayPlans) {
        S.dayPlans = data.dayPlans;
        Object.keys(planCache).forEach((k) => delete planCache[k]);
      }
      if (data.profile) S.profile = data.profile;
      if (Array.isArray(data.habits)) {
        const ids = new Set(S.habits.map((h) => h.id));
        S.habits = [...S.habits, ...data.habits.filter((h) => !ids.has(h.id))];
      }
      recalculateAllStreaks();
      savePlans();
      saveHabits();
      saveProfile();
      input.value = "";
      alert("✅ Import successful!");
      renderContent();
    } catch (err) {
      alert("❌ Import failed: " + err.message);
    }
  };
  reader.readAsText(file);
}
function confirmClear() {
  if (
    confirm("Delete all data permanently?") &&
    confirm("This cannot be undone.")
  ) {
    ["lp_dayPlans", "lp_habits", "lp_profile"].forEach((k) =>
      localStorage.removeItem(k),
    );
    location.reload();
  }
}
function recalculateAllStreaks() {
  S.habits = S.habits.map((h) => {
    const streak = calcHabitStreak(h.id);
    return {
      ...h,
      currentStreak: streak,
      longestStreak: Math.max(h.longestStreak || 0, streak),
    };
  });
  saveHabits();
}
