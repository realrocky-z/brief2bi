import json
import re
import sys
import unittest
from pathlib import Path
from io import BytesIO
from zipfile import ZipFile

sys.path.insert(0, str(Path(__file__).resolve().parents[3]))
import mcp_server
from package_release import FILES, ROOT, VERSION, bundle


class DistributionTests(unittest.TestCase):
    def test_version_and_tools(self):
        for page in ["README.md", "README.zh-CN.md", "work/quagent/index.html"]:
            self.assertIn(VERSION, (ROOT / page).read_text(encoding="utf-8"))
        copy = (ROOT / "work/quagent/js/copy.js").read_text(encoding="utf-8")
        tools = {t["name"] for t in mcp_server.mcp_tools()}
        self.assertEqual(tools, set(re.findall(r'{ name: "(\w+)", desc:', copy)))
        guide = (ROOT / "docs/AGENTS.md").read_text(encoding="utf-8")
        for tool in tools:
            self.assertIn(tool, guide)

    def test_bundle(self):
        self.assertEqual(len(set(FILES)), len(FILES))
        with ZipFile(BytesIO(bundle())) as archive:
            self.assertEqual(archive.namelist(), FILES)
            for name in FILES:
                self.assertEqual(archive.read(name), (ROOT / name).read_bytes())
                if name.endswith(".md"):
                    for link in re.findall(r'\]\(([^)]+)\)', archive.read(name).decode()):
                        if "://" not in link:
                            dest = (ROOT / name).parent / link.split("#")[0]
                            self.assertIn(dest.resolve().relative_to(ROOT).as_posix(), FILES)
