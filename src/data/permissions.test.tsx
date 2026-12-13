// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 Sricharan Suresh (github.com/verycareful)
import { renderToString } from "react-dom/server";
import { describe, expect, test } from "vitest";
import { PermissionSheet } from "../pages/home/PermissionSheet";
import { RELEASES } from "./releases";
import { PERMISSION_ROWS, PERMISSIONS, type Permissions } from "./permissions";

describe("permission sheet", () => {
  test("is not approved, so the page carries no table", () => {
    expect(PERMISSIONS.approved).toBe(false);
    expect(renderToString(<PermissionSheet />)).toBe("");
  });

  test("approval alone is not enough: it needs the day it was checked", () => {
    const approvedUndated: Permissions = { ...PERMISSIONS, approved: true, checkedOn: null };
    expect(renderToString(<PermissionSheet sheet={approvedUndated} />)).toBe("");
    const approvedBadDate: Permissions = { ...PERMISSIONS, approved: true, checkedOn: "soon" };
    expect(renderToString(<PermissionSheet sheet={approvedBadDate} />)).toBe("");
  });

  test("once approved and dated it shows every column and the date", () => {
    const sheet: Permissions = { ...PERMISSIONS, approved: true, checkedOn: "2026-12-13" };
    const html = renderToString(<PermissionSheet sheet={sheet} />);
    expect(html).toContain("<table");
    for (const col of sheet.columns) expect(html).toContain(col.listing);
    expect(html).toContain('dateTime="2026-12-13"');
  });

  test("every cell of every column has a source URL", () => {
    expect(PERMISSIONS.columns).toHaveLength(5);
    for (const col of PERMISSIONS.columns) {
      expect(col.listing).toMatch(/^https:\/\//);
      for (const row of PERMISSION_ROWS) {
        expect(col.cells[row].text.trim()).not.toBe("");
        expect(col.cells[row].source).toMatch(/^https:\/\/\S+$/);
      }
    }
  });

  test("Kern's column cites AndroidManifest.xml at the release tag", () => {
    const kern = PERMISSIONS.columns[0]!;
    expect(kern.app).toBe("Kern");
    const manifest = `https://github.com/verycareful/kern-android/blob/${RELEASES.android.tag}/AndroidManifest.xml`;
    expect(kern.cells.internet.source).toBe(manifest);
    expect(kern.cells.data.source).toBe(manifest);
  });
});
