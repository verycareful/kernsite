// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 Sricharan Suresh (github.com/verycareful)

// The questions on the home page, also given to search engines as FAQPage
// structured data. Plain text only: the same strings go into JSON-LD.

export type FaqEntry = { q: string; a: string };

export const FAQ: FaqEntry[] = [
  {
    q: "Does Kern upload anything?",
    a: "No. Kern has no network access: the Android app does not ask for the internet permission, and the Linux app opens no network connection. Your files never leave your device. This website loads nothing from other sites, but GitHub Pages, which serves it, keeps its own server logs, which this site does not control.",
  },
  {
    q: "Do I need an account?",
    a: "No. There is nothing to sign up for or sign in to. Install Kern and open a file.",
  },
  {
    q: "What does it cost?",
    a: "Nothing. Kern is free software under the AGPL-3.0, with no ads, no subscription and no paid tier.",
  },
  {
    q: "Which files can it open?",
    a: "On Android: Excel, CSV, Word, PowerPoint, PDF, EPUB, Markdown and text files. On Linux: PDF, Markdown, and text and code files, with the other formats to follow.",
  },
  {
    q: "Is it ready for everyday use?",
    a: "Kern is in alpha. It works on real files, but expect rough edges, and keep a copy of anything important until you trust it.",
  },
];
