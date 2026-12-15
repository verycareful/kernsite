// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 Sricharan Suresh (github.com/verycareful)

// The hero's trail: copies of the Kern mark, pinned to the right edge and as
// tall as the trail's box (the hero, or a band at its top on narrow screens),
// overlapping by a fixed step. The leftmost mark is the page
// background colour, so the trail fades in from nothing; each mark to its
// right is a step along a colour ramp that ends at the brightest (dark theme)
// or deepest (light theme) Kern tone.

export const MARK_W = 186;
export const MARK_H = 300;

export type Point = readonly [number, number];

// A closed SVG path through the points, in order.
export function pathOf(points: readonly Point[]): string {
  return points.map(([x, y], i) => `${i === 0 ? "M" : "L"}${x} ${y}`).join(" ") + "Z";
}

// The cut mark (with its notch), in a 186 x 300 box. Its first seven points
// run round the right side as the logo's do; the last three are the notch
// cut into its left side.
export const MARK_POINTS: readonly Point[] = [
  [39, 0],
  [131, 0],
  [186, 55],
  [92, 150],
  [186, 245],
  [131, 300],
  [39, 300],
  [94, 245],
  [0, 150],
  [94, 55],
];
export const MARK_PATH = pathOf(MARK_POINTS);

// The Kern app icon's mark, the shape Kern Android's launcher and Kern
// Desktop's icon draw: two navy rects at 45 and 135 degrees on a 1024 x 1024
// field, cropped by the field. These are the corners of that crop.
export const APP_ICON_SIZE = 1024;
export const APP_ICON_POINTS: readonly Point[] = [
  [0, 0],
  [612, 0],
  [789, 177],
  [454, 512],
  [789, 847],
  [612, 1024],
  [0, 1024],
];

const round2 = (v: number) => Math.round(v * 100) / 100;

// The uncut mark used as the logo: the app icon's mark scaled to MARK_H.
export const LOGO_POINTS: readonly Point[] = APP_ICON_POINTS.map(
  ([x, y]) => [round2((x * MARK_H) / APP_ICON_SIZE), round2((y * MARK_H) / APP_ICON_SIZE)] as const
);
export const LOGO_PATH = pathOf(LOGO_POINTS);
export const LOGO_W = Math.max(...LOGO_POINTS.map(([x]) => x));

// The logo as the hero intro first draws it, ready to fold into a mark: its
// right points line up with the mark's, and its straight left side carries a
// point for each point of the mark's notch. The two paths then pair point for
// point, so the browser can morph one into the other.
export const INTRO_LOGO_POINTS: readonly Point[] = [
  ...LOGO_POINTS,
  ...MARK_POINTS.slice(LOGO_POINTS.length).map(([, y]) => [0, y] as const),
].map(([x, y]) => [round2(x + MARK_W - LOGO_W), y] as const);
export const INTRO_LOGO_PATH = pathOf(INTRO_LOGO_POINTS);

// Horizontal distance between neighbouring marks, in mark units.
export const STEP = 112;
// Bends the ramp so most marks sit in the dark (or light) end and the bright
// end is reached only near the right edge.
export const GAMMA = 1.6;
// The most marks ever drawn. MarkTrail.css carries a stagger rule for each.
export const MAX_MARKS = 48;

export const RAMP_DARK = ["#000000", "#0A1028", "#14244F", "#3F5B8B", "#6A85B5", "#DCE4F3"];
export const RAMP_LIGHT = ["#FFFFFF", "#EEF2F9", "#8EA4CB", "#3F5B8B", "#1A2B57", "#010D3A"];

// The size the prerender draws the trail for, before the browser measures.
export const SERVER_SIZE = { width: 1440, height: 720 } as const;

// The smallest number of marks (at least two, at most MAX_MARKS) whose span
// covers the width when the marks are drawn at the given height.
export function markCount(width: number, height: number): number {
  if (width <= 0 || height <= 0) return 2;
  const scale = height / MARK_H;
  const needed = Math.ceil((width / scale - MARK_W) / STEP) + 1;
  return Math.min(MAX_MARKS, Math.max(2, needed));
}

type Rgb = [number, number, number];

function parseHex(hex: string): Rgb {
  return [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as Rgb;
}

function toHex([r, g, b]: Rgb): string {
  return (
    "#" +
    [r, g, b]
      .map((c) => Math.round(c).toString(16).padStart(2, "0"))
      .join("")
      .toUpperCase()
  );
}

// n colours along the ramp. Mark i sits at (i / (n - 1)) ^ gamma of the way
// from the first stop to the last, mixed in sRGB between its two stops.
export function rampColours(stops: readonly string[], n: number, gamma = GAMMA): string[] {
  const last = stops.length - 1;
  if (n <= 1) return [toHex(parseHex(stops[last]!))];
  const rgb = stops.map(parseHex);
  const out: string[] = [];
  for (let i = 0; i < n; i++) {
    const position = (i / (n - 1)) ** gamma * last;
    const lo = Math.min(Math.floor(position), last - 1);
    const t = position - lo;
    const a = rgb[lo]!;
    const b = rgb[lo + 1]!;
    out.push(toHex([0, 1, 2].map((k) => a[k]! + (b[k]! - a[k]!) * t) as Rgb));
  }
  return out;
}

// Width of the drawn trail in mark units, for n marks.
export function trailWidth(n: number): number {
  return (n - 1) * STEP + MARK_W;
}
