# SPDX-License-Identifier: AGPL-3.0-or-later
# Copyright (c) 2026 Sricharan Suresh (github.com/verycareful)
"""Tests for check_prose.py. Run: python3 -I tools/test_check_prose.py"""

import os
import subprocess
import sys
import tempfile
import unittest

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.dirname(HERE)
SCRIPT = os.path.join(HERE, "check_prose.py")
SCRATCH = os.path.join(REPO, "local", "scratchpad-scripts")
DASH = "\u2014"


class CheckProseTest(unittest.TestCase):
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
        with open(path, "w", encoding="utf-8") as f:
            f.write(text)
        subprocess.run(["git", "-C", self.root, "add", name], check=True)

    def run_check(self):
        return subprocess.run(
            [sys.executable, "-I", SCRIPT, self.root], capture_output=True, text=True
        )

    def test_em_dash_fails_with_its_line(self):
        self.write("README.md", f"# a\n\nKern {DASH} offline.\n")
        result = self.run_check()
        self.assertNotEqual(result.returncode, 0)
        self.assertIn("README.md:3", result.stderr)

    def test_spaced_double_hyphen_fails_in_prose(self):
        self.write("src/a.tsx", "const t = 'offline -- always';\n")
        self.assertNotEqual(self.run_check().returncode, 0)

    def test_syntax_passes(self):
        self.write("a.css", "a { color: var(--text); }\n")
        self.write("a.sh", "grep -- \"$x\" file\n")
        self.write("README.md", "Run tools/gates.sh --no-e2e. See #tests--gates.\n")
        result = self.run_check()
        self.assertEqual(result.returncode, 0, result.stderr)

    def test_licence_and_fixtures_are_skipped(self):
        self.write("LICENSE", f"text {DASH} text\n")
        self.write("tools/content/fixtures/a.md", f"theirs {DASH} theirs\n")
        self.write("ok.md", "fine\n")
        self.assertEqual(self.run_check().returncode, 0)


if __name__ == "__main__":
    unittest.main()
