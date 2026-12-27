(function(root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.SqlfAnalysisTemplates = factory();
})(typeof globalThis !== "undefined" ? globalThis : this, function() {
  const DAY = 86400000;
  function required(value, name) {
    if (typeof value !== "string" || !value.trim()) throw new Error(name + "不能为空。");
    return value;
  }
  function time(value, name) {
    if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/.test(value)) throw new Error(name + "必须为 UTC 时间戳。");
    const parsed = Date.parse(value);
    if (!Number.isFinite(parsed) || new Date(parsed).toISOString().slice(0,19) !== value.slice(0,19)) throw new Error(name + "无效。");
    return parsed;
  }
  function duration(value, name) {
    if (!Number.isSafeInteger(value) || value <= 0) throw new Error(name + "必须为正整数。");
    return value;
  }
  function events(input, fields) {
    if (!Array.isArray(input)) throw new Error("事件必须为数组。");
    for (const key of ["user", "event", "time"]) required(fields?.[key], "字段映射 " + key);
    return input.map((row, index) => {
      if (!row || typeof row !== "object" || [fields.user, fields.event, fields.time].some(k => !Object.hasOwn(row, k))) throw new Error("事件第 " + (index + 1) + " 行缺少字段。");
      const user = row[fields.user], event = row[fields.event];
      if ((typeof user !== "string" && typeof user !== "number") || user === "" || (typeof user === "number" && !Number.isFinite(user))) throw new Error("用户标识无效。");
      required(event, "事件名称");
      return {user, event, at: time(row[fields.time], "事件时间"), index};
    });
  }
  function funnel({rows, fields, steps, windowMs, asOf}) {
    if (!Array.isArray(steps) || steps.length < 2 || steps.some(s => typeof s !== "string" || !s.trim()) || new Set(steps).size !== steps.length) throw new Error("漏斗需要至少两个不重复的有序事件。");
    duration(windowMs, "漏斗时间窗");
    const cutoff = time(asOf, "观察截止时间");
    const byUser = new Map();
    for (const e of events(rows, fields)) {
      if (e.at > cutoff) continue;
      if (!byUser.has(e.user)) byUser.set(e.user, []);
      byUser.get(e.user).push(e);
    }
    const counts = steps.map(() => 0);
    for (const list of byUser.values()) {
      list.sort((a,b) => a.at - b.at || a.index - b.index);
      let best = 0;
      for (let start = 0; start < list.length; start++) {
        if (list[start].event !== steps[0] || list[start].at + windowMs > cutoff) continue;
        let reached = 1;
        for (let i = start + 1; i < list.length && list[i].at <= list[start].at + windowMs && reached < steps.length; i++) {
          if (list[i].event === steps[reached]) reached++;
        }
        best = Math.max(best, reached);
      }
      for (let i = 0; i < best; i++) counts[i]++;
    }
    return {steps: steps.map((event, i) => ({event, users: counts[i], conversion: i && counts[0] ? counts[i] / counts[0] : i ? null : counts[0] ? 1 : null})), windowMs, asOf, definition: "每用户最多计一次；仅纳入观察期内已成熟的首步，后续事件按时间顺序且落在首步时间窗内。"};
  }
  function retention({rows, fields, cohortEvent, activeEvent, periodDays, periods, asOf}) {
    required(cohortEvent, "cohort 事件"); required(activeEvent, "活跃事件");
    duration(periodDays, "周期天数"); duration(periods, "周期数");
    const cutoff = time(asOf, "观察截止时间"), interval = periodDays * DAY;
    if (!Number.isSafeInteger(interval) || !Number.isSafeInteger(interval * periods)) throw new Error("周期范围过大。");
    const all = events(rows, fields).filter(e => e.at <= cutoff);
    const first = new Map();
    for (const e of all) if (e.event === cohortEvent && (!first.has(e.user) || e.at < first.get(e.user))) first.set(e.user, e.at);
    const groups = new Map();
    for (const [user, at] of first) {
      const day = Math.floor(at / DAY) * DAY;
      if (!groups.has(day)) groups.set(day, []);
      groups.get(day).push({user, at});
    }
    const activity = new Map();
    for (const e of all) if (e.event === activeEvent && first.has(e.user) && e.at >= first.get(e.user)) {
      if (!activity.has(e.user)) activity.set(e.user, []);
      activity.get(e.user).push(e.at);
    }
    return {cohorts: [...groups].sort((a,b)=>a[0]-b[0]).map(([day, users]) => ({
      cohort: new Date(day).toISOString().slice(0,10), size: users.length,
      periods: Array.from({length: periods}, (_, i) => {
        const mature = users.every(u => u.at + (i + 1) * interval <= cutoff);
        if (!mature) return {period:i, mature:false, active:null, rate:null};
        const active = users.filter(u => (activity.get(u.user) || []).some(t => t >= u.at + i * interval && t < u.at + (i + 1) * interval)).length;
        return {period:i, mature:true, active, rate: active / users.length};
      })
    })), periodDays, asOf, definition:"首次 cohort 事件确定用户及 UTC 日期；周期按每个用户首次事件时间起算，整组成熟后才显示留存。"};
  }
  function distribution({rows, field, edges}) {
    if (!Array.isArray(rows)) throw new Error("数据必须为数组。");
    required(field, "数值字段");
    if (!Array.isArray(edges) || edges.length < 2 || edges.some(n => typeof n !== "number" || !Number.isFinite(n)) || edges.some((n,i)=>i && n <= edges[i-1])) throw new Error("分箱边界必须是严格递增的有限数字。");
    const bins = edges.slice(0,-1).map((lower,i)=>({lower,upper:edges[i+1],count:0}));
    let missing = 0, outside = 0;
    for (const row of rows) {
      if (!row || typeof row !== "object" || !Object.hasOwn(row, field)) throw new Error("数据缺少字段 " + field + "。");
      const v = row[field];
      if (v === null || v === undefined || v === "") { missing++; continue; }
      if (typeof v !== "number" || !Number.isFinite(v)) throw new Error("分布字段必须为数值或空值。");
      const i = bins.findIndex((b,j)=>v >= b.lower && (v < b.upper || (j === bins.length-1 && v === b.upper)));
      if (i < 0) outside++; else bins[i].count++;
    }
    return {field, rows:rows.length, observed:rows.length-missing, missing, outside, bins, definition:"左闭右开，最后一箱包含右边界；样本包含所给结果行，不代表总体。"};
  }
  return {funnel, retention, distribution};
});
