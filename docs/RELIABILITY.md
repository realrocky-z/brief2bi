# Does the query answer the question? / SQL 是否回答了原问题？

Run `python scripts/check_semantics.py` on synthetic payment attempts. Count distinct orders with any successful attempt divided by distinct orders with an attempt, within the supplied window. Return NULL for an empty denominator. One failed retry followed by success changes the attempt rate without changing the order outcome. The tests compare fixed SQL, not generated model outputs.

## 把执行成功和口径正确分开

假设窗口内订单 A 首次成功，B 失败后重试成功。支付尝试成功率是 2/3，订单支付成功率是 2/2。二者都能运行。若决策是排查通道重试成本，应观察尝试级指标；若决策是用户能否完成订单，应观察订单级指标。两个指标不能互换。

| 固定查询 | 重试后成功 | 未付订单 | 成功重复上报 | 空集 |
|---|---:|---:|---:|---:|
| 按尝试取均值 | 2/3 | 1/2 | 2/3 | NULL |
| 只保留成功行 | 1 | 1 | 1 | NULL |
| 先按订单判断是否成功，再求均值 | 1 | 1/2 | 1/2 | NULL |

这四个反例只检验指定订单口径。未覆盖跨日回调、时区、撤销、退款、订单 ID 跨商户冲突。生产中需先约定入组时间、观察窗口、订单键和最终状态，再对账。

## 现在做了什么

- 生成前：用业务问题、决策用途、分析范围、指标口径、粒度与关联规则约束提案，结合实际表结构和待确认项。信息不全时提示澄清，不能保证模型一定遵守。
- 生成后：按 SQL 模块对照，重点检查连接放大、过滤、时间范围与分母。运行后从图表筛选回到明细，并核对报告的行、字段和值。引用正确仍可能解释错误。
- 下一轮：用户可勾选携带当前工作区最近五条评分，结合备注提示模型修正。主观评分不是标准答案，也没有更新模型权重。

## 边界与下一步 / Limits & evaluation

浏览器最多展示 1,000 行，模型报告和 MCP 只读工具的结果各有 50 行上限。结果截断时应在 SQL 端先聚合。贡献是算术分解，不能单独解释因果。分类的单次随机留出不适合时间序列、同用户多行或策略增量评估。MCP 读取静态快照，不是生产权限管理系统。

Next: split by schema and task family, freeze model and sampling settings, compare schema-only vs confirmed brief vs brief plus feedback. Score executable SQL, cross-fixture result equivalence, clarification on ambiguous tasks, human edits and unsupported claims separately. Do not leak test answers into feedback. Compare paired outcomes with uncertainty before claiming gains. No live model accuracy lift is established.
