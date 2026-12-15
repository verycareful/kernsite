// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 Sricharan Suresh (github.com/verycareful)
import { useEffect, useState, type MouseEvent } from "react";
import { flushSync } from "react-dom";
import {
  DARK_QUERY,
  applyTheme,
  currentTheme,
  followSystem,
  writeStored,
  type Theme,
} from "../lib/theme";

// The new theme spreads out in a circle from the toggle, where the browser
// can draw a view transition and motion is welcome; elsewhere it switches
// at once. The circle grows to the farthest corner of the window.
export function themeReveal(x: number, y: number, width: number, height: number): string[] {
  const radius = Math.ceil(Math.hypot(Math.max(x, width - x), Math.max(y, height - y)));
  return [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`];
}

const REVEAL_MS = 520;

// The server cannot know the visitor's theme, so the first render (and the
// hydration that matches it) names no theme; the label settles after mount.
export function ThemeToggle() {
  const [theme, setTheme] = useState<Theme | null>(null);

  useEffect(() => {
    setTheme(currentTheme());
    const media = window.matchMedia(DARK_QUERY);
    return followSystem(media, (next) => {
      applyTheme(next);
      setTheme(next);
    });
  }, []);

  const toggle = (event: MouseEvent<HTMLButtonElement>) => {
    const next: Theme = currentTheme() === "dark" ? "light" : "dark";
    const commit = () => {
      applyTheme(next);
      writeStored(next);
      flushSync(() => setTheme(next));
    };
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (still || typeof document.startViewTransition !== "function") {
      commit();
      return;
    }
    const box = event.currentTarget.getBoundingClientRect();
    const clipPath = themeReveal(
      box.left + box.width / 2,
      box.top + box.height / 2,
      window.innerWidth,
      window.innerHeight
    );
    const transition = document.startViewTransition(commit);
    transition.ready
      .then(() =>
        document.documentElement.animate(
          { clipPath },
          {
            duration: REVEAL_MS,
            easing: "cubic-bezier(0.4, 0, 0.2, 1)",
            pseudoElement: "::view-transition-new(root)",
          }
        )
      )
      .catch(() => {});
  };

  const label =
    theme === null ? "Switch theme" : `Switch to ${theme === "dark" ? "light" : "dark"} theme`;

  return (
    <button
      type="button"
      className="theme-toggle"
      onClick={toggle}
      aria-label={label}
      title={label}
    >
      <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false">
        <circle className="theme-toggle-disc" cx="12" cy="12" r="5" />
        <path className="theme-toggle-half" d="M12 7a5 5 0 0 1 0 10Z" />
        <path
          className="theme-toggle-rays"
          d="M12 1.5v2.5M12 20v2.5M1.5 12H4M20 12h2.5M4.6 4.6l1.8 1.8M17.6 17.6l1.8 1.8M4.6 19.4l1.8-1.8M17.6 6.4l1.8-1.8"
        />
      </svg>
    </button>
  );
}
