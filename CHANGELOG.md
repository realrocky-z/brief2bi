# Changes / 变更

## 2.4.1 — Guided workflow / 操作演示

Hide navigation before workspace entry; add a scored walkthrough and MCP negotiation checks. 首页默认隐藏工作流，增加配乐演示与协议协商检查。

## 2.4.0 — Classification & publication / 分类与出版

Local random forest evaluation and Quarto/Typst export; semantic HTML replaces raster pages. Online print-to-PDF remains available. Simplified home navigation.

本地分类评估接入报告，HTML 预览替换图片页，支持网页打印和本地 Quarto 出版。移除首页两个 SQL 练习入口。

## 2.3.0 — Report preview / 分析报告预览

Generate local A4 pages for preview and direct PDF download. Include selected topics, use contribution charts for two-date comparisons, and clarify the no-key trial. Increase the localhost connection backlog for concurrent page loads.

第五步支持本地生成报告、加入专题、预览和下载图片版 PDF。两期差额随专题绘图。首页增加试用说明，本地服务扩大并发连接等待队列。

## 2.2.2 — Engine readiness / 引擎就绪

Separate first-load WebAssembly initialization from the 15-second import budget. The interactive query limit stays at 5 seconds. Run the slow-network regression with BRIEF2BI_SLOW_WASM=1.

首次加载 SQLite 引擎时显示等待状态，收到就绪信号后再开始计算导入时限。交互查询仍限时 5 秒。可设置 BRIEF2BI_SLOW_WASM=1 复现慢网测试。

## 2.2.1 — First interaction / 首屏交互

Load ECharts independently of workspace setup. Enable entry buttons only once their handlers are ready. When opening a chart during startup, wait for the library and recheck the query before drawing.

图表库加载不再阻塞工作区初始化。首页控件在事件绑定后启用。看板等待图表库期间若切换查询或离开当前步骤，不再打开旧结果。

## 2.2.0 — Brief2BI

Agent-Assisted Business Analytics Workbench

- Standalone distribution, shared ZIP manifest, bilingual documentation, aligned practice and MCP tool lists. 独立发布，统一页面、下载包、工具说明和版本号。
- SQL module review, direct workbench navigation, always-available questions, workspace naming and history reload. 按模块核对，支持直接进第 4 步、随时咨询、重名后缀与历史重导。
- Agent-assisted BI proposal, interactive chart filters, topic analysis, evidence-linked reports and UCI Bike Sharing example. 新增模型设计视图、看板联动、专题、证据引用与公开数据演示。

## Earlier releases / 原项目脉络

- 2.1.x: Fifth step, embedded Apache ECharts and analysis templates / 第五步内置看板与分析模板。
- 2.0.x: Projects, business definitions, SQL review, ratings, MCP / 工作区、业务口径、查询复核、反馈和 MCP。
- Practice: Synthetic delivery data and 24 exercises / 合成外卖数据与 SQL 练习。

This repository starts from a selected release snapshot. Earlier work was maintained separately. 旧版项目仍可读取。迁移前请导出完整项目。
