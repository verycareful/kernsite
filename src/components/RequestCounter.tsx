// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 Sricharan Suresh (github.com/verycareful)
import { useEffect, useState } from "react";
import { watchRequests } from "../lib/counter";

// Hidden until the script has counted: without scripts there is no count to
// show, and the page does not claim one.
export function RequestCounter() {
  const [count, setCount] = useState<number | null>(null);
  useEffect(() => watchRequests(setCount), []);
  return (
    <p className="request-counter" aria-live="polite" hidden={count === null}>
      requests since this page loaded: <span className="request-counter-value">{count ?? 0}</span>
    </p>
  );
}
