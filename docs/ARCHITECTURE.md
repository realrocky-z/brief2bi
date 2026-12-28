# Architecture / 技术架构

![Agent-assisted business analytics](architecture-en.png)

**Fig. 1.** A chart filter returns SQL to the editor for manual review. Exporting copies database bytes and workspace state into a file. The MCP process reads that file, not a live browser session.

图 1：下钻生成的查询返回编辑器，由用户决定是否重跑。完整项目把数据库与工作区状态写入同一个文件。MCP 读取文件，不订阅浏览器中的实时变化。

[中文图](architecture-zh.png) · [中文 PDF](architecture-cn.pdf) · [English PDF](architecture-en.pdf) · [TikZ source](architecture-zh.tex) · [English wrapper](architecture-en.tex)

Rebuild in docs with XeLaTeX (standalone, ctex, TikZ, Windows fonts). 中文版和英文版共享一个图形定义，分别编译两个 tex 文件。

## Design references / 设计参考

- [C4 notation](https://c4model.com/diagrams/notation): explicit boundaries and directional data labels. 按运行环境分区，用箭头表达传递内容。
- [MCP reference servers](https://github.com/modelcontextprotocol/servers): explicit transport, inputs and client setup. 安装、启动和客户端调用分开验证。
- [LangGraph](https://github.com/langchain-ai/langgraph): distinguish state and human review. 把提案与实际执行分开。Brief2BI uses its own browser state, not the LangGraph runtime.

## Execution / 执行

Paths below are relative to work/quagent/js unless noted. The browser runs SQL locally in a Web Worker. Python serves packaged files on loopback. The browser model settings and the optional Python API bridge are separate paths. MCP is a standalone stdio process using an explicit file.

浏览器主线程管理工作区和展示。Worker 使用 sql.js 执行查询。Python 本地服务提供静态文件和可选的模型桥接，页面常用模型设置走浏览器直连。外部 Agent 另起 MCP 进程，读取指定项目。

| Module / 模块 | Invariant / 核对点 |
|---|---|
| forge.js, forge-core.js, guard.js, forge-worker.js | Preserve CSV text and validate queries. SQL review groups outer clauses, ignoring quoted and nested tokens. 模块提示不做完整语义判断。 |
| board-core.js, board.js | Validate proposed fields, types and aggregation. Recompute from current rows. Filtered SQL requires manual execution. 校验后本机重算，更换范围时作废过期方案。 |
| topics.js, analysis-change.js, analysis-templates.js | Dates, contributions, buckets, funnels and retention. 缺日不补零，贡献按两期同组差额计算，观察窗口会影响留存分母。 |
| delivery.js, analysis-workflow.js | Match the applied view to the active scope. Check cited row, field and value. 行号从 1 开始，证据匹配不证明因果。 |
| /mcp_server.py, /serve.py | Deserialize SQLite into memory, use query_only and a progress callback. 工具按 5 秒预算中断长查询，最多返回 50 行、50 列，长文本可能截短。 |
| /package_release.py | Build from release-files.txt. Both local downloads and CLI builds use the same function. 发布清单不扫描用户工作目录。 |

## What can leave the browser / 数据外发

| Action | Potential input to the provider / 可能发给模型的内容 |
|---|---|
| Local SQL, filters, rules / 本地操作 | No model required / 不调用模型 |
| Ask / 问 Agent | Your message plus optional edited preview / 问题与勾选的上下文 |
| Brief and SQL / 起草与建议 | Goal, schema, business definitions, optional ratings / 任务、表结构、口径与可选评分 |
| AI view design / 设计视图 | Question, brief, column profiles, row count and truncation flag / 不另附明细，用户文本可能含敏感信息 |
| AI reading / 初读 | Up to 20 groups including dimension values / 最多 20 组汇总与配置 |
| Interpretation or report / 解读或报告 | SQL, context and up to 50 result rows, potentially filters / 查询、上下文、筛选和样本 |
| MCP, model tool bridge / 工具 | Context, rated tasks and requested query results may reach the host or model / 客户端可转发工具结果 |

Browser storage is origin-scoped (localStorage + IndexedDB). Exports contain plain data. Use trusted projects only. Keep the server on loopback and the project file outside the source directory. A dashboard reflects returned rows, not necessarily the full database. A saved rating is context, not model training.

工作区按站点保存在浏览器，完整项目文件没有加密。不要把本地服务暴露到公网，不要导入不可信项目。看板最多读取 1,000 行，超出时先在 SQL 汇总。样本和评分不能证明模型准确率。跨查询自动关联、原生 Power BI 发布与多人权限管理不在当前版本内。

## Classification & publishing / 分类与出版

The loopback server accepts selected rows at /api/classify. ColumnTransformer → StandardScaler → random forest (100 trees, depth ≤20); fit after stratified 80:20 split, seed 42. Iris adds products and ratios. Results are discarded on report invalidation. The model is not persisted. /api/publish renders a fixed brief.qmd with Quarto + Typst in a temporary directory. Only data JSON changes; no submitted code is executed.

训练以筛选快照为准。评估仅针对一次分层留出，不能代替跨时段验证。报告预览和出版共享结构化数据，版式不同。参考 [Urban Institute Fact Sheet](https://github.com/UrbanInstitute/urbntemplates/tree/main/inst/templates) 的标题、表格、来源层级与 [Monash 咨询报告](https://github.com/quarto-monash/report) 的 Quarto/Typst 出版路径。独立编写模板，未复制机构代码、商标或字体。
