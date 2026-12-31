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
  const lpFitnessDoneKey=(id,date,index)=>{const split=lpFitnessSplit.find(x=>x.id===id),exercise=index>=0?split?.checklistIds?.[index]:null;return `${String(date).slice(0,10)}:${id}:${exercise||index}`;};
  const lpIsFitnessDone=(id,date,index)=>{const key=lpFitnessDoneKey(id,date,index),legacy=`${String(date).slice(0,10)}:${id}:${index}`;return !!(lpFitnessDone[key]||lpFitnessDone[legacy]);};
  window.lpToggleFitnessChecklist=(id,date,index,checked)=>{const day=String(date).slice(0,10),key=lpFitnessDoneKey(id,day,index),legacy=`${day}:${id}:${index}`,next=typeof checked==="boolean"?checked:!lpIsFitnessDone(id,day,index);if(next){lpFitnessDone[key]=true;lpFitnessDone[legacy]=true;}else{delete lpFitnessDone[key];delete lpFitnessDone[legacy];}lpSaveFitnessDone();lpPersistUnified();renderContent();};
  function lpFitnessChecklistBlock(item,date){
    const checks=Array.isArray(item.checklist)?item.checklist.filter(Boolean):[];
    if(!checks.length){const done=lpIsFitnessDone(item.id,date,-1);return `<label class="lp-fitness-session-check"><input type="checkbox" ${done?"checked":""} onchange="lpToggleFitnessChecklist('${item.id}','${date}',-1,this.checked)"><span>${done?"Session completed":"Mark session complete"}</span></label>`;}
    const count=checks.filter((_,i)=>lpIsFitnessDone(item.id,date,i)).length;
    return `<div class="lp-fitness-checklist"><div class="lp-fitness-check-head"><small>Workout checklist</small><b>${count}/${checks.length}</b></div>${checks.map((label,i)=>`<label class="lp-fitness-check-row"><input type="checkbox" ${lpIsFitnessDone(item.id,date,i)?"checked":""} onchange="lpToggleFitnessChecklist('${item.id}','${date}',${i},this.checked)"><span>${lpEsc(label)}</span></label>`).join("")}</div>`;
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
  window.lpToggleTodayHabit=id=>{toggleHabitDay(id);};
  window.lpToggleTodayTodo=id=>{const p=getDayPlan(S.selDate);p.todos=(p.todos||[]).map(x=>x.id===id?{...x,isDone:!x.isDone}:x);saveDayPlan(p);renderContent();};
  window.lpDeleteTodayTodo=id=>{if(!confirm("Remove this task?"))return;const p=getDayPlan(S.selDate);p.todos=(p.todos||[]).filter(x=>x.id!==id);saveDayPlan(p);renderContent();};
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
    const checklistHistory=Object.keys(lpFitnessDone).filter(k=>lpFitnessDone[k]).reduce((acc,key)=>{const m=key.match(/^(\d{4}-\d{2}-\d{2}):([^:]+):(-?\d+)$/);if(!m)return acc;const date=m[1],id=m[2];let row=acc.find(x=>x.date===date&&x.id===id);if(!row){const plan=lpFitnessSplit.find(x=>x.id===id);row={date,id,title:plan?.title||"Workout checklist",count:0};acc.push(row);}row.count++;return acc;},[]).sort((a,b)=>b.date.localeCompare(a.date)).slice(0,20);
    const todayName=new Date().toLocaleDateString("en-US",{weekday:"long"});
    const todaySplit=lpFitnessSplit.filter(x=>x.day===todayName);
    const splitRows=days.map(day=>{
      const entries=lpFitnessSplit.filter(x=>x.day===day).sort((a,b)=>String(a.time||"").localeCompare(String(b.time||"")));
      return `<div class="lp-split-day"><strong>${day}</strong><div class="lp-split-items">${entries.length?entries.map(x=>`<div class="lp-split-item"><div><b>${lpEsc(x.title)}</b><small>${lpEsc(x.time||"Any time")}${x.plannedMinutes?` · ${lpNum(x.plannedMinutes)} min planned`:""}${x.plannedSets?` · ${lpNum(x.plannedSets)} sets`:""}${x.notes?" · "+lpEsc(x.notes):""}</small></div><button class="lp-mini" onclick="lpOpenForm('fitnessSchedule','${x.id}')">Edit</button><button class="lp-icon-action" onclick="lpDeleteFitnessSplit('${x.id}')">×</button></div>`).join(""):'<span class="lp-muted">Rest day / no session planned</span>'}</div><button class="lp-text-btn" onclick="lpOpenForm('fitnessSchedule',null,'${day}')">+ Add</button></div>`;
    }).join("");
    return `${lpPageHead("TRAINING & ACTIVITY","Fitness","Track your daily steps, plan your weekly training split and log completed sessions.",lpBtn("+ Log workout","lpOpenForm('workout')"))}
      <div class="lp-stats-grid">${lpStat("Steps today",steps.toLocaleString("en-IN"),`Goal ${stepGoal.toLocaleString()}`,"👟")}${lpStat("Sessions this month",month.length,"Workouts logged","↗")}${lpStat("Training time",`${minutes} min`,"This month","◷")}${lpStat("Distance",`${distance.toFixed(1)} km`,"This month","⌁")}</div>
      <section class="card lp-card"><div class="lp-card-head">Daily steps <span>${Math.min(100,Math.round(steps/stepGoal*100))}% of goal</span></div><div class="lp-progress"><span style="width:${Math.min(100,steps/stepGoal*100)}%"></span></div><div class="lp-steps-control"><input aria-label="Steps today" type="number" min="0" max="99999" value="${steps||""}" placeholder="Enter today's step count" onblur="lpSetFitnessSteps(this.value)" onkeydown="if(event.key==='Enter')this.blur()"><span>/ ${stepGoal.toLocaleString()} steps</span></div><div class="lp-step-presets">${[2000,5000,7500,10000].map(n=>`<button class="lp-mini" onclick="lpSetFitnessSteps(${n})">${n.toLocaleString()}</button>`).join("")}</div></section>
      <section class="card lp-card"><div class="lp-card-head">My weekly workout split <span>${lpFitnessSplit.length} planned sessions</span></div><p class="lp-muted">Set your training days and rest days to match your own split. Each session repeats every week.</p><div class="lp-split-list">${splitRows}</div><button class="btn btn-g" onclick="lpOpenForm('fitnessSchedule')">+ Schedule workout</button></section>
      ${todaySplit.length?`<section class="card lp-card"><div class="lp-card-head">Today's planned training · ${todayName}</div>${todaySplit.map(x=>`<div class="lp-record"><div class="lp-record-icon">🏋️</div><div class="lp-record-main"><strong>${lpEsc(x.title)}</strong><small>${lpEsc(x.time||"Any time")}${x.notes?" · "+lpEsc(x.notes):""}</small>${lpFitnessChecklistBlock(x,lpToday())}</div><button class="lp-mini" onclick="lpOpenForm('workout')">Log session</button></div>`).join("")}</section>`:""}
      <section class="card lp-card"><div class="lp-card-head">Workout history <span>${list.length} logged sessions</span></div>${list.length?`<div class="lp-card-list">${list.map(w=>`<article class="lp-record"><div class="lp-record-icon">🏃</div><div class="lp-record-main"><strong>${lpEsc(w.type)}</strong><small>${lpDate(w.date)} · ${lpNum(w.duration)} min${lpNum(w.sets)?` · ${lpNum(w.sets)} sets`:""}${lpNum(w.distance)?` · ${lpNum(w.distance)} km`:""}${w.notes?" · "+lpEsc(w.notes):""}</small></div><button class="lp-mini" onclick="lpOpenForm('workout','${w.id}')">Edit</button><button class="lp-icon-action" onclick="lpDelete('workouts','${w.id}')">×</button></article>`).join("")}</div>`:lpEmpty("No manually logged workouts yet.","Log a completed session to add duration and activity details.")}</section>
      <section class="card lp-card"><div class="lp-card-head">Completed workout checklists <span>${checklistHistory.length} recent sessions</span></div>${checklistHistory.length?`<div class="lp-card-list">${checklistHistory.map(x=>`<article class="lp-record"><div class="lp-record-icon">✓</div><div class="lp-record-main"><strong>${lpEsc(x.title)}</strong><small>${lpDate(x.date)} · ${x.count} exercise${x.count===1?"":"s"} checked off</small></div></article>`).join("")}</div>`:lpEmpty("No checklist completions yet.","Tick exercises in your planned session to build this history.")}</section>`;
  }
  window.lpSetFitnessSteps=value=>{setSteps(Math.max(0,Math.min(99999,Number(value)||0)));};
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
    if (typeof lpPersistUnified === "function") lpPersistUnified();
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
    const tags=[...new Set(list.flatMap(j=>String(j.tags||"").split(/[,#]/).map(t=>t.trim()).filter(Boolean)))].sort((a,b)=>a.localeCompare(b));
    const entries=list.length?list.map(j=>`<article class="lp-journal-entry lp-journal-filter-item" data-tags="${lpEsc(String(j.tags||"").toLowerCase())}" data-search="${lpEsc(`${j.title||""} ${j.body||""} ${j.tags||""}`.toLowerCase())}"><div class="lp-journal-meta"><span>${lpDate(j.date)}</span><button class="lp-mini" onclick="lpOpenForm('journal','${j.id}')">Edit</button><button class="lp-icon-action" onclick="lpDelete('journal','${j.id}')">×</button></div><h3>${lpEsc(j.title||"Daily reflection")}</h3><p>${lpEsc(j.body).replace(/\n/g,"<br>")}</p>${j.tags?`<small class="lp-tags">${lpEsc(j.tags)}</small>`:""}</article>`).join(""):lpEmpty("Your story starts here.","Write a few lines about what happened, what you learned or what matters today.");
    const chips=tags.length?`<div class="lp-journal-filter" id="lpJournalFilters"><button class="active" onclick="lpFilterJournal('')">All</button>${tags.map(t=>`<button onclick="lpFilterJournal('${lpEsc(t).replace(/'/g,"&#39;")}')">#${lpEsc(t)}</button>`).join("")}</div>`:"";
    return `${lpPageHead("REFLECTION & MEMORY","Journal","Capture thoughts, lessons, wins and daily reflections.",lpBtn("+ New entry","lpOpenForm('journal')"))}<div class="lp-journal-note">Your journal stays on this device. Entries are included in your Life Planner backup.</div>${list.length?`<div class="lp-dashboard-filter lp-journal-search"><input type="search" placeholder="Search journal entries or tags…" oninput="lpFilterJournalSearch(this.value)"></div>${chips}<div class="lp-journal-list">${entries}</div>`:entries}`;
  }
  let lpJournalActiveTag="",lpJournalSearchQuery="";
  function lpApplyJournalFilters(){document.querySelectorAll(".lp-journal-filter-item").forEach(el=>{const values=(el.dataset.tags||"").split(/[,#]/).map(x=>x.trim());const tagOk=!lpJournalActiveTag||values.includes(lpJournalActiveTag);const textOk=(el.dataset.search||"").includes(lpJournalSearchQuery);el.style.display=tagOk&&textOk?"":"none";});document.querySelectorAll("#lpJournalFilters button").forEach(b=>b.classList.toggle("active",lpJournalActiveTag?b.textContent.trim().toLowerCase()===("#"+lpJournalActiveTag).toLowerCase():b.textContent.trim()==="All"));}
  window.lpFilterJournal=function(tag){lpJournalActiveTag=String(tag||"").toLowerCase();lpApplyJournalFilters();};
  window.lpFilterJournalSearch=function(query){lpJournalSearchQuery=String(query||"").trim().toLowerCase();lpApplyJournalFilters();};

  function lpFinance() {
    const all=lpAllTransactions().sort((a,b)=>String(b.date||"").localeCompare(String(a.date||"")));
    const month=all.filter(t=>String(t.date||"").slice(0,7)===lpToday().slice(0,7));
    const income=month.filter(t=>t.type==="income").reduce((n,t)=>n+lpNum(t.amount),0);
    const expense=month.filter(t=>t.type==="expense").reduce((n,t)=>n+lpNum(t.amount),0);
    const budget=lpNum(lpData.monthlyBudget), expenses=all.filter(t=>t.type==="expense");
    const categories={}; expenses.filter(t=>String(t.date||"").slice(0,7)===lpToday().slice(0,7)).forEach(t=>{const k=t.category||"Other";categories[k]=(categories[k]||0)+lpNum(t.amount);});
    const catMax=Math.max(1,...Object.values(categories));
    const categoryRows=Object.entries(categories).sort((a,b)=>b[1]-a[1]).map(([k,v])=>`<div class="lp-insight-category"><span>${lpEsc(k)}</span><div class="lp-bar-track"><i style="display:block;width:${v/catMax*100}%;height:100%;background:var(--accent);border-radius:99px"></i></div><strong>${lpMoney(v)}</strong></div>`).join("");
    const essential=expenses.filter(t=>t.necessity==="essential").reduce((n,t)=>n+lpNum(t.amount),0), nonessential=expenses.filter(t=>t.necessity==="non-essential").reduce((n,t)=>n+lpNum(t.amount),0), unclassified=expense-essential-nonessential;
    const now=new Date(), trend=[];
    for(let i=5;i>=0;i--){const d=new Date(now.getFullYear(),now.getMonth()-i,1),key=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}`;trend.push({label:d.toLocaleDateString(undefined,{month:"short"}),value:expenses.filter(t=>String(t.date||"").slice(0,7)===key).reduce((n,t)=>n+lpNum(t.amount),0)});}
    const maxTrend=Math.max(1,...trend.map(x=>x.value));
    const trendHtml=`<div class="lp-insight-bars" style="--bar-count:6">${trend.map(x=>`<div class="lp-insight-bar"><b>${x.value?lpMoney(x.value):"—"}</b><i style="height:${x.value?Math.max(3,x.value/maxTrend*100):2}%"></i><small>${x.label}</small></div>`).join("")}</div>`;
    return `${lpPageHead("MONEY MANAGEMENT","Finance","Track income, expenses, categories and essential versus non-essential spending.",lpBtn("+ Add transaction","lpOpenForm('transaction')"))}
      <div class="lp-stats-grid">${lpStat("Income",lpMoney(income),"This month","↗")}${lpStat("Expenses",lpMoney(expense),"This month","↘")}${lpStat("Net",lpMoney(income-expense),"Income minus expenses","₹")}${lpStat("Budget left",budget?lpMoney(budget-expense):"Not set",budget?"Monthly budget":"Set a monthly budget","◷")}</div>
      <section class="card lp-card"><div class="lp-card-head">Monthly budget <button class="lp-text-btn" onclick="lpOpenForm('budget')">Set budget</button></div>${budget?`${lpProgress(expense,budget,"var(--blue)")}<div class="lp-progress-label"><strong>${lpMoney(expense)} spent</strong><span>${Math.round(expense/budget*100)}% of ${lpMoney(budget)}</span></div>`:`<p class="lp-muted">Set a monthly budget to see how your spending compares.</p>`}</section>
      <section class="card lp-card"><div class="lp-card-head">Expense trend · last 6 months</div>${trendHtml}</section>
      <div class="lp-two-col"><section class="card lp-card"><div class="lp-card-head">This month's categories</div>${categoryRows||lpEmpty("No expenses this month.","Add an expense to build your breakdown.")}</section><section class="card lp-card"><div class="lp-card-head">Essential vs non-essential</div><div class="lp-analytics-total"><strong>${lpMoney(essential)}</strong><small>Essential</small></div><div class="lp-analytics-total"><strong>${lpMoney(nonessential)}</strong><small>Non-essential</small></div><div class="lp-analytics-total"><strong>${lpMoney(unclassified)}</strong><small>Not classified yet</small></div><p class="lp-muted">Classify each expense when adding or editing it. Existing transactions remain unclassified until you update them.</p></section></div>
      ${all.length?`<div class="lp-card-list">${all.slice(0,100).map(t=>`<article class="lp-record"><div class="lp-record-icon ${t.type==="income"?"lp-income":"lp-expense"}">${t.type==="income"?"↗":"↘"}</div><div class="lp-record-main"><strong>${lpEsc(t.note||t.description||t.category||"Transaction")}</strong><small>${lpDate(t.date)} · ${lpEsc(t.category||"Other")}${t.type==="expense"?" · "+(t.necessity?lpEsc(t.necessity):"Unclassified"):""}${t.legacy?" · Existing daily planner entry":""}</small></div><strong class="${t.type==="income"?"lp-positive":"lp-negative"}">${t.type==="income"?"+":"−"}${lpMoney(t.amount)}</strong>${!t.legacy?`<button class="lp-mini" onclick="lpOpenForm('transaction','${t.id}')">Edit</button><button class="lp-icon-action" onclick="lpDelete('transactions','${t.id}')">×</button>`:""}</article>`).join("")}</div>`:lpEmpty("No transactions recorded yet.","Add income and expenses here. Existing daily planner transactions will also appear.")}`;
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

  let lpInsightPeriod="monthly", lpInsightOffset=0;
  window.lpSetInsightPeriod=(period)=>{lpInsightPeriod=period;lpInsightOffset=0;renderContent();};
  window.lpMoveInsightPeriod=delta=>{lpInsightOffset=Math.max(0,Math.min(36,lpInsightOffset+delta));renderContent();};
  function lpPeriodRange(period){
    const now=new Date(), y=now.getFullYear(), m=now.getMonth(); let start,end;
    if(period==="weekly"){const monday=new Date(y,m,now.getDate()-((now.getDay()+6)%7));start=monday;end=new Date(monday);end.setDate(end.getDate()+6);}
    else if(period==="quarterly"){const q=Math.floor(m/3);start=new Date(y,q*3,1);end=new Date(y,q*3+3,0);}
    else if(period==="annual"){start=new Date(y,0,1);end=new Date(y,11,31);}
    else {start=new Date(y,m,1);end=new Date(y,m+1,0);}
    start.setHours(12,0,0,0);end.setHours(12,0,0,0);return {start,end};
  }
  const lpISO=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
  function lpComprehensiveInsights(){
    const {start,end}=lpPeriodRange(lpInsightPeriod), dates=[];
    for(let d=new Date(start);d<=end;d.setDate(d.getDate()+1))dates.push(new Date(d));
    const keys=new Set(dates.map(lpISO)), plans=dates.map(d=>getDayPlan(d));
    const tx=lpAllTransactions().filter(t=>keys.has(String(t.date||"").slice(0,10)));
    const expenses=tx.filter(t=>t.type==="expense"), incomes=tx.filter(t=>t.type==="income");
    const spend=expenses.reduce((n,t)=>n+lpNum(t.amount),0), income=incomes.reduce((n,t)=>n+lpNum(t.amount),0);
    const span=Math.round((end-start)/86400000)+1, previousEnd=new Date(start);previousEnd.setDate(previousEnd.getDate()-1);const previousStart=new Date(previousEnd);previousStart.setDate(previousStart.getDate()-span+1);
    const previousKeys=new Set();for(let d=new Date(previousStart);d<=previousEnd;d.setDate(d.getDate()+1))previousKeys.add(lpISO(d));
    const previousTx=lpAllTransactions().filter(t=>previousKeys.has(String(t.date||"").slice(0,10)));
    const previousSpend=previousTx.filter(t=>t.type==="expense").reduce((n,t)=>n+lpNum(t.amount),0),previousIncome=previousTx.filter(t=>t.type==="income").reduce((n,t)=>n+lpNum(t.amount),0);
    const previousWorkouts=lpData.workouts.filter(w=>previousKeys.has(String(w.date||"").slice(0,10))).length;
    const change=(current,previous)=>previous===0?(current===0?"No change":"No prior data"):((current-previous)/previous>0?"+":"")+Math.round((current-previous)/previous*100)+"% vs previous";
    const tasks=plans.flatMap(p=>p.todos||[]), tasksDone=tasks.filter(t=>t.isDone).length;
    let habitPossible=0,habitDone=0;
    dates.forEach(d=>S.habits.forEach(h=>{if(habitAllowedOnDate(h,d)){habitPossible++;if((getDayPlan(d).habitsDone||[]).includes(h.id))habitDone++;}}));
    const steps=plans.reduce((n,p)=>n+lpNum(p.steps),0), workouts=lpData.workouts.filter(w=>keys.has(String(w.date||"").slice(0,10)));
    const workoutMinutes=workouts.reduce((n,w)=>n+lpNum(w.duration),0), journalCount=lpData.journal.filter(j=>keys.has(String(j.date||"").slice(0,10))).length;
    let splitChecklistTotal=0,splitChecklistDone=0;
    dates.forEach(d=>{const day=d.toLocaleDateString("en-US",{weekday:"long"}),key=lpISO(d);lpFitnessSplit.filter(x=>x.day===day).forEach(x=>{const count=Array.isArray(x.checklist)&&x.checklist.length?x.checklist.length:1;splitChecklistTotal+=count;for(let i=0;i<count;i++){const idx=Array.isArray(x.checklist)&&x.checklist.length?i:-1;if(lpIsFitnessDone(x.id,key,idx))splitChecklistDone++;}});});
    const rate=(n,d)=>d?Math.round(n/d*100):0;
    const categories={};expenses.forEach(t=>{const c=t.category||"Other";categories[c]=(categories[c]||0)+lpNum(t.amount);});
    const catRows=Object.entries(categories).sort((a,b)=>b[1]-a[1]);
    let buckets=[];
    if(lpInsightPeriod==="weekly") buckets=dates.map(d=>({label:d.toLocaleDateString(undefined,{weekday:"short"}),keys:[lpISO(d)]}));
    else if(lpInsightPeriod==="monthly") {for(let i=0;i<dates.length;i+=7){const chunk=dates.slice(i,i+7);buckets.push({label:`W${buckets.length+1}`,keys:chunk.map(lpISO)});}}
    else if(lpInsightPeriod==="quarterly") {for(let i=0;i<3;i++){const chunk=dates.filter(d=>d.getMonth()===start.getMonth()+i);buckets.push({label:chunk[0]?.toLocaleDateString(undefined,{month:"short"})||"",keys:chunk.map(lpISO)});}}
    else {for(let i=0;i<12;i++){const chunk=dates.filter(d=>d.getMonth()===i);buckets.push({label:new Date(start.getFullYear(),i,1).toLocaleDateString(undefined,{month:"short"}),keys:chunk.map(lpISO)});}}
    const trend=buckets.map(b=>({label:b.label,value:expenses.filter(t=>b.keys.includes(String(t.date||"").slice(0,10))).reduce((n,t)=>n+lpNum(t.amount),0)}));
    const maxSpend=Math.max(1,...trend.map(x=>x.value)),maxCat=Math.max(1,...catRows.map(x=>x[1]));
    const periodLabel=`${lpDate(lpISO(start))} – ${lpDate(lpISO(end))}`;
    const trendBars=trend.map(b=>`<div class="lp-insight-bar"><b>${b.value?lpMoney(b.value):"—"}</b><i style="height:${b.value?Math.max(3,b.value/maxSpend*100):2}%;"></i><small>${lpEsc(b.label)}</small></div>`).join("");
    const categoryRows=catRows.length?catRows.map(([name,value])=>`<div class="lp-insight-category"><span>${lpEsc(name)}</span><div class="lp-bar-track"><i style="display:block;width:${value/maxCat*100}%;height:100%;background:var(--accent);border-radius:99px;"></i></div><strong>${lpMoney(value)}</strong></div>`).join(""):lpEmpty("No expenses in this period.","Add an expense to build your breakdown.");
    const tableRows=trend.map(b=>`<tr><td>${lpEsc(b.label)}</td><td>${lpMoney(b.value)}</td><td>${tx.filter(t=>t.type==="expense"&&b.keys.includes(String(t.date||"").slice(0,10))).length}</td></tr>`).join("");
    const periodNames={weekly:"This week",monthly:"This month",quarterly:"This quarter",annual:"This year"};
    const activeCount=lpData.goals.filter(g=>g.status!=="done").length, completedGoals=lpData.goals.filter(g=>g.status==="done").length;
    return `${lpPageHead("YOUR PROGRESS","Insights","Review activity and spending by period. No generic recommendations—just your recorded data.",'<button class="btn btn-g" onclick="exportData()">↓ Export</button>')}
      <div class="lp-insight-periods">${["weekly","monthly","quarterly","annual"].map(p=>`<button class="${lpInsightPeriod===p?"active":""}" onclick="lpSetInsightPeriod('${p}')">${p[0].toUpperCase()+p.slice(1)}</button>`).join("")}</div>
      <p class="lp-muted lp-insight-range">${periodNames[lpInsightPeriod]} · ${periodLabel}</p>
      <div class="lp-stats-grid">${lpStat("Expenses",lpMoney(spend),`${expenses.length} transactions · ${change(spend,previousSpend)}`,"↘")}${lpStat("Income",lpMoney(income),`${incomes.length} transactions · ${change(income,previousIncome)}`,"↗")}${lpStat("Net cash flow",lpMoney(income-spend),"Income − expenses","₹")}${lpStat("Workouts",workouts.length,`${workoutMinutes} min · ${change(workouts.length,previousWorkouts)}`,"↗")}</div>
      <div class="lp-stats-grid">${lpStat("Habit completion",`${rate(habitDone,habitPossible)}%`,`${habitDone}/${habitPossible} scheduled completions`,"↻")}${lpStat("Task completion",`${rate(tasksDone,tasks.length)}%`,`${tasksDone}/${tasks.length} tasks`,"✓")}${lpStat("Steps",steps.toLocaleString("en-IN"),`${dates.length?Math.round(steps/dates.length).toLocaleString("en-IN"):0} daily average`,"👟")}${lpStat("Journal entries",journalCount,"Entries in this period","✎")}</div>
      <section class="card lp-card"><div class="lp-card-head"><span>Expense trend</span><span class="lp-card-count">${lpMoney(spend)} total</span></div>${trend.some(x=>x.value>0)?`<div class="lp-insight-bars" style="--bar-count:${trend.length}">${trendBars}</div><div class="lp-muted" style="font-size:10px;margin-top:8px;">${lpInsightPeriod==="weekly"?"Daily spending":"Spending by "+(lpInsightPeriod==="monthly"?"week": "month")}</div>`:lpEmpty("No expense trend to display.","Transactions recorded in this period will appear here.")}</section>
      <div class="lp-two-col"><section class="card lp-card"><div class="lp-card-head">Expense breakdown</div>${categoryRows}<div class="lp-divider"></div>${(()=>{const e=expenses.filter(t=>t.necessity==="essential").reduce((n,t)=>n+lpNum(t.amount),0),ne=expenses.filter(t=>t.necessity==="non-essential").reduce((n,t)=>n+lpNum(t.amount),0),u=spend-e-ne;return `<div class="lp-analytics-total"><strong>${lpMoney(e)}</strong><small>Essential spending</small></div><div class="lp-analytics-total"><strong>${lpMoney(ne)}</strong><small>Non-essential spending</small></div><div class="lp-analytics-total"><strong>${lpMoney(u)}</strong><small>Unclassified spending</small></div>`;})()}</section><section class="card lp-card"><div class="lp-card-head">Cash flow</div><div class="lp-analytics-total"><strong>${lpMoney(income)}</strong><small>Total income</small></div><div class="lp-analytics-total"><strong>${lpMoney(spend)}</strong><small>Total expenses</small></div><div class="lp-analytics-total"><strong class="${income-spend>=0?"lp-positive":"lp-negative"}">${lpMoney(income-spend)}</strong><small>Net cash flow</small></div>${lpData.monthlyBudget?`<p class="lp-muted">Monthly budget: ${lpMoney(lpData.monthlyBudget)}</p>`:""}</section></div>
      <section class="card lp-card"><div class="lp-card-head">Spending by period</div>${trend.some(x=>x.value>0)?`<div style="overflow-x:auto"><table class="lp-insight-table"><thead><tr><th>Period</th><th>Expenses</th><th>Transactions</th></tr></thead><tbody>${tableRows}</tbody></table></div>`:lpEmpty("No spending recorded yet.")}</section>
      <div class="lp-two-col"><section class="card lp-card"><div class="lp-card-head">Fitness summary</div><div class="lp-analytics-total"><strong>${workouts.length}</strong><small>Sessions logged</small></div><div class="lp-analytics-total"><strong>${workoutMinutes} min</strong><small>Total training time</small></div><div class="lp-analytics-total"><strong>${rate(splitChecklistDone,splitChecklistTotal)}%</strong><small>Workout split checklist · ${splitChecklistDone}/${splitChecklistTotal} completed</small></div><div class="lp-analytics-total"><strong>${steps.toLocaleString("en-IN")}</strong><small>Steps recorded</small></div></section><section class="card lp-card"><div class="lp-card-head">Goals & learning</div><div class="lp-analytics-total"><strong>${activeCount}</strong><small>Active goals</small></div><div class="lp-analytics-total"><strong>${completedGoals}</strong><small>Completed goals (all time)</small></div><div class="lp-analytics-total"><strong>${lpData.learning.filter(x=>x.status==="done").length}</strong><small>Learning items completed (all time)</small></div></section></div>`;
  }

  function lpUnifiedDashboard(){
    const selected=new Date(S.selDate||new Date());selected.setHours(12,0,0,0);
    const date=lpISO(selected), isToday=date===lpToday(), plan=getDayPlan(selected), todos=plan.todos||[];
    const habits=S.habits.filter(h=>habitAllowedOnDate(h,selected)), habitDone=plan.habitsDone||[];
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
    const todayName=selected.toLocaleDateString("en-US",{weekday:"long"});
    const todaySplit=lpFitnessSplit.filter(x=>x.day===todayName).sort((a,b)=>String(a.time||"").localeCompare(String(b.time||"")));
    const tasksDone=todos.filter(x=>x.isDone).length, habitsCompleted=habits.filter(h=>habitDone.includes(h.id)).length;
    const routineDone=schedules.filter(x=>x.done).length;
    const fitnessChecklistTotal=todaySplit.reduce((n,x)=>n+(Array.isArray(x.checklist)&&x.checklist.length?x.checklist.length:1),0);
    const fitnessChecklistCompleted=todaySplit.reduce((n,x)=>n+(Array.isArray(x.checklist)&&x.checklist.length?x.checklist.filter((_,i)=>lpIsFitnessDone(x.id,date,i)).length:(lpIsFitnessDone(x.id,date,-1)?1:0)),0);
    const total=todos.length+habits.length+schedules.length+fitnessChecklistTotal;
    const completed=tasksDone+habitsCompleted+routineDone+fitnessChecklistCompleted;
    const percent=total?Math.round(completed/total*100):0;
    const hour=new Date().getHours(), greeting=hour<12?"Good morning":hour<17?"Good afternoon":"Good evening";
    const dateLabel=selected.toLocaleDateString(undefined,{weekday:"long",day:"numeric",month:"long",year:"numeric"});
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
        <div class="lp-today-heading"><div><div class="slabel">HOME · YOUR DAY, AT A GLANCE</div><h1>${greeting}${S.profile?.fullName?", "+lpEsc(S.profile.fullName.split(" ")[0]):""}</h1><p>${dateLabel}</p></div><div class="lp-home-date-nav"><button class="lp-mini" onclick="navDate(-1)" aria-label="Previous day">‹</button><button class="lp-today-date" onclick="openJumpDate()" aria-label="Choose date">${isToday?"Today":lpDate(date)} <span>⌄</span></button><button class="lp-mini" onclick="navDate(1)" aria-label="Next day" ${isToday?"disabled":""}>›</button></div></div>
        <div class="lp-today-progress"><div class="lp-today-progress-top"><strong>${isToday?"Today's":"Selected day's"} progress</strong><b>${percent}%</b></div><div class="lp-progress"><span style="width:${percent}%"></span></div><small>${completed} of ${total} items completed${total?" · Keep going":" · Add your first task to get started"}</small></div>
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
            <div class="lp-card-head"><span>${isToday?"Today's":"Selected day's"} agenda</span><button class="lp-text-btn" onclick="lpSetSection('today','Schedule')">Manage schedule →</button></div>
            ${agendaRows?`<div class="lp-agenda-list">${agendaRows}</div>`:lpEmpty("Nothing scheduled yet.","Add a routine or calendar event to plan your day.")}
            <button class="lp-add-inline" onclick="lpOpenForm('schedule')">＋ Add to schedule</button>
          </section>
          <section class="card lp-card lp-today-card">
            <div class="lp-card-head"><span>Tasks</span><span class="lp-card-count">${tasksDone}/${todos.length} done</span></div>
            ${todoRows||lpEmpty("No tasks for today.","Add the important things you want to finish.")}
            <button class="lp-add-inline" onclick="openAddText('todos')">＋ Add a task</button>
          </section>
          <section class="card lp-card lp-today-card">
            <div class="lp-card-head"><span>Habits</span><span class="lp-card-head-actions"><span class="lp-card-count">${habitsCompleted}/${habits.length} done</span><button class="lp-text-btn" onclick="lpSetSection('today','Habits')">Manage habits →</button></span></div>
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
            <div class="lp-card-head"><span>Journal · ${isToday?"Today's":"Selected day's"} entry</span><button class="lp-text-btn" onclick="lpSetSection('more','Journal')">All entries →</button></div>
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
    if(type==="workout") fields=lpField("Workout / activity","type","text",f.type||m.preset||"","e.g. Strength training, running",true)+lpField("Date","date","date",f.date||lpToday(), "",true)+lpField("Duration (minutes)","duration","number",f.duration??30,"30",true,"1")+lpField("Total sets completed","sets","number",f.sets??0,"Optional",false,"1")+lpField("Distance (km)","distance","number",f.distance??0,"Optional",false,"0.01")+lpArea("Notes","notes",f.notes||"","Exercises, sets × reps, pace or how it felt");
    if(type==="learning") fields=lpField("What do you want to learn?","title","text",f.title,"e.g. Data structures and algorithms",true)+lpField("Subject / category","subject","text",f.subject||"","e.g. Programming, language, book")+lpField("Due date","due","date",f.due||"")+lpArea("Notes","notes",f.notes||"","Course link, chapter or next step");
    if(type==="journal") fields=lpField("Date","date","date",f.date||lpToday(), "",true)+lpField("Title","title","text",f.title||"","A title for this entry")+lpArea("Your day","body",f.body||"","Write about your day, what happened, what you learned or what you want to remember.",true)+lpField("Tags","tags","text",f.tags||"","work, fitness, reflection");
    if(type==="transaction") { const categories=["Groceries","Dining","Transport","Housing","Utilities","Healthcare","Shopping","Entertainment","Education","Salary","Freelance","Investment","Gifts","Travel","Other"]; if(f.category&&!categories.includes(f.category))categories.push(f.category); fields=lpField("Description","note","text",f.note||"","e.g. Groceries, salary",true)+lpSelect("Type","type",["expense","income"],f.type||m.preset||"expense")+lpField("Amount (₹)","amount","number",f.amount??"","0.00",true,"0.01")+lpSelect("Category","category",categories,f.category||"Other")+lpSelect("Expense type","necessity",["essential","non-essential","unclassified"],f.necessity||"unclassified")+lpField("Date","date","date",f.date||lpToday(),"",true); }
    if(type==="event") fields=lpField("Event title","title","text",f.title||"","e.g. Doctor appointment",true)+lpField("Date","date","date",f.date||lpSelectedDay||lpToday(),"",true)+lpField("Time","time","time",f.time||"09:00")+lpArea("Notes","notes",f.notes||"","Location, details or preparation");
    if(type==="schedule") fields=lpField("Activity name","title","text",f.title||"","e.g. Gym, study, walk",true)+lpField("Time","time","time",f.time||"06:30", "",true)+lpField("Start date","startDate","date",f.startDate||lpToday(),"",true)+lpSelect("Repeat","repeat",["Once","Daily","Weekdays","Weekends","Weekly"],f.repeat||"Daily")+lpArea("Notes","notes",f.notes||"","Optional details or preparation");
    if(type==="fitnessSchedule") fields=lpField("Workout / split","title","text",f.title||"","e.g. Back & biceps, Push day, Zone 2 run",true)+lpSelect("Training day","day",["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"],f.day||m.preset||"Monday")+lpField("Preferred time","time","time",f.time||"06:30")+lpField("Planned duration (minutes)","plannedMinutes","number",f.plannedMinutes??45,"45",false,"1")+lpField("Planned total sets","plannedSets","number",f.plannedSets??0,"Optional",false,"1")+lpArea("Exercise checklist (one exercise per line; include sets × reps)","checklistText",(f.checklist||[]).join("\n"),"Bench press — 3 sets × 10 reps\nIncline dumbbell press — 3 × 12\nCable fly — 3 × 15")+lpArea("Plan / focus","notes",f.notes||"","Training notes or focus");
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
      if(type==="workout") {record.duration=Math.max(0,lpNum(values.duration));record.sets=Math.max(0,lpNum(values.sets));record.distance=Math.max(0,lpNum(values.distance));}
      if(type==="transaction") {record.amount=Math.max(0,lpNum(values.amount));if(record.type!=="expense")delete record.necessity;}
      if(type==="learning") record.status=previous?.status||"active";
      if(type==="schedule"){record.repeat=values.repeat||"Once";record.startDate=values.startDate||lpToday();record.time=values.time||"09:00";record.title=values.title||"Schedule item";const prior=lpSchedules.find(x=>x.id===id);lpSchedules=prior?lpSchedules.map(x=>x.id===id?record:x):[...lpSchedules,record];lpSaveSchedules();closeModal();renderContent();return;}
      if(type==="fitnessSchedule"){
        record.plannedMinutes=Math.max(0,lpNum(values.plannedMinutes));record.plannedSets=Math.max(0,lpNum(values.plannedSets));
        record.checklist=String(values.checklistText||"").split(/\r?\n/).map(x=>x.trim()).filter(Boolean);delete record.checklistText;
        const prior=lpFitnessSplit.find(x=>x.id===id),oldChecks=prior?.checklist||[],oldIds=prior?.checklistIds||oldChecks.map((_,i)=>`legacy_${i}`),used=new Set();
        record.checklistIds=record.checklist.map(name=>{const oldIndex=oldChecks.findIndex((x,i)=>x===name&&!used.has(i));if(oldIndex>=0){used.add(oldIndex);return oldIds[oldIndex]||lpId();}return lpId();});
        if(prior&&oldChecks.length){Object.keys(lpFitnessDone).forEach(key=>{const m=key.match(/^(\d{4}-\d{2}-\d{2}):([^:]+):(-?\d+)$/);if(!m||m[2]!==id||!lpFitnessDone[key]||Number(m[3])<0)return;const oldIndex=Number(m[3]),oldName=oldChecks[oldIndex],nextIndex=record.checklist.indexOf(oldName),archiveId=oldIds[oldIndex]||`legacy_${oldIndex}`;if(nextIndex>=0)lpFitnessDone[`${m[1]}:${id}:${record.checklistIds[nextIndex]}`]=true;else lpFitnessDone[`${m[1]}:${id}:archived_${archiveId}`]=true;delete lpFitnessDone[key];});lpSaveFitnessDone();}
        lpFitnessSplit=prior?lpFitnessSplit.map(x=>x.id===id?record:x):[...lpFitnessSplit,record];lpSaveFitnessSplit();closeModal();renderContent();return;
      }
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
    lpData.learning=lpData.learning.map(x=>x.id===id?(x.status==="done"?({...x,status:"active",completedAt:null}):({...x,status:"done",completedAt:lpToday()})):x);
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
      ["lp_dayPlans","lp_habits","lp_profile","lp_density","lp_theme",LP_KEY,LP_SCHEDULE_KEY,LP_SCHEDULE_DONE_KEY,LP_FITNESS_SPLIT_KEY,LP_FITNESS_DONE_KEY,LP_UNIFIED_KEY,"lp_seed_v1"].forEach(k=>localStorage.removeItem(k));
      location.reload();
    }
  };

  // ── v8 implementation upgrades ───────────────────────────────────────────
  // Keep the established keys as the source of truth and publish a unified,
  // versioned snapshot for portability and future migrations.
  const LP_UNIFIED_KEY = "lifePlannerData_v1";
  const lpReadSafe = key => { try { return JSON.parse(localStorage.getItem(key) || "null"); } catch { return null; } };
  function lpPersistUnified() {
    const snapshot = {
      version: 1, updatedAt: new Date().toISOString(),
      schedule: { dayPlans: S.dayPlans || {}, templates: lpSchedules, done: lpScheduleDone },
      habits: S.habits || [], profile: S.profile || {},
      fitness: { split: lpFitnessSplit, done: lpFitnessDone, workouts: lpData.workouts },
      finance: { transactions: lpAllTransactions(), monthlyBudget: lpData.monthlyBudget },
      goals: lpData.goals, journal: lpData.journal, learning: lpData.learning,
      legacyKeys: {
        lp_dayPlans: lpReadSafe("lp_dayPlans"), lp_habits: lpReadSafe("lp_habits"),
        lp_v2_data: lpReadSafe(LP_KEY), lp_fitness_split: lpReadSafe(LP_FITNESS_SPLIT_KEY),
        lp_fitness_split_done: lpReadSafe(LP_FITNESS_DONE_KEY),
        lp_schedule_templates: lpReadSafe(LP_SCHEDULE_KEY), lp_schedule_done: lpReadSafe(LP_SCHEDULE_DONE_KEY)
      }
    };
    try { localStorage.setItem(LP_UNIFIED_KEY, JSON.stringify(snapshot)); } catch (e) { console.warn("Unified snapshot could not be saved", e); }
  }

  // A one-time, clearly synthetic starter dataset gives an empty first launch
  // useful examples. Existing user data is never overwritten or duplicated.
  function lpSeedStarterData() {
    if (localStorage.getItem("lp_seed_v1") === "done") return;
    const hasData = (S.habits||[]).length || Object.keys(S.dayPlans||{}).length ||
      lpData.goals.length || lpData.workouts.length || lpData.transactions.length || lpSchedules.length || lpFitnessSplit.length;
    if (hasData) { localStorage.setItem("lp_seed_v1", "done"); return; }
    const today = new Date(); today.setHours(12,0,0,0);
    const iso = d => lpISO(d);
    const habits = [
      {id:lpId(),name:"Morning walk",emoji:"🚶",frequency:"Daily",currentStreak:0,longestStreak:0},
      {id:lpId(),name:"Read for 20 minutes",emoji:"📚",frequency:"Daily",currentStreak:0,longestStreak:0},
      {id:lpId(),name:"Drink enough water",emoji:"💧",frequency:"Daily",currentStreak:0,longestStreak:0}
    ];
    S.habits = habits; saveHabits();
    const split = [
      {id:lpId(),day:"Monday",title:"Upper A",time:"07:00",checklist:["Bench press — 3 × 8","Lat pulldown — 3 × 10","Shoulder press — 3 × 10"]},
      {id:lpId(),day:"Tuesday",title:"Lower A",time:"07:00",checklist:["Goblet squat — 3 × 10","Romanian deadlift — 3 × 10","Calf raises — 3 × 15"]},
      {id:lpId(),day:"Wednesday",title:"Zone 2 Cardio",time:"07:00",checklist:["Brisk walk or cycling — 30 min"]},
      {id:lpId(),day:"Thursday",title:"Upper B",time:"07:00",checklist:["Incline press — 3 × 10","Seated row — 3 × 10","Lateral raise — 3 × 12"]},
      {id:lpId(),day:"Friday",title:"Lower B",time:"07:00",checklist:["Split squat — 3 × 8","Hip hinge — 3 × 10","Plank — 3 × 30 sec"]},
      {id:lpId(),day:"Saturday",title:"Active Recovery",time:"08:00",checklist:["Easy walk — 20 min","Mobility — 10 min"]}
    ];
    lpFitnessSplit = split; lpSaveFitnessSplit();
    lpData.goals.push({id:lpId(),title:"Build a consistent fitness routine",category:"Health",current:2,target:12,unit:"weeks",status:"active",createdAt:iso(today)});
    lpData.goals.push({id:lpId(),title:"Read 6 books",category:"Learning",current:1,target:6,unit:"books",status:"active",createdAt:iso(today)});
    lpData.learning.push({id:lpId(),title:"JavaScript fundamentals",subject:"Programming",status:"active",createdAt:iso(today)});
    for (let offset=59; offset>=0; offset--) {
      const d=new Date(today); d.setDate(d.getDate()-offset); const key=iso(d);
      const todos=[{id:lpId(),text:"Plan the day",isDone:offset%7!==0},{id:lpId(),text:"Focused learning session",isDone:offset%5!==0}];
      const habitsDone=habits.filter((h,i)=>(offset+i)%6!==0).map(h=>h.id);
      S.dayPlans[key]={date:key,todos,habitsDone,steps:offset%4===0?4200:offset%3===0?7800:6100,scheduleItems:[],moneyEntries:[],notes:""};
      if(offset%2===0) lpData.transactions.push({id:lpId(),date:key,type:"expense",amount:[120,240,85,310][offset%4],category:["Food","Transport","Groceries","Health"][offset%4],necessity:offset%4===0?"non-essential":"essential",note:"Sample daily expense",sample:true});
      if(offset===30 || offset===10) lpData.transactions.push({id:lpId(),date:key,type:"income",amount:18000,category:"Salary",note:"Sample income",sample:true});
      if(offset%3===0) lpData.workouts.push({id:lpId(),date:key,type:"Walking",duration:25,distance:2.1,notes:"Sample activity",sample:true});
      if(offset%10===0) lpData.journal.push({id:lpId(),date:key,title:"Daily reflection",body:"Sample entry: record one thing that went well and one thing to improve.",sample:true});
    }
    savePlans(); lpSave(); if (typeof recalculateAllStreaks === "function") recalculateAllStreaks(); localStorage.setItem("lp_seed_v1","done");
  }
  lpSeedStarterData();

  // Date helpers: all Insights windows are rolling 7/30/90/365-day windows.
  function lpRollingRange(period) {
    const span = ({daily:1,weekly:7,monthly:30,quarterly:90,annual:365})[period] || 30;
    const end = new Date(); end.setHours(12,0,0,0);
    const start = new Date(end); start.setDate(start.getDate()-span+1);
    return {start,end,span};
  }
  lpPeriodRange = lpRollingRange;

  // Finance has independent period controls and a transaction ledger backed by
  // the same transaction collection used by Today and Insights.
  let lpFinancePeriod = "monthly";
  window.lpSetFinancePeriod = p => { lpFinancePeriod=p; renderContent(); };
  function lpFinanceView() {
    const {start,end,span}=lpRollingRange(lpFinancePeriod), keys=new Set();
    for(let d=new Date(start);d<=end;d.setDate(d.getDate()+1)) keys.add(lpISO(d));
    const all=lpAllTransactions().filter(t=>keys.has(String(t.date||"").slice(0,10))).sort((a,b)=>String(b.date||"").localeCompare(String(a.date||"")));
    const incomeRows=all.filter(t=>t.type==="income"), expenseRows=all.filter(t=>t.type==="expense");
    const income=incomeRows.reduce((n,t)=>n+lpNum(t.amount),0), expense=expenseRows.reduce((n,t)=>n+lpNum(t.amount),0), net=income-expense;
    const prevEnd=new Date(start);prevEnd.setDate(prevEnd.getDate()-1);const prevStart=new Date(prevEnd);prevStart.setDate(prevStart.getDate()-span+1);const prevKeys=new Set();for(let d=new Date(prevStart);d<=prevEnd;d.setDate(d.getDate()+1))prevKeys.add(lpISO(d));
    const prev=lpAllTransactions().filter(t=>prevKeys.has(String(t.date||"").slice(0,10)));
    const prevExpense=prev.filter(t=>t.type==="expense").reduce((n,t)=>n+lpNum(t.amount),0);
    const delta=prevExpense?`${expense>=prevExpense?"+":""}${Math.round((expense-prevExpense)/prevExpense*100)}% vs previous`:expense?"No previous-period data":"No change";
    const savingsRate=income?Math.round(net/income*100):0;
    const cats={};expenseRows.forEach(t=>{const c=t.category||"Other";cats[c]=(cats[c]||0)+lpNum(t.amount);});
    const catRows=Object.entries(cats).sort((a,b)=>b[1]-a[1]), maxCat=Math.max(1,...catRows.map(x=>x[1]));
    const palette=["var(--accent)","var(--blue)","var(--yellow)","var(--purple)","var(--pink)","var(--orange)"];
    let angle=0;const donutStops=catRows.map(([name,value],i)=>{const from=angle;angle+=expense?value/expense*360:0;return `${palette[i%palette.length]} ${from}deg ${angle}deg`;}).join(",");
    const essential=expenseRows.filter(t=>t.necessity==="essential").reduce((n,t)=>n+lpNum(t.amount),0), nonessential=expenseRows.filter(t=>t.necessity==="non-essential").reduce((n,t)=>n+lpNum(t.amount),0), unknown=Math.max(0,expense-essential-nonessential);
    const bucketCount=lpFinancePeriod==="daily"?1:lpFinancePeriod==="weekly"?7:lpFinancePeriod==="monthly"?6:lpFinancePeriod==="quarterly"?3:12;
    const buckets=Array.from({length:bucketCount},(_,i)=>({label:"",income:0,expense:0}));
    all.forEach(t=>{const d=new Date(String(t.date).slice(0,10)+"T12:00:00");let ix=0;if(lpFinancePeriod==="weekly")ix=Math.max(0,Math.min(6,Math.floor((d-start)/86400000)));else if(lpFinancePeriod==="monthly")ix=Math.min(5,Math.floor((d-start)/5));else if(lpFinancePeriod==="quarterly")ix=Math.min(2,Math.floor((d-start)/30));else ix=d.getMonth();const b=buckets[ix];if(b){if(t.type==="income")b.income+=lpNum(t.amount);else b.expense+=lpNum(t.amount);}});
    buckets.forEach((b,i)=>b.label=lpFinancePeriod==="daily"?"Today":lpFinancePeriod==="weekly"?new Date(start.getTime()+i*86400000).toLocaleDateString(undefined,{weekday:"short"}):lpFinancePeriod==="monthly"?`D${i*5+1}`:lpFinancePeriod==="quarterly"?["M1","M2","M3"][i]:new Date(2000,i,1).toLocaleDateString(undefined,{month:"short"}));
    const maxTrend=Math.max(1,...buckets.flatMap(b=>[b.income,b.expense]));
    const points=(field)=>buckets.map((b,i)=>({x:30+(buckets.length===1?0:i*540/(buckets.length-1)),y:135-(b[field]/maxTrend)*115}));
    const incomePts=points("income"),expensePts=points("expense"),poly=pts=>pts.map(p=>`${p.x},${p.y}`).join(" ");
    const areaChart=`<svg class="lp-finance-area" viewBox="0 0 600 160" role="img" aria-label="Income and expense area chart"><line x1="25" y1="140" x2="575" y2="140" stroke="var(--border)"/><polygon points="${incomePts[0].x},140 ${poly(incomePts)} ${incomePts[incomePts.length-1].x},140" fill="var(--blue)" opacity=".18"/><polyline points="${poly(incomePts)}" fill="none" stroke="var(--blue)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><polygon points="${expensePts[0].x},140 ${poly(expensePts)} ${expensePts[expensePts.length-1].x},140" fill="var(--accent)" opacity=".16"/><polyline points="${poly(expensePts)}" fill="none" stroke="var(--accent)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>${buckets.map((b,i)=>`<text x="${incomePts[i].x}" y="155" text-anchor="middle" fill="var(--muted)" font-size="10">${lpEsc(b.label)}</text>`).join("")}</svg>`;
    const ledger=all.length?all.map(t=>`<article class="lp-record"><div class="lp-record-icon ${t.type==="income"?"lp-income":"lp-expense"}">${t.type==="income"?"↗":"↘"}</div><div class="lp-record-main"><strong>${lpEsc(t.note||t.description||t.category||"Transaction")}</strong><small>${lpDate(t.date)} · ${lpEsc(t.category||"Other")} · ${t.type==="expense"?lpEsc(t.necessity||"unclassified"):"Income"}</small></div><strong class="${t.type==="income"?"lp-positive":"lp-negative"}">${t.type==="income"?"+":"−"}${lpMoney(t.amount)}</strong>${!t.legacy?`<button class="lp-mini" onclick="lpOpenForm('transaction','${t.id}')">Edit</button><button class="lp-icon-action" onclick="lpDelete('transactions','${t.id}')">×</button>`:""}</article>`).join(""):lpEmpty("No transactions in this period.","Add income or an expense to start your ledger.");
    return `${lpPageHead("MONEY MANAGEMENT","Finance","Period-based cash flow and spending analysis, calculated from your transaction ledger.",lpBtn("+ Add transaction","lpOpenForm('transaction')"))}
      <div class="lp-insight-periods">${["daily","weekly","monthly","quarterly","annual"].map(p=>`<button class="${lpFinancePeriod===p?"active":""}" onclick="lpSetFinancePeriod('${p}')">${p[0].toUpperCase()+p.slice(1)}</button>`).join("")}</div>
      <div class="lp-stats-grid">${lpStat("Total income",lpMoney(income),`${incomeRows.length} records`,"↗")}${lpStat("Total expenses",lpMoney(expense),delta,"↘")}${lpStat("Net savings",lpMoney(net),"Income − expenses","₹")}${lpStat("Savings rate",`${savingsRate}%`,"Net savings / income","%")}</div>
      <section class="card lp-card"><div class="lp-card-head">Income vs expenses <span class="lp-card-count">${lpDate(lpISO(start))} – ${lpDate(lpISO(end))}</span></div>${areaChart}<div class="lp-finance-legend"><span><i class="income"></i>Income</span><span><i class="expense"></i>Expenses</span></div></section>
      <div class="lp-two-col"><section class="card lp-card"><div class="lp-card-head">Expense categories</div>${catRows.length?`<div class="lp-finance-breakdown"><div class="lp-finance-donut" style="background:conic-gradient(${donutStops})"><span>${lpMoney(expense)}</span></div><div class="lp-finance-category-list">${catRows.map(([name,value])=>`<div class="lp-insight-category"><span>${lpEsc(name)}</span><div class="lp-bar-track"><i style="display:block;width:${value/maxCat*100}%;height:100%;background:${palette[catRows.findIndex(x=>x[0]===name)%palette.length]};border-radius:99px"></i></div><strong>${lpMoney(value)} · ${expense?Math.round(value/expense*100):0}%</strong></div>`).join("")}</div></div>`:lpEmpty("No expenses to break down.")}</section><section class="card lp-card"><div class="lp-card-head">Essential vs non-essential</div><div class="lp-finance-split"><i class="essential" style="width:${expense?essential/expense*100:0}%"></i><i class="nonessential" style="width:${expense?nonessential/expense*100:0}%"></i><i class="unknown" style="width:${expense?unknown/expense*100:0}%"></i></div><div class="lp-analytics-total"><strong>${lpMoney(essential)}</strong><small>Essential · ${expense?Math.round(essential/expense*100):0}%</small></div><div class="lp-analytics-total"><strong>${lpMoney(nonessential)}</strong><small>Non-essential · ${expense?Math.round(nonessential/expense*100):0}%</small></div><div class="lp-analytics-total"><strong>${lpMoney(unknown)}</strong><small>Unclassified</small></div></section></div>
      <section class="card lp-card"><div class="lp-card-head">Transaction ledger <span class="lp-card-count">${all.length} records</span></div><div class="lp-card-list">${ledger}</div></section>`;
  }

  // Fitness date navigation and seven-day adherence are derived from checklist
  // completions, not manually logged workouts alone.
  let lpFitnessDate=lpToday();
  window.lpMoveFitnessDate=delta=>{const d=new Date(lpFitnessDate+"T12:00:00");d.setDate(d.getDate()+delta);lpFitnessDate=lpISO(d);renderContent();};
  function lpFitnessView() {
    const d=new Date(lpFitnessDate+"T12:00:00"), day=d.toLocaleDateString("en-US",{weekday:"long"}), sessions=lpFitnessSplit.filter(x=>x.day===day);
    let total=0,done=0;
    sessions.forEach(x=>{const n=x.checklist?.length||1;total+=n;for(let i=0;i<n;i++)if(lpIsFitnessDone(x.id,lpFitnessDate,x.checklist?.length?i:-1))done++;});
    const status=!sessions.length?"Planned":done===total&&total?"Completed":done?"Partially completed":lpFitnessDate<lpToday()?"Missed":"Planned";
    const last7=Array.from({length:7},(_,i)=>{const x=new Date(lpFitnessDate+"T12:00:00");x.setDate(x.getDate()-6+i);const key=lpISO(x),nm=x.toLocaleDateString("en-US",{weekday:"long"}),ss=lpFitnessSplit.filter(s=>s.day===nm);let t=0,c=0;ss.forEach(s=>{const n=s.checklist?.length||1;t+=n;for(let j=0;j<n;j++)if(lpIsFitnessDone(s.id,key,s.checklist?.length?j:-1))c++;});return {label:x.toLocaleDateString(undefined,{weekday:"short"}),pct:t?Math.round(c/t*100):0};});
    const week=last7.map(x=>`<div class="lp-adherence-day"><b>${x.pct}%</b><i style="height:${Math.max(3,x.pct)}%"></i><small>${x.label}</small></div>`).join("");
    const monthKey=lpFitnessDate.slice(0,7), monthWorkouts=lpData.workouts.filter(w=>String(w.date||"").slice(0,7)===monthKey), loggedMinutes=monthWorkouts.reduce((n,w)=>n+lpNum(w.duration),0), loggedSets=monthWorkouts.reduce((n,w)=>n+lpNum(w.sets),0);
    const content=sessions.length?sessions.map(x=>`<article class="lp-fitness-session"><div class="lp-card-head"><strong>${lpEsc(x.title)}</strong><span class="lp-status">${status}</span></div><small>${lpEsc(x.time||"Any time")}${x.plannedMinutes?` · ${lpNum(x.plannedMinutes)} min planned`:""}${x.plannedSets?` · ${lpNum(x.plannedSets)} sets`:""} ${x.notes?"· "+lpEsc(x.notes):""}</small>${lpFitnessChecklistBlock(x,lpFitnessDate)}<div class="lp-session-actions"><button class="lp-mini" onclick="lpOpenForm('fitnessSchedule','${x.id}')">Edit split</button></div></article>`).join(""):lpEmpty("No workout planned for this day.","Add a workout split for this weekday.");
    const base=lpFitness();
    return `${lpPageHead("TRAINING & ACTIVITY","Fitness","Track the planned session by date, complete individual exercises and review weekly adherence.",lpBtn("+ Log workout","lpOpenForm('workout')"))}
      <div class="lp-stats-grid">${lpStat("Training time",`${loggedMinutes} min`,"Logged this month","◷")}${lpStat("Sets completed",loggedSets,"From workout logs","↗")}${lpStat("Sessions logged",monthWorkouts.length,"This month","✓")}</div>
      <section class="card lp-card"><div class="lp-fitness-date"><button class="lp-mini" onclick="lpMoveFitnessDate(-1)">‹</button><div><strong>${lpDate(lpFitnessDate)}</strong><small>${day} · ${status}</small></div><button class="lp-mini" onclick="lpMoveFitnessDate(1)">›</button></div><div class="lp-progress-label"><strong>${done}/${total} exercises</strong><span>${total?Math.round(done/total*100):0}% complete</span></div>${lpProgress(done,total)}<div class="lp-fitness-day-list">${content}</div></section>
      <section class="card lp-card"><div class="lp-card-head">7-day workout adherence</div><div class="lp-adherence-chart">${week}</div></section>
      <section class="card lp-card"><div class="lp-card-head">Edit weekly split</div>${base.match(/<section class="card lp-card"><div class="lp-card-head">My weekly workout split[\s\S]*?<\/section>/)?.[0]||""}</section>
      <section class="card lp-card"><div class="lp-card-head">Workout history <span class="lp-card-count">${lpData.workouts.length} logged sessions</span></div>${lpData.workouts.length?lpSorted(lpData.workouts,"date").map(w=>`<article class="lp-record"><div class="lp-record-icon">🏃</div><div class="lp-record-main"><strong>${lpEsc(w.type)}</strong><small>${lpDate(w.date)} · ${lpNum(w.duration)} min${lpNum(w.sets)?` · ${lpNum(w.sets)} sets`:""}</small></div><button class="lp-mini" onclick="lpOpenForm('workout','${w.id}')">Edit</button><button class="lp-icon-action" onclick="lpDelete('workouts','${w.id}')">×</button></article>`).join(""):lpEmpty("No workouts logged yet.")}</section>`;
  }

  // Full rolling-period comparison dashboard, with all percentages calculated
  // from stored records in current and immediately preceding equal windows.
  function lpInsightsView() {
    const {start,end,span}=lpRollingRange(lpInsightPeriod);if(lpInsightOffset){start.setDate(start.getDate()-span*lpInsightOffset);end.setDate(end.getDate()-span*lpInsightOffset);}const dates=[];for(let d=new Date(start);d<=end;d.setDate(d.getDate()+1))dates.push(new Date(d));
    const keys=new Set(dates.map(lpISO));const prevEnd=new Date(start);prevEnd.setDate(prevEnd.getDate()-1);const prevStart=new Date(prevEnd);prevStart.setDate(prevStart.getDate()-span+1);const prevDates=[];for(let d=new Date(prevStart);d<=prevEnd;d.setDate(d.getDate()+1))prevDates.push(new Date(d));const prevKeys=new Set(prevDates.map(lpISO));
    const metric=(keySet)=>{const plans=[...keySet].map(k=>getDayPlan(new Date(k+"T12:00:00")));const tasks=plans.flatMap(p=>p.todos||[]),td=tasks.filter(t=>t.isDone).length;let hp=0,hd=0;keySet.forEach(k=>{const d=new Date(k+"T12:00:00");S.habits.forEach(h=>{if(habitAllowedOnDate(h,d)){hp++;if((getDayPlan(d).habitsDone||[]).includes(h.id))hd++;}});});let wt=0,wd=0;keySet.forEach(k=>{const d=new Date(k+"T12:00:00"),day=d.toLocaleDateString("en-US",{weekday:"long"});lpFitnessSplit.filter(x=>x.day===day).forEach(x=>{const n=x.checklist?.length||1;wt+=n;for(let i=0;i<n;i++)if(lpIsFitnessDone(x.id,k,x.checklist?.length?i:-1))wd++;});});const tx=lpAllTransactions().filter(t=>keySet.has(String(t.date||"").slice(0,10)));const inc=tx.filter(t=>t.type==="income").reduce((n,t)=>n+lpNum(t.amount),0),exp=tx.filter(t=>t.type==="expense").reduce((n,t)=>n+lpNum(t.amount),0),net=inc-exp;return {task:tasks.length?td/tasks.length*100:0,habit:hp?hd/hp*100:0,workout:wt?wd/wt*100:0,net,savings:inc?net/inc*100:0,inc,exp,taskN:tasks.length,habitN:hp,workoutN:wt,workoutDone:wd};};
    const cur=metric(keys),prev=metric(prevKeys),fmtPct=x=>`${Math.round(x)}%`,delta=(a,b)=>b===0?(a===0?"0%":"—"):`${a-b>=0?"+":""}${Math.round(a-b)} pp`,moneyDelta=(a,b)=>b===0?(a===0?"0%":"—"):`${a>=b?"+":""}${Math.round((a-b)/Math.abs(b)*100)}%`;
    const rows=[ ["Task completion",cur.task,prev.task,delta(cur.task,prev.task)], ["Habit consistency",cur.habit,prev.habit,delta(cur.habit,prev.habit)], ["Workout adherence",cur.workout,prev.workout,delta(cur.workout,prev.workout)], ["Savings rate",cur.savings,prev.savings,delta(cur.savings,prev.savings)] ];
    const compare=rows.map(([name,a,b,change])=>`<div class="lp-compare-row"><span>${name}</span><div class="lp-compare-bars"><i style="width:${Math.max(0,Math.min(100,a))}%"></i><i style="width:${Math.max(0,Math.min(100,b))}%"></i></div><b>${fmtPct(a)} / ${fmtPct(b)}</b><small>${change}</small></div>`).join("");
    const tx=lpAllTransactions().filter(t=>keys.has(String(t.date||"").slice(0,10))),income=tx.filter(t=>t.type==="income").reduce((n,t)=>n+lpNum(t.amount),0),expense=tx.filter(t=>t.type==="expense").reduce((n,t)=>n+lpNum(t.amount),0),net=income-expense;
    const goals=lpData.goals.map(g=>{const pct=g.target?Math.max(0,Math.min(100,lpNum(g.current)/lpNum(g.target)*100)):0;return `<div class="lp-goal-progress"><div><strong>${lpEsc(g.title)}</strong><span>${Math.round(pct)}%</span></div>${lpProgress(pct,100)}<small>${lpNum(g.current)} / ${lpNum(g.target)} ${lpEsc(g.unit||"")}</small></div>`;}).join("");
    const journal=lpData.journal.filter(j=>keys.has(String(j.date||"").slice(0,10))).length,learning=lpData.learning.filter(x=>x.status==="done"&&keys.has(String(x.completedAt||x.updatedAt||x.createdAt||"").slice(0,10))).length;
    return `${lpPageHead("YOUR PROGRESS","Insights","Measured results from your planner records, compared with the immediately preceding equal period.",'<button class="btn btn-g" onclick="exportData()">↓ Export</button>')}
      <div class="lp-insight-periods">${["weekly","monthly","quarterly","annual"].map(p=>`<button class="${lpInsightPeriod===p?"active":""}" onclick="lpSetInsightPeriod('${p}')">${p[0].toUpperCase()+p.slice(1)}</button>`).join("")}</div><div class="lp-insight-history-nav"><button class="lp-mini" onclick="lpMoveInsightPeriod(-1)" ${lpInsightOffset>=36?"disabled":""}>‹ Older period</button><strong>${lpInsightOffset?`${lpInsightOffset} period${lpInsightOffset===1?"":"s"} ago`:"Current period"}</strong><button class="lp-mini" onclick="lpMoveInsightPeriod(1)" ${lpInsightOffset===0?"disabled":""}>Newer period ›</button></div><p class="lp-muted lp-insight-range">Showing ${span} days · ${lpDate(lpISO(start))} – ${lpDate(lpISO(end))} · compared with ${lpDate(lpISO(prevStart))} – ${lpDate(lpISO(prevEnd))}</p>
      <div class="lp-stats-grid">${lpStat("Net savings",lpMoney(net),`${moneyDelta(net,prev.net)} vs previous · ${income?Math.round(net/income*100):0}% savings rate`,"₹")}${lpStat("Income",lpMoney(income),`${moneyDelta(income,prev.inc)} vs previous`,"↗")}${lpStat("Expenses",lpMoney(expense),`${moneyDelta(expense,prev.exp)} vs previous`,"↘")}${lpStat("Workout adherence",fmtPct(cur.workout),`${cur.workoutDone}/${cur.workoutN} exercises`,"↗")}</div>
      <section class="card lp-card"><div class="lp-card-head">Current vs previous period</div><div class="lp-compare-legend"><span><i></i>Current</span><span><i></i>Previous</span></div>${compare}</section>
      <div class="lp-stats-grid">${lpStat("Task completion",fmtPct(cur.task),`${cur.taskN} tasks in period`,"✓")}${lpStat("Habit consistency",fmtPct(cur.habit),`${Math.round(cur.habit/100*cur.habitN)}/${cur.habitN} habit-days`,"↻")}${lpStat("Workout adherence",fmtPct(cur.workout),`${cur.workoutDone}/${cur.workoutN} exercise check-ins`,"🏋")}${lpStat("Net savings",lpMoney(net),"Current period", "₹")}</div>
      <section class="card lp-card"><div class="lp-card-head">Goals & personal development</div>${goals||lpEmpty("No goals defined yet.","Add a goal with a measurable target to see progress here.")}<div class="lp-divider"></div><div class="lp-manage-metrics"><div><strong>${journal}</strong><small>Journal entries in period</small></div><div><strong>${learning}</strong><small>Learning completions with dated records</small></div><div><strong>${lpData.learning.length}</strong><small>Learning items tracked</small></div></div></section>`;
  }

  // Seven-day habit matrix with date-specific check-ins. The existing habit
  // streak calculator remains the source of truth and is recalculated on tap.
  window.lpToggleHabitDate=(id,date)=>{S.selDate=new Date(date+"T12:00:00");toggleHabitDay(id);};
  function lpHabitMatrixView(){
    const base=lpHabitDashboard(),today=new Date();today.setHours(12,0,0,0);const monday=new Date(today);monday.setDate(monday.getDate()-((monday.getDay()+6)%7));
    const days=Array.from({length:7},(_,i)=>{const d=new Date(monday);d.setDate(d.getDate()+i);return {date:lpISO(d),label:d.toLocaleDateString(undefined,{weekday:"short"}),day:d};});
    const matrix=S.habits.length?`<div class="lp-habit-matrix-wrap"><table class="lp-habit-matrix"><thead><tr><th>Habit</th>${days.map(x=>`<th>${x.label}<small>${x.day.getDate()}</small></th>`).join("")}</tr></thead><tbody>${S.habits.map(h=>`<tr><th>${lpEsc(h.emoji||"↻")} ${lpEsc(h.name)}</th>${days.map(x=>{const allowed=habitAllowedOnDate(h,x.day)&&x.date<=lpToday(),done=(getDayPlan(x.day).habitsDone||[]).includes(h.id);return `<td><button class="lp-matrix-check ${done?"checked":""}" ${allowed?`onclick="lpToggleHabitDate('${h.id}','${x.date}')"`:"disabled"} aria-label="${lpEsc(h.name)} ${x.date}">${done?"✓":allowed?"·":"—"}</button></td>`;}).join("")}</tr>`).join("")}</tbody></table></div>`:lpEmpty("No habits to display.","Add a habit to start your weekly check-in matrix.");
    return base.replace('</section><section class="card lp-card"><div class="lp-card-head"><span>My habits',`</section><section class="card lp-card"><div class="lp-card-head">7-day habit matrix</div>${matrix}</section><section class="card lp-card"><div class="lp-card-head">My habits`);
  }
  window.lpFilterPlannerRows=(query,filter)=>{
    const q=String(query||"").toLowerCase(),f=String(filter||"all").toLowerCase();
    document.querySelectorAll(".lp-dashboard-filter-target").forEach(el=>{
      const txt=(el.textContent||"").toLowerCase(),done=el.classList.contains("is-done")||!!el.querySelector(".lp-check.checked");
      const statusOk=f==="all"||(f==="completed"&&done)||(f==="pending"&&!done)||(txt.includes(f));
      el.style.display=txt.includes(q)&&statusOk?"":"none";
    });
  };
  function lpWithCommonFilter(html,kind){
    const bar=`<div class="lp-dashboard-filter"><input type="search" placeholder="Search ${kind}…" aria-label="Search ${kind}" oninput="lpFilterPlannerRows(this.value,this.parentElement.querySelector('select').value)"><select aria-label="Filter ${kind}" onchange="lpFilterPlannerRows(this.parentElement.querySelector('input').value,this.value)">${(kind==="habits"?["all","completed","pending","Daily","Weekdays","Weekends"]:["all","completed","pending","Daily","Weekdays","Weekends","Weekly","Once"]).map(x=>`<option value="${x}">${x==="all"?"All categories":x[0].toUpperCase()+x.slice(1)}</option>`).join("")}</select></div>`;
    const start=html.indexOf('<div class="lp-stats-grid"');
    if(start<0)return html;
    const tokens=/<\/?div\b[^>]*>/g;tokens.lastIndex=start;let depth=0,match,end=-1;
    while((match=tokens.exec(html))){if(/^<\/div/i.test(match[0]))depth--;else depth++;if(depth===0){end=tokens.lastIndex;break;}}
    if(end<0)return html;
    return html.slice(0,end)+bar+html.slice(end).replace(/class="lp-schedule-row/g,'class="lp-dashboard-filter-target lp-schedule-row').replace(/class="lp-record(?=[ "])/g,'class="lp-dashboard-filter-target lp-record');
  }
  const lpOriginalHabitView=lpSectionViews.Habits, lpOriginalScheduleView=lpSectionViews.Schedule;
  lpSectionViews.Habits=()=>lpWithCommonFilter(lpHabitMatrixView(),"habits");
  lpSectionViews.Schedule=()=>lpWithCommonFilter(lpOriginalScheduleView(),"schedule");

  // Keep only the three primary destinations. Schedule and Habits are managed from Today.
  TABS.splice(0,TABS.length,
    {id:"today",group:"today",section:"Overview",label:"Today",icon:lpIcon.dashboard},
    {id:"growth",group:"growth",section:"Goals",label:"Growth",icon:lpIcon.goals},
    {id:"more",group:"more",section:"Insights",label:"More",icon:lpIcon.analytics}
  );
  window.switchTab = id => { const tab=TABS.find(t=>t.id===id); if(!tab)return; S.tab=tab.group;S._lpSubtab=tab.section;S.modal=null;render(); };
  lpSectionViews.Finance=lpFinanceView;
  lpSectionViews.Fitness=lpFitnessView;
  lpSectionViews.Insights=lpInsightsView;
  // Keep old secondary destinations reachable from their relevant core view.
  const lpOldSetSection=window.lpSetSection;
  window.lpSetSection=(group,section)=>{S.tab=group;S._lpSubtab=section;render();};
  const lpRenderContentBeforeUnified=renderContent;
  renderContent=function(){
    lpPersistUnified();lpRenderContentBeforeUnified();
    const page=document.querySelector(".lp-page");
    if(page && S._lpSubtab==="Overview"){
      const main=page.querySelector(".lp-today-main-column"),side=page.querySelector(".lp-today-side-column");
      const habitCard=main?.children?.[2];if(habitCard&&side)side.prepend(habitCard);
      const hero=page.querySelector(".lp-today-hero");
      if(hero&&!hero.querySelector(".lp-status-strip")){
        const selected=new Date(S.selDate||new Date());selected.setHours(12,0,0,0);const selectedKey=lpISO(selected),plan=getDayPlan(selected),tasks=plan.todos||[],due=S.habits.filter(h=>habitAllowedOnDate(h,selected)),habitDone=due.filter(h=>(plan.habitsDone||[]).includes(h.id)).length;
        const day=selected.toLocaleDateString("en-US",{weekday:"long"}),sessions=lpFitnessSplit.filter(x=>x.day===day);let total=0,done=0;sessions.forEach(x=>{const n=x.checklist?.length||1;total+=n;for(let i=0;i<n;i++)if(lpIsFitnessDone(x.id,selectedKey,x.checklist?.length?i:-1))done++;});
        const strip=document.createElement("div");strip.className="lp-status-strip";strip.innerHTML=`<span>Tasks <b>${tasks.filter(x=>x.isDone).length}/${tasks.length}</b></span><span>Habits <b>${habitDone}/${due.length}</b></span><span>Workout <b>${total?Math.round(done/total*100):0}%</b></span>`;hero.appendChild(strip);
      }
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


