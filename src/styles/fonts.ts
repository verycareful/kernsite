// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 Sricharan Suresh (github.com/verycareful)

// The four Kern families, latin subset, weights 400 and 500 only. Vite copies
// the woff2 files into dist/assets, so every font comes from the site itself.
import "@fontsource/outfit/latin-400.css";
import "@fontsource/outfit/latin-500.css";
import "@fontsource/quicksand/latin-500.css";
import "@fontsource/ibm-plex-mono/latin-400.css";
import "@fontsource/ibm-plex-mono/latin-500.css";
import "@fontsource/sora/latin-400.css";
import "@fontsource/sora/latin-500.css";

// The font files the first screen needs, preloaded by the prerender: the UI
// face and the wordmark. Matched against built asset names.
export const ABOVE_THE_FOLD_FONTS = [
  "outfit-latin-400-normal",
  "outfit-latin-500-normal",
  "quicksand-latin-500-normal",
] as const;
