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

  const moduleTabs = [
    ["today","Today"],["growth","Growth"],["more","More"]
  ];
  const primaryIcons = {today:lpIcon.dashboard,growth:lpIcon.goals,more:lpIcon.analytics};
  TABS.splice(0,TABS.length,...moduleTabs.map(([id,label])=>({id,label,icon:primaryIcons[id]})));

  const lpCard = (title, body, extra="") => `<section class="card lp-card ${extra}"><div class="lp-card-head">${title}</div>${body}</section>`;
  const lpEmpty = (message, hint="Add your first item to get started.") => `<div class="lp-empty"><div>${message}</div><small>${hint}</small></div>`;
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
  // Bring older daily-plan notes into Journal once, without deleting the original records.
  function lpMigrateDailyNotesToJournal() {
    let changed = false;
    Object.entries(S.dayPlans || {}).forEach(([date, plan]) => {
      const body = String(plan?.notes || "").trim();
      if (!body || lpData.journal.some(entry => entry.source === "daily-note" && entry.date === date)) return;
      lpData.journal.push({ id: lpId(), date, title: "Daily reflection", body, tags: "Daily note", source: "daily-note", createdAt: new Date(date + "T12:00:00").toISOString() });
      changed = true;
    });
    if (changed) lpSave();
  }
  lpMigrateDailyNotesToJournal();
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
  // Recurring schedule items are stored separately so legacy daily schedule data is untouched.
  const LP_SCHEDULE_KEY="lp_schedule_templates", LP_SCHEDULE_DONE_KEY="lp_schedule_done";
  const lpReadJSON=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key)||"null")||fallback;}catch{return fallback;}};
  let lpSchedules=lpReadJSON(LP_SCHEDULE_KEY,[]), lpScheduleDone=lpReadJSON(LP_SCHEDULE_DONE_KEY,{});
  if(!Array.isArray(lpSchedules)) lpSchedules=[];
  const LP_FITNESS_SPLIT_KEY="lp_fitness_split", LP_FITNESS_DONE_KEY="lp_fitness_split_done";
  let lpFitnessSplit=lpReadJSON(LP_FITNESS_SPLIT_KEY,[]);
  if(!Array.isArray(lpFitnessSplit)) lpFitnessSplit=[];
  let lpFitnessDone=lpReadJSON(LP_FITNESS_DONE_KEY,{});
  if(!lpFitnessDone || typeof lpFitnessDone!="object" || Array.isArray(lpFitnessDone)) lpFitnessDone={};
  const lpSaveFitnessSplit=()=>localStorage.setItem(LP_FITNESS_SPLIT_KEY,JSON.stringify(lpFitnessSplit));
  const lpSaveFitnessDone=()=>localStorage.setItem(LP_FITNESS_DONE_KEY,JSON.stringify(lpFitnessDone));
  const lpFitnessDoneKey=(id,date,index)=>`${String(date).slice(0,10)}:${id}:${index}`;
  const lpIsFitnessDone=(id,date,index)=>!!lpFitnessDone[lpFitnessDoneKey(id,date,index)];
  window.lpToggleFitnessChecklist=(id,date,index)=>{const key=lpFitnessDoneKey(id,date,index);if(lpFitnessDone[key])delete lpFitnessDone[key];else lpFitnessDone[key]=true;lpSaveFitnessDone();renderContent();};
  function lpFitnessChecklistBlock(item,date){
    const checks=Array.isArray(item.checklist)?item.checklist.filter(Boolean):[];
    if(!checks.length){const done=lpIsFitnessDone(item.id,date,-1);return `<label class="lp-fitness-session-check"><input type="checkbox" ${done?"checked":""} onchange="lpToggleFitnessChecklist('${item.id}','${date}',-1)"><span>${done?"Session completed":"Mark session complete"}</span></label>`;}
    const count=checks.filter((_,i)=>lpIsFitnessDone(item.id,date,i)).length;
    return `<div class="lp-fitness-checklist"><div class="lp-fitness-check-head"><small>Workout checklist</small><b>${count}/${checks.length}</b></div>${checks.map((label,i)=>`<label class="lp-fitness-check-row"><input type="checkbox" ${lpIsFitnessDone(item.id,date,i)?"checked":""} onchange="lpToggleFitnessChecklist('${item.id}','${date}',${i})"><span>${lpEsc(label)}</span></label>`).join("")}</div>`;
  }
  const lpSaveSchedules=()=>{localStorage.setItem(LP_SCHEDULE_KEY,JSON.stringify(lpSchedules));localStorage.setItem(LP_SCHEDULE_DONE_KEY,JSON.stringify(lpScheduleDone));};
  const lpScheduleOccurs=(item,date)=>{
    const key=String(date).slice(0,10), start=String(item.startDate||lpToday()).slice(0,10);
    if(key<start)return false;
    const d=new Date(key+"T12:00:00"), s=new Date(start+"T12:00:00");
    if(item.repeat==="Daily")return true;
    if(item.repeat==="Weekdays")return d.getDay()>=1&&d.getDay()<=5;
    if(item.repeat==="Weekends")return d.getDay()===0||d.getDay()===6;
    if(item.repeat==="Weekly")return d.getDay()===s.getDay();
    return key===start;
  };
  const lpScheduleKey=(id,date)=>`${String(date).slice(0,10)}:${id}`;
  const lpScheduleIsDone=(id,date)=>!!lpScheduleDone[lpScheduleKey(id,date)];
  function lpScheduleFor(date){
    const key=String(date).slice(0,10), plan=(()=>{try{return getDayPlan(new Date(key+"T12:00:00"));}catch{return {scheduleItems:[]};}})();
    const legacy=(plan.scheduleItems||[]).map((x,i)=>({...x,id:`legacy_${key}_${i}`,legacy:true,legacyId:x.id||null,done:!!x.isDone}));
    const recurring=lpSchedules.filter(x=>lpScheduleOccurs(x,key)).map(x=>({...x,done:lpScheduleIsDone(x.id,key)}));
    return [...legacy,...recurring].sort((a,b)=>String(a.time||"").localeCompare(String(b.time||"")));
  }
  window.lpSetScheduleDone=(id,date,done)=>{if(String(id).startsWith("legacy_")){const index=Number(String(id).split("_").pop()),p=getDayPlan(new Date(String(date)+"T12:00:00"));if(p.scheduleItems?.[index]){p.scheduleItems[index].isDone=!!done;saveDayPlan(p);}renderContent();return;}const key=lpScheduleKey(id,date);if(done)lpScheduleDone[key]=true;else delete lpScheduleDone[key];lpSaveSchedules();renderContent();};
  window.lpDeleteLegacySchedule=(id,date)=>{if(!confirm("Delete this schedule item?"))return;const index=Number(String(id).split("_").pop()),p=getDayPlan(new Date(String(date)+"T12:00:00"));p.scheduleItems=(p.scheduleItems||[]).filter((_,i)=>i!==index);saveDayPlan(p);renderContent();};
  window.lpDeleteSchedule=id=>{if(!confirm("Delete this repeating schedule item?"))return;lpSchedules=lpSchedules.filter(x=>x.id!==id);Object.keys(lpScheduleDone).forEach(k=>{if(k.endsWith(":"+id))delete lpScheduleDone[k];});lpSaveSchedules();renderContent();};
  window.lpToggleTodayHabit=id=>{S.selDate=new Date();toggleHabitDay(id);};
  window.lpToggleTodayTodo=id=>{const p=getDayPlan(new Date());p.todos=(p.todos||[]).map(x=>x.id===id?{...x,isDone:!x.isDone}:x);saveDayPlan(p);renderContent();};
  window.lpDeleteTodayTodo=id=>{if(!confirm("Remove this task?"))return;const p=getDayPlan(new Date());p.todos=(p.todos||[]).filter(x=>x.id!==id);saveDayPlan(p);renderContent();};
  function lpScheduleStreak(item){let n=0,d=new Date();for(let i=0;i<30;i++){const key=lpTodayDate(d);if(lpScheduleOccurs(item,key)){if(lpScheduleIsDone(item.id,key))n++;else if(i>0)break;}d.setDate(d.getDate()-1);}return n;}
  function lpTodayDate(d){return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;}
  function lpHabitDashboard(){
    const date=lpToday(), today=new Date(), plan=lpTodayPlan();
    const habits=S.habits.filter(h=>habitAllowedOnDate(h,today));
    const done=plan.habitsDone||[], completed=habits.filter(h=>done.includes(h.id)).length;
    const rows=habits.map(h=>{
      const checked=done.includes(h.id);
      return `<div class="lp-schedule-row ${checked?"is-done":""}"><button class="lp-check ${checked?"checked":""}" onclick="lpToggleTodayHabit('${h.id}')">${checked?"✓":""}</button><span class="lp-habit-emoji">${lpEsc(h.emoji||"↻")}</span><div class="lp-record-main"><strong>${lpEsc(h.name)}</strong><small>${lpEsc(h.frequency||"Daily")} · ${h.currentStreak||0} day streak</small></div><button class="lp-mini" onclick="openHabitModal('${h.id}')">Edit</button><button class="lp-icon-action" onclick="deleteHabit('${h.id}')" aria-label="Delete habit">×</button></div>`;
    }).join("");
    const library=S.habits.map(h=>`<article class="lp-record"><div class="lp-record-icon">${lpEsc(h.emoji||"↻")}</div><div class="lp-record-main"><strong>${lpEsc(h.name)}</strong><small>${lpEsc(h.frequency||"Daily")} · Current streak ${h.currentStreak||0} days · Best ${h.longestStreak||0} days</small></div><button class="lp-mini" onclick="openHabitModal('${h.id}')">Edit</button><button class="lp-icon-action" onclick="deleteHabit('${h.id}')">×</button></article>`).join("");
    return `${lpPageHead("DAILY CONSISTENCY","Habits","A simple daily checklist with the same layout and controls as your Schedule.",lpBtn("+ Add habit","openHabitModal()"))}
      <div class="lp-stats-grid">${lpStat("Today's habits",habits.length,"Due today","↻")}${lpStat("Completed",`${completed}/${habits.length}`,habits.length?`${Math.round(completed/habits.length*100)}% complete`:"No habits due","✓")}${lpStat("Active habits",S.habits.length,"In your tracker","◎")}${lpStat("Best streak",`${Math.max(0,...S.habits.map(h=>lpNum(h.longestStreak)))} days`,"Across all habits","🔥")}</div>
      <section class="card lp-card"><div class="lp-card-head"><span>Today · ${lpDate(date)}</span><span class="lp-card-count">${completed}/${habits.length} complete</span></div>${lpProgress(completed,habits.length)}<div class="lp-card-list">${rows||lpEmpty("No habits due today.","Add a habit or change its frequency.")}</div><button class="lp-add-inline" onclick="openHabitModal()">＋ Add a habit</button></section>
      <section class="card lp-card"><div class="lp-card-head"><span>My habits</span><span class="lp-card-count">${S.habits.length} total</span></div>${library||lpEmpty("No habits created yet.","Your habits will appear here after you add them.")}</section>`;
  }

  function lpSchedulePage(){
    const date=lpToday(), items=lpScheduleFor(date), recurring=lpSchedules;
    const done=items.filter(x=>x.done).length;
    const rows=items.length?items.map(x=>`<div class="lp-schedule-row ${x.done?"is-done":""}"><button class="lp-check ${x.done?"checked":""}" onclick="lpSetScheduleDone('${x.id}','${date}',${!x.done})">${x.done?"✓":""}</button><div class="lp-schedule-time">${lpEsc(x.time||"—")}</div><div class="lp-record-main"><strong>${lpEsc(x.title||x.text||"Schedule item")}</strong><small>${x.legacy?"Existing daily plan":`${lpEsc(x.repeat||"Once")} · ${lpScheduleStreak(x)} day streak`}${x.notes?" · "+lpEsc(x.notes):""}</small></div>${!x.legacy?`<button class="lp-mini" onclick="lpOpenForm('schedule','${x.id}')">Edit</button><button class="lp-icon-action" onclick="lpDeleteSchedule('${x.id}')">×</button>`:`<button class="lp-icon-action" onclick="lpDeleteLegacySchedule('${x.id}','${date}')">×</button>`}</div>`).join(""):lpEmpty("Nothing scheduled today.","Add a one-time or repeating item to build your routine.");
    const library=recurring.length?recurring.map(x=>`<div class="lp-record"><div class="lp-record-icon">◷</div><div class="lp-record-main"><strong>${lpEsc(x.title)}</strong><small>${lpEsc(x.time)} · ${lpEsc(x.repeat)} · Starts ${lpDate(x.startDate)}</small></div><button class="lp-mini" onclick="lpOpenForm('schedule','${x.id}')">Edit</button><button class="lp-icon-action" onclick="lpDeleteSchedule('${x.id}')">×</button></div>`).join(""):lpEmpty("No routines yet.","Create repeating schedule items just like habits.");
    return `${lpPageHead("DAILY ROUTINE","Schedule","Plan recurring activities, mark them complete and build consistency.",lpBtn("+ Add schedule","lpOpenForm('schedule')"))}<div class="lp-stats-grid">${lpStat("Today's items",items.length,"Scheduled for today","◷")}${lpStat("Completed",`${done}/${items.length}`,items.length?`${Math.round(done/items.length*100)}% complete`:"Nothing scheduled","✓")}${lpStat("Repeating routines",recurring.length,"Saved schedule templates","↻")}${lpStat("Completion",items.length?`${Math.round(done/items.length*100)}%`:"—","Today's consistency","⌁")}</div><section class="card lp-card"><div class="lp-card-head">Today · ${lpDate(date)} <span class="lp-muted">${done}/${items.length}</span></div>${lpProgress(done,items.length)}<div class="lp-card-list">${rows}</div></section><section class="card lp-card"><div class="lp-card-head">My schedule routines <button class="lp-text-btn" onclick="lpOpenForm('schedule')">+ Add</button></div>${library}</section>`;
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
    const todayPlan=lpTodayPlan(), steps=lpNum(todayPlan.steps), stepGoal=10000;
    const days=["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"];
    const todayName=new Date().toLocaleDateString("en-US",{weekday:"long"});
    const todaySplit=lpFitnessSplit.filter(x=>x.day===todayName);
    const splitRows=days.map(day=>{
      const entries=lpFitnessSplit.filter(x=>x.day===day).sort((a,b)=>String(a.time||"").localeCompare(String(b.time||"")));
      return `<div class="lp-split-day"><strong>${day}</strong><div class="lp-split-items">${entries.length?entries.map(x=>`<div class="lp-split-item"><div><b>${lpEsc(x.title)}</b><small>${lpEsc(x.time||"Any time")}${x.notes?" · "+lpEsc(x.notes):""}</small></div><button class="lp-mini" onclick="lpOpenForm('fitnessSchedule','${x.id}')">Edit</button><button class="lp-icon-action" onclick="lpDeleteFitnessSplit('${x.id}')">×</button></div>`).join(""):'<span class="lp-muted">Rest day / no session planned</span>'}</div><button class="lp-text-btn" onclick="lpOpenForm('fitnessSchedule',null,'${day}')">+ Add</button></div>`;
    }).join("");
    return `${lpPageHead("TRAINING & ACTIVITY","Fitness","Track your daily steps, plan your weekly training split and log completed sessions.",lpBtn("+ Log workout","lpOpenForm('workout')"))}
      <div class="lp-stats-grid">${lpStat("Steps today",steps.toLocaleString("en-IN"),`Goal ${stepGoal.toLocaleString()}`,"👟")}${lpStat("Sessions this month",month.length,"Workouts logged","↗")}${lpStat("Training time",`${minutes} min`,"This month","◷")}${lpStat("Distance",`${distance.toFixed(1)} km`,"This month","⌁")}</div>
      <section class="card lp-card"><div class="lp-card-head">Daily steps <span>${Math.min(100,Math.round(steps/stepGoal*100))}% of goal</span></div><div class="lp-progress"><span style="width:${Math.min(100,steps/stepGoal*100)}%"></span></div><div class="lp-steps-control"><input aria-label="Steps today" type="number" min="0" max="99999" value="${steps||""}" placeholder="Enter today's step count" onblur="lpSetFitnessSteps(this.value)" onkeydown="if(event.key==='Enter')this.blur()"><span>/ ${stepGoal.toLocaleString()} steps</span></div><div class="lp-step-presets">${[2000,5000,7500,10000].map(n=>`<button class="lp-mini" onclick="lpSetFitnessSteps(${n})">${n.toLocaleString()}</button>`).join("")}</div></section>
      <section class="card lp-card"><div class="lp-card-head">My weekly workout split <span>${lpFitnessSplit.length} planned sessions</span></div><p class="lp-muted">Set your training days and rest days to match your own split. Each session repeats every week.</p><div class="lp-split-list">${splitRows}</div><button class="btn btn-g" onclick="lpOpenForm('fitnessSchedule')">+ Schedule workout</button></section>
      ${todaySplit.length?`<section class="card lp-card"><div class="lp-card-head">Today's planned training · ${todayName}</div>${todaySplit.map(x=>`<div class="lp-record"><div class="lp-record-icon">🏋️</div><div class="lp-record-main"><strong>${lpEsc(x.title)}</strong><small>${lpEsc(x.time||"Any time")}${x.notes?" · "+lpEsc(x.notes):""}</small>${lpFitnessChecklistBlock(x,lpToday())}</div><button class="lp-mini" onclick="lpOpenForm('workout')">Log session</button></div>`).join("")}</section>`:""}
      <section class="card lp-card"><div class="lp-card-head">Workout history <span>${list.length} total</span></div>${list.length?`<div class="lp-card-list">${list.map(w=>`<article class="lp-record"><div class="lp-record-icon">🏃</div><div class="lp-record-main"><strong>${lpEsc(w.type)}</strong><small>${lpDate(w.date)} · ${lpNum(w.duration)} min${lpNum(w.distance)?` · ${lpNum(w.distance)} km`:""}${w.notes?" · "+lpEsc(w.notes):""}</small></div><button class="lp-mini" onclick="lpOpenForm('workout','${w.id}')">Edit</button><button class="lp-icon-action" onclick="lpDelete('workouts','${w.id}')">×</button></article>`).join("")}</div>`:lpEmpty("No workouts logged yet.","Log a completed session to build your training history.")}</section>`;
  }
  window.lpSetFitnessSteps=value=>{S.selDate=new Date();setSteps(Math.max(0,Math.min(99999,Number(value)||0)));};
  window.lpSaveDayNotes=(value,date)=>{
    const day=String(date).slice(0,10), body=String(value||"");
    const existing=lpData.journal.find(j=>j.source==="daily-note"&&j.date===day);
    if(existing){
      if(!body.trim()) lpData.journal=lpData.journal.filter(j=>j.id!==existing.id);
      else existing.body=body;
    } else if(body.trim()) {
      lpData.journal.push({id:lpId(),date:day,title:"Daily reflection",body,tags:"Daily note",source:"daily-note",createdAt:new Date().toISOString()});
    }
    lpSave();
  };
  window.lpDeleteFitnessSplit=id=>{if(!confirm("Remove this workout from your weekly split?"))return;lpFitnessSplit=lpFitnessSplit.filter(x=>x.id!==id);lpSaveFitnessSplit();renderContent();};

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
      ${list.length?`<div class="lp-journal-list">${list.map(j=>`<article class="lp-journal-entry"><div class="lp-journal-meta"><span>${lpDate(j.date)}</span><button class="lp-mini" onclick="lpOpenForm('journal','${j.id}')">Edit</button><button class="lp-icon-action" onclick="lpDelete('journal','${j.id}')">×</button></div><h3>${lpEsc(j.title||"Daily reflection")}</h3><p>${lpEsc(j.body).replace(/\n/g,"<br>")}</p>${j.tags?`<small class="lp-tags">${lpEsc(j.tags)}</small>`:""}</article>`).join("")}</div>`:lpEmpty("Your story starts here.","Write a few lines about what happened, what you learned or what matters today.")}`;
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

  let lpInsightPeriod="monthly";
  window.lpSetInsightPeriod=(period)=>{lpInsightPeriod=period;renderContent();};
  function lpPeriodRange(period){
    const now=new Date(), y=now.getFullYear(), m=now.getMonth(); let start,end;
    if(period==="weekly"){const monday=new Date(y,m,now.getDate()-((now.getDay()+6)%7));start=monday;end=new Date(monday);end.setDate(end.getDate()+6);}
    else if(period==="quarterly"){const q=Math.floor(m/3);start=new Date(y,q*3,1);end=new Date(y,q*3+3,0);}
    else if(period==="annual"){start=new Date(y,0,1);end=new Date(y,11,31);}
    else {start=new Date(y,m,1);end=new Date(y,m+1,0);}
    start.setHours(12,0,0,0);end.setHours(12,0,0,0);return {start,end};
  }
  const lpISO=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
  // Essential vs. Non-Essential classification helper (v8)
  const LP_ESSENTIAL_CATS = new Set(["food","bills","health","transport","education","home","groceries","rent","utilities","medical"]);
  const lpIsEssential = cat => LP_ESSENTIAL_CATS.has(String(cat||"").trim().toLowerCase());

  function lpPrevPeriodRange(period, currentStart, currentEnd) {
    const start = new Date(currentStart), end = new Date(currentEnd);
    if (period === "weekly") {
      start.setDate(start.getDate() - 7);
      end.setDate(end.getDate() - 7);
    } else if (period === "monthly") {
      start.setMonth(start.getMonth() - 1, 1);
      end.setDate(0);
    } else if (period === "quarterly") {
      start.setMonth(start.getMonth() - 3, 1);
      end.setMonth(end.getMonth() - 2, 0);
    } else {
      start.setFullYear(start.getFullYear() - 1, 0, 1);
      end.setFullYear(end.getFullYear() - 1, 11, 31);
    }
    start.setHours(12,0,0,0); end.setHours(12,0,0,0);
    return { start, end };
  }

  function lpDeltaBadge(curr, prev, inverseGood = false, isCurrency = false) {
    if (prev === 0 && curr === 0) return `<span class="lp-delta flat">0% vs prev</span>`;
    if (prev === 0) return `<span class="lp-delta flat">New vs prev</span>`;
    const diff = curr - prev;
    const pct = Math.round((diff / Math.abs(prev)) * 100);
    const sign = diff > 0 ? "+" : "";
    const absStr = isCurrency ? `${sign}${lpMoney(diff)}` : `${sign}${diff}`;
    const isGood = inverseGood ? diff <= 0 : diff >= 0;
    const cls = diff === 0 ? "flat" : (isGood ? "up" : "down");
    return `<span class="lp-delta ${cls}">${sign}${pct}% (${absStr})</span>`;
  }

  function lpCalcPeriodStats(start, end) {
    const dates = [];
    for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) dates.push(new Date(d));
    const keys = new Set(dates.map(lpISO));
    const plans = dates.map(d => getDayPlan(d));
    const tx = lpAllTransactions().filter(t => keys.has(String(t.date || "").slice(0, 10)));
    const expenses = tx.filter(t => t.type === "expense");
    const incomes = tx.filter(t => t.type === "income");
    const spend = expenses.reduce((n, t) => n + lpNum(t.amount), 0);
    const income = incomes.reduce((n, t) => n + lpNum(t.amount), 0);
    const essentialSpend = expenses.filter(t => lpIsEssential(t.category)).reduce((n, t) => n + lpNum(t.amount), 0);
    const nonEssentialSpend = spend - essentialSpend;

    const tasks = plans.flatMap(p => p.todos || []);
    const tasksDone = tasks.filter(t => t.isDone).length;

    let habitPossible = 0, habitDone = 0;
    dates.forEach(d => S.habits.forEach(h => {
      if (habitAllowedOnDate(h, d)) {
        habitPossible++;
        if ((getDayPlan(d).habitsDone || []).includes(h.id)) habitDone++;
      }
    }));

    let schedPossible = 0, schedDone = 0;
    dates.forEach(d => {
      const key = lpISO(d), items = lpScheduleFor(key);
      schedPossible += items.length;
      schedDone += items.filter(x => x.done).length;
    });

    const steps = plans.reduce((n, p) => n + lpNum(p.steps), 0);
    const workouts = lpData.workouts.filter(w => keys.has(String(w.date || "").slice(0, 10)));
    const workoutMinutes = workouts.reduce((n, w) => n + lpNum(w.duration), 0);
    const journalCount = lpData.journal.filter(j => keys.has(String(j.date || "").slice(0, 10))).length;

    let splitTotal = 0, splitDone = 0, splitCompleteDays = 0, splitPartialDays = 0, splitMissedDays = 0;
    dates.forEach(d => {
      const dayName = d.toLocaleDateString("en-US", { weekday: "long" }), key = lpISO(d);
      const planned = lpFitnessSplit.filter(x => x.day === dayName);
      if (!planned.length) return;
      let dayTotal = 0, dayDone = 0;
      planned.forEach(x => {
        const len = Array.isArray(x.checklist) && x.checklist.length ? x.checklist.length : 1;
        dayTotal += len;
        for (let i = 0; i < len; i++) {
          const idx = Array.isArray(x.checklist) && x.checklist.length ? i : -1;
          if (lpIsFitnessDone(x.id, key, idx)) dayDone++;
        }
      });
      splitTotal += dayTotal; splitDone += dayDone;
      if (dayDone === dayTotal && dayTotal > 0) splitCompleteDays++;
      else if (dayDone > 0) splitPartialDays++;
      else if (key <= lpToday()) splitMissedDays++;
    });

    return {
      dates, keys, tx, expenses, incomes, spend, income, net: income - spend,
      savingsRate: income > 0 ? Math.round(((income - spend) / income) * 100) : 0,
      essentialSpend, nonEssentialSpend,
      tasksDone, tasksTotal: tasks.length, tasksPending: tasks.length - tasksDone,
      habitDone, habitPossible, schedDone, schedPossible,
      steps, workouts, workoutMinutes, journalCount,
      splitDone, splitTotal, splitCompleteDays, splitPartialDays, splitMissedDays
    };
  }

  function lpComprehensiveInsights() {
    const { start, end } = lpPeriodRange(lpInsightPeriod);
    const { start: pStart, end: pEnd } = lpPrevPeriodRange(lpInsightPeriod, start, end);
    const cur = lpCalcPeriodStats(start, end);
    const prev = lpCalcPeriodStats(pStart, pEnd);
    const rate = (n, d) => (d ? Math.round((n / d) * 100) : 0);

    const categories = {};
    cur.expenses.forEach(t => {
      const c = t.category || "Other";
      categories[c] = (categories[c] || 0) + lpNum(t.amount);
    });
    const catRows = Object.entries(categories).sort((a, b) => b[1] - a[1]);

    let buckets = [];
    if (lpInsightPeriod === "weekly") {
      buckets = cur.dates.map(d => ({ label: d.toLocaleDateString(undefined, { weekday: "short" }), keys: [lpISO(d)] }));
    } else if (lpInsightPeriod === "monthly") {
      for (let i = 0; i < cur.dates.length; i += 7) {
        const chunk = cur.dates.slice(i, i + 7);
        buckets.push({ label: `W${buckets.length + 1}`, keys: chunk.map(lpISO) });
      }
    } else if (lpInsightPeriod === "quarterly") {
      for (let i = 0; i < 3; i++) {
        const chunk = cur.dates.filter(d => d.getMonth() === start.getMonth() + i);
        buckets.push({ label: chunk[0]?.toLocaleDateString(undefined, { month: "short" }) || "", keys: chunk.map(lpISO) });
      }
    } else {
      for (let i = 0; i < 12; i++) {
        const chunk = cur.dates.filter(d => d.getMonth() === i);
        buckets.push({ label: new Date(start.getFullYear(), i, 1).toLocaleDateString(undefined, { month: "short" }), keys: chunk.map(lpISO) });
      }
    }

    const trend = buckets.map(b => {
      const exp = cur.expenses.filter(t => b.keys.includes(String(t.date || "").slice(0, 10))).reduce((n, t) => n + lpNum(t.amount), 0);
      const inc = cur.incomes.filter(t => b.keys.includes(String(t.date || "").slice(0, 10))).reduce((n, t) => n + lpNum(t.amount), 0);
      return { label: b.label, exp, inc, net: inc - exp };
    });

    const maxVal = Math.max(1, ...trend.flatMap(x => [x.exp, x.inc]));
    const maxCat = Math.max(1, ...catRows.map(x => x[1]));
    const periodLabel = `${lpDate(lpISO(start))} – ${lpDate(lpISO(end))}`;
    const prevLabel = `${lpDate(lpISO(pStart))} – ${lpDate(lpISO(pEnd))}`;

    const trendBars = trend.map(b => `
      <div class="lp-insight-bar">
        <div class="lp-dual-bar">
          <i class="inc" title="Income: ${lpMoney(b.inc)}" style="height:${b.inc ? Math.max(4, (b.inc / maxVal) * 100) : 2}%;"></i>
          <i class="exp" title="Expense: ${lpMoney(b.exp)}" style="height:${b.exp ? Math.max(4, (b.exp / maxVal) * 100) : 2}%;"></i>
        </div>
        <small>${lpEsc(b.label)}</small>
      </div>`).join("");

    const categoryRows = catRows.length
      ? catRows.map(([name, value]) => {
          const pct = cur.spend ? Math.round((value / cur.spend) * 100) : 0;
          const essTag = lpIsEssential(name) ? "Essential" : "Non-essential";
          return `<div class="lp-insight-category">
            <span title="${essTag}">${lpEsc(name)}</span>
            <div class="lp-bar-track"><i style="display:block;width:${(value / maxCat) * 100}%;height:100%;background:${lpIsEssential(name) ? "var(--blue)" : "var(--accent)"};border-radius:99px;"></i></div>
            <strong>${lpMoney(value)} <em class="lp-muted">(${pct}%)</em></strong>
          </div>`;
        }).join("")
      : lpEmpty("No expenses in this period.", "Add an expense to build your breakdown.");

    const tableRows = trend.map(b => `
      <tr>
        <td>${lpEsc(b.label)}</td>
        <td class="lp-positive">${lpMoney(b.inc)}</td>
        <td class="lp-negative">${lpMoney(b.exp)}</td>
        <td>${lpMoney(b.net)}</td>
        <td>${cur.tx.filter(t => b.keys.includes(String(t.date || "").slice(0, 10))).length}</td>
      </tr>`).join("");

    const periodNames = { weekly: "This week", monthly: "This month", quarterly: "This quarter", annual: "This year" };
    const activeGoals = lpData.goals.filter(g => g.status !== "done").length;
    const completedGoals = lpData.goals.filter(g => g.status === "done").length;
    const learningDone = lpData.learning.filter(x => x.status === "done").length;

    return `${lpPageHead("YOUR PROGRESS", "Insights", "Measured activity and financial trends compared directly against the previous equivalent period.", '<button class="btn btn-g" onclick="exportData()">↓ Export</button>')}
      <div class="lp-insight-periods">${["weekly","monthly","quarterly","annual"].map(p => `<button class="${lpInsightPeriod === p ? "active" : ""}" onclick="lpSetInsightPeriod('${p}')">${p[0].toUpperCase() + p.slice(1)}</button>`).join("")}</div>
      <p class="lp-muted lp-insight-range">${periodNames[lpInsightPeriod]} · ${periodLabel} <span style="opacity:.75;">(vs ${prevLabel})</span></p>

      <div class="lp-stats-grid">
        ${lpStat("Task completion", `${rate(cur.tasksDone, cur.tasksTotal)}%`, `${cur.tasksDone}/${cur.tasksTotal} · ${cur.tasksPending} pending ${lpDeltaBadge(rate(cur.tasksDone, cur.tasksTotal), rate(prev.tasksDone, prev.tasksTotal))}`, "✓")}
        ${lpStat("Habit consistency", `${rate(cur.habitDone, cur.habitPossible)}%`, `${cur.habitDone}/${cur.habitPossible} done ${lpDeltaBadge(rate(cur.habitDone, cur.habitPossible), rate(prev.habitDone, prev.habitPossible))}`, "↻")}
        ${lpStat("Schedule adherence", `${rate(cur.schedDone, cur.schedPossible)}%`, `${cur.schedDone}/${cur.schedPossible} done ${lpDeltaBadge(rate(cur.schedDone, cur.schedPossible), rate(prev.schedDone, prev.schedPossible))}`, "◷")}
        ${lpStat("Workout split", `${rate(cur.splitDone, cur.splitTotal)}%`, `${cur.splitCompleteDays} full · ${cur.splitPartialDays} partial · ${cur.splitMissedDays} missed`, "↗")}
      </div>

      <div class="lp-stats-grid">
        ${lpStat("Total income", lpMoney(cur.income), `${cur.incomes.length} entries ${lpDeltaBadge(cur.income, prev.income, false, true)}`, "↗")}
        ${lpStat("Total expenses", lpMoney(cur.spend), `${cur.expenses.length} entries ${lpDeltaBadge(cur.spend, prev.spend, true, true)}`, "↘")}
        ${lpStat("Net savings", lpMoney(cur.net), `${cur.savingsRate}% savings rate ${lpDeltaBadge(cur.net, prev.net, false, true)}`, "₹")}
        ${lpStat("Journal activity", cur.journalCount, `${cur.workouts.length} workouts · ${cur.workoutMinutes}m ${lpDeltaBadge(cur.journalCount, prev.journalCount)}`, "✎")}
      </div>

      <section class="card lp-card">
        <div class="lp-card-head">
          <span>Income vs Expense trend</span>
          <span class="lp-card-count"><i class="lp-leg inc"></i> Income &nbsp; <i class="lp-leg exp"></i> Expense</span>
        </div>
        ${trend.some(x => x.exp > 0 || x.inc > 0)
          ? `<div class="lp-insight-bars" style="--bar-count:${trend.length}">${trendBars}</div>`
          : lpEmpty("No financial trend data in this period.", "Recorded transactions will appear here.")}
      </section>

      <div class="lp-two-col">
        <section class="card lp-card">
          <div class="lp-card-head"><span>Expense breakdown</span><span class="lp-card-count">${lpMoney(cur.spend)}</span></div>
          ${categoryRows}
        </section>
        <section class="card lp-card">
          <div class="lp-card-head"><span>Essential vs Non-essential</span></div>
          <div class="lp-analytics-total">
            <strong>${lpMoney(cur.essentialSpend)} <span class="lp-muted">(${rate(cur.essentialSpend, cur.spend)}%)</span></strong>
            <small>Essential (Food, Bills, Health, Transport, Education, Home)</small>
          </div>
          ${lpProgress(cur.essentialSpend, cur.spend, "var(--blue)")}
          <div class="lp-analytics-total">
            <strong>${lpMoney(cur.nonEssentialSpend)} <span class="lp-muted">(${rate(cur.nonEssentialSpend, cur.spend)}%)</span></strong>
            <small>Non-essential (Discretionary)</small>
          </div>
          ${lpProgress(cur.nonEssentialSpend, cur.spend, "var(--accent)")}
        </section>
      </div>

      <section class="card lp-card">
        <div class="lp-card-head">Period breakdown table</div>
        ${trend.some(x => x.exp > 0 || x.inc > 0)
          ? `<div style="overflow-x:auto"><table class="lp-insight-table"><thead><tr><th>Period</th><th>Income</th><th>Expenses</th><th>Net</th><th>Tx</th></tr></thead><tbody>${tableRows}</tbody></table></div>`
          : lpEmpty("No transactions recorded yet.")}
      </section>

      <div class="lp-two-col">
        <section class="card lp-card">
          <div class="lp-card-head">Fitness summary</div>
          <div class="lp-analytics-total"><strong>${cur.workouts.length}</strong><small>Workouts logged · ${cur.workoutMinutes} min</small></div>
          <div class="lp-analytics-total"><strong>${rate(cur.splitDone, cur.splitTotal)}%</strong><small>Split checklist · ${cur.splitDone}/${cur.splitTotal} exercises</small></div>
          <div class="lp-analytics-total"><strong>${cur.steps.toLocaleString("en-IN")}</strong><small>Steps (${cur.dates.length ? Math.round(cur.steps / cur.dates.length).toLocaleString("en-IN") : 0}/day avg)</small></div>
        </section>
        <section class="card lp-card">
          <div class="lp-card-head">Goals & learning</div>
          <div class="lp-analytics-total"><strong>${completedGoals}/${lpData.goals.length}</strong><small>${activeGoals} active goals (${rate(completedGoals, lpData.goals.length)}% overall)</small></div>
          ${lpProgress(completedGoals, lpData.goals.length)}
          <div class="lp-analytics-total"><strong>${learningDone}/${lpData.learning.length}</strong><small>Learning items completed</small></div>
        </section>
      </div>`;
  }

  function lpUnifiedDashboard(){
    const date=lpToday(), plan=lpTodayPlan(), todos=plan.todos||[];
    const habits=S.habits.filter(h=>habitAllowedOnDate(h,new Date())), habitDone=plan.habitsDone||[];
    const schedules=lpScheduleFor(date);
    const events=lpAllEvents().filter(x=>!x.legacy&&String(x.date||"").slice(0,10)===date);
    const agenda=[
      ...schedules.map(x=>({...x,kind:"routine",sortTime:x.time||"99:99"})),
      ...events.map(x=>({...x,kind:"event",sortTime:x.time||"99:99"}))
    ].sort((a,b)=>String(a.sortTime).localeCompare(String(b.sortTime)));
    const goals=lpData.goals.filter(x=>x.status!=="done"), learning=lpData.learning.filter(x=>x.status!=="done");
    const month=date.slice(0,7), workouts=lpData.workouts.filter(x=>String(x.date||"").slice(0,7)===month);
    const minutes=workouts.reduce((n,x)=>n+lpNum(x.duration),0);
    const tx=lpAllTransactions().filter(x=>String(x.date||"").slice(0,7)===month);
    const expense=tx.filter(x=>x.type==="expense").reduce((n,x)=>n+lpNum(x.amount),0);
    const income=tx.filter(x=>x.type==="income").reduce((n,x)=>n+lpNum(x.amount),0);
    const budget=lpNum(lpData.monthlyBudget), steps=lpNum(plan.steps), stepGoal=10000;
    const todayName=new Date().toLocaleDateString("en-US",{weekday:"long"});
    const todaySplit=lpFitnessSplit.filter(x=>x.day===todayName).sort((a,b)=>String(a.time||"").localeCompare(String(b.time||"")));
    const tasksDone=todos.filter(x=>x.isDone).length, habitsCompleted=habits.filter(h=>habitDone.includes(h.id)).length;
    const routineDone=schedules.filter(x=>x.done).length;
    const fitnessChecklistTotal=todaySplit.reduce((n,x)=>n+(Array.isArray(x.checklist)&&x.checklist.length?x.checklist.length:1),0);
    const fitnessChecklistCompleted=todaySplit.reduce((n,x)=>n+(Array.isArray(x.checklist)&&x.checklist.length?x.checklist.filter((_,i)=>lpIsFitnessDone(x.id,date,i)).length:(lpIsFitnessDone(x.id,date,-1)?1:0)),0);
    const total=todos.length+habits.length+schedules.length+fitnessChecklistTotal;
    const completed=tasksDone+habitsCompleted+routineDone+fitnessChecklistCompleted;
    const percent=total?Math.round(completed/total*100):0;
    const hour=new Date().getHours(), greeting=hour<12?"Good morning":hour<17?"Good afternoon":"Good evening";
    const dateLabel=new Date().toLocaleDateString(undefined,{weekday:"long",day:"numeric",month:"long",year:"numeric"});
    const agendaRows=agenda.map(x=>{
      if(x.kind==="event") return `<div class="lp-agenda-row"><span class="lp-agenda-time">${lpEsc(x.time||"All day")}</span><span class="lp-agenda-marker event">◆</span><div class="lp-agenda-main"><strong>${lpEsc(x.title||x.text||"Event")}</strong><small>Calendar event${x.notes?" · "+lpEsc(x.notes):""}</small></div>${x.legacy?"":`<button class="lp-mini" onclick="lpOpenForm('event','${x.id}')">Edit</button>`}</div>`;
      return `<div class="lp-agenda-row ${x.done?"is-done":""}"><span class="lp-agenda-time">${lpEsc(x.time||"Any time")}</span><button class="lp-check ${x.done?"checked":""}" aria-label="Mark ${lpEsc(x.title||x.text)} ${x.done?"not done":"done"}" onclick="lpSetScheduleDone('${x.id}','${date}',${!x.done})">${x.done?"✓":""}</button><div class="lp-agenda-main"><strong>${lpEsc(x.title||x.text||"Routine")}</strong><small>${x.legacy?"Existing schedule":"Routine"}${x.repeat?" · "+lpEsc(x.repeat):""}${x.notes?" · "+lpEsc(x.notes):""}</small></div>${!x.legacy?`<button class="lp-mini" onclick="lpOpenForm('schedule','${x.id}')">Edit</button>`:""}</div>`;
    }).join("");
    const todoRows=todos.map(x=>`<div class="lp-list-row"><button class="lp-check ${x.isDone?"checked":""}" aria-label="Mark task ${lpEsc(x.text)} ${x.isDone?"not done":"done"}" onclick="lpToggleTodayTodo('${x.id}')">${x.isDone?"✓":""}</button><div class="lp-row-main ${x.isDone?"lp-line-done":""}"><strong>${lpEsc(x.text)}</strong></div><button class="lp-icon-action lp-remove-action" title="Remove task" aria-label="Remove task" onclick="lpDeleteTodayTodo('${x.id}')">×</button></div>`).join("");
    const habitRows=habits.map(h=>`<div class="lp-list-row"><button class="lp-check ${habitDone.includes(h.id)?"checked":""}" aria-label="Mark habit ${lpEsc(h.name)} ${habitDone.includes(h.id)?"not done":"done"}" onclick="lpToggleTodayHabit('${h.id}')">${habitDone.includes(h.id)?"✓":""}</button><div class="lp-row-main"><strong>${lpEsc(h.name)}</strong><small>${lpEsc(h.frequency||"Daily")} · ${h.currentStreak||0} day streak</small></div><button class="lp-mini" onclick="openHabitModal('${h.id}')">Edit</button><button class="lp-icon-action lp-remove-action" title="Remove habit" aria-label="Remove habit" onclick="deleteHabit('${h.id}')">×</button></div>`).join("");
    const learningRows=learning.slice(0,4).map(x=>`<div class="lp-list-row"><button class="lp-check" aria-label="Complete ${lpEsc(x.title)}" onclick="lpToggleLearning('${x.id}')"></button><div class="lp-row-main"><strong>${lpEsc(x.title)}</strong><small>${lpEsc(x.subject||"Learning")}${x.due?" · Due "+lpDate(x.due):""}</small></div><button class="lp-mini" onclick="lpOpenForm('learning','${x.id}')">Edit</button><button class="lp-icon-action lp-remove-action" title="Remove learning item" onclick="lpDelete('learning','${x.id}')">×</button></div>`).join("");
    const latestTx=tx.slice().sort((a,b)=>String(b.date||"").localeCompare(String(a.date||""))).slice(0,2);
    const recentTx=latestTx.map(t=>`<div class="lp-list-row"><span class="lp-dot ${t.type==="income"?"lp-blue":""}"></span><div class="lp-row-main"><strong>${lpEsc(t.note||t.description||t.category||"Transaction")}</strong><small>${lpDate(t.date)} · ${lpEsc(t.category||"Other")}</small></div><strong class="${t.type==="income"?"lp-positive":"lp-negative"}">${t.type==="income"?"+":"−"}${lpMoney(t.amount)}</strong></div>`).join("");
    const dailyJournal=lpData.journal.find(j=>j.source==="daily-note"&&j.date===date);
    const journalBody=dailyJournal?.body||"";
    const splitLabel=todaySplit.length?todaySplit.map(x=>lpEsc(x.title)).join(" · "):"No workout planned today";

    return `<section class="lp-today-hero">
        <div class="lp-today-heading"><div><div class="slabel">YOUR DAY, AT A GLANCE</div><h1>${greeting}${S.profile?.fullName?", "+lpEsc(S.profile.fullName.split(" ")[0]):""}</h1><p>${dateLabel}</p></div><button class="lp-today-date" onclick="openJumpDate()" aria-label="Go to another date">Today <span>⌄</span></button></div>
        <div class="lp-today-progress"><div class="lp-today-progress-top"><strong>Today's progress</strong><b>${percent}%</b></div><div class="lp-progress"><span style="width:${percent}%"></span></div><small>${completed} of ${total} items completed${total?" · Keep going":" · Add your first task to get started"}</small></div>
        <div class="lp-today-actions">
          <button class="primary" onclick="openAddText('todos')"><span>＋</span> Task</button>
          <button onclick="lpOpenForm('schedule')"><span>◷</span> Schedule</button>
          <button onclick="openHabitModal()"><span>↻</span> Habit</button>
          <button onclick="lpOpenForm('workout')"><span>↗</span> Workout</button>
        </div>
      </section>

      <div class="lp-today-layout">
        <div class="lp-today-main-column">
          <section class="card lp-card lp-today-card">
            <div class="lp-card-head"><span>Today's agenda</span><button class="lp-text-btn" onclick="lpSetSection('today','Schedule')">Manage schedule →</button></div>
            ${agendaRows?`<div class="lp-agenda-list">${agendaRows}</div>`:lpEmpty("Nothing scheduled yet.","Add a routine or calendar event to plan your day.")}
            <button class="lp-add-inline" onclick="lpOpenForm('schedule')">＋ Add to schedule</button>
          </section>
          <section class="card lp-card lp-today-card">
            <div class="lp-card-head"><span>Tasks</span><span class="lp-card-count">${tasksDone}/${todos.length} done</span></div>
            ${todoRows||lpEmpty("No tasks for today.","Add the important things you want to finish.")}
            <button class="lp-add-inline" onclick="openAddText('todos')">＋ Add a task</button>
          </section>
          <section class="card lp-card lp-today-card">
            <div class="lp-card-head"><span>Habits</span><span class="lp-card-count">${habitsCompleted}/${habits.length} done</span></div>
            ${habitRows||lpEmpty("No habits set up yet.","Create a daily or weekly habit to track consistency.")}
            <button class="lp-add-inline" onclick="openHabitModal()">＋ Add a habit</button>
          </section>
          <section class="card lp-card lp-today-card">
            <div class="lp-card-head"><span>Learning</span><span class="lp-card-count">${learning.length} in progress</span></div>
            ${learningRows||lpEmpty("No active learning items.","Add a course, book or skill you want to work on.")}
            <button class="lp-add-inline" onclick="lpOpenForm('learning')">＋ Add learning item</button>
            <button class="lp-text-btn" onclick="lpSetSection('growth','Learning')">Open learning list →</button>
          </section>
        </div>
        <div class="lp-today-side-column">
          <section class="card lp-card lp-today-card lp-manage-card">
            <div class="lp-card-head"><span>Fitness</span><button class="lp-text-btn" onclick="lpSetSection('growth','Fitness')">Details →</button></div>
            <div class="lp-manage-metrics"><div><strong>${steps.toLocaleString("en-IN")}</strong><small>Steps today</small></div><div><strong>${workouts.length}</strong><small>Workouts this month</small></div><div><strong>${minutes} min</strong><small>Training this month</small></div></div>
            <div class="lp-steps-control lp-today-steps"><input aria-label="Today's steps" type="number" min="0" max="99999" value="${steps||""}" placeholder="Enter today's steps" onchange="lpSetFitnessSteps(this.value)"><span>/ ${stepGoal.toLocaleString("en-IN")}</span></div>
            <div class="lp-progress"><span style="width:${Math.min(100,steps/stepGoal*100)}%"></span></div>
            <div class="lp-today-split"><strong>${todaySplit.length?"Today's workout":"Training plan"}</strong><small>${splitLabel}</small></div>${todaySplit.map(x=>lpFitnessChecklistBlock(x,date)).join("")}
            <div class="lp-inline-actions"><button class="lp-mini" onclick="lpOpenForm('workout')">＋ Log workout</button><button class="lp-mini" onclick="lpOpenForm('fitnessSchedule',null,'${todayName}')">＋ Plan session</button><button class="lp-mini" onclick="lpSetSection('growth','Fitness')">Edit split</button></div>
          </section>
          <section class="card lp-card lp-today-card lp-manage-card">
            <div class="lp-card-head"><span>Finance</span><button class="lp-text-btn" onclick="lpSetSection('more','Finance')">Details →</button></div>
            <div class="lp-manage-metrics"><div><strong>${lpMoney(income)}</strong><small>Income this month</small></div><div><strong>${lpMoney(expense)}</strong><small>Expenses this month</small></div><div><strong>${budget?lpMoney(budget-expense):"Not set"}</strong><small>${budget?"Budget remaining":"Monthly budget"}</small></div></div>
            ${budget?`<div class="lp-progress"><span style="width:${Math.min(100,expense/budget*100)}%"></span></div>`:`<p class="lp-muted lp-compact-hint">Set a monthly budget to track spending.</p>`}
            ${recentTx||`<p class="lp-muted lp-compact-hint">No transactions recorded this month.</p>`}
            <div class="lp-inline-actions"><button class="lp-mini" onclick="lpOpenForm('transaction',null,'expense')">＋ Expense</button><button class="lp-mini" onclick="lpOpenForm('transaction',null,'income')">＋ Income</button><button class="lp-mini" onclick="lpOpenForm('budget')">Budget</button></div>
          </section>
          <section class="card lp-card lp-today-card">
            <div class="lp-card-head"><span>Journal · Today's entry</span><button class="lp-text-btn" onclick="lpSetSection('more','Journal')">All entries →</button></div>
            <p class="lp-muted">Write about your day. This saves directly as a Journal entry.</p>
            <textarea class="lp-day-notes" aria-label="Today's journal entry" placeholder="What happened today? What did you learn? What do you want to remember?" oninput="lpSaveDayNotes(this.value,'${date}')">${lpEsc(journalBody)}</textarea>
            <div class="lp-journal-save-hint">Auto-saved to Journal</div>
          </section>
          <section class="card lp-card lp-today-card">
            <div class="lp-card-head"><span>Goals to keep in view</span><button class="lp-text-btn" onclick="lpSetSection('growth','Goals')">All goals →</button></div>
            ${goals.slice(0,3).map(g=>`<div class="lp-list-row"><span class="lp-dot"></span><div class="lp-row-main"><strong>${lpEsc(g.title)}</strong><small>${lpNum(g.current)} / ${lpNum(g.target)} ${lpEsc(g.unit||"")}</small>${lpProgress(lpNum(g.current),lpNum(g.target))}</div></div>`).join("")||`<p class="lp-muted">No active goals yet.</p>`}
          </section>
        </div>
      </div>`;
  }
  const lpSections={
    today:["Overview","Habits","Schedule","Calendar"],
    growth:["Goals","Fitness","Learning","Analytics"],
    more:["Journal","Finance","Insights","Profile"]
  };
  const lpSectionViews={Overview:()=>lpUnifiedDashboard(),Habits:()=>lpHabitDashboard(),Schedule:()=>lpSchedulePage(),Calendar:()=>lpCalendar(),Goals:()=>lpGoals(),Fitness:()=>lpFitness(),Learning:()=>lpLearning(),Analytics:()=>lpAnalytics(),Journal:()=>lpJournal(),Finance:()=>lpFinance(),Insights:()=>lpComprehensiveInsights(),Profile:()=>vProfile()};
  window.lpSetSection=(group,section)=>{S.tab=group;S._lpSubtab=section;if(group==="today"&&section==="Habits")S.selDate=new Date();render();};
  function lpGroupPage(group){
    const list=lpSections[group],section=list.includes(S._lpSubtab)?S._lpSubtab:list[0];
    S._lpSubtab=section;
    if(group==="today"){
      if(section==="Overview") return `<div class="lp-section-content">${lpUnifiedDashboard()}</div>`;
      return `<div class="lp-back-row"><button onclick="lpSetSection('today','Overview')">← Back to Today</button></div><div class="lp-section-content">${lpSectionViews[section]()}</div>`;
    }
    return `<div class="lp-section-nav" role="navigation" aria-label="${group} sections">${list.map(x=>`<button class="${section===x?"active":""}" onclick="lpSetSection('${group}','${x}')">${x}</button>`).join("")}</div><div class="lp-section-content">${lpSectionViews[section]()}</div>`;
  }
  const lpViews={today:()=>lpGroupPage("today"),growth:()=>lpGroupPage("growth"),more:()=>lpGroupPage("more")};

  const lpOldRenderContent=renderContent;
  renderContent=function() {
    if (!lpViews[S.tab]) return lpOldRenderContent();
    const el=document.getElementById("content");
    el.className=`density-${S.density}`;
    el.innerHTML=`<div class="page lp-page">${lpViews[S.tab]()}</div>`;
    renderModal();
  };

  function lpOpenForm(type,id,preset) {
    const collection={goal:"goals",workout:"workouts",learning:"learning",journal:"journal",transaction:"transactions",event:"events",schedule:"schedules",fitnessSchedule:"fitnessSplit"}[type];
    const item=id&&type==="schedule"?lpSchedules.find(x=>x.id===id):id&&type==="fitnessSchedule"?lpFitnessSplit.find(x=>x.id===id):(id&&collection?lpData[collection]?.find(x=>x.id===id):null);
    S.modal={type:"lp_"+type,id:id||null,preset:preset||null};
    renderModal();
  }
  window.lpOpenForm=lpOpenForm;
  const oldBuildModal=buildModal;
  buildModal=function(m) {
    if (!m.type?.startsWith("lp_")) return oldBuildModal(m);
    const type=m.type.slice(3);
    const collection={goal:"goals",workout:"workouts",learning:"learning",journal:"journal",transaction:"transactions",event:"events",schedule:"schedules",fitnessSchedule:"fitnessSplit"}[type];
    const item=m.id&&type==="schedule"?lpSchedules.find(x=>x.id===m.id):m.id&&type==="fitnessSchedule"?lpFitnessSplit.find(x=>x.id===m.id):(m.id&&collection?lpData[collection]?.find(x=>x.id===m.id):{});
    const f=item||{};
    let fields="";
    if(type==="goal") fields=lpField("Goal title","title","text",f.title,"e.g. Complete a certification",true)+lpSelect("Category","category",["Personal","Career","Fitness","Learning","Finance","Health","Other"],f.category||"Personal")+lpField("Target value","target","number",f.target??1,"e.g. 100",true,"0.01")+lpField("Current progress","current","number",f.current??0,"0","", "0.01")+lpField("Unit","unit","text",f.unit||"","e.g. km, books, kg")+lpField("Target date","due","date",f.due||"")+lpArea("Description","description",f.description||"","Why does this goal matter?");
    if(type==="workout") fields=lpField("Workout / activity","type","text",f.type||m.preset||"","e.g. Strength training, running",true)+lpField("Date","date","date",f.date||lpToday(), "",true)+lpField("Duration (minutes)","duration","number",f.duration??30,"30",true,"1")+lpField("Distance (km)","distance","number",f.distance??0,"Optional",false,"0.01")+lpArea("Notes","notes",f.notes||"","Exercises, pace, sets or how it felt");
    if(type==="learning") fields=lpField("What do you want to learn?","title","text",f.title,"e.g. Data structures and algorithms",true)+lpField("Subject / category","subject","text",f.subject||"","e.g. Programming, language, book")+lpField("Due date","due","date",f.due||"")+lpArea("Notes","notes",f.notes||"","Course link, chapter or next step");
    if(type==="journal") fields=lpField("Date","date","date",f.date||lpToday(), "",true)+lpField("Title","title","text",f.title||"","A title for this entry")+lpArea("Your day","body",f.body||"","Write about your day, what happened, what you learned or what you want to remember.",true)+lpField("Tags","tags","text",f.tags||"","work, fitness, reflection");
    if(type==="transaction") fields=lpField("Description","note","text",f.note||"","e.g. Groceries, salary",true)+lpSelect("Type","type",["expense","income"],f.type||m.preset||"expense")+lpField("Amount (₹)","amount","number",f.amount??"","0.00",true,"0.01")+lpField("Category","category","text",f.category||"Other","e.g. Food, Salary")+lpField("Date","date","date",f.date||lpToday(),"",true);
    if(type==="event") fields=lpField("Event title","title","text",f.title||"","e.g. Doctor appointment",true)+lpField("Date","date","date",f.date||lpSelectedDay||lpToday(),"",true)+lpField("Time","time","time",f.time||"09:00")+lpArea("Notes","notes",f.notes||"","Location, details or preparation");
    if(type==="schedule") fields=lpField("Activity name","title","text",f.title||"","e.g. Gym, study, walk",true)+lpField("Time","time","time",f.time||"06:30", "",true)+lpField("Start date","startDate","date",f.startDate||lpToday(),"",true)+lpSelect("Repeat","repeat",["Once","Daily","Weekdays","Weekends","Weekly"],f.repeat||"Daily")+lpArea("Notes","notes",f.notes||"","Optional details or preparation");
    if(type==="fitnessSchedule") fields=lpField("Workout / split","title","text",f.title||"","e.g. Back & biceps, Push day, Zone 2 run",true)+lpSelect("Training day","day",["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"],f.day||m.preset||"Monday")+lpField("Preferred time","time","time",f.time||"06:30")+lpArea("Exercise checklist (one exercise per line)","checklistText",(f.checklist||[]).join("\n"),"Bench press\nIncline dumbbell press\nCable fly\nTriceps pushdown")+lpArea("Plan / focus","notes",f.notes||"","Training notes or focus");
    if(type==="budget") fields=lpField("Monthly budget (₹)","monthlyBudget","number",lpData.monthlyBudget||"","e.g. 25000",true,"0.01");
    return `<div class="modal-hd"><div class="modal-title">${m.id?"Edit":"Add"} ${type==="goal"?"goal":type==="workout"?"workout":type==="learning"?"learning item":type==="journal"?"journal entry":type==="transaction"?"transaction":type==="event"?"event":type==="fitnessSchedule"?"weekly workout schedule":type==="schedule"?"schedule":"budget"}</div><button class="lp-icon-action" type="button" onclick="closeModal()">×</button></div><form class="lp-form" onsubmit="lpSaveForm(event,'${type}')">${fields}<div class="lp-form-actions"><button class="btn btn-g" type="button" onclick="closeModal()">Cancel</button><button class="btn btn-a" type="submit">Save</button></div></form>`;
  };

  window.lpSaveForm=function(event,type) {
    event.preventDefault();
    const form=event.currentTarget, values=Object.fromEntries(new FormData(form).entries());
    const id=S.modal?.id;
    if(type==="budget") lpData.monthlyBudget=Math.max(0,lpNum(values.monthlyBudget));
    else {
      const collection={goal:"goals",workout:"workouts",learning:"learning",journal:"journal",transaction:"transactions",event:"events",schedule:"schedules",fitnessSchedule:"fitnessSplit"}[type];
      if(!collection) return;
      const previous=type==="schedule"?(id?lpSchedules.find(x=>x.id===id):null):type==="fitnessSchedule"?(id?lpFitnessSplit.find(x=>x.id===id):null):(id?lpData[collection]?.find(x=>x.id===id):null);
      let record={...values,...(previous?.source?{source:previous.source}:{}),id:id||lpId(),createdAt:previous?.createdAt||new Date().toISOString()};
      if(type==="goal") { record.target=Math.max(0,lpNum(values.target));record.current=Math.max(0,lpNum(values.current));record.status=previous?.status==="done"?"done":"active"; }
      if(type==="workout") {record.duration=Math.max(0,lpNum(values.duration));record.distance=Math.max(0,lpNum(values.distance));}
      if(type==="transaction") {record.amount=Math.max(0,lpNum(values.amount));}
      if(type==="learning") record.status=previous?.status||"active";
      if(type==="schedule"){record.repeat=values.repeat||"Once";record.startDate=values.startDate||lpToday();record.time=values.time||"09:00";record.title=values.title||"Schedule item";const prior=lpSchedules.find(x=>x.id===id);lpSchedules=prior?lpSchedules.map(x=>x.id===id?record:x):[...lpSchedules,record];lpSaveSchedules();closeModal();renderContent();return;}
      if(type==="fitnessSchedule"){record.checklist=String(values.checklistText||"").split(/\r?\n/).map(x=>x.trim()).filter(Boolean);delete record.checklistText;const prior=lpFitnessSplit.find(x=>x.id===id);lpFitnessSplit=prior?lpFitnessSplit.map(x=>x.id===id?record:x):[...lpFitnessSplit,record];lpSaveFitnessSplit();closeModal();renderContent();return;}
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
    const choice=prompt("Quick add: task, schedule, habit, goal, workout, learning, journal or transaction");
    if(!choice)return;
    const type=choice.trim().toLowerCase();
    const aliases={goal:"goal",workout:"workout",fitness:"workout",learning:"learning",journal:"journal",finance:"transaction",transaction:"transaction",event:"event",calendar:"event",schedule:"schedule",split:"fitnessSchedule"};
    if(type==="task"){S.tab="today";S._lpSubtab="Overview";render();setTimeout(()=>openAddText("todos"),50);return;}
    if(type==="habit"){S.tab="today";S._lpSubtab="Habits";render();setTimeout(()=>openHabitModal(),50);return;}
    if(aliases[type])lpOpenForm(aliases[type]);else alert("Choose task, schedule, habit, goal, workout, split, learning, journal or transaction.");
  };

  // Extend the existing backup format without changing any legacy keys or records.
  const oldExportData=exportData;
  exportData=function(){
    const blob=new Blob([JSON.stringify({version:2,profile:S.profile,dayPlans:S.dayPlans,habits:S.habits,plannerV2:lpData,schedules:lpSchedules,scheduleDone:lpScheduleDone,fitnessSplit:lpFitnessSplit,fitnessSplitDone:lpFitnessDone},null,2)],{type:"application/json"});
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
        if(Array.isArray(data.schedules)){lpSchedules=data.schedules;lpSaveSchedules();}if(data.scheduleDone&&typeof data.scheduleDone==="object"){lpScheduleDone=data.scheduleDone;lpSaveSchedules();}if(Array.isArray(data.fitnessSplit)){lpFitnessSplit=data.fitnessSplit;lpSaveFitnessSplit();}if(data.fitnessSplitDone&&typeof data.fitnessSplitDone==="object"){lpFitnessDone=data.fitnessSplitDone;lpSaveFitnessDone();}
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
      ["lp_dayPlans","lp_habits","lp_profile","lp_density","lp_theme",LP_KEY,LP_SCHEDULE_KEY,LP_SCHEDULE_DONE_KEY,LP_FITNESS_SPLIT_KEY,LP_FITNESS_DONE_KEY].forEach(k=>localStorage.removeItem(k));
      location.reload();
    }
  };

  // Migrate the selected tab only; all existing planner records remain untouched.
  const oldTabMap={daily:["today","Overview"],dashboard:["today","Overview"],planner:["today","Overview"],habits:["today","Habits"],weekly:["growth","Analytics"],monthly:["today","Calendar"],annual:["growth","Analytics"],insights:["more","Insights"],profile:["more","Profile"]};
  if(oldTabMap[S.tab]){const [tab,sub]=oldTabMap[S.tab];S.tab=tab;if(sub)S._lpSubtab=sub;}
  if(!["today","growth","more"].includes(S.tab))S.tab="today";
  S.tab="today";
  S._lpSubtab="Overview";
  if (S.profile) render();
})();


