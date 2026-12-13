# SPDX-License-Identifier: AGPL-3.0-or-later
# Copyright (c) 2026 Sricharan Suresh (github.com/verycareful)
"""Tests for check_headers.py. Run: python3 -I tools/test_check_headers.py

Each case builds a small git repository under the repo's local/
scratchpad-scripts/ (ignored by git) and runs the checker on it.
"""

import os
import subprocess
import sys
import tempfile
import unittest

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.dirname(HERE)
SCRIPT = os.path.join(HERE, "check_headers.py")
SCRATCH = os.path.join(REPO, "local", "scratchpad-scripts")

SPDX = "SPDX-License-Identifier: AGPL-3.0-or-later"
COPY = "Copyright (c) 2026 Sricharan Suresh (github.com/verycareful)"
TS_HEADER = f"// {SPDX}\n// {COPY}\n"


class CheckHeadersTest(unittest.TestCase):
    def setUp(self):
        os.makedirs(SCRATCH, exist_ok=True)
        self.tmp = tempfile.TemporaryDirectory(dir=SCRATCH)
        self.root = self.tmp.name
        subprocess.run(["git", "init", "-q", self.root], check=True)

    def tearDown(self):
        self.tmp.cleanup()

    def write(self, name, text):
        path = os.path.join(self.root, name)
        os.makedirs(os.path.dirname(path), exist_ok=True)
        with open(path, "w") as f:
            f.write(text)
        subprocess.run(["git", "-C", self.root, "add", name], check=True)

    def run_check(self):
        return subprocess.run(
            [sys.executable, "-I", SCRIPT, self.root], capture_output=True, text=True
        )

    def test_ts_without_header_fails(self):
        self.write("src/a.ts", "export const a = 1;\n")
        result = self.run_check()
        self.assertNotEqual(result.returncode, 0)
        self.assertIn("src/a.ts", result.stderr)

    def test_ts_with_header_passes(self):
        self.write("src/a.ts", TS_HEADER + "export const a = 1;\n")
        result = self.run_check()
        self.assertEqual(result.returncode, 0, result.stderr)

    def test_css_html_and_python_need_it_too(self):
        self.write("a.css", "body {}\n")
        self.write("a.html", "<!doctype html>\n")
        self.write("a.py", "x = 1\n")
        result = self.run_check()
        for name in ("a.css", "a.html", "a.py"):
            self.assertIn(name, result.stderr)

    def test_json_license_and_markdown_are_skipped(self):
        self.write("src/a.ts", TS_HEADER)
        self.write("package.json", "{}\n")
        self.write("LICENSE", "licence text\n")
        self.write("README.md", "# readme\n")
        self.write("VERSION", "0.1.0.0")
        result = self.run_check()
        self.assertEqual(result.returncode, 0, result.stderr)

    def test_nothing_to_check_fails(self):
        self.write("package.json", "{}\n")
        self.assertNotEqual(self.run_check().returncode, 0)


if __name__ == "__main__":
    unittest.main()
