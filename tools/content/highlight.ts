// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 Sricharan Suresh (github.com/verycareful)

// Code highlighting for the docs, in Kern's colours. Every token's colour
// lands in a class (the site's CSP allows no style attributes), and the CSS
// for those classes comes from highlightCss() once every doc is rendered.
// Each token carries both themes' colours as --shiki-light and
// --shiki-dark; src/styles/code.css picks one by the page's theme.
import { transformerStyleToClass } from "@shikijs/transformers";
import type { Element } from "hast";
import { createHighlighterCoreSync, type ThemeRegistration } from "shiki/core";
import { createJavaScriptRegexEngine } from "shiki/engine/javascript";
import bash from "shiki/langs/bash.mjs";
import css from "shiki/langs/css.mjs";
import diff from "shiki/langs/diff.mjs";
import fish from "shiki/langs/fish.mjs";
import ini from "shiki/langs/ini.mjs";
import javascript from "shiki/langs/javascript.mjs";
import json from "shiki/langs/json.mjs";
import kotlin from "shiki/langs/kotlin.mjs";
import python from "shiki/langs/python.mjs";
import rust from "shiki/langs/rust.mjs";
import shellsession from "shiki/langs/shellsession.mjs";
import toml from "shiki/langs/toml.mjs";
import tsx from "shiki/langs/tsx.mjs";
import typescript from "shiki/langs/typescript.mjs";
import xml from "shiki/langs/xml.mjs";
import yaml from "shiki/langs/yaml.mjs";

type Palette = {
  text: string;
  comment: string;
  keyword: string;
  string: string;
  number: string;
  func: string;
  type: string;
};

// The format colours of the Kern tokens, which have enough contrast on the
// code block's sunken background in each theme.
const DARK: Palette = {
  text: "#ededf0",
  comment: "#a1a1a8",
  keyword: "#7fa8f0",
  string: "#5fc893",
  number: "#f0a06a",
  func: "#54c9d4",
  type: "#bb97ec",
};
const LIGHT: Palette = {
  text: "#17181c",
  comment: "#5f636b",
  keyword: "#2e68c4",
  string: "#1f8454",
  number: "#b65a22",
  func: "#0b7a85",
  type: "#8657c6",
};

function kernTheme(name: string, type: "dark" | "light", p: Palette): ThemeRegistration {
  return {
    name,
    type,
    fg: p.text,
    bg: "#00000000",
    settings: [
      { settings: { foreground: p.text } },
      { scope: ["comment", "punctuation.definition.comment"], settings: { foreground: p.comment } },
      {
        scope: ["keyword", "storage", "keyword.control", "storage.type", "storage.modifier"],
        settings: { foreground: p.keyword },
      },
      {
        scope: ["string", "string.quoted", "markup.inline.raw"],
        settings: { foreground: p.string },
      },
      {
        scope: [
          "constant.numeric",
          "constant.language",
          "constant.character",
          "variable.other.constant",
        ],
        settings: { foreground: p.number },
      },
      { scope: ["entity.name.function", "support.function"], settings: { foreground: p.func } },
      {
        scope: ["entity.name.type", "support.type", "entity.name.class", "entity.name.tag"],
        settings: { foreground: p.type },
      },
      { scope: ["markup.inserted"], settings: { foreground: p.string } },
      { scope: ["markup.deleted"], settings: { foreground: p.number } },
    ],
  };
}

const THEMES = {
  light: kernTheme("kern-light", "light", LIGHT),
  dark: kernTheme("kern-dark", "dark", DARK),
};

const highlighter = createHighlighterCoreSync({
  themes: [THEMES.light, THEMES.dark],
  langs: [
    bash,
    css,
    diff,
    fish,
    ini,
    javascript,
    json,
    kotlin,
    python,
    rust,
    shellsession,
    toml,
    tsx,
    typescript,
    xml,
    yaml,
  ],
  engine: createJavaScriptRegexEngine(),
});

const styleToClass = transformerStyleToClass({ classPrefix: "k-" });

// The highlighted <pre> for a fence, or null for a language not loaded here
// (the caller keeps the plain block).
export function highlight(code: string, lang: string): Element | null {
  if (!highlighter.getLoadedLanguages().includes(lang)) return null;
  const root = highlighter.codeToHast(code, {
    lang,
    themes: THEMES,
    defaultColor: false,
    transformers: [styleToClass],
  });
  const pre = root.children[0];
  return pre && pre.type === "element" ? pre : null;
}

// The classes every highlight() so far has used.
export function highlightCss(): string {
  return styleToClass.getCSS();
}
