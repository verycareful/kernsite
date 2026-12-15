// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 Sricharan Suresh (github.com/verycareful)
import { test as base, type BrowserContext } from "@playwright/test";
import { INTRO_KEY } from "../src/lib/intro";

// Marks the hero intro as already played in a context, so a page starts at
// rest. Only e2e/intro.spec.ts sees the intro play.
export async function skipIntro(context: BrowserContext): Promise<void> {
  await context.addInitScript((key) => sessionStorage.setItem(key, "1"), INTRO_KEY);
}

export const test = base.extend({
  context: async ({ context }, use) => {
    await skipIntro(context);
    await use(context);
  },
});

export { expect, type Page } from "@playwright/test";
