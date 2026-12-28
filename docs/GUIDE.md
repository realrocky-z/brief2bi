# Field guide / 操作手册

[English home](../README.md) · [中文主页](../README.zh-CN.md) · [MCP](AGENTS.md)

## Online or local / 在线还是本地

[Try the live workbench](https://realrocky-z.github.io/brief2bi/) with the bundled data. The hosted app is static. The example, SQL engine and charts run in the browser. Use the ZIP for offline use and stdio MCP. The optional Python API bridge is local only. Export a full project to transfer data between the hosted and local versions.

[在线试用](https://realrocky-z.github.io/brief2bi/)时可直接使用示例、查询和看板。GitHub Pages 不运行 Python。离线使用或接入 MCP 时请下载部署包。从线上切换到本机时，请先导出完整项目。不要上传未获授权的业务数据。

## First run / 首次使用

Extract the ZIP, then run `python serve.py` in its root. Windows users can use `py -3.11 serve.py` if Python 3.11 is installed. Open the printed HTTP URL, not a file URL. Stop with Ctrl+C. The app works without CDN assets.

完整解压，在根目录运行 `python serve.py`。不要双击 HTML。地址被占用时，在 PowerShell 先执行 `$env:SQLF_PORT='18788'`，再启动。浏览器、主机名和端口共同决定能否看到之前的工作区。Ctrl+C 停止服务。

| Screen / 页面 | What to do | 操作与判断 |
|---|---|---|
| ① 导入数据 | New workspace → Import → Order management (订单管理) or CSV / SQLite. CSV columns start as TEXT. | 新建工作区，选订单管理。导入多个 CSV 可按住 Ctrl。保留前导零，算数量前检查并转换类型。 |
| ② 明确业务口径 | Review the question, decision, scope, metric and grain. Define what qualifies as received. | 每笔采购订单可多次到货。确认是否包含待检、退货和未到货订单。 |
| ③ 生成并检查 | Simulate or generate SQL. Inspect the first suggestion and confirm, or skip to ④ for manual SQL. | 模拟不调用模型。核对收货是否先汇总再左关联。检查空值和日期边界。 |
| ④ SQL 工作台 | Run (运行查询). Check one order by hand. Review clauses together, not per line. | PO-100 订购 100、到货 40+20，欠交 40。PO-300 零到货，欠交 50。欠交总计 90。 |
| ⑤ 分析与交付 | Set part / outstanding_qty / sum. Try 本地规则生成 (local rules) or 用 AI 设计视图 (AI plan), preview and apply. | 先看维度、指标、聚合和图型，再应用。点击电池下钻，查看联动 SQL，返回工作台需手动重跑。 |

## Investigate a drop / 拆解异动

Follow the bike demo in the README. Choose day / rentals / sum and rider for the second chart. Undo the one-day filter before comparing dates. Use 专题分析 → 分组差额贡献, then 基期 = 2012-10-28, 当期 = 2012-10-29, 拆分字段 = rider, 计算专题.

上钻恢复整月后再算两期贡献。缺组、空值或截断时，先回 SQL 核对数据。按下面的独立查询复核，避免重复累加 cnt 与两个分项。

```sql
SELECT dteday, CAST(casual AS INTEGER) AS casual,
       CAST(registered AS INTEGER) AS registered, CAST(cnt AS INTEGER) AS total
FROM bike_day WHERE dteday IN ('2012-10-28','2012-10-29')
ORDER BY dteday;
```

| Day / 日期 | Casual / 临时 | Registered / 注册 | Total / 总计 |
|---|---:|---:|---:|
| 2012-10-28 | 998 | 3461 | 4459 |
| 2012-10-29 | 2 | 20 | 22 |

Registered share of the drop / 注册用户降幅贡献 = (20 − 3461) / (22 − 4459) = 77.55%. Check weekday, weather, operations and data completeness separately. 工作日、天气和运营事件需要另外验证。

## Delivery and recovery / 交付与恢复

Use 基于此视图展开报告 to carry an applied view into reporting. Check all vs filtered rows and the original question. Preview locally or explicitly request a model draft, then review the evidence and export. After calculating a topic, choose 加入报告. A new result of the same type replaces the old one. Recheck your selections after changing scope or rerunning SQL. Print to PDF or use local Quarto or use the analysis ZIP for Markdown and full topic tables.

报告按当前范围生成。专题计算后点「加入报告」，同类专题会替换。重跑 SQL 或改变筛选后重新核对选择。浏览器打印与本地 Quarto 共用报告数据，专题表最多显示 12 行、6 列；完整专题表与可复制的 Markdown 在分析工作包中。保存完整项目 JSON 才能迁移数据库。工作区记录、结果 CSV、报告包都不能替代完整项目。历史导入复制来源工作区当前数据库，可能包含追加表。缓存丢失要重选原文件。

Duplicate names get .1, .2, etc. History points to the current source workspace, not an immutable snapshot. Re-select the source if storage has been cleared. Export a full project before switching browser or port. Never commit it.

## Troubleshooting / 排障

- Missing charts: run the current SQL again. Check for empty rows, duplicate aliases or a missing vendor directory. 无图时核对查询是否已变更、列名是否唯一，确认完整解压。
- Model connection: choose a trusted endpoint, protocol and exact model ID under Agent API 设置. A model-list response does not test generation. Browser CORS support is required. 模型列表成功后还要用示例实际生成。跨域受限时使用本地规则或 MCP，不要关闭浏览器保护。
- Rate metrics: calculate ratios from totals in SQL. Never sum percentages. 比率按总分子除以总分母计算。简单平均不等于总体比例。
