# Brief2BI

**Agent-Assisted Business Analytics Workbench**

[Live demo](https://realrocky-z.github.io/brief2bi/) · [Portable ZIP](https://github.com/realrocky-z/brief2bi/releases/download/v2.2.1/brief2bi-2.2.1.zip) · [Release notes](https://github.com/realrocky-z/brief2bi/releases/tag/v2.2.1)

[简体中文](README.zh-CN.md) · [Walkthrough](docs/GUIDE.md) · [Connect an agent](docs/AGENTS.md) · [Architecture](docs/ARCHITECTURE.md) · [Changes](CHANGELOG.md)

**v2.2.1 · A local-first business analytics workbench for analysts and their agents.** Previously SQL Forge.

Which riders accounted for a sudden fall in rentals? Inspect the SQL, click the dip to see its underlying rows, then split the change by rider type. The arithmetic stays local. You can ask a model to propose a view or explain results and check its claims against the same data.

![October 2012 rentals by day and rider type, from the bundled UCI Bike Sharing data](docs/board.png)

## Try it without a key

Extract the v2.2.1 ZIP or open the repository root. With Python 3.11+ and a modern browser, run in the directory containing serve.py:

```sh
python serve.py
```

Open [the workbench](http://127.0.0.1:8773/work/quagent/) or the printed URL. No pip, Node, database server or cloud account required for the demo. The interface is primarily Chinese; the [bilingual guide](docs/GUIDE.md) matches buttons to English actions.

1. **新建工作区** → create → **导入数据** → **共享单车**. Read the prefilled business question.
2. Go straight to **④ SQL 工作台** and run the supplied query. Check **62 rows**: two rider types × 31 days.
3. Open **⑤ 分析与交付**. Click Oct 29 to see **22 rentals**. Undo with **上钻一级**. Under **专题分析**, choose **分组差额贡献** and compare Oct 28 to Oct 29 by rider. Registered riders account for **3,441 of 4,437 lost rentals**. This identifies a segment, not a cause.

## System architecture

![Local workflow, model calls and MCP handoff](docs/architecture-en.png)

[Vector PDF](docs/architecture-en.pdf) · [Technical notes](docs/ARCHITECTURE.md)

## Choose how to work

| Mode | Input | Output |
|---|---|---|
| Offline | CSV / SQLite / included examples | SQL module review, ECharts filters, daily change, contribution, distribution, funnels, retention |
| Optional model | Confirmed brief, query context or selected data | SQL suggestions, proposed chart, initial reading or report |
| MCP over stdio | Explicitly exported project JSON | Five tools, two resources and three prompts for compatible clients |

Use **问 Agent** for a question without leaving the current step. The context checkbox is off by default. Other AI actions send different inputs, including up to 50 rows for reports. [Review the data boundaries](docs/ARCHITECTURE.md) before using real data.

The dashboard operates on at most 1,000 returned rows. Aggregate in SQL first. Exports are unencrypted. This is a local tool, not a hosted multi-user service or a native Power BI connector.

[Contribute & test](CONTRIBUTING.md) · [Dataset and third-party notices](THIRD_PARTY.md)
