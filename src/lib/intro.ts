// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 Sricharan Suresh (github.com/verycareful)

// The hero intro: the Kern logo appears where the trail's last mark sits,
// folds its left side in to become that mark, and copies of it slide left
// into place one at a time until the trail is laid out; then the hero text
// rises in. It plays once per tab session, and any click, key or scroll
// skips to the end.
//
// INTRO_INIT_SOURCE runs in <head> with the theme script. It marks
// <html data-intro="pending"> when the intro should play, so MarkTrail.css
// can hide the hero before the first paint; if the page's script has not
// taken over after VEIL_MS, it marks the intro done and the hero shows at
// rest. playIntro() takes
// over: "running" while it plays, "done" once it has finished or been
// skipped. Under reduced motion the attribute is never set.
import { MARK_PATH, INTRO_LOGO_PATH } from "./trail";

export const INTRO_KEY = "kernsite-intro";
export const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

// How long the hero may wait hidden for the page's script.
export const VEIL_MS = 1600;

// Where session storage is blocked the intro cannot be remembered, so it
// plays on each load there, as playIntro() expects.
export const INTRO_INIT_SOURCE =
  `(function(){try{if(matchMedia("${REDUCED_MOTION_QUERY}").matches)return}catch(e){return}` +
  `try{if(sessionStorage.getItem("${INTRO_KEY}"))return}catch(e){}` +
  `var d=document.documentElement.dataset;d.intro="pending";` +
  `setTimeout(function(){if(d.intro==="pending")d.intro="done"},${VEIL_MS})})()`;

// Milliseconds.
export const LOGO_IN = 380;
export const MORPH = 420;
export const SPREAD = 650;
export const SPREAD_SPAN = 700;
export const MAX_STAGGER = 60;
export const COPY_START = 1000;
export const COPY_STAGGER = 90;
export const COPY_RISE = 600;
// A page whose script starts later than this shows the hero at once: the
// wait has already been long enough.
export const LATE_START = 1200;

const EASE_OUT = "cubic-bezier(0.16, 1, 0.3, 1)";

// When each copy starts to slide, by its distance k (1 to n - 1) from the
// last mark: the first right after the fold, the rest spread over at most
// SPREAD_SPAN.
export function spreadDelays(n: number): number[] {
  const stagger = n > 2 ? Math.min(MAX_STAGGER, SPREAD_SPAN / (n - 2)) : 0;
  return Array.from({ length: Math.max(0, n - 1) }, (_, i) => LOGO_IN + MORPH + i * stagger);
}

function markShift(k: number, step: number): string {
  return `translateX(${k * step}px)`;
}

// Starts the intro on a drawn trail, if the head script asked for it.
// Returns a function that stops it.
export function playIntro(trail: SVGSVGElement, step: number): () => void {
  const root = document.documentElement;
  if (root.dataset.intro !== "pending") return () => {};
  const done = () => {
    root.dataset.intro = "done";
  };
  if (
    performance.now() > LATE_START ||
    matchMedia(REDUCED_MOTION_QUERY).matches ||
    typeof trail.animate !== "function"
  ) {
    done();
    return () => {};
  }
  try {
    sessionStorage.setItem(INTRO_KEY, "1");
  } catch {
    // Without storage the intro plays on every load; nothing else changes.
  }

  const animations: Animation[] = [];
  const add = (el: Element, keyframes: Keyframe[], options: KeyframeAnimationOptions) =>
    animations.push(el.animate(keyframes, options));

  const canMorph = typeof CSS !== "undefined" && CSS.supports("d", 'path("M0 0")');
  const foldEnd = LOGO_IN + MORPH;

  for (const set of trail.querySelectorAll<SVGGElement>(".trail-marks")) {
    const marks = [...set.querySelectorAll<SVGElement>(".trail-mark")];
    const logo = set.querySelector<SVGPathElement>(".trail-logo");
    const last = marks.at(-1);
    if (!logo || !last) continue;

    add(logo, [{ transform: "scale(0.86)" }, { transform: "none" }], {
      duration: LOGO_IN,
      easing: EASE_OUT,
      fill: "backwards",
    });
    if (canMorph) {
      // The logo folds into the mark, then the mark itself takes its place.
      add(logo, [{ opacity: 0 }, { opacity: 1, offset: LOGO_IN / foldEnd }, { opacity: 1 }], {
        duration: foldEnd,
        fill: "both",
      });
      add(logo, [{ d: `path("${INTRO_LOGO_PATH}")` }, { d: `path("${MARK_PATH}")` }], {
        delay: LOGO_IN,
        duration: MORPH,
        easing: "ease-in-out",
        fill: "both",
      });
      add(last, [{ opacity: 0 }, { opacity: 1 }], {
        delay: foldEnd,
        duration: 1,
        fill: "backwards",
      });
    } else {
      // Where a path cannot morph, the logo fades into the mark instead.
      add(logo, [{ opacity: 0 }, { opacity: 1, offset: LOGO_IN / foldEnd }, { opacity: 0 }], {
        duration: foldEnd,
        fill: "both",
      });
      add(last, [{ opacity: 0 }, { opacity: 1 }], {
        delay: LOGO_IN,
        duration: MORPH,
        fill: "backwards",
      });
    }

    // Each copy starts under the last mark and slides left to its place.
    const delays = spreadDelays(marks.length);
    for (let k = 1; k < marks.length; k++) {
      const mark = marks[marks.length - 1 - k]!;
      add(
        mark,
        [
          { transform: markShift(k, step), opacity: 0 },
          { opacity: 1, offset: 0.12 },
          { transform: "none", opacity: 1 },
        ],
        { delay: delays[k - 1], duration: SPREAD, easing: EASE_OUT, fill: "backwards" }
      );
    }
  }

  const hero = trail.parentElement;
  const copy = hero ? [...hero.querySelectorAll(".hero-copy > *, .hero-foot")] : [];
  copy.forEach((el, i) =>
    add(
      el,
      [
        { transform: "translateY(14px)", opacity: 0 },
        { transform: "none", opacity: 1 },
      ],
      {
        delay: COPY_START + i * COPY_STAGGER,
        duration: COPY_RISE,
        easing: EASE_OUT,
        fill: "backwards",
      }
    )
  );

  root.dataset.intro = "running";

  const skipEvents = ["pointerdown", "keydown", "wheel", "touchstart", "scroll"] as const;
  const skip = () => {
    for (const a of animations) a.finish();
  };
  const unlisten = () => {
    for (const type of skipEvents) window.removeEventListener(type, skip, true);
  };
  for (const type of skipEvents)
    window.addEventListener(type, skip, { capture: true, passive: true });

  let stopped = false;
  void Promise.all(animations.map((a) => a.finished)).then(
    () => {
      if (stopped) return;
      unlisten();
      done();
    },
    () => {}
  );

  return () => {
    stopped = true;
    unlisten();
    for (const a of animations) a.cancel();
    done();
  };
}
