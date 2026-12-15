// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 Sricharan Suresh (github.com/verycareful)
// @vitest-environment jsdom
import { afterEach, describe, expect, test, vi } from "vitest";
import {
  INTRO_INIT_SOURCE,
  INTRO_KEY,
  LATE_START,
  LOGO_IN,
  MORPH,
  SPREAD_SPAN,
  VEIL_MS,
  playIntro,
  spreadDelays,
} from "./intro";
import { STEP } from "./trail";

function storage(stored: string | null) {
  const items = new Map<string, string>(stored === null ? [] : [[INTRO_KEY, stored]]);
  return {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => void items.set(key, value),
    items,
  };
}

afterEach(() => {
  delete document.documentElement.dataset.intro;
  vi.unstubAllGlobals();
});

describe("INTRO_INIT_SOURCE", () => {
  function runWith(stored: string | null, reduced: boolean) {
    vi.stubGlobal("matchMedia", () => ({ matches: reduced }));
    vi.stubGlobal("sessionStorage", storage(stored));
    new Function(INTRO_INIT_SOURCE)();
    return document.documentElement.dataset.intro;
  }

  test("asks for the intro on the first load of a tab session", () => {
    expect(runWith(null, false)).toBe("pending");
  });
  test("shows the hero anyway if the page's script has not taken over in time", () => {
    vi.useFakeTimers();
    expect(runWith(null, false)).toBe("pending");
    vi.advanceTimersByTime(VEIL_MS);
    expect(document.documentElement.dataset.intro).toBe("done");
    vi.useRealTimers();
  });
  test("leaves a running intro alone when that time comes", () => {
    vi.useFakeTimers();
    runWith(null, false);
    document.documentElement.dataset.intro = "running";
    vi.advanceTimersByTime(VEIL_MS);
    expect(document.documentElement.dataset.intro).toBe("running");
    vi.useRealTimers();
  });
  test("leaves it out once it has played, and under reduced motion", () => {
    expect(runWith("1", false)).toBeUndefined();
    expect(runWith(null, true)).toBeUndefined();
  });
  test("still plays where session storage is blocked", () => {
    vi.stubGlobal("matchMedia", () => ({ matches: false }));
    vi.stubGlobal("sessionStorage", {
      getItem: () => {
        throw new Error("blocked");
      },
    });
    new Function(INTRO_INIT_SOURCE)();
    expect(document.documentElement.dataset.intro).toBe("pending");
  });
  test("leaves it out where the motion preference cannot be read", () => {
    vi.stubGlobal("matchMedia", () => {
      throw new Error("unsupported");
    });
    vi.stubGlobal("sessionStorage", storage(null));
    new Function(INTRO_INIT_SOURCE)();
    expect(document.documentElement.dataset.intro).toBeUndefined();
  });
  test("is one line", () => {
    expect(INTRO_INIT_SOURCE).not.toMatch(/\n/);
    expect(INTRO_INIT_SOURCE).toContain(INTRO_KEY);
  });
});

describe("spreadDelays", () => {
  test("starts the first copy right after the fold", () => {
    expect(spreadDelays(5)[0]).toBe(LOGO_IN + MORPH);
  });
  test("has one delay per copy, in order, within the spread", () => {
    for (const n of [2, 3, 8, 48]) {
      const delays = spreadDelays(n);
      expect(delays).toHaveLength(n - 1);
      for (let i = 1; i < delays.length; i++) expect(delays[i]).toBeGreaterThan(delays[i - 1]!);
      expect(delays.at(-1)! - delays[0]!).toBeLessThanOrEqual(SPREAD_SPAN);
    }
  });
  test("has no copies for a single mark", () => {
    expect(spreadDelays(1)).toEqual([]);
  });
});

describe("playIntro", () => {
  function trail(): SVGSVGElement {
    return document.createElementNS("http://www.w3.org/2000/svg", "svg");
  }

  test("does nothing unless the head script asked for it", () => {
    playIntro(trail(), STEP);
    expect(document.documentElement.dataset.intro).toBeUndefined();
  });
  test("shows the hero at once when its script starts late", () => {
    vi.stubGlobal("matchMedia", () => ({ matches: false }));
    vi.spyOn(performance, "now").mockReturnValue(LATE_START + 1);
    document.documentElement.dataset.intro = "pending";
    playIntro(trail(), STEP);
    expect(document.documentElement.dataset.intro).toBe("done");
    vi.restoreAllMocks();
  });
  test("shows the hero at once where nothing can animate", () => {
    vi.stubGlobal("matchMedia", () => ({ matches: false }));
    vi.spyOn(performance, "now").mockReturnValue(0);
    document.documentElement.dataset.intro = "pending";
    const svg = trail();
    Object.defineProperty(svg, "animate", { value: undefined });
    playIntro(svg, STEP);
    expect(document.documentElement.dataset.intro).toBe("done");
    vi.restoreAllMocks();
  });
});
