# Brief2BI · 智能商业分析工作台

**Agent-Assisted Business Analytics Workbench**

[在线试用](https://realrocky-z.github.io/brief2bi/) · [下载部署包](https://github.com/realrocky-z/brief2bi/releases/download/v2.2.0/brief2bi-2.2.0.zip) · [版本与校验](https://github.com/realrocky-z/brief2bi/releases/tag/v2.2.0)

[English](README.md) · [使用说明](docs/GUIDE.md) · [接入 Agent](docs/AGENTS.md) · [技术架构](docs/ARCHITECTURE.md) · [版本记录](CHANGELOG.md)

**v2.2.0，原 SQL Forge。** 从业务问题出发，在本地检查查询口径、交互下钻，再把可复核的发现写进报告。模型可以提方案，计算和图表使用实际查询结果。

![2012 年 10 月共享单车日租赁量与用户构成](docs/board.png)

## 不用 API，先跑一个案例

完整解压 v2.2.0 部署包。在含 serve.py 的目录打开终端，使用 Python 3.11 或更高版本运行：

```sh
python serve.py
```

打开[工作台](http://127.0.0.1:8773/work/quagent/)或终端显示的地址。演示无需安装第三方 Python 包、Node 或数据库服务。界面以中文为主。

1. 新建工作区 → 创建 → 导入数据 → 共享单车。先看业务问题：10 月 29 日哪类用户贡献了更多降幅？
2. 直接点 **④ SQL 工作台**，运行预填查询。31 天 × 2 类用户，应得 **62 行**。
3. 打开 **⑤ 分析与交付**，点击 10 月 29 日，核对 **22 次租赁**。上钻一级，选「专题分析 → 分组差额贡献」，按 rider 比较 28 日和 29 日。总量减少 4,437 次，其中注册用户减少 3,441 次。这能定位降幅，原因还要另查。

## 技术架构

![本地工作流、模型请求与 MCP 交接](docs/architecture-zh.png)

[矢量 PDF](docs/architecture-zh.pdf) · [技术说明](docs/ARCHITECTURE.md)

## 三种用法

| 方式 | 输入 | 可见结果 |
|---|---|---|
| 本地分析 | CSV、SQLite 或内置示例 | SQL 模块对照、ECharts 联动、日历比较、差额贡献、分布、漏斗和留存 |
| 可选模型 | 业务口径、查询上下文或选定数据 | SQL 建议、看板设计、初读或报告 |
| MCP 标准输入输出 | 导出的完整项目 JSON | 兼容客户端可调用 5 个工具、2 个资源与 3 个提示模板 |

「问 Agent」默认只发问题，勾选才附带可编辑上下文。其他模型功能发送内容不同，报告可能附带最多 50 行。使用真实数据前请读[数据边界](docs/ARCHITECTURE.md)。

看板基于最多 1,000 行返回结果，数据较大时先用 SQL 汇总。完整项目没有加密，请妥善保存。本版供个人本地使用，未提供多用户托管或原生 Power BI 连接。

[参与开发与复验](CONTRIBUTING.md) · [数据与第三方声明](THIRD_PARTY.md)
