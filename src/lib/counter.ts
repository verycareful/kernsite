// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 Sricharan Suresh (github.com/verycareful)

// Counts the requests the page makes after it has finished loading, from the
// browser's own resource timing entries. The page itself makes none, so the
// count is 0 unless something else (an extension, or a fault in this site)
// fetches. The count is never reset: a page restored from the back/forward
// cache keeps the number it had.

type Entry = { startTime: number };

export function countAfter(entries: readonly Entry[], since: number): number {
  return entries.filter((entry) => entry.startTime > since).length;
}

type ObserverLike = {
  observe(options: { type: string; buffered: boolean }): void;
  disconnect(): void;
};

// What watchRequests needs from the browser, so tests can stand in for it.
export type CounterEnv = {
  target: Pick<Window, "addEventListener" | "removeEventListener">;
  readyState: () => DocumentReadyState;
  fontsReady: () => Promise<unknown>;
  now: () => number;
  observe: (callback: (entries: Entry[]) => void) => ObserverLike | null;
};

export function browserEnv(): CounterEnv {
  return {
    target: window,
    readyState: () => document.readyState,
    fontsReady: () => document.fonts?.ready ?? Promise.resolve(),
    now: () => performance.now(),
    observe: (callback) =>
      typeof PerformanceObserver === "undefined"
        ? null
        : new PerformanceObserver((list) => callback(list.getEntries())),
  };
}

function loaded(env: CounterEnv): Promise<void> {
  if (env.readyState() === "complete") return Promise.resolve();
  return new Promise((resolve) => {
    const done = () => {
      env.target.removeEventListener("load", done);
      resolve();
    };
    env.target.addEventListener("load", done);
  });
}

// Calls onChange(0) once the page and its fonts have loaded, then with the
// running total after every request. Returns a function that stops it.
export function watchRequests(
  onChange: (count: number) => void,
  env: CounterEnv = browserEnv()
): () => void {
  let stopped = false;
  let count = 0;
  let observer: ObserverLike | null = null;

  const restored = (event: Event) => {
    if ((event as PageTransitionEvent).persisted) onChange(count);
  };

  void (async () => {
    await loaded(env);
    await env.fontsReady();
    if (stopped) return;
    const since = env.now();
    onChange(count);
    observer = env.observe((entries) => {
      const added = countAfter(entries, since);
      if (added > 0) {
        count += added;
        onChange(count);
      }
    });
    observer?.observe({ type: "resource", buffered: true });
    env.target.addEventListener("pageshow", restored);
  })();

  return () => {
    stopped = true;
    observer?.disconnect();
    env.target.removeEventListener("pageshow", restored);
  };
}
