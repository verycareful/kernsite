// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 Sricharan Suresh (github.com/verycareful)
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, test } from "vitest";
import { FORMATS, type FormatId } from "./formats";

const row = (id: FormatId) => FORMATS.find((r) => r.id === id)!;
const tokens = readFileSync(resolve(import.meta.dirname, "../styles/tokens.css"), "utf8");
const android = readFileSync(
  resolve(
    import.meta.dirname,
    "../../tools/content/fixtures/raw/verycareful/kern-android/0.2.0.2/README.md"
  ),
  "utf8"
);

describe("FORMATS", () => {
  test("one row for each format, in order", () => {
    expect(FORMATS.map((r) => r.id)).toEqual([
      "xlsx",
      "csv",
      "docx",
      "pptx",
      "pdf",
      "epub",
      "md",
      "txt",
    ]);
  });

  test("Word documents open on Android and are coming to Linux", () => {
    expect(row("docx")).toMatchObject({ android: "yes", linux: "coming" });
  });

  test("plain text, Markdown and PDF open on Linux today", () => {
    expect(row("txt").linux).toBe("yes");
    expect(row("md").linux).toBe("yes");
    expect(row("pdf").linux).toBe("yes");
  });

  test("spreadsheets are .xlsx and .xls, coming to Linux", () => {
    expect(row("xlsx")).toMatchObject({ extensions: [".xlsx", ".xls"], linux: "coming" });
  });

  test("every hue is a defined --fmt-* token in both themes", () => {
    for (const r of FORMATS.filter((r) => r.hue)) {
      const defined = tokens.match(new RegExp(`--fmt-${r.hue}:`, "g")) ?? [];
      expect(defined.length, r.id).toBeGreaterThanOrEqual(2);
    }
  });

  test("every extension is in the Android README's format list", () => {
    const list = android.slice(
      android.indexOf("## Document formats"),
      android.indexOf("## Tech stack")
    );
    for (const r of FORMATS)
      for (const ext of r.extensions) expect(list, ext).toContain(`\`${ext}\``);
  });
});
