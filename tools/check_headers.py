#!/usr/bin/env python3
# SPDX-License-Identifier: AGPL-3.0-or-later
# Copyright (c) 2026 Sricharan Suresh (github.com/verycareful)
"""Check that every source file starts with the licence header.

Usage: python3 -I tools/check_headers.py [directory]

The first HEAD_LINES lines of every tracked file, and every new file git does
not ignore, must hold the SPDX line and the copyright line. Only files whose
format can hold a comment are checked: JSON, Markdown, images, VERSION and
LICENSE are skipped. Fails when nothing at all was checked, so a broken
listing cannot pass as a clean one.
"""

import os
import subprocess
import sys

HEAD_LINES = 5
SPDX = "SPDX-License-Identifier: AGPL-3.0-or-later"
COPYRIGHT = "Copyright (c) 2026 Sricharan Suresh (github.com/verycareful)"
EXTENSIONS = (
    ".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs", ".mts", ".cts",
    ".css", ".html", ".svg", ".xml", ".sh", ".py", ".yml", ".yaml", ".toml",
)
NAMES = (".gitignore", ".prettierignore", ".gitattributes")


def wants_header(path):
    return path.endswith(EXTENSIONS) or os.path.basename(path) in NAMES


def listed_files(root):
    out = subprocess.run(
        ["git", "-C", root, "ls-files", "-z", "-co", "--exclude-standard"],
        capture_output=True,
        check=True,
    ).stdout
    return [p for p in out.decode().split("\0") if p]


def main(argv):
    root = argv[0] if argv else os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    checked = 0
    bad = 0
    for rel in listed_files(root):
        path = os.path.join(root, rel)
        if not wants_header(rel) or not os.path.isfile(path):
            continue
        checked += 1
        with open(path, encoding="utf-8", errors="replace") as f:
            head = "".join(f.readline() for _ in range(HEAD_LINES))
        for want in (SPDX, COPYRIGHT):
            if want not in head:
                print(f"error: {rel}: no '{want}' in the first {HEAD_LINES} lines", file=sys.stderr)
                bad += 1
    if checked == 0:
        print("error: no source files found to check", file=sys.stderr)
        return 1
    if bad:
        return 1
    print(f"ok: {checked} source files have their header")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
