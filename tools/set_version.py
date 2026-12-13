#!/usr/bin/env python3
# SPDX-License-Identifier: AGPL-3.0-or-later
# Copyright (c) 2026 Sricharan Suresh (github.com/verycareful)
"""Set the version label in every file that holds it.

Usage: python3 -I tools/set_version.py [--dry-run] [--root DIR] LABEL

LABEL is four parts (a release, e.g. 0.1.0.0) or five (a commit on a dev
branch, e.g. 0.1.0.0.3). VERSION holds the label as given, with no trailing
newline. package.json and package-lock.json hold it in Cargo-style build
metadata: the first three parts are the version, the rest follow a plus sign
(0.1.0.0.3 -> 0.1.0+0.3).
"""

import argparse
import json
import os
import re
import sys

LABEL = re.compile(r"^\d+(\.\d+){3,4}$")
JSON_FILES = ("package.json", "package-lock.json")


def npm_version(label):
    parts = label.split(".")
    return ".".join(parts[:3]) + "+" + ".".join(parts[3:])


def update_json(text, version):
    data = json.loads(text)
    data["version"] = version
    root_package = data.get("packages", {}).get("")
    if root_package is not None:
        root_package["version"] = version
    return json.dumps(data, indent=2, ensure_ascii=False) + "\n"


def plan(root, label):
    """Return (path, new_text) for every file that exists under root."""
    version = npm_version(label)
    changes = [(os.path.join(root, "VERSION"), label)]
    for name in JSON_FILES:
        path = os.path.join(root, name)
        if os.path.exists(path):
            with open(path, encoding="utf-8") as f:
                changes.append((path, update_json(f.read(), version)))
    return changes


def main(argv):
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("label")
    parser.add_argument("--dry-run", action="store_true")
    parser.add_argument("--root", default=os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
    args = parser.parse_args(argv)
    if not LABEL.match(args.label):
        print(f"error: '{args.label}' is not a four- or five-part label", file=sys.stderr)
        return 2
    for path, text in plan(args.root, args.label):
        rel = os.path.relpath(path, args.root)
        if args.dry_run:
            print(f"would set {rel} -> {npm_version(args.label) if rel != 'VERSION' else args.label}")
            continue
        with open(path, "w", encoding="utf-8") as f:
            f.write(text)
        print(f"set {rel}")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
