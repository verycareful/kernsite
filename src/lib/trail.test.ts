// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 Sricharan Suresh (github.com/verycareful)
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, test } from "vitest";
import {
  MARK_H,
  MARK_W,
  MAX_MARKS,
  RAMP_DARK,
  RAMP_LIGHT,
  STEP,
  markCount,
  rampColours,
} from "./trail";

const HEX = /^#[0-9A-F]{6}$/;

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

describe("rampColours", () => {
  test("starts at the page background and ends at the last stop", () => {
    const dark = rampColours(RAMP_DARK, 9);
    expect(dark[0]).toBe("#000000");
    expect(dark.at(-1)).toBe("#DCE4F3");
    const light = rampColours(RAMP_LIGHT, 9);
    expect(light[0]).toBe("#FFFFFF");
    expect(light.at(-1)).toBe("#010D3A");
  });

  test("one mark is the last stop; two are the ends", () => {
    expect(rampColours(RAMP_DARK, 1)).toEqual(["#DCE4F3"]);
    expect(rampColours(RAMP_DARK, 2)).toEqual(["#000000", "#DCE4F3"]);
  });

  test("every colour is six-digit uppercase hex", () => {
    for (const n of [1, 2, 3, 7, 21, MAX_MARKS]) {
      for (const c of [...rampColours(RAMP_DARK, n), ...rampColours(RAMP_LIGHT, n)]) {
        expect(c).toMatch(HEX);
      }
    }
  });

  test("the dark ramp never gets darker left to right", () => {
    const colours = rampColours(RAMP_DARK, 24);
    for (let i = 1; i < colours.length; i++) {
      expect(luminance(colours[i]!)).toBeGreaterThanOrEqual(luminance(colours[i - 1]!));
    }
  });

  test("the light ramp never gets lighter left to right", () => {
    const colours = rampColours(RAMP_LIGHT, 24);
    for (let i = 1; i < colours.length; i++) {
      expect(luminance(colours[i]!)).toBeLessThanOrEqual(luminance(colours[i - 1]!));
    }
  });
});

describe("markCount", () => {
  const widths = [320, 768, 1440, 3840];
  const heights = [480, 640, 900];
  for (const w of widths) {
    for (const h of heights) {
      test(`${w} x ${h}: covers the width with no surplus mark`, () => {
        const s = h / MARK_H;
        const n = markCount(w, h);
        expect(n).toBeGreaterThanOrEqual(2);
        expect((n - 1) * STEP * s + MARK_W * s).toBeGreaterThanOrEqual(w);
        if (n > 2) expect((n - 2) * STEP * s + MARK_W * s).toBeLessThan(w);
        expect(n).toBeLessThanOrEqual(MAX_MARKS);
      });
    }
  }

  test("a zero or missing size still gives two marks", () => {
    expect(markCount(0, 0)).toBe(2);
    expect(markCount(1440, 0)).toBe(2);
  });
});

describe("MarkTrail.css", () => {
  test("has a stagger rule for every mark up to MAX_MARKS", () => {
    const css = readFileSync(resolve(import.meta.dirname, "../components/MarkTrail.css"), "utf8");
    for (let k = 1; k <= MAX_MARKS; k++) {
      expect(css).toContain(`.trail-mark:nth-child(${k}) {`);
    }
  });
});
