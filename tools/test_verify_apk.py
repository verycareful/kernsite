#!/usr/bin/env python3
# SPDX-License-Identifier: AGPL-3.0-or-later
# Copyright (c) 2026 Sricharan Suresh (github.com/verycareful)
"""Tests for verify_apk.py: aapt2 output, and a compiled manifest built here."""

import io
import os
import struct
import sys
import unittest
import zipfile
from contextlib import redirect_stdout
from pathlib import Path

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import verify_apk  # noqa: E402

SCRATCH = Path(__file__).resolve().parent.parent / "local" / "scratchpad-scripts" / "0.1.0.0"

AAPT2_CLEAN = """package: dev.kern
uses-permission: name='android.permission.READ_EXTERNAL_STORAGE' maxSdkVersion='32'
uses-permission: name='android.permission.READ_MEDIA_IMAGES'
uses-permission: name='android.permission.MANAGE_EXTERNAL_STORAGE'
permission: dev.kern.DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION
uses-permission: name='dev.kern.DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION'
"""

AAPT2_NETWORK = AAPT2_CLEAN + "uses-permission: name='android.permission.INTERNET'\n"


def string_pool(strings, utf8):
    """A RES_STRING_POOL chunk holding strings."""
    body = b""
    offsets = []
    for s in strings:
        offsets.append(len(body))
        if utf8:
            raw = s.encode("utf-8")
            body += bytes([len(s), len(raw)]) + raw + b"\x00"
        else:
            body += struct.pack("<H", len(s)) + s.encode("utf-16-le") + b"\x00\x00"
    while len(body) % 4:
        body += b"\x00"
    header = 28
    strings_start = header + 4 * len(strings)
    size = strings_start + len(body)
    flags = verify_apk.UTF8_FLAG if utf8 else 0
    return (
        struct.pack("<HHIIIIII", 0x0001, header, size, len(strings), 0, flags, strings_start, 0)
        + struct.pack(f"<{len(strings)}I", *offsets)
        + body
    )


def start_element(name, attrs):
    """A START_ELEMENT chunk; attrs are (name index, raw value index)."""
    ext = struct.pack("<IIHHHHHH", verify_apk.NO_INDEX, name, 20, 20, len(attrs), 0, 0, 0)
    body = b"".join(struct.pack("<IIIHBBI", verify_apk.NO_INDEX, a, v, 8, 0, 0x03, v) for a, v in attrs)
    size = 16 + len(ext) + len(body)
    return struct.pack("<HHIII", 0x0102, 16, size, 1, verify_apk.NO_INDEX) + ext + body


def manifest(permissions, utf8=False, name_by_resource_id=False):
    """A compiled manifest with one uses-permission element per permission."""
    strings = ["" if name_by_resource_id else "name", "manifest", "uses-permission", *permissions]
    chunks = string_pool(strings, utf8)
    if name_by_resource_id:
        chunks += struct.pack("<HHI", 0x0180, 8, 12) + struct.pack("<I", verify_apk.ATTR_NAME)
    chunks += start_element(1, [])
    for i in range(len(permissions)):
        chunks += start_element(2, [(0, 3 + i)])
    return struct.pack("<HHI", 0x0003, 8, 8 + len(chunks)) + chunks


def apk_with(data, name):
    SCRATCH.mkdir(parents=True, exist_ok=True)
    path = SCRATCH / name
    with zipfile.ZipFile(path, "w") as archive:
        archive.writestr("AndroidManifest.xml", data)
    return str(path)


def run(args):
    out = io.StringIO()
    with redirect_stdout(out):
        code = verify_apk.main(args)
    return code, out.getvalue()


class Aapt2Output(unittest.TestCase):
    def test_reads_permission_names(self):
        self.assertEqual(
            verify_apk.parse_aapt2(AAPT2_CLEAN),
            [
                "android.permission.READ_EXTERNAL_STORAGE",
                "android.permission.READ_MEDIA_IMAGES",
                "android.permission.MANAGE_EXTERNAL_STORAGE",
                "dev.kern.DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION",
            ],
        )

    def test_clean_output_has_no_network_permission(self):
        self.assertEqual(verify_apk.network_permissions(verify_apk.parse_aapt2(AAPT2_CLEAN)), [])

    def test_internet_is_found(self):
        self.assertEqual(
            verify_apk.network_permissions(verify_apk.parse_aapt2(AAPT2_NETWORK)),
            ["android.permission.INTERNET"],
        )


class BuiltinReader(unittest.TestCase):
    def test_utf16_and_utf8_pools(self):
        perms = ["android.permission.READ_MEDIA_IMAGES", "android.permission.INTERNET"]
        for utf8 in (False, True):
            with self.subTest(utf8=utf8):
                self.assertEqual(verify_apk.parse_axml(manifest(perms, utf8)), perms)

    def test_name_found_by_resource_id(self):
        perms = ["android.permission.ACCESS_WIFI_STATE"]
        self.assertEqual(verify_apk.parse_axml(manifest(perms, name_by_resource_id=True)), perms)

    def test_exit_codes(self):
        clean = apk_with(manifest(["android.permission.READ_MEDIA_IMAGES"]), "verify-apk-clean.apk")
        network = apk_with(manifest(["android.permission.CHANGE_NETWORK_STATE"]), "verify-apk-network.apk")
        self.assertEqual(run(["--builtin", clean])[0], 0)
        code, out = run(["--builtin", network])
        self.assertEqual(code, 1)
        self.assertIn("CHANGE_NETWORK_STATE", out)

    def test_not_an_apk(self):
        path = SCRATCH / "verify-apk-not-a-zip.apk"
        SCRATCH.mkdir(parents=True, exist_ok=True)
        path.write_bytes(b"not a zip")
        self.assertEqual(run(["--builtin", str(path)])[0], 2)


if __name__ == "__main__":
    unittest.main()
