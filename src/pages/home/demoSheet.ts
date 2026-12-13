// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 Sricharan Suresh (github.com/verycareful)

// The phone demo's spreadsheet, modelled on Kern's spreadsheet editor: plain
// cells hold text, and a formula cell shows the value cached in the file. Kern
// does not calculate formulas, so that value stays as it was saved whatever
// the other cells hold, and the demo keeps the formula cell read-only.

export const DEMO_FILE = "budget.xlsx";
export const DEMO_PATH = `/Download/${DEMO_FILE}`;
export const SAVED_MESSAGE = `Saved to ${DEMO_PATH}`;

export type DemoCell = { value: string; formula?: string };

export const COLUMNS = ["A", "B"] as const;
export const ROW_COUNT = 5;

export const INITIAL_SHEET: DemoCell[][] = [
  [{ value: "Item" }, { value: "Amount" }],
  [{ value: "Rent" }, { value: "900" }],
  [{ value: "Food" }, { value: "85" }],
  [{ value: "Travel" }, { value: "40" }],
  [{ value: "Total" }, { value: "1025", formula: "=SUM(B2:B4)" }],
];

export type Position = { row: number; col: number };

export function cellRef({ row, col }: Position): string {
  return `${COLUMNS[col]}${row + 1}`;
}

export function move(pos: Position, key: string): Position {
  const clamp = (n: number, max: number) => Math.min(Math.max(n, 0), max - 1);
  switch (key) {
    case "ArrowUp":
      return { ...pos, row: clamp(pos.row - 1, ROW_COUNT) };
    case "ArrowDown":
      return { ...pos, row: clamp(pos.row + 1, ROW_COUNT) };
    case "ArrowLeft":
      return { ...pos, col: clamp(pos.col - 1, COLUMNS.length) };
    case "ArrowRight":
      return { ...pos, col: clamp(pos.col + 1, COLUMNS.length) };
    default:
      return pos;
  }
}

export function cellAt(sheet: DemoCell[][], pos: Position): DemoCell {
  const cell = sheet[pos.row]?.[pos.col];
  if (!cell) throw new RangeError(`no cell ${cellRef(pos)}`);
  return cell;
}

export function isEditable(sheet: DemoCell[][], pos: Position): boolean {
  return cellAt(sheet, pos).formula === undefined;
}

// A new sheet with one cell's text replaced; formula cells are left as they are.
export function setCell(sheet: DemoCell[][], pos: Position, value: string): DemoCell[][] {
  if (!isEditable(sheet, pos)) return sheet;
  return sheet.map((row, r) =>
    r === pos.row ? row.map((cell, c) => (c === pos.col ? { value } : cell)) : row
  );
}
