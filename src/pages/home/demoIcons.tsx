// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 Sricharan Suresh (github.com/verycareful)

// Line icons for the Linux theme demo, drawn on a 24 unit grid in the style
// of Kern Desktop's own: 2 unit strokes, round ends, no fill. Each is a list
// of path data so the whole set is one small component.

const circle = (cx: number, cy: number, r: number) =>
  `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;
const rect = (x: number, y: number, w: number, h: number, r = 2) =>
  `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}` +
  `h${-(w - 2 * r)}a${r} ${r} 0 0 1 ${-r} ${-r}v${-(h - 2 * r)}a${r} ${r} 0 0 1 ${r} ${-r}z`;

const FOLDER = "M4 20h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-8l-2-3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2z";
const PAGE = "M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6";

export const ICONS = {
  home: ["M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"],
  document: [PAGE, "M8 13h8M8 17h8"],
  download: ["M12 3v12M7 10l5 5 5-5M5 21h14"],
  desktop: [rect(2, 3, 20, 14), "M8 21h8M12 17v4"],
  music: ["M9 18V5l12-2v13", circle(6, 18, 3), circle(18, 16, 3)],
  picture: [rect(3, 3, 18, 18), circle(9, 9, 2), "m21 15-5-5L5 21"],
  drive: ["M22 12H2l3.5-7h13zM2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6M6 16h.01M10 16h.01"],
  trash: ["M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"],
  folder: [FOLDER],
  file: [PAGE],
  close: ["M18 6 6 18M6 6l12 12"],
  plus: ["M12 5v14M5 12h14"],
  back: ["M19 12H5M12 19l-7-7 7-7"],
  forward: ["M5 12h14M12 5l7 7-7 7"],
  up: ["M12 19V5M5 12l7-7 7 7"],
  newFolder: [FOLDER, "M12 10v6M9 13h6"],
  search: [circle(11, 11, 8), "m21 21-4.3-4.3"],
  list: ["M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"],
  grid: [rect(3, 3, 7, 7, 1), rect(14, 3, 7, 7, 1), rect(3, 14, 7, 7, 1), rect(14, 14, 7, 7, 1)],
  settings: [circle(12, 12, 3), circle(12, 12, 8), "M12 2v2M12 20v2M2 12h2M20 12h2"],
} as const;

export type IconName = keyof typeof ICONS;

export function DemoIcon({ name }: { name: IconName }) {
  return (
    <svg
      className="theme-icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {ICONS[name].map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}
