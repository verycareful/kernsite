// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 Sricharan Suresh (github.com/verycareful)
import type { ReactNode } from "react";
import { hydrateRoot } from "react-dom/client";

// Each page's prerendered HTML is hydrated with the same tree the server
// rendered, so React attaches to it instead of drawing it again.
export function hydrate(app: ReactNode): void {
  const root = document.getElementById("root");
  if (root) hydrateRoot(root, app);
}
