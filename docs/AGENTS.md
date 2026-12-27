# Agent integration / Agent 接入

[Workflow rules / 分析规则](../work/quagent/agent-skill.md) · [Architecture / 技术边界](ARCHITECTURE.md)

## Browser / 页面

Use Agent API 设置 for an OpenAI-compatible Chat Completions endpoint or Anthropic Messages. Enter a trusted base URL, model ID and key. Ask a harmless question via 问 Agent before adding context. Model credentials are held in page memory. Browser support for cross-origin calls varies.

设置协议、可信服务地址、模型和 Key。先在「问 Agent」发送不含业务数据的问题，再决定是否勾选上下文。刷新后重填 Key。模拟建议、本地规则与真实模型调用是三条不同路径。

## MCP over stdio / 本地工具

Export the **full project JSON** from ④. Keep it outside the repository. Use Python 3.11+ with sqlite3.Connection.deserialize. Configure a compatible client to launch this process; the HTTP server need not be running. Replace all paths.

从 ④ 导出**完整项目**，不要选工作区记录。项目包含未加密的数据。将文件放在仓库外，以下路径改成绝对路径。MCP 读取启动时的快照，更新评分或数据库后重新导出并重启客户端工具进程。

```sh
python /absolute/brief2bi/mcp_server.py --project /private/project.json
```

A waiting process is normal. The client supplies JSON-RPC on stdin. Use this common JSON shape for clients accepting mcpServers (e.g. Claude Code project configuration). Use forward slashes on Windows, e.g. D:/Apps/brief2bi/mcp_server.py. Keep personal config local.

```json
{
  "mcpServers": {
    "brief2bi": {
      "command": "python",
      "args": ["/absolute/brief2bi/mcp_server.py", "--project", "/private/project.json"]
    }
  }
}
```

Codex-style TOML / 支持下列 TOML 配置的客户端：

```toml
[mcp_servers.brief2bi]
command = "python"
args = ["/absolute/brief2bi/mcp_server.py", "--project", "/private/project.json"]
```

For DSH or another host, verify stdio support and map command and args to its current schema. These are examples, not a certification of every client version. 若客户端不支持 MCP，可把分析规则与已授权的表结构提供给 Agent，再人工核对查询。

## Contract / 接口约定

| Tool | Input | Result / 结果 |
|---|---|---|
| get_project_context | {} | Brief, fields, table metadata and recent tasks / 业务口径、表结构、最近任务 |
| get_feedback | {} | Up to five rated tasks / 最多五条评分记录 |
| list_tables | {} | User table names / 表名 |
| describe_table | table | Column types and keys / 字段类型和主键 |
| run_readonly_sql | sql, purpose | Single SELECT or WITH, at most 50 rows / 单条只读查询 |

Resources: sqlforge://project/context and sqlforge://project/skill. Legacy URIs are intentional. Prompts: analyze_business_question, interpret_query_results, prepare_bi_report. 提示模板用于组织模型任务，不能代替模型或自动发布。

**Test prompt / 验证提示**: Read the brief and list tables. For bike_day, compare Oct 28–29, 2012 by rider type. Return the SQL, totals, segment deltas and one alternative explanation to check. Do not publish. / 先读取口径和表名，比较两天的租赁量。给出 SQL、两日总量、分组差额和一个待查假设，不发布。

Expect 4459 → 22. If the table is absent, verify the export and restart. The model host may forward tool results to its provider. 看到表名不符时检查项目路径。工具在本机执行，客户端仍可能将工具结果发送给供应商。
