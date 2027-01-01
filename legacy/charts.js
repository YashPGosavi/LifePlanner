/* Legacy expense visualization and insight helpers. Loaded after legacy view renderers. */
function expenseByCategory(plans) {
  const map = {};

  plans.forEach((p) => {
    (p.moneyEntries || []).forEach((e) => {
      if (e.type !== "expense") return;

      const cat = e.category || "Other";

      if (!map[cat]) map[cat] = 0;
      map[cat] += e.amount;
    });
  });

  if (Object.keys(map).length === 0) return {};

  return map;
}

function pieChart(data, size = 160) {
  const total = Object.values(data).reduce((a, b) => a + b, 0);
  const radius = 70;
  const cx = 80;
  const cy = 80;

  const colors = CATEGORY_COLORS;

  // CASE 1 — No expenses
  if (total === 0) {
    return `
    <svg width="${size}" height="${size}" viewBox="0 0 160 160">
      <circle cx="${cx}" cy="${cy}" r="${radius}" fill="none" stroke="${C.border}" stroke-width="16"/>
      <text x="80" y="85" text-anchor="middle"
        style="font-size:10px;font-family:var(--mono);fill:${C.muted};">
        No Data
      </text>
    </svg>
    `;
  }

  const entries = Object.entries(data);

  // CASE 2 — Only one category
  if (entries.length === 1) {
    const [cat, val] = entries[0];

    return `
  <svg width="${size}" height="${size}" viewBox="0 0 160 160">
    <circle cx="${cx}" cy="${cy}" r="${radius}" fill="${CATEGORY_COLORS[cat] || C.muted}"/>
    <circle cx="${cx}" cy="${cy}" r="${radius - 20}" fill="${C.surface}"/>
    <text x="80" y="85" text-anchor="middle"
      style="font-size:12px;font-weight:700;font-family:var(--mono);fill:${C.text};">
      ₹${Math.round(val)}
    </text>
  </svg>
  `;
  }

  // CASE 3 — Normal multi-category pie
  let start = 0;
  let paths = "";

  entries.forEach(([cat, val], i) => {
    const pct = val / total;
    const end = start + pct * 2 * Math.PI;

    const x1 = cx + radius * Math.cos(start);
    const y1 = cy + radius * Math.sin(start);

    const x2 = cx + radius * Math.cos(end);
    const y2 = cy + radius * Math.sin(end);

    const large = pct > 0.5 ? 1 : 0;

    paths += `
    <path d="
      M${cx} ${cy}
      L${x1} ${y1}
      A${radius} ${radius} 0 ${large} 1 ${x2} ${y2}
      Z
    " fill="${CATEGORY_COLORS[cat] || C.muted}"/>
    `;

    start = end;
  });

  return `
  <svg width="${size}" height="${size}" viewBox="0 0 160 160">
    ${paths}
    <circle cx="${cx}" cy="${cy}" r="${radius - 20}" fill="${C.surface}"/>
  </svg>
  `;
}

function categoryLegend(data) {
  if (Object.keys(data).length === 0) {
    return `<div style="font-size:12px;color:${C.muted};">No expenses recorded</div>`;
  }

  const total = Object.values(data).reduce((a, b) => a + b, 0);

  return Object.entries(data)
    .sort((a, b) => b[1] - a[1])
    .map(([cat, val]) => {
      const pct = ((val / total) * 100).toFixed(0);

      return `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;font-size:12px;">
        <div style="display:flex;align-items:center;gap:6px;">
          <span style="width:8px;height:8px;border-radius:50%;background:${CATEGORY_COLORS[cat] || C.muted};"></span>
          <span>${cat}</span>
        </div>
        <span style="font-family:var(--mono);color:${C.red};">
          ₹${Math.round(val)} • ${pct}%
        </span>
      </div>`;
    })
    .join("");
}

function expenseTrendChart(plans) {
  const byDay = {};

  plans.forEach((p) => {
    const d = new Date(p.date).getDate();

    const exp = (p.moneyEntries || [])
      .filter((e) => e.type === "expense")
      .reduce((a, e) => a + e.amount, 0);

    if (!byDay[d]) byDay[d] = 0;
    byDay[d] += exp;
  });

  const max = Math.max(...Object.values(byDay), 1);

  const bars = Object.entries(byDay)
    .sort((a, b) => a[0] - b[0])
    .map(([day, val]) => {
      const h = (val / max) * 60;

      return `
      <div style="flex:1;display:flex;flex-direction:column;align-items:center;">
        <div style="
          width:6px;
          height:${h}px;
          background:${C.red};
          border-radius:3px 3px 0 0;
        "></div>
        <span style="font-size:8px;font-family:var(--mono);color:${C.muted};">${day}</span>
      </div>`;
    })
    .join("");

  return `
  <div style="display:flex;gap:3px;align-items:flex-end;height:70px;">
    ${bars}
  </div>`;
}

function topExpenseCategory(data) {
  const entries = Object.entries(data);

  if (entries.length === 0) return null;

  entries.sort((a, b) => b[1] - a[1]);

  const [cat, val] = entries[0];

  return {
    category: cat,
    amount: val,
  };
}

function spendingInsight(data) {
  const total = Object.values(data).reduce((a, b) => a + b, 0);

  if (total === 0) {
    return {
      title: "No Expenses Logged",
      body: "Start tracking expenses to see insights.",
      type: "info",
    };
  }

  const top = topExpenseCategory(data);

  const pct = ((top.amount / total) * 100).toFixed(0);

  return {
    title: `Top Spending: ${top.category}`,
    body: `₹${Math.round(top.amount)} (${pct}% of expenses)`,
    type: "warning",
  };
}
