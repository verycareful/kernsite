// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 Sricharan Suresh (github.com/verycareful)

// The site's light and dark themes. <html data-theme> drives every colour in
// tokens.css. A choice made with the toggle is kept in localStorage; with no
// choice kept, the page follows the system setting, live.

export type Theme = "dark" | "light";
export const THEME_KEY = "kernsite-theme";
export const DARK_QUERY = "(prefers-color-scheme: dark)";

export type StorageLike = Pick<Storage, "getItem" | "setItem">;

export type ThemeMedia = {
  matches: boolean;
  addEventListener(type: "change", fn: (e: { matches: boolean }) => void): void;
  removeEventListener(type: "change", fn: (e: { matches: boolean }) => void): void;
};

export function isTheme(value: unknown): value is Theme {
  return value === "dark" || value === "light";
}

export function resolveTheme(stored: string | null, systemDark: boolean): Theme {
  if (isTheme(stored)) return stored;
  return systemDark ? "dark" : "light";
}

// Reading localStorage itself can throw (blocked storage, some private
// modes), so the default store is looked up inside the guard.
function defaultStorage(): StorageLike {
  return globalThis.localStorage;
}

export function readStored(storage?: StorageLike): string | null {
  try {
    return (storage ?? defaultStorage()).getItem(THEME_KEY);
  } catch {
    return null;
  }
}

export function writeStored(theme: Theme, storage?: StorageLike): void {
  try {
    (storage ?? defaultStorage()).setItem(THEME_KEY, theme);
  } catch {
    // Storage is unavailable: the choice lasts for this page only.
  }
}

export function currentTheme(): Theme {
  const value = document.documentElement.dataset.theme;
  return isTheme(value) ? value : "dark";
}

export function applyTheme(theme: Theme): void {
  document.documentElement.dataset.theme = theme;
}

// Applies each system change while no choice is stored. Returns a function
// that stops listening.
export function followSystem(
  media: ThemeMedia,
  apply: (theme: Theme) => void,
  storage?: StorageLike
): () => void {
  const onChange = (e: { matches: boolean }) => {
    if (isTheme(readStored(storage))) return;
    apply(e.matches ? "dark" : "light");
  };
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}
