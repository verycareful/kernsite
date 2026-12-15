// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 Sricharan Suresh (github.com/verycareful)
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, test } from "vitest";
import {
  APP_ICON_POINTS,
  APP_ICON_SIZE,
  INTRO_LOGO_POINTS,
  LOGO_PATH,
  LOGO_POINTS,
  LOGO_W,
  MARK_H,
  MARK_POINTS,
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

describe("the logo", () => {
  test("is the app icon's mark scaled to the mark height", () => {
    expect(LOGO_POINTS).toHaveLength(APP_ICON_POINTS.length);
    LOGO_POINTS.forEach(([x, y], i) => {
      const [ix, iy] = APP_ICON_POINTS[i]!;
      expect(x).toBeCloseTo((ix * MARK_H) / APP_ICON_SIZE, 2);
      expect(y).toBeCloseTo((iy * MARK_H) / APP_ICON_SIZE, 2);
    });
    expect(Math.max(...LOGO_POINTS.map(([, y]) => y))).toBe(MARK_H);
  });

  test("its right side runs at 45 degrees, as the icon's does", () => {
    for (let i = 1; i <= 4; i++) {
      const [x0, y0] = LOGO_POINTS[i]!;
      const [x1, y1] = LOGO_POINTS[i + 1]!;
      expect(Math.abs(x1 - x0)).toBeCloseTo(Math.abs(y1 - y0), 0);
    }
  });

  test("the favicon draws the same path, centred in its square", () => {
    const svg = readFileSync(resolve(import.meta.dirname, "../../public/favicon.svg"), "utf8");
    expect(svg).toContain(`d="${LOGO_PATH}"`);
    const [minX, , width] = svg
      .match(/viewBox="([^"]+)"/)![1]!
      .split(" ")
      .map(Number) as [number, number, number];
    expect(-minX * 2 + LOGO_W).toBeCloseTo(width, 1);
  });
});

describe("the intro's logo", () => {
  test("pairs point for point with the mark, so one can morph into the other", () => {
    expect(INTRO_LOGO_POINTS).toHaveLength(MARK_POINTS.length);
  });
  test("is the logo, moved so its right side lines up with the mark's", () => {
    const shift = MARK_W - LOGO_W;
    LOGO_POINTS.forEach(([x, y], i) => {
      expect(INTRO_LOGO_POINTS[i]![0]).toBeCloseTo(x + shift, 1);
      expect(INTRO_LOGO_POINTS[i]![1]).toBe(y);
    });
    expect(Math.max(...INTRO_LOGO_POINTS.map(([x]) => x))).toBeCloseTo(MARK_W, 1);
  });
  test("carries a point on its straight left side for each point of the notch", () => {
    const left = Math.min(...INTRO_LOGO_POINTS.map(([x]) => x));
    MARK_POINTS.slice(LOGO_POINTS.length).forEach(([, y], j) => {
      expect(INTRO_LOGO_POINTS[LOGO_POINTS.length + j]).toEqual([left, y]);
    });
  });
});
