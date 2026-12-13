// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 Sricharan Suresh (github.com/verycareful)
import { useState } from "react";
import { THEME_PRESETS, type PresetId } from "../../data/themePresets";

const SIDEBAR = ["Home", "Documents", "Downloads", "Pictures", "Trash"];
const HERE = "Documents";
const FILES: [string, string][] = [
  ["Receipts", "folder"],
  ["notes.md", "4 KB"],
  ["report.pdf", "1.2 MB"],
  ["todo.txt", "1 KB"],
];

// Kern Desktop's window in miniature (toolbar, sidebar, folder list) under
// one of the presets. The choices are plain radio buttons, so arrow keys and
// Tab work without any script; the script only moves the preset.
export function ThemeDemo() {
  const [preset, setPreset] = useState<PresetId>(THEME_PRESETS[0]!.id);
  return (
    <figure className="theme-demo" aria-labelledby="theme-caption">
      <fieldset className="theme-choices">
        <legend>System theme</legend>
        {THEME_PRESETS.map((p) => (
          <label key={p.id}>
            <input
              type="radio"
              name="theme-preset"
              value={p.id}
              checked={preset === p.id}
              onChange={() => setPreset(p.id)}
            />
            {p.label}
          </label>
        ))}
      </fieldset>
      <div className="theme-window" data-preset={preset} aria-hidden="true">
        <div className="theme-toolbar">
          <span className="theme-crumb">Home / {HERE}</span>
          <span className="theme-tool">New folder</span>
        </div>
        <div className="theme-body">
          <ul className="theme-sidebar">
            {SIDEBAR.map((name) => (
              <li key={name} className={name === HERE ? "theme-here" : undefined}>
                {name}
              </li>
            ))}
          </ul>
          <ul className="theme-files">
            {FILES.map(([name, size]) => (
              <li key={name}>
                <span>{name}</span>
                <span>{size}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <figcaption id="theme-caption">
        An illustration: Kern takes its colours, fonts and corners from your desktop theme.
      </figcaption>
    </figure>
  );
}
