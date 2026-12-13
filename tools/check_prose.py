#!/usr/bin/env python3
# SPDX-License-Identifier: AGPL-3.0-or-later
# Copyright (c) 2026 Sricharan Suresh (github.com/verycareful)
"""Fail on an em dash, or a spaced double hyphen, in any tracked text file.

Usage: python3 -I tools/check_prose.py [directory]

An em dash (U+2014) is an error anywhere. A double hyphen with a space on
each side reads as a dash in prose, and is an error in every file but shell
and Python sources, where it ends a command's options. Double hyphens inside
a word (CSS custom properties, CLI flags, generated anchor ids, badge escapes)
are syntax, not prose, and pass. LICENSE and fixtures recorded from other
repositories are not this project's prose and are skipped.
"""

import os
import subprocess
import sys

EM_DASH = "\u2014"
SPACED = " -- "
CODE_ONLY = (".sh", ".py")
SKIP_PREFIXES = ("tools/content/fixtures/",)
SKIP_NAMES = ("LICENSE", "package-lock.json")


def listed_files(root):
    out = subprocess.run(
        ["git", "-C", root, "ls-files", "-z", "-co", "--exclude-standard"],
        capture_output=True,
        check=True,
    ).stdout
    return [p for p in out.decode().split("\0") if p]


def problems(rel, text):
    found = []
    for number, line in enumerate(text.splitlines(), 1):
        if EM_DASH in line:
            found.append(f"{rel}:{number}: em dash")
        if SPACED in line and not rel.endswith(CODE_ONLY):
            found.append(f"{rel}:{number}: spaced double hyphen")
    return found


def main(argv):
    root = argv[0] if argv else os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    found = []
    checked = 0
    for rel in listed_files(root):
        path = os.path.join(root, rel)
        if rel.startswith(SKIP_PREFIXES) or os.path.basename(rel) in SKIP_NAMES:
            continue
        if not os.path.isfile(path):
            continue
        try:
            with open(path, encoding="utf-8") as f:
                text = f.read()
        except UnicodeDecodeError:
            continue
        checked += 1
        found.extend(problems(rel, text))
    for line in found:
        print(f"error: {line}", file=sys.stderr)
    if checked == 0:
        print("error: no text files found to check", file=sys.stderr)
        return 1
    if found:
        return 1
    print(f"ok: {checked} text files, no em dash or spaced double hyphen")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
