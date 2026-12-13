// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 Sricharan Suresh (github.com/verycareful)
/** @vitest-environment jsdom */
import { act } from "react";
import { createRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { beforeAll, describe, expect, test, vi } from "vitest";
import { RELEASES } from "../../data/releases";
import { THEME_PRESETS } from "../../data/themePresets";
import { blobUrl, REPOS } from "../../data/repos";
import { COPIED_LABEL, COPY_LABEL, CopyButton } from "../../components/CopyButton";
import { INSTALL_COMMAND, INSTALL_SCRIPT_URL, Linux } from "./Linux";
import { ThemeDemo } from "./ThemeDemo";

declare global {
  var IS_REACT_ACT_ENVIRONMENT: boolean;
}

beforeAll(() => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
});

const plain = (markup: string) => markup.replaceAll("<!-- -->", "");

describe("the Linux section", () => {
  test("with a release: the install command and the .deb and .AppImage links", () => {
    const html = plain(renderToString(<Linux />));
    expect(INSTALL_COMMAND).toBe(
      "curl -fsSL https://raw.githubusercontent.com/verycareful/kern-desktop/main/install.sh | bash"
    );
    expect(html).toContain(INSTALL_COMMAND);
    const hrefs = [...html.matchAll(/href="([^"]+)"/g)].map((m) => m[1]!);
    expect(hrefs).toContain(RELEASES.linux!.assets.deb);
    expect(hrefs).toContain(RELEASES.linux!.assets.appimage);
    expect(hrefs.some((h) => h.endsWith(".deb"))).toBe(true);
    expect(hrefs.some((h) => h.endsWith(".AppImage"))).toBe(true);
    expect(html).not.toContain("First release coming soon");
  });

  test("the packages come before the command, and the script can be read first", () => {
    const html = plain(renderToString(<Linux />));
    expect(html.indexOf(".deb")).toBeLessThan(html.indexOf(INSTALL_COMMAND));
    expect(INSTALL_SCRIPT_URL).toBe(blobUrl(REPOS.linux, "main", "install.sh"));
    expect(html).toContain(`href="${INSTALL_SCRIPT_URL}"`);
    expect(html.indexOf(INSTALL_SCRIPT_URL)).toBeLessThan(html.indexOf(INSTALL_COMMAND));
  });

  test("with no release: coming soon and the build steps", () => {
    const html = plain(renderToString(<Linux release={null} />));
    expect(html).toContain("First release coming soon");
    expect(html).toContain("npx tauri build");
    expect(html).not.toContain("install.sh");
  });
});

describe("the theme demo", () => {
  test("draws Kern Desktop's window: places, tabs and toolbar, path, file list, status bar", () => {
    const html = plain(renderToString(<ThemeDemo />));
    const win = new DOMParser().parseFromString(html, "text/html").querySelector(".theme-window")!;
    const places = [...win.querySelectorAll(".theme-places li")].map((li) => li.textContent);
    expect(places.slice(0, 3)).toEqual(["Home", "Documents", "Downloads"]);
    expect(win.querySelector(".theme-places .theme-here")!.textContent).toBe("Home");
    expect(win.querySelector(".theme-tab")!.textContent).toContain("you");
    expect(win.querySelectorAll(".theme-tools svg").length).toBeGreaterThanOrEqual(6);
    expect(win.querySelector(".theme-path")!.textContent).toMatch(/home.*you/);
    const heads = [...win.querySelectorAll(".theme-files th")].map((th) => th.textContent);
    expect(heads).toEqual(["Name", "Type", "Modified"]);
    const rows = win.querySelectorAll(".theme-files tbody tr");
    expect(win.querySelector(".theme-status")!.textContent).toContain(`${rows.length} items`);
    expect(win.querySelectorAll(".theme-files .theme-selected")).toHaveLength(1);
    expect(html).not.toContain("style=");
    for (const row of rows) {
      expect([...row.children].every((cell) => cell.tagName === "TD")).toBe(true);
      expect(row.firstElementChild!.querySelector(".theme-name")).not.toBeNull();
    }
  });

  test("choosing a preset moves the window to it", () => {
    const host = document.createElement("div");
    document.body.append(host);
    const root = createRoot(host);
    act(() => root.render(<ThemeDemo />));
    const win = host.querySelector(".theme-window")!;
    expect(win.getAttribute("data-preset")).toBe(THEME_PRESETS[0]!.id);
    for (const p of THEME_PRESETS) {
      act(() => host.querySelector<HTMLInputElement>(`input[value="${p.id}"]`)!.click());
      expect(win.getAttribute("data-preset")).toBe(p.id);
    }
    act(() => root.unmount());
    host.remove();
  });
});

describe("the copy button", () => {
  test("is hidden in the prerendered page, where it cannot work without a script", () => {
    const html = renderToString(<CopyButton text="x" label="Copy the command" />);
    expect(html).toContain("hidden");
  });

  test("copies the text and says so, then reads Copy again", async () => {
    const copied: string[] = [];
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText: async (t: string) => void copied.push(t) },
    });
    vi.useFakeTimers();
    const host = document.createElement("div");
    document.body.append(host);
    const root = createRoot(host);
    act(() => root.render(<CopyButton text={INSTALL_COMMAND} label="Copy the command" />));
    const button = host.querySelector("button")!;
    expect(button.hidden).toBe(false);
    expect(button.getAttribute("aria-label")).toBe("Copy the command");
    expect(button.textContent).toBe(COPY_LABEL);
    await act(async () => button.click());
    expect(copied).toEqual([INSTALL_COMMAND]);
    expect(button.textContent).toBe(COPIED_LABEL);
    expect(host.querySelector('[role="status"]')!.textContent).toBe("Copied to the clipboard");
    act(() => vi.runAllTimers());
    expect(button.textContent).toBe(COPY_LABEL);
    vi.useRealTimers();
    act(() => root.unmount());
    host.remove();
  });

  test("without a clipboard it stays hidden", () => {
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: undefined });
    const host = document.createElement("div");
    document.body.append(host);
    const root = createRoot(host);
    act(() => root.render(<CopyButton text="x" label="Copy the command" />));
    expect(host.querySelector("button")!.hidden).toBe(true);
    act(() => root.unmount());
    host.remove();
  });
});
