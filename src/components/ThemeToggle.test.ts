// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 Sricharan Suresh (github.com/verycareful)
import { describe, expect, test } from "vitest";
import { themeReveal } from "./ThemeToggle";

describe("themeReveal", () => {
  test("grows a circle from the toggle to the farthest corner", () => {
    expect(themeReveal(1400, 30, 1440, 900)).toEqual([
      "circle(0px at 1400px 30px)",
      `circle(${Math.ceil(Math.hypot(1400, 870))}px at 1400px 30px)`,
    ]);
  });
  test("reaches the farthest corner wherever the toggle sits", () => {
    const [, end] = themeReveal(20, 880, 1440, 900);
    expect(end).toBe(`circle(${Math.ceil(Math.hypot(1420, 880))}px at 20px 880px)`);
  });
});
