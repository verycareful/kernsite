// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 Sricharan Suresh (github.com/verycareful)
import { useState } from "react";
import { Logo } from "../../components/MarkTrail";
import { THEME_PRESETS, type PresetId } from "../../data/themePresets";
import { DemoIcon, type IconName } from "./demoIcons";

type Place = { name: string; icon: IconName };

const PLACES: Place[] = [
  { name: "Home", icon: "home" },
  { name: "Documents", icon: "document" },
  { name: "Downloads", icon: "download" },
  { name: "Desktop", icon: "desktop" },
  { name: "Music", icon: "music" },
  { name: "Pictures", icon: "picture" },
];
const VOLUMES: Place[] = [{ name: "LINUX", icon: "drive" }];
const HERE = "Home";
const USER = "you";

type Row = { name: string; type: string; modified: string };

const FILES: Row[] = [
  { name: "Desktop", type: "Folder", modified: "Nov 10 19:07" },
  { name: "Documents", type: "Folder", modified: "Sep 10 1:28" },
  { name: "Downloads", type: "Folder", modified: "Today 20:44" },
  { name: "Music", type: "Folder", modified: "Sep 10 1:28" },
  { name: "Pictures", type: "Folder", modified: "Sep 11 17:42" },
  { name: "budget.xlsx", type: "XLSX", modified: "Dec 2 18:10" },
  { name: "notes.md", type: "MD", modified: "Yesterday 9:15" },
];
const SELECTED = "Documents";

function PlaceList({ places }: { places: Place[] }) {
  return (
    <ul className="theme-places">
      {places.map((p) => (
        <li key={p.name} className={p.name === HERE ? "theme-here" : undefined}>
          <DemoIcon name={p.icon} />
          {p.name}
        </li>
      ))}
    </ul>
  );
}

// Kern Desktop's window in miniature, laid out as the app is: places and
// volumes down the left, then tabs, toolbar, the path, the file list with its
// columns, and the status bar, under one of the presets. The choices are plain radio buttons, so arrow keys and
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
        <div className="theme-sidebar">
          <span className="theme-brand">
            <Logo size={14} />
            kern
          </span>
          <span className="theme-label">Places</span>
          <PlaceList places={PLACES} />
          <span className="theme-label">Volumes</span>
          <PlaceList places={VOLUMES} />
        </div>
        <div className="theme-main">
          <div className="theme-tabs">
            <span className="theme-tab">
              <DemoIcon name="folder" />
              {USER}
              <DemoIcon name="close" />
            </span>
            <DemoIcon name="plus" />
            <span className="theme-spacer" />
            <DemoIcon name="settings" />
          </div>
          <div className="theme-tools">
            <DemoIcon name="back" />
            <DemoIcon name="forward" />
            <DemoIcon name="up" />
            <span className="theme-rule" />
            <DemoIcon name="newFolder" />
            <DemoIcon name="search" />
            <span className="theme-rule" />
            <span className="theme-on">
              <DemoIcon name="list" />
            </span>
            <DemoIcon name="grid" />
          </div>
          <div className="theme-path">
            / home <span className="theme-chevron">›</span> <b>{USER}</b>
          </div>
          <table className="theme-files">
            <thead>
              <tr>
                <th>Name</th>
                <th>Type</th>
                <th>Modified</th>
              </tr>
            </thead>
            <tbody>
              {FILES.map((f) => (
                <tr key={f.name} className={f.name === SELECTED ? "theme-selected" : undefined}>
                  <td>
                    <span className="theme-name">
                      <span className="theme-badge">
                        <DemoIcon name={f.type === "Folder" ? "folder" : "file"} />
                      </span>
                      {f.name}
                    </span>
                  </td>
                  <td>{f.type}</td>
                  <td>{f.modified}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="theme-status">
            <span>/home/{USER}</span>
            <span>{FILES.length} items</span>
          </div>
        </div>
      </div>
      <figcaption id="theme-caption">
        An illustration: Kern takes its colours, fonts and corners from your desktop theme.
      </figcaption>
    </figure>
  );
}
