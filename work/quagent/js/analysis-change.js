(function (root) {
  const DAY = 86400000;

  function parseDate(value) {
    if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith("0000-")) throw new Error("日期必须为有效的 YYYY-MM-DD。");
    const time = Date.parse(value + "T00:00:00Z");
    if (!Number.isFinite(time) || new Date(time).toISOString().slice(0, 10) !== value) throw new Error("日期必须为有效的 YYYY-MM-DD。");
    return time;
  }

  function iso(time) { return new Date(time).toISOString().slice(0, 10); }
  function priorYear(date) {
    const [year, month, day] = date.split("-").map(Number);
    if (year <= 0) return null;
    const candidate = String(year - 1).padStart(4, "0") + "-" + String(month).padStart(2, "0") + "-" + String(day).padStart(2, "0");
    try { parseDate(candidate); return candidate; } catch { return null; }
  }
  function compare(date, value, baseDate, values) {
    const base = baseDate === null ? null : (values.get(baseDate) ?? null);
    const difference = value === null || base === null ? null : value - base;
    return { date: baseDate, value: base, difference, percent: difference === null || base === 0 ? null : 100 * difference / Math.abs(base) };
  }

  function calendarComparisons(observations, startDate, endDate) {
    if (!Array.isArray(observations)) throw new Error("观测值必须为数组。");
    const start = parseDate(startDate), end = parseDate(endDate);
    if (start > end) throw new Error("起始日期不能晚于结束日期。");
    const values = new Map();
    for (const item of observations) {
      parseDate(item.date);
      if (values.has(item.date)) throw new Error("同一日期只能有一条已汇总观测值。");
      if (item.value !== null && (typeof item.value !== "number" || !Number.isFinite(item.value))) throw new Error("观测值必须为有限数值或 null。");
      values.set(item.date, item.value);
    }
    const result = [];
    for (let time = start; time <= end; time += DAY) {
      const date = iso(time), value = values.get(date) ?? null;
      result.push({ date, value, previousDay: compare(date, value, iso(time - DAY), values), previousYear: compare(date, value, priorYear(date), values) });
    }
    return result;
  }

  function contribution(groups, totalBefore, totalAfter) {
    if (!Array.isArray(groups) || typeof totalBefore !== "number" || !Number.isFinite(totalBefore) || typeof totalAfter !== "number" || !Number.isFinite(totalAfter)) throw new Error("分组与两个总体值必须有效。");
    const seen = new Set();
    const items = groups.map(({ key, before, after }) => {
      if (seen.has(key)) throw new Error("分组键不能重复。");
      seen.add(key);
      if (typeof before !== "number" || !Number.isFinite(before) || typeof after !== "number" || !Number.isFinite(after)) throw new Error("分组两期均需有限数值；缺失不自动视为零。");
      return { key, before, after, difference: after - before };
    });
    const beforeSum = items.reduce((sum, item) => sum + item.before, 0);
    const afterSum = items.reduce((sum, item) => sum + item.after, 0);
    const tolerance = 1e-9 * Math.max(1, Math.abs(totalBefore), Math.abs(totalAfter), Math.abs(beforeSum), Math.abs(afterSum));
    if (Math.abs(beforeSum - totalBefore) > tolerance || Math.abs(afterSum - totalAfter) > tolerance) throw new Error("分组两期合计与总体不一致，不能计算差额贡献。");
    const difference = totalAfter - totalBefore;
    const differenceSum = items.reduce((sum, item) => sum + item.difference, 0);
    if (Math.abs(differenceSum - difference) > tolerance) throw new Error("分组差额之和与总体差额不一致。");
    return { before: totalBefore, after: totalAfter, difference, groups: items.map(item => ({ ...item, percent: difference === 0 ? null : 100 * item.difference / difference })) };
  }

  const api = { calendarComparisons, contribution };
  if (typeof module !== "undefined") module.exports = api;
  else root.SqlfAnalysisChange = api;
})(globalThis);
