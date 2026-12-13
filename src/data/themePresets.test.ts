// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 Sricharan Suresh (github.com/verycareful)
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { contrast, DEMO_FONTS, onAccent, THEME_PRESETS } from "./themePresets";

const AA = 4.5;
const css = readFileSync(new URL("../pages/home/linux.css", import.meta.url), "utf8");

function presetBlock(id: string): Record<string, string> {
  const match = css.match(new RegExp(`\\[data-preset="${id}"\\] \\{([^}]*)\\}`));
  if (!match) throw new Error(`linux.css has no block for ${id}`);
  return Object.fromEntries(
    [...match[1]!.matchAll(/(--demo-[a-z-]+):\s*([^;]+);/g)].map((m) => [m[1]!, m[2]!.trim()])
  );
}

describe("theme presets", () => {
  test("four presets with distinct ids", () => {
    expect(THEME_PRESETS.map((p) => p.id)).toEqual([
      "tiling-dark",
      "gnome-light",
      "warm",
      "high-contrast",
    ]);
  });

  test.each(THEME_PRESETS)("$id: text on background passes AA", (p) => {
    expect(contrast(p.text, p.bg)).toBeGreaterThanOrEqual(AA);
    expect(contrast(p.text, p.surface)).toBeGreaterThanOrEqual(AA);
  });

  test.each(THEME_PRESETS)("$id: the accent's on-colour passes AA", (p) => {
    expect(contrast(onAccent(p.accent), p.accent)).toBeGreaterThanOrEqual(AA);
  });

  test.each(THEME_PRESETS)("$id: uses a font the site already serves", (p) => {
    expect(DEMO_FONTS).toContain(p.font);
  });

  test.each(THEME_PRESETS)("$id: linux.css carries the same values", (p) => {
    const block = presetBlock(p.id);
    const quoted = (f: string) => (f === "system-ui" || f === "monospace" ? f : `"${f}"`);
    expect(block).toEqual({
      "--demo-bg": p.bg,
      "--demo-surface": p.surface,
      "--demo-text": p.text,
      "--demo-accent": p.accent,
      "--demo-on-accent": onAccent(p.accent),
      "--demo-font": quoted(p.font),
      "--demo-radius": `${p.radius}px`,
    });
  });

  test("contrast matches the WCAG reference values", () => {
    expect(contrast("#000000", "#ffffff")).toBeCloseTo(21, 5);
    expect(contrast("#777777", "#ffffff")).toBeCloseTo(4.48, 2);
  });
});
