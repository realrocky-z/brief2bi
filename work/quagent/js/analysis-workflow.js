/* Data-analysis workflow contracts shared by the browser and acceptance tests. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.SqlfAnalysisWorkflow = factory();
}(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  const chartTypes = new Set(["rank","pie","bar", "line", "area", "scatter", "table", "kpi"]);
  const aggregations = new Set(["sum", "average", "count", "count_distinct", "min", "max", "none"]);

  function object(value, label) {
    if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error(label + " 必须是对象。");
    return value;
  }
  function shortText(value, label, max = 500) {
    if (typeof value !== "string" || !value.trim() || value.length > max) throw new Error(label + " 缺失或过长。");
    return value.trim();
  }
  function validateBiSpec(input, columns) {
    const spec = object(input, "BI 规格");
    const dataset = object(spec.dataset, "数据集说明");
    const fields = new Set(columns.map(String));
    const measures = Array.isArray(spec.measures) ? spec.measures : [];
    const charts = Array.isArray(spec.charts) ? spec.charts : [];
    const filters = Array.isArray(spec.filters) ? spec.filters : [];
    const openQuestions = Array.isArray(spec.open_questions) ? spec.open_questions : [];
    shortText(dataset.name, "数据集名称", 120);
    shortText(dataset.grain, "数据粒度", 300);
    shortText(dataset.description, "数据集说明", 500);
    if (measures.length > 12 || charts.length < 1 || charts.length > 6 || filters.length > 12 || openQuestions.length > 12) {
      throw new Error("BI 规格数量超出允许范围，或没有可检查的图表。");
    }
    measures.forEach((item, index) => {
      object(item, "指标 " + (index + 1));
      shortText(item.name, "指标名称");
      shortText(item.field, "指标字段", 160);
      shortText(item.aggregation, "指标聚合方式", 40);
      shortText(item.definition, "指标口径");
      if (!fields.has(item.field)) throw new Error("BI 指标引用了查询结果中不存在的字段：" + item.field);
      if (!aggregations.has(item.aggregation)) throw new Error("不支持的指标聚合方式：" + item.aggregation);
    });
    charts.forEach((item, index) => {
      object(item, "图表 " + (index + 1));
      shortText(item.title, "图表标题");
      shortText(item.chart_type, "图表类型", 30);
      shortText(item.purpose, "图表用途");
      if (!chartTypes.has(item.chart_type)) throw new Error("不支持的图表类型：" + item.chart_type);
      if (!Array.isArray(item.fields) || item.fields.length < 1 || item.fields.length > 4) throw new Error("每张图表需要列出 1 到 4 个字段。");
      item.fields.forEach((field) => {
        if (!fields.has(field)) throw new Error("图表引用了查询结果中不存在的字段：" + field);
      });
    });
    filters.forEach((item, index) => {
      object(item, "筛选器 " + (index + 1));
      shortText(item.field, "筛选字段", 160);
      shortText(item.reason, "筛选理由");
      if (!fields.has(item.field)) throw new Error("筛选器引用了查询结果中不存在的字段：" + item.field);
    });
    openQuestions.forEach((question, index) => shortText(question, "待确认问题 " + (index + 1)));
    return { dataset, measures, charts, filters, open_questions: openQuestions };
  }

  function sameObservedValue(actual, cited) {
    if (actual === null || actual === undefined) return cited === null;
    if (typeof actual === "number" && typeof cited === "number") return actual === cited;
    return actual === cited;
  }
  function validateReport(input, columns, rows) {
    const report = object(input, "报告草稿");
    const fields = new Set(columns.map(String));
    const findings = Array.isArray(report.findings) ? report.findings : [];
    const recommendations = Array.isArray(report.recommendations) ? report.recommendations : [];
    const limitations = Array.isArray(report.limitations) ? report.limitations : [];
    const nextSteps = Array.isArray(report.next_steps) ? report.next_steps : [];
    shortText(report.title, "报告标题", 180);
    shortText(report.executive_summary, "执行摘要", 1800);
    if (!findings.length || findings.length > 8 || recommendations.length > 8 || limitations.length > 12 || nextSteps.length > 12) {
      throw new Error("报告草稿条目超出允许范围。");
    }
    const ids = new Set();
    findings.forEach((item, index) => {
      object(item, "发现 " + (index + 1));
      item.id = shortText(item.id, "发现编号", 30);
      item.claim = shortText(item.claim, "发现内容", 800);
      item.caveat = shortText(item.caveat || "需结合口径复核", "发现限制", 500);
      if (ids.has(item.id)) throw new Error("发现编号重复：" + item.id);
      ids.add(item.id);
      if (!Array.isArray(item.evidence) || item.evidence.length < 1 || item.evidence.length > 8) throw new Error("每条发现必须引用 1 到 8 个结果单元格。");
      item.evidence.forEach((ref) => {
        object(ref, "证据引用");
        const row = ref.row;
        if (!Number.isInteger(row) || row < 1 || row > rows.length) throw new Error("报告证据引用了不存在的结果行。");
        if (!fields.has(ref.field) || !Object.hasOwn(ref,"value")) throw new Error("报告证据缺少值或字段无效：" + ref.field);
        const fieldIndex = columns.indexOf(ref.field);
        if (!sameObservedValue(rows[row - 1][fieldIndex], ref.value)) throw new Error("报告证据值与查询结果不一致：第 " + row + " 行「" + ref.field + "」。");
      });
    });
    recommendations.forEach((item, index) => {
      object(item, "建议 " + (index + 1));
      shortText(item.text, "建议内容", 800);
      shortText(item.verify, "建议核验方式", 500);
      if (!Array.isArray(item.based_on) || item.based_on.length < 1 || item.based_on.some((id) => !ids.has(id))) {
        throw new Error("每条建议必须关联至少一条已核验编号的发现。");
      }
    });
    limitations.forEach((value, index) => shortText(value, "报告限制 " + (index + 1)));
    nextSteps.forEach((value, index) => shortText(value, "下一步 " + (index + 1)));
    return { title: report.title.trim(), executive_summary: report.executive_summary.trim(), findings, recommendations, limitations, next_steps: nextSteps };
  }

  function isCurrentRequest(start, current) {
    return start.revision === current.revision && start.workspace === current.workspace && start.result === current.result &&
      start.context === current.context && start.model === current.model && start.scope === current.scope && current.confirmed;
  }

  function createSnapshot({workspaceId, runId, sql, context, columns, rows, filters = [], scope, truncated = false}) {
    if (!workspaceId || !runId || !sql || !Array.isArray(columns) || !Array.isArray(rows) || !["all", "filtered"].includes(scope)) throw new Error("分析快照信息不完整。");
    if (columns.some(c => typeof c !== "string" || !c.trim()) || new Set(["evidence_row", "source_row", ...columns].map(c => c.toLowerCase())).size !== columns.length + 2) throw new Error("请为重名、空列及 evidence_row / source_row 字段设置唯一别名。");
    if (filters.some(([i]) => !Number.isInteger(i) || i < 0 || i >= columns.length)) throw new Error("筛选字段无效。");
    const selected = rows.map((row, index) => ({row: [...row], source: index + 1}))
      .filter(item => scope === "all" || filters.every(([i, value]) => item.row[i] === value));
    if (!selected.length) throw new Error("所选范围没有数据，无法生成报告。");
    return {version: 1, workspace_id: workspaceId, run_id: runId, executed_sql: sql, context_version: context,
      columns: [...columns], filters: scope === "filtered" ? filters.map(f => [...f]) : [], scope,
      returned_rows: rows.length, truncated: !!truncated, source_rows: selected.map(item => item.source), rows: selected.map(item => item.row)};
  }

  function csvCell(value) {
    let text = value === null || value === undefined ? "" : String(value);
    if (typeof value === "string" && /^\s*[=+@-]/.test(text)) text = "'" + text;
    return '"' + text.replace(/"/g, '""') + '"';
  }
  function resultCsv(columns, rows, sourceRows) {
    const outputColumns = sourceRows ? ["evidence_row", "source_row", ...columns] : ["evidence_row", ...columns];
    return [outputColumns, ...rows.map((row, index) => sourceRows ? [index + 1, sourceRows[index], ...row] : [index + 1, ...row])]
      .map((row) => row.map(csvCell).join(",")).join("\r\n");
  }
  function reportMarkdown(workflow) {
    const report = workflow.report;
    const manifest = workflow.manifest;
    const lines = [
      "# " + report.title,
      "",
      "> 草稿 · 需人工复核。生成方式：" + manifest.mode,
      "",
      "## 分析目标与口径",
      "",
      "- 原始问题：" + manifest.original_question,
      "- 决策用途：" + (manifest.business.decision || "未填写"),
      "- 指标口径：" + (manifest.business.metric_definition || "未填写"),
      "- 查询：`analysis/query.sql`",
      "- 数据完整性：" + (manifest.data.truncated ? "查询结果已截断，只导出当前返回行" : "本次查询返回结果未标记截断"),
      "- 数据范围：" + (manifest.data.scope === "filtered" ? "当前筛选" : "原查询") + "；选中/导出行数：" + (manifest.data.selected_rows ?? manifest.data.returned_rows),
      "- 模型输入行数：" + manifest.data.agent_sample_rows + "；原查询返回行数：" + manifest.data.returned_rows,
      "",
      "## 执行摘要",
      "",
      report.executive_summary,
      "",
      "## 关键发现",
      "",
    ];
    if (manifest.prior_analysis) {
      const a = manifest.prior_analysis;
      lines.splice(lines.indexOf("## 关键发现"), 0, "## 看板初步分析（待复核）", "", "- 分析需求：" + a.question, "- 维度：" + a.dimension + "；指标：" + a.metric + "；计算方式：" + a.aggregation + "；图表：" + a.chart, "", a.interpretation, "");
    }
    if (!report.findings.length) lines.push("当前结果没有可引用的数据行，报告不提出具体发现。", "");
    report.findings.forEach((item) => {
      lines.push("### " + item.id + " · " + item.claim, "", "证据：" + item.evidence.map((ref) => "`data/query-result.csv` 证据行 " + ref.row + (ref.source_row ? "（原结果行 " + ref.source_row + "）" : "") + "「" + ref.field + "」=" + JSON.stringify(ref.value)).join("；"), "", "复核提示：" + item.caveat, "");
    });
    if(report.classification) lines.push("## 分类评估 · "+report.classification.target,report.classification.summary,"混淆矩阵与输入特征见 report-draft.json。");
    for (const t of report.topics || []) {
      const clean=v=>String(v??"—").replace(/[|\r\n]/g," ").replace(/</g,"&lt;");
      lines.push("## 专题分析："+t.title,"",t.conclusion,"",t.settings,"",
        "| "+t.headers.map(clean).join(" | ")+" |","|"+t.headers.map(()=>"---").join("|")+"|");
      for(const row of t.records)lines.push("| "+row.map(clean).join(" | ")+" |");
      lines.push("");
    }
    lines.push("## BI 设计建议", "", "详见 `bi/dashboard-spec.json`。此包提供可导入数据与图表规格，目前未连接或自动创建任何外部 BI 仪表板。", "", "## 建议", "");
    report.recommendations.forEach((item) => lines.push("- " + item.text + "（依据 " + item.based_on.join(", ") + "；核验：" + item.verify + "）"));
    lines.push("", "## 限制", "", ...report.limitations.map((value) => "- " + value), "", "## 后续核验", "", ...report.next_steps.map((value) => "- " + value), "");
    return lines.join("\n");
  }
  function buildFiles(workflow) {
    const snapshot = workflow.snapshot;
    const manifest = snapshot ? {...workflow.manifest, data: {...workflow.manifest.data, scope:snapshot.scope, filters:snapshot.filters,
      selected_rows:snapshot.rows.length, exported_rows:snapshot.rows.length, returned_rows:snapshot.returned_rows,
      source_rows:snapshot.source_rows, truncated:snapshot.truncated, workspace_id:snapshot.workspace_id, run_id:snapshot.run_id,
      context_version:snapshot.context_version}} : workflow.manifest;
    return {
      "README.md": [
        "# Brief2BI Agent 分析工作包",
        "",
        "这是可复核的本地试用草稿包，不包含完整 SQLite 数据库。结果 CSV 可能只含查询返回的前 1000 行。",
        "在 Power BI、Metabase 或其他 BI 工具中导入 `data/query-result.csv`，并参考 `bi/dashboard-spec.json` 配置图表。导入前请确认行数、指标口径和访问权限。",
        "`report/report-draft.md` 是待复核草稿。引用位置对应 CSV 的 `evidence_row`，`source_row` 对应原查询返回行号。",
        "analysis/query.sql 是实际执行的原查询，当前筛选及行号映射记录在 manifest 中，不代表筛选 SQL 已执行。",
        "完整状态、模型样本范围和质量提示见 `manifest.json`。工作流步骤见 `workflow-trace.json`。",
        "",
      ].join("\n"),
      "manifest.json": JSON.stringify(manifest, null, 2),
      "analysis/query.sql": workflow.sql,
      "data/query-result.csv": resultCsv(snapshot ? snapshot.columns : workflow.result.columns, snapshot ? snapshot.rows : workflow.result.rows, snapshot?.source_rows),
      "bi/dashboard-spec.json": JSON.stringify(workflow.bi, null, 2),
      "report/report-draft.json": JSON.stringify(workflow.report, null, 2),
      "report/report-draft.md": reportMarkdown({...workflow, manifest}),
      "workflow-trace.json": JSON.stringify(workflow.trace, null, 2),
    };
  }

  return { isCurrentRequest, createSnapshot, validateBiSpec, validateReport, resultCsv, reportMarkdown, buildFiles };
}));
