// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 Sricharan Suresh (github.com/verycareful)
import { useEffect, useRef, useState, type KeyboardEvent, type MouseEvent } from "react";
import {
  cellAt,
  cellRef,
  COLUMNS,
  DEMO_FILE,
  INITIAL_SHEET,
  isEditable,
  move,
  SAVED_MESSAGE,
  setCell,
  type Position,
} from "./demoSheet";

const START: Position = { row: 1, col: 1 };
const ARROWS = new Set(["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"]);
const isPrintable = (e: KeyboardEvent) =>
  e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey;

// Kern's spreadsheet editor on a phone, drawn in markup: a grid with roving
// focus (arrows move, typing replaces the cell, Enter or Tab keeps the edit,
// Escape drops it), the cell bar above it and a Save button. A click or tap
// opens a cell with its text selected, so a phone's own keyboard can replace
// it. Saving writes nothing anywhere; it only says where Kern would save the
// file.
export function PhoneDemo() {
  const [sheet, setSheet] = useState(INITIAL_SHEET);
  const [pos, setPos] = useState(START);
  const [draft, setDraft] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);
  const [status, setStatus] = useState("");
  // Set on each save so home.css can flash the Save button; cleared when the
  // flash ends.
  const [saved, setSaved] = useState(false);
  const cells = useRef(new Map<string, HTMLTableCellElement>());
  const editor = useRef<HTMLInputElement>(null);
  const moved = useRef(false);
  const selectOnOpen = useRef(false);

  const selected = cellAt(sheet, pos);
  const ref = cellRef(pos);

  useEffect(() => {
    if (draft !== null) {
      editor.current?.focus();
      if (selectOnOpen.current) editor.current?.select();
    } else if (moved.current) cells.current.get(ref)?.focus();
    moved.current = false;
    selectOnOpen.current = false;
  }, [draft, ref]);

  function commit() {
    if (draft === null) return;
    if (draft !== selected.value) {
      setSheet(setCell(sheet, pos, draft));
      setDirty(true);
      setStatus("");
    }
    setDraft(null);
  }

  function onCellKey(e: KeyboardEvent<HTMLTableCellElement>) {
    // Keys typed into the cell's editor bubble here too; the editor owns them.
    if (e.target !== e.currentTarget) return;
    if (ARROWS.has(e.key)) {
      e.preventDefault();
      moved.current = true;
      setPos(move(pos, e.key));
    } else if (isPrintable(e) && isEditable(sheet, pos)) {
      e.preventDefault();
      setDraft(e.key);
    } else if ((e.key === "Enter" || e.key === "F2") && isEditable(sheet, pos)) {
      e.preventDefault();
      setDraft(selected.value);
    }
  }

  function onCellClick(e: MouseEvent<HTMLTableCellElement>, here: Position) {
    // A click inside the open editor places the caret; it does not reopen it.
    if (e.target !== e.currentTarget) return;
    setPos(here);
    if (isEditable(sheet, here)) {
      selectOnOpen.current = true;
      setDraft(cellAt(sheet, here).value);
    }
  }

  function onEditorKey(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter") {
      e.preventDefault();
      commit();
      moved.current = true;
      setPos(move(pos, "ArrowDown"));
    } else if (e.key === "Escape") {
      e.preventDefault();
      moved.current = true;
      setDraft(null);
    }
  }

  function save() {
    commit();
    setDirty(false);
    setStatus(SAVED_MESSAGE);
    setSaved(true);
  }

  return (
    <figure className="phone" aria-labelledby="phone-caption">
      <div className="phone-screen">
        <div className="phone-topbar">
          <span className="phone-title">
            {DEMO_FILE}
            {dirty ? <span className="phone-dirty"> (edited)</span> : null}
          </span>
          <button
            type="button"
            className={saved ? "phone-save is-saved" : "phone-save"}
            onClick={save}
            onAnimationEnd={() => setSaved(false)}
          >
            Save
          </button>
        </div>
        <div className="phone-cellbar" aria-hidden="true">
          <span className="phone-ref">{ref}</span>
          <span className="phone-eq">=</span>
          <span className="phone-value">
            {selected.formula ?? (selected.value === "" ? "Empty cell" : selected.value)}
          </span>
        </div>
        <table className="phone-grid" role="grid" aria-label={`${DEMO_FILE}, Sheet1`}>
          <thead>
            <tr>
              <td className="phone-corner" />
              {COLUMNS.map((c) => (
                <th key={c} scope="col">
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {sheet.map((row, r) => (
              <tr key={r}>
                <th scope="row">{r + 1}</th>
                {row.map((cell, c) => {
                  const here = { row: r, col: c };
                  const name = cellRef(here);
                  const isSelected = r === pos.row && c === pos.col;
                  const classes = ["phone-cell"];
                  if (isSelected) classes.push("phone-selected");
                  if (cell.formula) classes.push("phone-formula");
                  return (
                    <td
                      key={name}
                      ref={(el) => {
                        if (el) cells.current.set(name, el);
                      }}
                      className={classes.join(" ")}
                      role="gridcell"
                      tabIndex={isSelected ? 0 : -1}
                      aria-selected={isSelected}
                      aria-label={`${name}: ${cell.value}${cell.formula ? `, formula ${cell.formula}` : ""}`}
                      data-cell={name}
                      onFocus={() => setPos(here)}
                      onClick={(e) => onCellClick(e, here)}
                      onKeyDown={onCellKey}
                    >
                      {isSelected && draft !== null ? (
                        <input
                          ref={editor}
                          className="phone-editor"
                          aria-label={`Edit ${name}`}
                          value={draft}
                          onChange={(e) => setDraft(e.target.value)}
                          onKeyDown={onEditorKey}
                          onBlur={commit}
                        />
                      ) : (
                        cell.value
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
        <p className="phone-status" role="status" aria-live="polite">
          {status}
        </p>
      </div>
      <figcaption id="phone-caption">
        Try it: pick a cell, type a number, then Save. The total is a formula; Kern shows the value
        saved in the file.
      </figcaption>
    </figure>
  );
}
