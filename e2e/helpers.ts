// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 Sricharan Suresh (github.com/verycareful)
import type { Page } from "@playwright/test";

// Every request the page makes that leaves the preview server's origin.
export function offOriginRequests(page: Page, origin: string): string[] {
  const seen: string[] = [];
  page.on("request", (request) => {
    const url = request.url();
    if (!url.startsWith(origin) && !url.startsWith("data:")) seen.push(url);
  });
  return seen;
}

// Product names the Follow one file section must not use: it compares two
// journeys of a file, not products.
export const COMPETITORS = [
  "Google",
  "Microsoft",
  "Office",
  "WPS",
  "Adobe",
  "Acrobat",
  "Polaris",
  "OnlyOffice",
];
