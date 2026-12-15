// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 Sricharan Suresh (github.com/verycareful)
import { useEffect, useLayoutEffect } from "react";

// useLayoutEffect in the browser, where it runs before the paint;
// useEffect on the server, where useLayoutEffect warns and nothing is drawn.
export const useClientLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;
