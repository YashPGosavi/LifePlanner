/* Life Planner v2 modules — additive layer; legacy features and keys remain intact. */
(() => {
  "use strict";

  const LP_KEY = "lp_v2_data";
  const lpDefault = () => ({ goals: [], workouts: [], learning: [], journal: [], transactions: [], events: [], monthlyBudget: 0 });
  let lpData;
  try {
    const saved = JSON.parse(localStorage.getItem(LP_KEY) || "null");
    lpData = { ...lpDefault(), ...(saved && typeof saved === "object" ? saved : {}) };
    ["goals", "workouts", "learning", "journal", "transactions", "events"].forEach(k => {
      if (!Array.isArray(lpData[k])) lpData[k] = [];
    });
  } catch { lpData = lpDefault(); }

  const lpSave = () => {
    try { localStorage.setItem(LP_KEY, JSON.stringify(lpData)); }
    catch (e) { alert("Could not save locally. Your browser storage may be full."); }
  };
  const lpId = () => "lp_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const lpEsc = value => String(value ?? "").replace(/[&<>"']/g, c => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[c]));
  const lpToday = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
  };
  const lpDate = value => {
    if (!value) return "No date";
    const d = new Date(String(value).length === 10 ? value + "T12:00:00" : value);
    return Number.isNaN(d.getTime()) ? "No date" : d.toLocaleDateString(undefined,{day:"numeric",month:"short",year:"numeric"});
  };
  const lpMoney = n => "₹" + (Number(n)||0).toLocaleString("en-IN",{maximumFractionDigits:2});
  const lpNum = n => Number.isFinite(Number(n)) ? Number(n) : 0;
  const lpIcon = {
    dashboard:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="8" height="8" rx="1.5"/><rect x="13" y="3" width="8" height="5" rx="1.5"/><rect x="13" y="10" width="8" height="11" rx="1.5"/><rect x="3" y="13" width="8" height="8" rx="1.5"/></svg>',
    goals:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/></svg>',
    fitness:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8v8M3 10v4M18 8v8M21 10v4M6 12h12"/></svg>',
    learning:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 5.5A2.5 2.5 0 0 1 5.5 3H12v18H5.5A2.5 2.5 0 0 0 3 23zM21 5.5A2.5 2.5 0 0 0 18.5 3H12v18h6.5A2.5 2.5 0 0 1 21 23z"/></svg>',
    journal:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 3h14v18H5zM8 7h8M8 11h8M8 15h5"/></svg>',
    finance:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="15" rx="2"/><path d="M3 9h18M7 15h4"/></svg>',
    calendar:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/></svg>',
    analytics:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>'
  };

  const legacyTabs = TABS.slice();
  const moduleTabs = [
    ["dashboard","Dashboard"],["goals","Goals"],["fitness","Fitness"],["learning","Learning"],
    ["journal","Journal"],["finance","Finance"],["calendar","Calendar"],["analytics","Analytics"]
  ];
  moduleTabs.forEach(([id,label]) => TABS.push({id,label,icon:lpIcon[id]}));

  const lpCard = (title, body, extra="") => `<section class="card lp-card ${extra}"><div class="lp-card-head">${title}</div>${body}</section>`;
  const lpEmpty = (message, hint="Add your first item to get started.") => `<div class="lp-empty"><div class="lp-empty-icon">✦</div><div>${message}</div><small>${hint}</small></div>`;
  const lpBtn = (label, action, primary=true) => `<button class="btn ${primary?"btn-a":"btn-g"}" onclick="${action}">${label}</button>`;
  const lpField = (label,name,type="text",value="",placeholder="",required=false,step="") =>
    `<label class="lp-field"><span>${label}</span><input name="${name}" type="${type}" value="${lpEsc(value)}" placeholder="${lpEsc(placeholder)}" ${required?"required":""} ${step?`step="${step}"`:""}></label>`;
  const lpArea = (label,name,value="",placeholder="") =>
    `<label class="lp-field"><span>${label}</span><textarea name="${name}" rows="4" placeholder="${lpEsc(placeholder)}">${lpEsc(value)}</textarea></label>`;
  const lpSelect = (label,name,options,value) =>
    `<label class="lp-field"><span>${label}</span><select name="${name}">${options.map(o=>`<option value="${lpEsc(o)}" ${o===value?"selected":""}>${lpEsc(o)}</option>`).join("")}</select></label>`;
  const lpProgress = (value,max,color="var(--accent)") => {
    const pct = max > 0 ? Math.max(0,Math.min(100,value/max*100)) : 0;
    return `<div class="lp-progress"><span style="width:${pct}%;background:${color}"></span></div>`;
  };
  const lpStat = (label,value,sub,icon) => `<div class="lp-stat"><div class="lp-stat-top"><span>${icon}</span><small>${label}</small></div><strong>${value}</strong><em>${sub||""}</em></div>`;
  const lpSorted = (arr,key="createdAt") => [...arr].sort((a,b)=>String(b[key]||"").localeCompare(String(a[key]||"")));

  function lpTodayPlan() {
    try { return getDayPlan(new Date()); } catch { return {todos:[],scheduleItems:[],moneyEntries:[]}; }
  }
  function lpAllTransactions() {
    const old = [];
    Object.entries(S.dayPlans || {}).forEach(([day,p]) => (p.moneyEntries||[]).forEach(e => old.push({
      ...e, date: day, legacy: true, id: e.id || `${day}_${e.amount}_${e.description||e.note||""}`
    })));
    return [...lpData.transactions.map(t=>({...t,legacy:false})), ...old];
  }
  function lpAllEvents() {
    const old = [];
    Object.entries(S.dayPlans || {}).forEach(([day,p]) => (p.scheduleItems||[]).forEach(e=>old.push({
      ...e,date:day,legacy:true,id:e.id||`${day}_${e.time}_${e.text}`
    })));
    return [...lpData.events.map(e=>({...e,legacy:false})),...old];
  }
  function lpPageHead(kicker,title,desc,action) {
    return `<div class="lp-page-head"><div><div class="slabel">${kicker}</div><h1>${title}</h1><p>${desc}</p></div>${action||""}</div>`;
  }

  function lpDashboard() {
    const plan = lpTodayPlan();
    const goals = lpData.goals.filter(g=>g.status!=="done");
    const activeLearning = lpData.learning.filter(x=>x.status!=="done");
    const workouts = lpData.workouts.filter(w=>String(w.date||"").slice(0,7)===lpToday().slice(0,7));
    const mins = workouts.reduce((n,w)=>n+lpNum(w.duration),0);
    const tx = lpAllTransactions().filter(t=>String(t.date||"").slice(0,7)===lpToday().slice(0,7));
    const spent = tx.filter(t=>t.type==="expense").reduce((n,t)=>n+lpNum(t.amount),0);
    const done = (plan.todos||[]).filter(t=>t.isDone).length, total=(plan.todos||[]).length;
    const firstGoals = goals.slice(0,3).map(g=>`<div class="lp-list-row"><span class="lp-dot"></span><div class="lp-row-main"><strong>${lpEsc(g.title)}</strong><small>${lpEsc(g.category||"Personal")} · ${lpNum(g.current)} / ${lpNum(g.target)} ${lpEsc(g.unit||"")}</small>${lpProgress(lpNum(g.current),lpNum(g.target))}</div><span class="lp-row-trail">${g.due?lpDate(g.due):""}</span></div>`).join("");
    const nextLearning = activeLearning.slice(0,3).map(x=>`<div class="lp-list-row"><span class="lp-dot lp-blue"></span><div class="lp-row-main"><strong>${lpEsc(x.title)}</strong><small>${lpEsc(x.subject||"Learning")} ${x.due?"· "+lpDate(x.due):""}</small></div><button class="lp-mini" onclick="lpToggleLearning('${x.id}')">Done</button></div>`).join("");
    return `${lpPageHead("YOUR LIFE AT A GLANCE",`Welcome${S.profile?.fullName?" back, "+lpEsc(S.profile.fullName.split(" ")[0]):""}`,new Date().toLocaleDateString(undefined,{weekday:"long",day:"numeric",month:"long",year:"numeric"}),lpBtn("+ Quick add","lpQuickAdd()"))}
      <div class="lp-stats-grid">${lpStat("Today's tasks",`${done}/${total}`,total?`${Math.round(done/total*100)}% completed`:"Nothing planned yet","✓")}${lpStat("Active goals",goals.length,"Keep moving forward","◎")}${lpStat("Fitness this month",`${mins} min`,`${workouts.length} sessions logged`,"↗")}${lpStat("Spent this month",lpMoney(spent),"Tracked transactions","₹")}</div>
      <div class="lp-two-col">
        ${lpCard("Today's focus",`<div class="lp-focus"><div><strong>${total-done}</strong><small>tasks remaining</small></div>${lpProgress(done,total)}<p>${plan.notes?lpEsc(plan.notes):"Make today count. Add a note or task in Today."}</p><button class="lp-text-btn" onclick="switchTab('daily')">Open daily planner →</button></div>`)}
        ${lpCard("Goals in progress",firstGoals||lpEmpty("No active goals yet."),`lp-card-stretch`)}
        ${lpCard("Learning queue",nextLearning||lpEmpty("Your learning list is clear."))}
        ${lpCard("Quick links",`<div class="lp-quick-grid">${moduleTabs.slice(1).map(([id,label])=>`<button onclick="switchTab('${id}')"><span>${({goals:"◎",fitness:"↗",learning:"▤",journal:"✎",finance:"₹",calendar:"▦",analytics:"⌁"})[id]}</span>${label}</button>`).join("")}</div>`)}
      </div>`;
  }

  function lpGoals() {
    const list=lpSorted(lpData.goals,"createdAt");
    const active=list.filter(g=>g.status!=="done"), done=list.filter(g=>g.status==="done");
    return `${lpPageHead("DIRECTION & MILESTONES","Goals","Turn long-term ambitions into measurable progress.",lpBtn("+ Add goal","lpOpenForm('goal')"))}
      <div class="lp-stats-grid">${lpStat("Active",active.length,"Goals in progress","◎")}${lpStat("Completed",done.length,"Milestones reached","✓")}${lpStat("Overdue",active.filter(g=>g.due&&g.due<lpToday()).length,"Need attention","!")}${lpStat("Total goals",list.length,"All time","⌁")}</div>
      ${list.length?`<div class="lp-item-grid">${list.map(g=>`<article class="lp-item-card"><div class="lp-item-top"><span class="lp-chip">${lpEsc(g.category||"Personal")}</span><div><button class="lp-mini" onclick="lpOpenForm('goal','${g.id}')">Edit</button><button class="lp-icon-action" onclick="lpDelete('goals','${g.id}')" aria-label="Delete goal">×</button></div></div><h3>${lpEsc(g.title)}</h3><p>${lpEsc(g.description||"No description added.")}</p><div class="lp-progress-label"><strong>${lpNum(g.current)} / ${lpNum(g.target)} ${lpEsc(g.unit||"")}</strong><span>${g.target?Math.round(Math.min(100,lpNum(g.current)/lpNum(g.target)*100)):0}%</span></div>${lpProgress(lpNum(g.current),lpNum(g.target))}<div class="lp-item-bottom"><small>${g.due?"Due "+lpDate(g.due):"No deadline"} · ${g.status==="done"?"Completed":"In progress"}</small><button class="lp-mini" onclick="lpUpdateGoal('${g.id}')">Update progress</button></div></article>`).join("")}</div>`:lpEmpty("No goals added yet.","Add a goal with a target, current progress and optional deadline.")}`;
  }

  function lpFitness() {
    const list=lpSorted(lpData.workouts,"date"), month=list.filter(w=>String(w.date||"").slice(0,7)===lpToday().slice(0,7));
    const minutes=month.reduce((n,w)=>n+lpNum(w.duration),0), distance=month.reduce((n,w)=>n+lpNum(w.distance),0);
    return `${lpPageHead("TRAINING LOG","Fitness","Track workouts, duration, distance and strength progress.",lpBtn("+ Log workout","lpOpenForm('workout')"))}
      <div class="lp-stats-grid">${lpStat("Sessions this month",month.length,"Workouts logged","↗")}${lpStat("Training time",`${minutes} min`,"This month","◷")}${lpStat("Distance",`${distance.toFixed(1)} km`,"This month","⌁")}${lpStat("All-time sessions",list.length,"Consistency matters","✓")}</div>
      ${list.length?`<div class="lp-card-list">${list.map(w=>`<article class="lp-record"><div class="lp-record-icon">🏃</div><div class="lp-record-main"><strong>${lpEsc(w.type)}</strong><small>${lpDate(w.date)} · ${lpNum(w.duration)} min${lpNum(w.distance)?` · ${lpNum(w.distance)} km`:""}${w.notes?" · "+lpEsc(w.notes):""}</small></div><button class="lp-mini" onclick="lpOpenForm('workout','${w.id}')">Edit</button><button class="lp-icon-action" onclick="lpDelete('workouts','${w.id}')">×</button></article>`).join("")}</div>`:lpEmpty("No workouts logged yet.","Record your first training session to start building your fitness history.")}`;
  }

  function lpLearning() {
    const list=lpSorted(lpData.learning,"createdAt"), open=list.filter(x=>x.status!=="done"), done=list.filter(x=>x.status==="done");
    return `${lpPageHead("SKILLS & KNOWLEDGE","Learning","Keep courses, books and skills moving forward.",lpBtn("+ Add learning item","lpOpenForm('learning')"))}
      <div class="lp-stats-grid">${lpStat("In progress",open.length,"Items to work on","▤")}${lpStat("Completed",done.length,"Finished items","✓")}${lpStat("Overdue",open.filter(x=>x.due&&x.due<lpToday()).length,"Past due date","!")}${lpStat("Total",list.length,"Learning items","⌁")}</div>
      ${list.length?`<div class="lp-card-list">${list.map(x=>`<article class="lp-record ${x.status==="done"?"lp-complete":""}"><button class="lp-check ${x.status==="done"?"checked":""}" onclick="lpToggleLearning('${x.id}')">${x.status==="done"?"✓":""}</button><div class="lp-record-main"><strong>${lpEsc(x.title)}</strong><small>${lpEsc(x.subject||"General")} · ${x.due?"Due "+lpDate(x.due):"No deadline"}${x.notes?" · "+lpEsc(x.notes):""}</small></div><button class="lp-mini" onclick="lpOpenForm('learning','${x.id}')">Edit</button><button class="lp-icon-action" onclick="lpDelete('learning','${x.id}')">×</button></article>`).join("")}</div>`:lpEmpty("Nothing in your learning queue.","Add a book, course, certification or skill you want to learn.")}`;
  }

  function lpJournal() {
    const list=lpSorted(lpData.journal,"date");
    return `${lpPageHead("REFLECTION & MEMORY","Journal","Capture thoughts, lessons, wins and daily reflections.",lpBtn("+ New entry","lpOpenForm('journal')"))}
      <div class="lp-journal-note">Your journal stays on this device. Entries are included in your Life Planner backup.</div>
      ${list.length?`<div class="lp-journal-list">${list.map(j=>`<article class="lp-journal-entry"><div class="lp-journal-meta"><span>${lpDate(j.date)}</span><span>${lpEsc(j.mood||"Reflection")}</span><button class="lp-mini" onclick="lpOpenForm('journal','${j.id}')">Edit</button><button class="lp-icon-action" onclick="lpDelete('journal','${j.id}')">×</button></div><h3>${lpEsc(j.title||"Daily reflection")}</h3><p>${lpEsc(j.body).replace(/\n/g,"<br>")}</p>${j.tags?`<small class="lp-tags">${lpEsc(j.tags)}</small>`:""}</article>`).join("")}</div>`:lpEmpty("Your story starts here.","Write a few lines about what happened, what you learned or what matters today.")}`;
  }

  function lpFinance() {
    const all=lpAllTransactions().sort((a,b)=>String(b.date||"").localeCompare(String(a.date||"")));
    const month=all.filter(t=>String(t.date||"").slice(0,7)===lpToday().slice(0,7));
    const income=month.filter(t=>t.type==="income").reduce((n,t)=>n+lpNum(t.amount),0);
    const expense=month.filter(t=>t.type==="expense").reduce((n,t)=>n+lpNum(t.amount),0);
    const budget=lpNum(lpData.monthlyBudget);
    return `${lpPageHead("MONEY MANAGEMENT","Finance","Track income, expenses and your monthly budget.",lpBtn("+ Add transaction","lpOpenForm('transaction')"))}
      <div class="lp-stats-grid">${lpStat("Income",lpMoney(income),"This month","↗")}${lpStat("Expenses",lpMoney(expense),"This month","↘")}${lpStat("Net",lpMoney(income-expense),"Income minus expenses","₹")}${lpStat("Budget left",budget?lpMoney(budget-expense):"Not set",budget?"Monthly budget":"Set a monthly budget","◷")}</div>
      <section class="card lp-card"><div class="lp-card-head">Monthly budget <button class="lp-text-btn" onclick="lpOpenForm('budget')">Set budget</button></div>${budget?`${lpProgress(expense,budget,"var(--blue)")}<div class="lp-progress-label"><strong>${lpMoney(expense)} spent</strong><span>${Math.round(expense/budget*100)}% of ${lpMoney(budget)}</span></div>`:`<p class="lp-muted">Set a monthly budget to see how your spending compares.</p>`}</section>
      ${all.length?`<div class="lp-card-list">${all.slice(0,60).map(t=>`<article class="lp-record"><div class="lp-record-icon ${t.type==="income"?"lp-income":"lp-expense"}">${t.type==="income"?"↗":"↘"}</div><div class="lp-record-main"><strong>${lpEsc(t.note||t.description||t.category||"Transaction")}</strong><small>${lpDate(t.date)} · ${lpEsc(t.category||"Other")}${t.legacy?" · Existing daily planner entry":""}</small></div><strong class="${t.type==="income"?"lp-positive":"lp-negative"}">${t.type==="income"?"+":"−"}${lpMoney(t.amount)}</strong>${!t.legacy?`<button class="lp-mini" onclick="lpOpenForm('transaction','${t.id}')">Edit</button><button class="lp-icon-action" onclick="lpDelete('transactions','${t.id}')">×</button>`:""}</article>`).join("")}</div>`:lpEmpty("No transactions recorded yet.","Add income and expenses here. Existing daily planner transactions will also appear.")}`;
  }

  let lpCalendarOffset=0, lpSelectedDay=lpToday();
  function lpCalendar() {
    const now=new Date(), first=new Date(now.getFullYear(),now.getMonth()+lpCalendarOffset,1), year=first.getFullYear(), month=first.getMonth();
    const start=(first.getDay()+6)%7, days=new Date(year,month+1,0).getDate(), labels=["Mon","Tue","Wed","Thu","Fri","Sat","Sun"];
    const all=lpAllEvents();
    let cells="";
    for(let i=0;i<start;i++) cells+='<div class="lp-cal-cell blank"></div>';
    for(let day=1;day<=days;day++){
      const key=`${year}-${String(month+1).padStart(2,"0")}-${String(day).padStart(2,"0")}`;
      const has=all.some(e=>String(e.date||"").slice(0,10)===key);
      cells+=`<button class="lp-cal-cell ${key===lpToday()?"today":""} ${key===lpSelectedDay?"selected":""}" onclick="lpSelectDay('${key}')">${day}${has?'<i></i>':""}</button>`;
    }
    const selected=all.filter(e=>String(e.date||"").slice(0,10)===lpSelectedDay).sort((a,b)=>String(a.time||"").localeCompare(String(b.time||"")));
    return `${lpPageHead("DATES & PLANS","Calendar","See your upcoming events and the schedule from your daily planner.",lpBtn("+ Add event","lpOpenForm('event')"))}
      <section class="card lp-card"><div class="lp-calendar-head"><button class="lp-mini" onclick="lpCalendarMove(-1)">←</button><h2>${first.toLocaleDateString(undefined,{month:"long",year:"numeric"})}</h2><button class="lp-mini" onclick="lpCalendarMove(1)">→</button></div><div class="lp-calendar-grid">${labels.map(x=>`<div class="lp-cal-label">${x}</div>`).join("")}${cells}</div></section>
      <section class="card lp-card"><div class="lp-card-head">${lpDate(lpSelectedDay)} <button class="lp-text-btn" onclick="lpOpenForm('event')">+ Add</button></div>${selected.length?selected.map(e=>`<div class="lp-record"><div class="lp-record-icon">◷</div><div class="lp-record-main"><strong>${lpEsc(e.title||e.text||"Event")}</strong><small>${lpEsc(e.time||"All day")}${e.notes?" · "+lpEsc(e.notes):""}${e.legacy?" · Daily planner":""}</small></div>${!e.legacy?`<button class="lp-mini" onclick="lpOpenForm('event','${e.id}')">Edit</button><button class="lp-icon-action" onclick="lpDelete('events','${e.id}')">×</button>`:""}</div>`).join(""):lpEmpty("Nothing scheduled for this day.","Choose another date or add an event.")}</section>`;
  }

  function lpAnalytics() {
    const month=lpToday().slice(0,7), workouts=lpData.workouts.filter(w=>String(w.date||"").slice(0,7)===month);
    const activeGoals=lpData.goals.filter(g=>g.status!=="done");
    const completedGoals=lpData.goals.filter(g=>g.status==="done").length;
    const journalThisMonth=lpData.journal.filter(j=>String(j.date||"").slice(0,7)===month).length;
    const learningDone=lpData.learning.filter(x=>x.status==="done").length;
    const tx=lpAllTransactions().filter(t=>String(t.date||"").slice(0,7)===month);
    const spend=tx.filter(t=>t.type==="expense").reduce((n,t)=>n+lpNum(t.amount),0);
    const income=tx.filter(t=>t.type==="income").reduce((n,t)=>n+lpNum(t.amount),0);
    const cats={}; tx.filter(t=>t.type==="expense").forEach(t=>cats[t.category||"Other"]=(cats[t.category||"Other"]||0)+lpNum(t.amount));
    const max=Math.max(1,...Object.values(cats));
    const bars=Object.entries(cats).sort((a,b)=>b[1]-a[1]).map(([c,v])=>`<div class="lp-bar-row"><span>${lpEsc(c)}</span><div class="lp-bar-track"><i style="width:${v/max*100}%"></i></div><strong>${lpMoney(v)}</strong></div>`).join("");
    return `${lpPageHead("PROGRESS & PATTERNS","Analytics","A simple view of how your goals, learning, fitness and money are progressing.",'<button class="btn btn-g" onclick="exportData()">↓ Export backup</button>')}
      <div class="lp-stats-grid">${lpStat("Goals completed",completedGoals,`${activeGoals.length} active`,"◎")}${lpStat("Learning completed",learningDone,"Items finished","▤")}${lpStat("Fitness time",`${workouts.reduce((n,w)=>n+lpNum(w.duration),0)} min`,"This month","↗")}${lpStat("Journal entries",journalThisMonth,"This month","✎")}</div>
      <div class="lp-two-col">${lpCard("Money overview",`<div class="lp-analytics-total"><strong>${lpMoney(spend)}</strong><small>Expenses this month</small></div><div class="lp-analytics-total"><strong>${lpMoney(income-spend)}</strong><small>Net cash flow this month</small></div>`)}${lpCard("Goal completion",`<div class="lp-analytics-total"><strong>${lpData.goals.length?Math.round(completedGoals/lpData.goals.length*100):0}%</strong><small>Of all goals completed</small></div>${lpProgress(completedGoals,lpData.goals.length)}`)}${lpCard("Spending by category",bars||lpEmpty("No expense data yet."))}${lpCard("Your data",`<p class="lp-muted">All modules save to this browser on this device. Export a backup regularly before clearing browser data or changing devices.</p><button class="btn btn-g" onclick="exportData()">Export all planner data</button>`)}</div>`;
  }

  const lpViews={dashboard:lpDashboard,goals:lpGoals,fitness:lpFitness,learning:lpLearning,journal:lpJournal,finance:lpFinance,calendar:lpCalendar,analytics:lpAnalytics};
  const lpOldRenderContent=renderContent;
  renderContent=function() {
    if (!lpViews[S.tab]) return lpOldRenderContent();
    const el=document.getElementById("content");
    el.className=`density-${S.density}`;
    el.innerHTML=`<div class="page lp-page">${lpViews[S.tab]()}</div>`;
    renderModal();
  };

  function lpOpenForm(type,id) {
    const collection={goal:"goals",workout:"workouts",learning:"learning",journal:"journal",transaction:"transactions",event:"events"}[type];
    const item=id&&collection?lpData[collection].find(x=>x.id===id):null;
    S.modal={type:"lp_"+type,id:id||null};
    renderModal();
  }
  window.lpOpenForm=lpOpenForm;
  const oldBuildModal=buildModal;
  buildModal=function(m) {
    if (!m.type?.startsWith("lp_")) return oldBuildModal(m);
    const type=m.type.slice(3);
    const collection={goal:"goals",workout:"workouts",learning:"learning",journal:"journal",transaction:"transactions",event:"events"}[type];
    const item=m.id&&collection?lpData[collection].find(x=>x.id===m.id):{};
    const f=item||{};
    let fields="";
    if(type==="goal") fields=lpField("Goal title","title","text",f.title,"e.g. Complete a certification",true)+lpSelect("Category","category",["Personal","Career","Fitness","Learning","Finance","Health","Other"],f.category||"Personal")+lpField("Target value","target","number",f.target??1,"e.g. 100",true,"0.01")+lpField("Current progress","current","number",f.current??0,"0","", "0.01")+lpField("Unit","unit","text",f.unit||"","e.g. km, books, kg")+lpField("Target date","due","date",f.due||"")+lpArea("Description","description",f.description||"","Why does this goal matter?");
    if(type==="workout") fields=lpField("Workout / activity","type","text",f.type||"","e.g. Strength training, running",true)+lpField("Date","date","date",f.date||lpToday(), "",true)+lpField("Duration (minutes)","duration","number",f.duration??30,"30",true,"1")+lpField("Distance (km)","distance","number",f.distance??0,"Optional",false,"0.01")+lpArea("Notes","notes",f.notes||"","Exercises, pace, sets or how it felt");
    if(type==="learning") fields=lpField("What do you want to learn?","title","text",f.title,"e.g. Data structures and algorithms",true)+lpField("Subject / category","subject","text",f.subject||"","e.g. Programming, language, book")+lpField("Due date","due","date",f.due||"")+lpArea("Notes","notes",f.notes||"","Course link, chapter or next step");
    if(type==="journal") fields=lpField("Date","date","date",f.date||lpToday(), "",true)+lpField("Title","title","text",f.title||"","A title for this entry")+lpSelect("Mood","mood",["Great","Good","Okay","Low","Difficult"],f.mood||"Okay")+lpArea("Entry","body",f.body||"","What happened today? What did you learn?",true)+lpField("Tags","tags","text",f.tags||"","work, fitness, reflection");
    if(type==="transaction") fields=lpField("Description","note","text",f.note||"","e.g. Groceries, salary",true)+lpSelect("Type","type",["expense","income"],f.type||"expense")+lpField("Amount (₹)","amount","number",f.amount??"","0.00",true,"0.01")+lpField("Category","category","text",f.category||"Other","e.g. Food, Salary")+lpField("Date","date","date",f.date||lpToday(),"",true);
    if(type==="event") fields=lpField("Event title","title","text",f.title||"","e.g. Doctor appointment",true)+lpField("Date","date","date",f.date||lpSelectedDay||lpToday(),"",true)+lpField("Time","time","time",f.time||"09:00")+lpArea("Notes","notes",f.notes||"","Location, details or preparation");
    if(type==="budget") fields=lpField("Monthly budget (₹)","monthlyBudget","number",lpData.monthlyBudget||"","e.g. 25000",true,"0.01");
    return `<div class="modal-hd"><div class="modal-title">${m.id?"Edit":"Add"} ${type==="goal"?"goal":type==="workout"?"workout":type==="learning"?"learning item":type==="journal"?"journal entry":type==="transaction"?"transaction":type==="event"?"event":"budget"}</div><button class="lp-icon-action" type="button" onclick="closeModal()">×</button></div><form class="lp-form" onsubmit="lpSaveForm(event,'${type}')">${fields}<div class="lp-form-actions"><button class="btn btn-g" type="button" onclick="closeModal()">Cancel</button><button class="btn btn-a" type="submit">Save</button></div></form>`;
  };

  window.lpSaveForm=function(event,type) {
    event.preventDefault();
    const form=event.currentTarget, values=Object.fromEntries(new FormData(form).entries());
    const id=S.modal?.id;
    if(type==="budget") lpData.monthlyBudget=Math.max(0,lpNum(values.monthlyBudget));
    else {
      const collection={goal:"goals",workout:"workouts",learning:"learning",journal:"journal",transaction:"transactions",event:"events"}[type];
      if(!collection) return;
      const previous=id?lpData[collection].find(x=>x.id===id):null;
      let record={...values,id:id||lpId(),createdAt:previous?.createdAt||new Date().toISOString()};
      if(type==="goal") { record.target=Math.max(0,lpNum(values.target));record.current=Math.max(0,lpNum(values.current));record.status=previous?.status==="done"?"done":"active"; }
      if(type==="workout") {record.duration=Math.max(0,lpNum(values.duration));record.distance=Math.max(0,lpNum(values.distance));}
      if(type==="transaction") {record.amount=Math.max(0,lpNum(values.amount));}
      if(type==="learning") record.status=previous?.status||"active";
      if(previous) lpData[collection]=lpData[collection].map(x=>x.id===id?record:x);
      else lpData[collection].push(record);
    }
    lpSave(); closeModal(); renderContent();
  };

  window.lpDelete=function(collection,id) {
    if(!confirm("Delete this item?")) return;
    if(!Array.isArray(lpData[collection])) return;
    lpData[collection]=lpData[collection].filter(x=>x.id!==id);
    lpSave(); renderContent();
  };
  window.lpToggleLearning=function(id) {
    lpData.learning=lpData.learning.map(x=>x.id===id?{...x,status:x.status==="done"?"active":"done"}:x);
    lpSave();renderContent();
  };
  window.lpUpdateGoal=function(id) {
    const goal=lpData.goals.find(x=>x.id===id); if(!goal)return;
    const value=prompt(`Update progress for "${goal.title}" (target: ${goal.target} ${goal.unit||""})`,String(goal.current||0));
    if(value===null)return;
    const n=Number(value); if(!Number.isFinite(n)||n<0){alert("Enter a valid non-negative number.");return;}
    lpData.goals=lpData.goals.map(x=>x.id===id?{...x,current:n,status:n>=lpNum(x.target)?"done":"active"}:x);
    lpSave();renderContent();
  };
  window.lpSelectDay=function(day){lpSelectedDay=day;renderContent();};
  window.lpCalendarMove=function(delta){lpCalendarOffset+=delta;renderContent();};
  window.lpQuickAdd=function(){
    const choice=prompt("Quick add: goal, workout, learning, journal, transaction or event");
    if(!choice)return;
    const type=choice.trim().toLowerCase();
    const aliases={goal:"goal",workout:"workout",fitness:"workout",learning:"learning",journal:"journal",finance:"transaction",transaction:"transaction",event:"event",calendar:"event"};
    if(aliases[type])lpOpenForm(aliases[type]);else alert("Choose goal, workout, learning, journal, transaction or event.");
  };

  // Extend the existing backup format without changing any legacy keys or records.
  const oldExportData=exportData;
  exportData=function(){
    const blob=new Blob([JSON.stringify({version:2,profile:S.profile,dayPlans:S.dayPlans,habits:S.habits,plannerV2:lpData},null,2)],{type:"application/json"});
    const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="lifeplanner-backup.json";a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),1000);
  };
  const oldImportData=importData;
  importData=function(input){
    const file=input.files?.[0];if(!file)return;
    const reader=new FileReader();
    reader.onload=e=>{
      try{
        const data=JSON.parse(e.target.result);
        if(data.dayPlans){S.dayPlans=data.dayPlans;Object.keys(planCache).forEach(k=>delete planCache[k]);savePlans();}
        if(data.profile){S.profile=data.profile;saveProfile();}
        if(Array.isArray(data.habits)){const ids=new Set(S.habits.map(h=>h.id));S.habits=[...S.habits,...data.habits.filter(h=>!ids.has(h.id))];saveHabits();}
        if(data.plannerV2&&typeof data.plannerV2==="object"){
          const incoming=data.plannerV2;
          ["goals","workouts","learning","journal","transactions","events"].forEach(k=>{if(Array.isArray(incoming[k]))lpData[k]=incoming[k];});
          if(Number.isFinite(Number(incoming.monthlyBudget)))lpData.monthlyBudget=Number(incoming.monthlyBudget);
          lpSave();
        }
        recalculateAllStreaks();input.value="";alert("Import successful!");render();
      }catch(err){alert("Import failed: "+err.message);}
    };
    reader.readAsText(file);
  };
  confirmClear=function(){
    if(confirm("Delete all Life Planner data permanently?")&&confirm("This cannot be undone.")){
      ["lp_dayPlans","lp_habits","lp_profile","lp_density","lp_theme",LP_KEY].forEach(k=>localStorage.removeItem(k));
      location.reload();
    }
  };

  // Keep original daily planner as a first-class module; new dashboard becomes the landing page.
  if (S.tab==="daily") S.tab="dashboard";
  if (S.profile) render();
})();
