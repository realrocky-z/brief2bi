# Brief2BI · 智能商业分析工作台

**Agent-Assisted Business Analytics Workbench**

[在线试用](https://realrocky-z.github.io/brief2bi/) · [下载部署包](https://realrocky-z.github.io/brief2bi/brief2bi.zip) · [版本与校验](https://github.com/realrocky-z/brief2bi/releases)

[English](README.md) · [使用说明](docs/GUIDE.md) · [接入 Agent](docs/AGENTS.md) · [技术架构](docs/ARCHITECTURE.md) · [版本记录](CHANGELOG.md)

**v2.4.1** 从业务问题出发，在本地检查查询口径、交互下钻，再把可复核的发现写进报告。模型可以提方案，计算和图表使用实际查询结果。

![2012 年 10 月共享单车日租赁量与用户构成](docs/board.png)

[宣传片 36 秒 / 操作演示 74 秒](https://realrocky-z.github.io/brief2bi/work/quagent/guide.html) · [SQL 语义验收与边界](docs/RELIABILITY.md)

网页通过 API 使用模型。MCP 让本地客户端复用导出项目的上下文和只读工具，不会同步网页状态。

## 不用 API，先跑一个案例

完整解压 v2.4.1 部署包。在含 serve.py 的目录打开终端，使用 Python 3.11 或更高版本运行：

```sh
python serve.py
```

打开[工作台](http://127.0.0.1:8773/work/quagent/)或终端显示的地址。演示无需安装第三方 Python 包、Node 或数据库服务。界面以中文为主。

1. 新建工作区 → 创建 → 导入数据 → 共享单车。先看业务问题：10 月 29 日哪类用户贡献了更多降幅？
2. 直接点 **④ SQL 工作台**，运行预填查询。第一行记录 10 月 1 日临时用户的 763 次租赁。
3. 打开 **⑤ 分析与交付**，点击 10 月 29 日，核对 **22 次租赁**。上钻一级，选「专题分析 → 分组差额贡献」，按 rider 比较 28 日和 29 日。总量减少 4,437 次，其中注册用户减少 3,441 次。这能定位降幅，原因还要另查。
4. 计算专题后点「加入报告」。用「打印 / 存为 PDF」保存本页，或在本地版直接用 Quarto 下载 PDF。

## 可选：从查询结果训练分类器

1. 在运行 serve.py 的 Python 环境执行 `python -m pip install scikit-learn`。安装 [Quarto CLI](https://quarto.org/docs/get-started/) 与微软雅黑或 Noto Sans CJK SC，确认 `quarto --version` 后重启本地服务。Windows 建议使用英文安装路径。
2. 每行一个独立样本，标签列 2–8 类，每类至少 5 条。Part 5 → 分析报告 → 分类建模，选择目标与数值特征，排除编号、未来信息和标签副本。Iris 可按萼长、萼宽、瓣长、瓣宽排序，勾选面积与长宽比。
3. 训练后核对测试集表现、基准与混淆矩阵，再点「Quarto 下载 PDF」。训练只用当前报告范围；截断结果不可训练。重建报告会清空模型结果。无须 API 密钥。GitHub Pages 不运行 Python。
4. 安装开发用 Chrome 和 playwright-core 后，执行 `node scripts/check_pipeline.cjs 8773 iris.pdf`，从 sklearn 自带 Iris 数据复现全流程。

## 后续方向（尚未实现）

分组及时间切分、交叉验证、回归和概率校准；由 Agent 提议方法、分析者确认设计；评估浏览器端 Typst 与宽表分页。

## 技术架构

![本地工作流、模型请求与 MCP 交接](docs/architecture-zh.png)

[矢量 PDF](docs/architecture-cn.pdf) · [技术说明](docs/ARCHITECTURE.md)

## 三种用法

| 方式 | 输入 | 可见结果 |
|---|---|---|
| 本地分析 | CSV、SQLite 或内置示例 | SQL 模块对照、ECharts 联动、日历比较、差额贡献、分布、漏斗和留存 |
| 可选模型 | 业务口径、查询上下文或选定数据 | SQL 建议、看板设计、初读或报告 |
| MCP 标准输入输出 | 导出的完整项目 JSON | 兼容客户端可调用 5 个工具、2 个资源与 3 个提示模板 |

「问 Agent」默认只发问题，勾选才附带可编辑上下文。其他模型功能发送内容不同，报告可能附带最多 50 行。使用真实数据前请读[数据边界](docs/ARCHITECTURE.md)。

看板基于最多 1,000 行返回结果，数据较大时先用 SQL 汇总。完整项目没有加密，请妥善保存。本版供个人本地使用，未提供多用户托管或原生 Power BI 连接。

[参与开发与复验](CONTRIBUTING.md) · [数据与第三方声明](THIRD_PARTY.md)
