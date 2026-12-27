"""Exercise the portable distribution and MCP over real stdio, with no provider."""
import base64
import io
import json
import sqlite3
import subprocess
import sys
import tempfile
from pathlib import Path
from zipfile import ZipFile

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from package_release import VERSION, bundle


def main():
    data = bundle()
    with tempfile.TemporaryDirectory() as folder:
        root = Path(folder)
        with ZipFile(io.BytesIO(data)) as archive:
            archive.extractall(root)
        db = sqlite3.connect(":memory:")
        db.executescript("CREATE TABLE demo(q INTEGER); INSERT INTO demo VALUES (40),(20);")
        project = root / "example.sqlf.json"
        project.write_text(json.dumps({"format": "sqlf-project", "version": 1,
                                       "database": base64.b64encode(db.serialize()).decode()}))
        db.close()
        # The example project must never enter an in-app re-download.
        subprocess.run([sys.executable, "-B", "package_release.py"], cwd=root, check=True)
        assert next((root / "dist").glob("*.zip")).read_bytes() == data
        messages = [
            ("initialize", {"protocolVersion": "2025-03-26"}),
            ("notifications/initialized", {}),
            ("tools/list", {}), ("resources/list", {}), ("prompts/list", {}),
            ("tools/call", {"name": "run_readonly_sql",
                            "arguments": {"purpose": "total", "sql": "SELECT SUM(q) FROM demo"}}),
        ]
        payload = "".join(json.dumps(dict(jsonrpc="2.0", method=m, params=p,
                                           **({} if i == 1 else {"id": i}))) + "\n"
                          for i, (m, p) in enumerate(messages))
        result = subprocess.run([sys.executable, "-B", "mcp_server.py", "--project", str(project)],
                                cwd=root, text=True, input=payload, encoding="utf-8",
                                capture_output=True, check=True, timeout=15)
        responses = [json.loads(line)["result"] for line in result.stdout.splitlines()]
        init, tools, resources, prompts, total = responses
        assert init["serverInfo"]["version"] == VERSION
        assert (len(tools["tools"]), len(resources["resources"]), len(prompts["prompts"])) == (5, 2, 3)
        assert json.loads(total["content"][0]["text"])["rows"] == [[60]]
        print("OK: identical re-download, MCP stdio handshake, 5 tools, 2 resources, 3 prompts, SUM=60")


if __name__ == "__main__":
    main()
