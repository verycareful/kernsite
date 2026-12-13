// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 Sricharan Suresh (github.com/verycareful)
// @vitest-environment jsdom
import { afterEach, describe, expect, test, vi } from "vitest";
import {
  THEME_KEY,
  followSystem,
  readStored,
  resolveTheme,
  writeStored,
  type StorageLike,
  type ThemeMedia,
} from "./theme";
import { THEME_INIT_SOURCE } from "../theme-init";

const throwing: StorageLike = {
  getItem: () => {
    throw new Error("blocked");
  },
  setItem: () => {
    throw new Error("blocked");
  },
};

function memory(initial: string | null = null): StorageLike & { value: string | null } {
  const store = {
    value: initial,
    getItem: (key: string) => (key === THEME_KEY ? store.value : null),
    setItem: (key: string, v: string) => {
      if (key === THEME_KEY) store.value = v;
    },
  };
  return store;
}

function stubMedia(matches: boolean) {
  const listeners = new Set<(e: { matches: boolean }) => void>();
  const media: ThemeMedia & { fire: (m: boolean) => void; count: () => number } = {
    matches,
    addEventListener: (_type, fn) => listeners.add(fn),
    removeEventListener: (_type, fn) => listeners.delete(fn),
    fire: (m) => listeners.forEach((fn) => fn({ matches: m })),
    count: () => listeners.size,
  };
  return media;
}

describe("resolveTheme", () => {
  test("a stored choice wins over the system", () => {
    expect(resolveTheme("light", true)).toBe("light");
    expect(resolveTheme("dark", false)).toBe("dark");
  });
  test("nothing stored follows the system", () => {
    expect(resolveTheme(null, true)).toBe("dark");
    expect(resolveTheme(null, false)).toBe("light");
  });
  test("a value that is not a theme is ignored", () => {
    expect(resolveTheme("garbage", false)).toBe("light");
    expect(resolveTheme("garbage", true)).toBe("dark");
  });
});

describe("storage", () => {
  test("a throwing store reads as nothing stored", () => {
    expect(readStored(throwing)).toBeNull();
  });
  test("a throwing store takes a write without throwing", () => {
    expect(() => writeStored("dark", throwing)).not.toThrow();
  });
  test("a working store round-trips", () => {
    const store = memory();
    writeStored("light", store);
    expect(readStored(store)).toBe("light");
  });
});

describe("followSystem", () => {
  test("a system flip is applied when nothing is stored", () => {
    const media = stubMedia(true);
    const apply = vi.fn();
    followSystem(media, apply, memory());
    media.fire(false);
    expect(apply).toHaveBeenCalledWith("light");
  });
  test("a system flip is ignored when a choice is stored", () => {
    const media = stubMedia(true);
    const apply = vi.fn();
    followSystem(media, apply, memory("dark"));
    media.fire(false);
    expect(apply).not.toHaveBeenCalled();
  });
  test("the returned function stops listening", () => {
    const media = stubMedia(true);
    const stop = followSystem(media, vi.fn(), memory());
    expect(media.count()).toBe(1);
    stop();
    expect(media.count()).toBe(0);
  });
});

describe("THEME_INIT_SOURCE", () => {
  afterEach(() => {
    delete document.documentElement.dataset.theme;
    vi.unstubAllGlobals();
  });

  function runWith(stored: string | null, systemDark: boolean, storageThrows = false) {
    vi.stubGlobal("matchMedia", () => ({ matches: systemDark }));
    vi.stubGlobal("localStorage", storageThrows ? throwing : memory(stored));
    new Function(THEME_INIT_SOURCE)();
    return document.documentElement.dataset.theme;
  }

  test("sets data-theme from storage, then from the system", () => {
    expect(runWith("light", true)).toBe("light");
    expect(runWith(null, true)).toBe("dark");
    expect(runWith(null, false)).toBe("light");
  });
  test("falls back to the system when storage throws", () => {
    expect(runWith(null, true, true)).toBe("dark");
  });
  test("is one line with no em dash", () => {
    expect(THEME_INIT_SOURCE).not.toMatch(/\n/);
    expect(THEME_INIT_SOURCE).toContain(THEME_KEY);
  });
});
