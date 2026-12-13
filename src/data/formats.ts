// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 Sricharan Suresh (github.com/verycareful)

// What each Kern app opens, from the apps' own READMEs at their latest
// releases: Kern Android 0.2.0.2's "Document formats" list, and Kern
// Desktop 0.2.3.0's "What it does" (a text editor and a PDF viewer and
// editor; the other formats "come in later versions").

export type FormatId = "xlsx" | "csv" | "docx" | "pptx" | "pdf" | "epub" | "md" | "txt";
export type FormatHue = "excel" | "csv" | "word" | "powerpoint" | "pdf" | "epub";

export type FormatRow = {
  id: FormatId;
  label: string;
  extensions: string[];
  hue?: FormatHue;
  android: "yes" | "no";
  linux: "yes" | "coming";
  note?: string;
};

export const FORMATS: FormatRow[] = [
  {
    id: "xlsx",
    label: "Spreadsheets",
    extensions: [".xlsx", ".xls"],
    hue: "excel",
    android: "yes",
    linux: "coming",
  },
  { id: "csv", label: "CSV", extensions: [".csv"], hue: "csv", android: "yes", linux: "coming" },
  {
    id: "docx",
    label: "Word documents",
    extensions: [".docx"],
    hue: "word",
    android: "yes",
    linux: "coming",
  },
  {
    id: "pptx",
    label: "PowerPoint",
    extensions: [".pptx"],
    hue: "powerpoint",
    android: "yes",
    linux: "coming",
  },
  {
    id: "pdf",
    label: "PDF",
    extensions: [".pdf"],
    hue: "pdf",
    android: "yes",
    linux: "yes",
  },
  {
    id: "epub",
    label: "EPUB",
    extensions: [".epub"],
    hue: "epub",
    android: "yes",
    linux: "coming",
  },
  {
    id: "md",
    label: "Markdown",
    extensions: [".md", ".markdown"],
    android: "yes",
    linux: "yes",
    note: "Android shows a rendered preview; on Linux it opens in the text editor.",
  },
  {
    id: "txt",
    label: "Plain text",
    extensions: [".txt", ".rst", ".org"],
    android: "yes",
    linux: "yes",
  },
];

export const AVAILABILITY_TEXT = { yes: "Yes", no: "No", coming: "Coming" } as const;
