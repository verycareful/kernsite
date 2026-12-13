# SPDX-License-Identifier: AGPL-3.0-or-later
# Copyright (c) 2026 Sricharan Suresh (github.com/verycareful)
"""Tests for set_version.py. Run: python3 -I tools/test_set_version.py

Each case works on a copy of the version files in a fresh directory under the
repo's local/scratchpad-scripts/, which git ignores.
"""

import json
import os
import subprocess
import sys
import tempfile
import unittest

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.dirname(HERE)
SCRIPT = os.path.join(HERE, "set_version.py")
SCRATCH = os.path.join(REPO, "local", "scratchpad-scripts")


def make_tree(root):
    with open(os.path.join(root, "VERSION"), "w") as f:
        f.write("0.1.0.0")
    with open(os.path.join(root, "package.json"), "w") as f:
        json.dump({"name": "kernsite", "version": "0.1.0+0"}, f, indent=2)
        f.write("\n")
    with open(os.path.join(root, "package-lock.json"), "w") as f:
        json.dump(
            {
                "name": "kernsite",
                "version": "0.1.0+0",
                "lockfileVersion": 3,
                "packages": {"": {"name": "kernsite", "version": "0.1.0+0"}},
            },
            f,
            indent=2,
        )
        f.write("\n")


def run(root, *args):
    return subprocess.run(
        [sys.executable, "-I", SCRIPT, "--root", root, *args],
        capture_output=True,
        text=True,
    )


def read(root, name):
    with open(os.path.join(root, name)) as f:
        return f.read()


class SetVersionTest(unittest.TestCase):
    def setUp(self):
        os.makedirs(SCRATCH, exist_ok=True)
        self.tmp = tempfile.TemporaryDirectory(dir=SCRATCH)
        self.root = self.tmp.name
        make_tree(self.root)

    def tearDown(self):
        self.tmp.cleanup()

    def test_five_part_label_sets_every_file(self):
        result = run(self.root, "0.1.0.0.3")
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertEqual(read(self.root, "VERSION"), "0.1.0.0.3")
        self.assertEqual(json.loads(read(self.root, "package.json"))["version"], "0.1.0+0.3")
        lock = json.loads(read(self.root, "package-lock.json"))
        self.assertEqual(lock["version"], "0.1.0+0.3")
        self.assertEqual(lock["packages"][""]["version"], "0.1.0+0.3")

    def test_four_part_label(self):
        result = run(self.root, "0.2.1.4")
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertEqual(read(self.root, "VERSION"), "0.2.1.4")
        self.assertEqual(json.loads(read(self.root, "package.json"))["version"], "0.2.1+4")

    def test_dry_run_changes_nothing(self):
        before = {n: read(self.root, n) for n in ("VERSION", "package.json", "package-lock.json")}
        result = run(self.root, "--dry-run", "0.1.0.0.3")
        self.assertEqual(result.returncode, 0, result.stderr)
        for name, text in before.items():
            self.assertEqual(read(self.root, name), text, name)
        self.assertIn("0.1.0+0.3", result.stdout)

    def test_bad_labels_exit_non_zero(self):
        for label in ("0.1.0", "0.1.0.0.3.1", "0.1.x.0", ""):
            with self.subTest(label=label):
                self.assertNotEqual(run(self.root, label).returncode, 0)
                self.assertEqual(read(self.root, "VERSION"), "0.1.0.0")


if __name__ == "__main__":
    unittest.main()
