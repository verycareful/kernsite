// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 Sricharan Suresh (github.com/verycareful)

// The looks the Linux theme demo switches between, standing in for the system
// themes Kern Desktop takes its colours, fonts and corner radius from. The
// page applies them through classes in linux.css, since the CSP allows no
// inline style; themePresets.test.ts keeps that file and this list in step.

export type PresetId = "tiling-dark" | "gnome-light" | "warm" | "high-contrast";

export type ThemePreset = {
  id: PresetId;
  label: string;
  bg: string;
  surface: string;
  text: string;
  accent: string;
  font: string;
  radius: number;
};

// The families the site already serves, plus the generic ones, so a preset
// never downloads a font.
export const DEMO_FONTS = [
  "Outfit",
  "Quicksand",
  "IBM Plex Mono",
  "Sora",
  "system-ui",
  "monospace",
] as const;

export const THEME_PRESETS: ThemePreset[] = [
  {
    id: "tiling-dark",
    label: "Tiling, dark",
    bg: "#0f1115",
    surface: "#181b21",
    text: "#e6e8ee",
    accent: "#6c9ef8",
    font: "IBM Plex Mono",
    radius: 0,
  },
  {
    id: "gnome-light",
    label: "GNOME, light",
    bg: "#fafafb",
    surface: "#ffffff",
    text: "#1f1f23",
    accent: "#1c71d8",
    font: "system-ui",
    radius: 12,
  },
  {
    id: "warm",
    label: "Warm",
    bg: "#f6efe4",
    surface: "#fffaf2",
    text: "#3b2f25",
    accent: "#a0522d",
    font: "Sora",
    radius: 8,
  },
  {
    id: "high-contrast",
    label: "High contrast",
    bg: "#000000",
    surface: "#000000",
    text: "#ffffff",
    accent: "#ffd700",
    font: "Outfit",
    radius: 6,
  },
];

function channel(hex: string, at: number): number {
  const v = parseInt(hex.slice(at, at + 2), 16) / 255;
  return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
}

// WCAG 2 relative luminance of a #rrggbb colour.
export function luminance(hex: string): number {
  return 0.2126 * channel(hex, 1) + 0.7152 * channel(hex, 3) + 0.0722 * channel(hex, 5);
}

export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}

// Text drawn on the accent: white or black, whichever reads better.
export function onAccent(accent: string): "#ffffff" | "#000000" {
  return contrast(accent, "#ffffff") >= contrast(accent, "#000000") ? "#ffffff" : "#000000";
}
