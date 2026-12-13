#!/usr/bin/env python3
# SPDX-License-Identifier: AGPL-3.0-or-later
# Copyright (c) 2026 Sricharan Suresh (github.com/verycareful)
"""Check that an APK asks for no network permission.

Usage: python3 -I tools/verify_apk.py [--builtin] <apk>

Lists the permissions the APK's merged manifest declares and exits 1 if any
of NETWORK_PERMISSIONS is among them (2 on an unreadable APK). The list comes
from `aapt2 dump permissions`, with aapt2 taken from $AAPT2 or the Android
SDK's build-tools; without aapt2, or with --builtin, the compiled
AndroidManifest.xml inside the APK is read directly.
"""

import os
import re
import struct
import subprocess
import sys
import zipfile

NETWORK_PERMISSIONS = (
    "android.permission.INTERNET",
    "android.permission.ACCESS_NETWORK_STATE",
    "android.permission.ACCESS_WIFI_STATE",
    "android.permission.CHANGE_NETWORK_STATE",
)

DEFAULT_AAPT2 = os.path.expanduser("~/Android/Sdk/build-tools/36.0.0/aapt2")

PERMISSION_ELEMENTS = ("uses-permission", "uses-permission-sdk-23", "uses-permission-sdk-m")

# Chunk types of Android's compiled XML.
RES_XML_TYPE = 0x0003
RES_STRING_POOL_TYPE = 0x0001
RES_XML_RESOURCE_MAP_TYPE = 0x0180
RES_XML_START_ELEMENT_TYPE = 0x0102
UTF8_FLAG = 0x100
NO_INDEX = 0xFFFFFFFF
TYPE_STRING = 0x03
# The resource id of android:name.
ATTR_NAME = 0x01010003

AAPT2_LINE = re.compile(r"^uses-permission(?:-sdk-\d+|-sdk-m)?: name='([^']+)'")


class ApkError(Exception):
    pass


def parse_aapt2(output):
    """The permission names in `aapt2 dump permissions` output."""
    return [m.group(1) for line in output.splitlines() if (m := AAPT2_LINE.match(line.strip()))]


def _length(data, pos, utf8):
    if utf8:
        first = data[pos]
        if first & 0x80:
            return ((first & 0x7F) << 8) | data[pos + 1], pos + 2
        return first, pos + 1
    (first,) = struct.unpack_from("<H", data, pos)
    if first & 0x8000:
        (second,) = struct.unpack_from("<H", data, pos + 2)
        return ((first & 0x7FFF) << 16) | second, pos + 4
    return first, pos + 2


def _string_pool(data, start):
    _, header_size, _, count, _, flags, strings_start, _ = struct.unpack_from("<HHIIIIII", data, start)
    utf8 = bool(flags & UTF8_FLAG)
    offsets = struct.unpack_from(f"<{count}I", data, start + header_size)
    strings = []
    for offset in offsets:
        pos = start + strings_start + offset
        if utf8:
            _, pos = _length(data, pos, True)
            size, pos = _length(data, pos, True)
            strings.append(data[pos : pos + size].decode("utf-8", "replace"))
        else:
            size, pos = _length(data, pos, False)
            strings.append(data[pos : pos + 2 * size].decode("utf-16-le", "replace"))
    return strings


def parse_axml(data):
    """The permission names in a compiled AndroidManifest.xml."""
    if len(data) < 8:
        raise ApkError("manifest is too short")
    kind, header_size, total = struct.unpack_from("<HHI", data, 0)
    if kind != RES_XML_TYPE:
        raise ApkError("manifest is not compiled Android XML")
    strings, resource_ids, found = [], [], []
    pos = header_size
    end = min(total, len(data))
    while pos + 8 <= end:
        kind, header_size, size = struct.unpack_from("<HHI", data, pos)
        if size < 8:
            raise ApkError(f"bad chunk at byte {pos}")
        if kind == RES_STRING_POOL_TYPE:
            strings = _string_pool(data, pos)
        elif kind == RES_XML_RESOURCE_MAP_TYPE:
            resource_ids = list(struct.unpack_from(f"<{(size - header_size) // 4}I", data, pos + header_size))
        elif kind == RES_XML_START_ELEMENT_TYPE:
            ext = pos + header_size
            _, name, attr_start, attr_size, attr_count = struct.unpack_from("<IIHHH", data, ext)
            if strings[name] in PERMISSION_ELEMENTS:
                for i in range(attr_count):
                    a = ext + attr_start + i * attr_size
                    _, attr_name, raw, _, _, data_type, value = struct.unpack_from("<IIIHBBI", data, a)
                    is_name = strings[attr_name] == "name" or (
                        attr_name < len(resource_ids) and resource_ids[attr_name] == ATTR_NAME
                    )
                    if not is_name:
                        continue
                    if raw != NO_INDEX:
                        found.append(strings[raw])
                    elif data_type == TYPE_STRING:
                        found.append(strings[value])
        pos += size
    return found


def builtin_permissions(apk):
    try:
        with zipfile.ZipFile(apk) as archive:
            return parse_axml(archive.read("AndroidManifest.xml"))
    except (zipfile.BadZipFile, KeyError, OSError) as error:
        raise ApkError(f"cannot read {apk}: {error}") from error


def aapt2_permissions(aapt2, apk):
    result = subprocess.run([aapt2, "dump", "permissions", apk], capture_output=True, text=True)
    if result.returncode != 0:
        raise ApkError(f"aapt2 failed: {result.stderr.strip()}")
    return parse_aapt2(result.stdout)


def network_permissions(permissions):
    return [p for p in permissions if p in NETWORK_PERMISSIONS]


def main(argv):
    args = [a for a in argv if a != "--builtin"]
    if len(args) != 1:
        print(__doc__.strip(), file=sys.stderr)
        return 2
    apk = args[0]
    aapt2 = os.environ.get("AAPT2", DEFAULT_AAPT2)
    use_aapt2 = "--builtin" not in argv and os.path.isfile(aapt2)
    try:
        permissions = aapt2_permissions(aapt2, apk) if use_aapt2 else builtin_permissions(apk)
    except ApkError as error:
        print(f"error: {error}", file=sys.stderr)
        return 2
    print(f"read with: {aapt2 if use_aapt2 else 'built-in manifest reader'}")
    for permission in permissions:
        print(f"  {permission}")
    bad = network_permissions(permissions)
    if bad:
        print(f"FAIL: network permission declared: {', '.join(bad)}")
        return 1
    print(f"OK: {len(permissions)} permissions, none for the network")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
