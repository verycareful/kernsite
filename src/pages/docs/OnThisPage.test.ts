// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 Sricharan Suresh (github.com/verycareful)
import { describe, expect, test } from "vitest";
import { activeHeading } from "./OnThisPage";

describe("activeHeading", () => {
  const tops = (...values: number[]) => values.map((top, i) => ({ id: `h${i}`, top }));

  test("is the first heading before any has passed the line", () => {
    expect(activeHeading(tops(300, 900), 160)).toBe("h0");
  });
  test("is the last heading that has passed the line", () => {
    expect(activeHeading(tops(-800, -200, 120, 700), 160)).toBe("h2");
  });
  test("is nothing for a doc with no headings", () => {
    expect(activeHeading([], 160)).toBeNull();
  });
});
