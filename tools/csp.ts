// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 Sricharan Suresh (github.com/verycareful)

// The Content Security Policy of every page. Everything comes from the site
// itself; no request may be made by script (connect-src 'none'), and the only
// inline scripts allowed are the ones hashed here.
import { createHash } from "node:crypto";

export function scriptHash(source: string): string {
  return `'sha256-${createHash("sha256").update(source, "utf8").digest("base64")}'`;
}

export function cspFor(inlineScripts: string[]): string {
  const scriptSrc = ["'self'", ...inlineScripts.map(scriptHash)].join(" ");
  return [
    "default-src 'self'",
    "img-src 'self' data:",
    "style-src 'self'",
    "font-src 'self'",
    `script-src ${scriptSrc}`,
    "connect-src 'none'",
    "frame-src 'none'",
    "form-action 'none'",
    "base-uri 'self'",
  ].join("; ");
}
