// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 Sricharan Suresh (github.com/verycareful)
/** @vitest-environment jsdom */
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeAll, beforeEach, describe, expect, test } from "vitest";
import { RELEASES } from "../../data/releases";
import { Android, apkLabel } from "./Android";
import { INITIAL_SHEET, SAVED_MESSAGE, setCell } from "./demoSheet";
import { PhoneDemo } from "./PhoneDemo";

declare global {
  var IS_REACT_ACT_ENVIRONMENT: boolean;
}

beforeAll(() => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
});

describe("the Android section", () => {
  test("links the release APK with the alpha, debug and Android version label", () => {
    const html = renderToString(<Android />);
    const apk = RELEASES.android.assets.apk!;
    expect(html).toContain(`href="${apk}"`);
    const label = apkLabel(RELEASES.android);
    expect(label).toContain("alpha, debug build");
    expect(label).toContain("Android 8.0 or later");
    expect(html.replaceAll("<!-- -->", "")).toContain(label);
  });

  test("with no APK in the release it says the first release is coming", () => {
    const release = { ...RELEASES.android, assets: {} };
    const html = renderToString(<Android release={release} />);
    expect(html).toContain("First release coming soon");
    expect(html).not.toContain(".apk");
  });

  test("the unapproved permission sheet is not on the page", () => {
    expect(renderToString(<Android />)).not.toContain("permission-sheet");
  });
});

describe("the demo sheet", () => {
  test("a formula cell is never overwritten", () => {
    const total = { row: 4, col: 1 };
    expect(setCell(INITIAL_SHEET, total, "0")).toBe(INITIAL_SHEET);
  });
});

describe("the phone demo by keyboard and pointer", () => {
  let host: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    host = document.createElement("div");
    document.body.append(host);
    root = createRoot(host);
    act(() => root.render(<PhoneDemo />));
  });

  afterEach(() => {
    act(() => root.unmount());
    host.remove();
  });

  const cell = (name: string) => host.querySelector<HTMLElement>(`[data-cell="${name}"]`)!;
  const key = (target: Element, k: string) =>
    act(() => {
      target.dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true }));
    });
  const values = () =>
    Object.fromEntries(
      [...host.querySelectorAll<HTMLElement>("[data-cell]")].map((c) => [
        c.dataset.cell,
        c.textContent,
      ])
    );

  function typeInto(text: string) {
    const input = host.querySelector<HTMLInputElement>(".phone-editor")!;
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;
    act(() => {
      setter.call(input, text);
      input.dispatchEvent(new Event("input", { bubbles: true }));
    });
    return input;
  }

  test("only one cell is in the tab order, and arrows move it", () => {
    expect(host.querySelectorAll('[role="gridcell"][tabindex="0"]')).toHaveLength(1);
    act(() => cell("B2").focus());
    key(cell("B2"), "ArrowDown");
    expect(document.activeElement).toBe(cell("B3"));
    expect(cell("B3").getAttribute("tabindex")).toBe("0");
  });

  test("B3 takes 120, Save announces where it went, and nothing else changed", () => {
    const before = values();
    act(() => cell("B2").focus());
    key(cell("B2"), "ArrowDown");
    key(cell("B3"), "1");
    const input = typeInto("120");
    key(input, "Enter");
    expect(cell("B3").textContent).toBe("120");
    const status = host.querySelector('[role="status"]')!;
    expect(status.getAttribute("aria-live")).toBe("polite");
    expect(status.textContent).toBe("");
    act(() => host.querySelector<HTMLButtonElement>(".phone-save")!.click());
    expect(status.textContent).toBe(SAVED_MESSAGE);
    expect(SAVED_MESSAGE).toBe("Saved to /Download/budget.xlsx");
    const after = values();
    for (const name of Object.keys(before)) {
      if (name !== "B3") expect(after[name]).toBe(before[name]);
    }
    expect(after.B5).toBe("1025");
  });

  test("typing on the formula cell does nothing", () => {
    act(() => cell("B5").focus());
    key(cell("B5"), "7");
    expect(host.querySelector(".phone-editor")).toBeNull();
    expect(cell("B5").textContent).toBe("1025");
  });

  test("a click on a cell opens it with its text selected, so typing replaces it", () => {
    act(() => cell("B3").click());
    const input = host.querySelector<HTMLInputElement>(".phone-editor")!;
    expect(input).not.toBeNull();
    expect(document.activeElement).toBe(input);
    expect(input.value).toBe("85");
    expect([input.selectionStart, input.selectionEnd]).toEqual([0, 2]);
    typeInto("120");
    key(input, "Enter");
    expect(cell("B3").textContent).toBe("120");
    expect(cell("B4").getAttribute("tabindex")).toBe("0");
  });

  test("a click on another cell keeps the edit in progress", () => {
    act(() => cell("A3").click());
    const input = typeInto("Groceries");
    act(() => input.blur());
    act(() => cell("A4").click());
    expect(cell("A3").textContent).toBe("Groceries");
    expect(host.querySelector<HTMLInputElement>(".phone-editor")!.value).toBe("Travel");
  });

  test("a click on the formula cell selects it without opening an editor", () => {
    act(() => cell("B5").click());
    expect(host.querySelector(".phone-editor")).toBeNull();
    expect(cell("B5").getAttribute("tabindex")).toBe("0");
    expect(host.querySelector(".phone-cellbar")!.textContent).toContain("=SUM(B2:B4)");
  });

  test("Escape drops an edit", () => {
    act(() => cell("A3").focus());
    key(cell("A3"), "x");
    const input = typeInto("xyz");
    key(input, "Escape");
    expect(cell("A3").textContent).toBe("Food");
  });
});
