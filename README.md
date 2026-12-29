# Brief2BI

**Agent-Assisted Business Analytics Workbench**

[Live demo](https://realrocky-z.github.io/brief2bi/) · [Portable ZIP](https://realrocky-z.github.io/brief2bi/brief2bi.zip) · [Release notes](https://github.com/realrocky-z/brief2bi/releases)

[简体中文](README.zh-CN.md) · [Walkthrough](docs/GUIDE.md) · [Connect an agent](docs/AGENTS.md) · [Architecture](docs/ARCHITECTURE.md) · [Changes](CHANGELOG.md)

**v2.4.1 · A local-first business analytics workbench for analysts and their agents.**

Which riders accounted for a sudden fall in rentals? Inspect the SQL, click the dip to see its underlying rows, then split the change by rider type. The arithmetic stays local. You can ask a model to propose a view or explain results and check its claims against the same data.

![October 2012 rentals by day and rider type, from the bundled UCI Bike Sharing data](docs/board.png)

[Pulse V2 · 36s / Walkthrough V2 · 74s](https://realrocky-z.github.io/brief2bi/work/quagent/guide.html) · [Semantic checks and limitations](docs/RELIABILITY.md)

The web app uses a model API. MCP lets local clients share tools over an exported snapshot, not a live browser session.

## Try it without a key

Extract the v2.4.1 ZIP or open the repository root. With Python 3.11+ and a modern browser, run in the directory containing serve.py:

```sh
python serve.py
```

Open [the workbench](http://127.0.0.1:8773/work/quagent/) or the printed URL. No pip, Node, database server or cloud account required for the demo. The interface is primarily Chinese; the [bilingual guide](docs/GUIDE.md) matches buttons to English actions.

1. **新建工作区** → create → **导入数据** → **共享单车**. Read the prefilled business question.
2. Go straight to **④ SQL 工作台** and run the supplied query. Check the first row: 763 casual rentals on October 1.
3. Open **⑤ 分析与交付**. Click Oct 29 to see **22 rentals**. Undo with **上钻一级**. Under **专题分析**, choose **分组差额贡献** and compare Oct 28 to Oct 29 by rider. Registered riders account for **3,441 of 4,437 lost rentals**. This identifies a segment, not a cause.
4. Choose 加入报告 to include a topic. Print to PDF online or download a Quarto PDF locally.

## Optional local classification and publishing

Install scikit-learn in the server environment with `python -m pip install scikit-learn`. Install [Quarto CLI](https://quarto.org/docs/get-started/) and Microsoft YaHei or Noto Sans CJK SC. Verify `quarto --version`, then restart serve.py. Prefer an ASCII installation path on Windows.

Part 5 → 分析报告 → 分类建模: select a target (2–8 classes, ≥5 independent rows each) and numeric features. Exclude IDs and leakage. Iris mode expects sepal length/width then petal length/width. Train on the selected scope, review held-out metrics and the confusion matrix, then select Quarto 下载 PDF. Truncated results are blocked. Regenerating the report clears the evaluation. No key required. Pages cannot execute Python. With the browser test prerequisites installed, run `node scripts/check_pipeline.cjs 8773 iris.pdf`.

## Roadmap (not shipped)

Grouped and temporal splits, cross-validation, regression and calibration, human approval of agent-proposed methods, in-browser Typst and wide-table pagination.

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
