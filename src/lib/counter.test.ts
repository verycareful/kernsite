// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 Sricharan Suresh (github.com/verycareful)
import { describe, expect, test } from "vitest";
import { countAfter, watchRequests, type CounterEnv } from "./counter";

describe("countAfter", () => {
  test("counts only entries that started after the mark", () => {
    expect(countAfter([{ startTime: 5 }, { startTime: 20 }], 10)).toBe(1);
  });

  test("no entries is 0", () => {
    expect(countAfter([], 0)).toBe(0);
  });
});

// A stand-in browser: the test fires load, pageshow and resource entries.
function fakeEnv(state: DocumentReadyState = "loading") {
  const listeners = new Map<string, Set<(event: Event) => void>>();
  let callback: ((entries: { startTime: number }[]) => void) | null = null;
  let clock = 100;
  const observed: { type: string; buffered: boolean }[] = [];
  const env: CounterEnv = {
    target: {
      addEventListener: ((type: string, fn: (event: Event) => void) => {
        if (!listeners.has(type)) listeners.set(type, new Set());
        listeners.get(type)!.add(fn);
      }) as Window["addEventListener"],
      removeEventListener: ((type: string, fn: (event: Event) => void) => {
        listeners.get(type)?.delete(fn);
      }) as Window["removeEventListener"],
    },
    readyState: () => state,
    fontsReady: () => Promise.resolve(),
    now: () => clock,
    observe: (cb) => {
      callback = cb;
      return { observe: (options) => observed.push(options), disconnect: () => (callback = null) };
    },
  };
  const fire = (type: string, event: object = {}) => {
    for (const fn of [...(listeners.get(type) ?? [])]) fn(event as Event);
  };
  return {
    env,
    observed,
    load: () => {
      state = "complete";
      fire("load");
    },
    request: (...startTimes: number[]) =>
      callback?.(startTimes.map((startTime) => ({ startTime }))),
    pageshow: (persisted: boolean) => fire("pageshow", { persisted }),
    tick: (ms: number) => (clock += ms),
    observing: () => callback !== null,
  };
}

const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

describe("watchRequests", () => {
  test("waits for load, then reports 0 and counts later requests", async () => {
    const fake = fakeEnv();
    const seen: number[] = [];
    watchRequests((n) => seen.push(n), fake.env);
    await settle();
    expect(seen).toEqual([]);
    fake.load();
    await settle();
    expect(seen).toEqual([0]);
    expect(fake.observed).toEqual([{ type: "resource", buffered: true }]);
    // Buffered entries from before the mark do not count.
    fake.request(10, 50);
    expect(seen).toEqual([0]);
    fake.tick(10);
    fake.request(105);
    fake.request(106, 107);
    expect(seen).toEqual([0, 1, 3]);
  });

  test("a back/forward cache restore keeps the count", async () => {
    const fake = fakeEnv("complete");
    const seen: number[] = [];
    watchRequests((n) => seen.push(n), fake.env);
    await settle();
    fake.request(150);
    fake.pageshow(false);
    fake.pageshow(true);
    expect(seen).toEqual([0, 1, 1]);
  });

  test("stopping disconnects the observer", async () => {
    const fake = fakeEnv("complete");
    const stop = watchRequests(() => {}, fake.env);
    await settle();
    expect(fake.observing()).toBe(true);
    stop();
    expect(fake.observing()).toBe(false);
  });

  test("stopped before load, it never starts", async () => {
    const fake = fakeEnv();
    const seen: number[] = [];
    watchRequests((n) => seen.push(n), fake.env)();
    fake.load();
    await settle();
    expect(seen).toEqual([]);
    expect(fake.observing()).toBe(false);
  });
});
