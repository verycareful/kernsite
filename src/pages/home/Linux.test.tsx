// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 Sricharan Suresh (github.com/verycareful)
/** @vitest-environment jsdom */
import { act } from "react";
import { createRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { beforeAll, describe, expect, test } from "vitest";
import { RELEASES } from "../../data/releases";
import { THEME_PRESETS } from "../../data/themePresets";
import { INSTALL_COMMAND, Linux } from "./Linux";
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

  test("with no release: coming soon and the build steps", () => {
    const html = plain(renderToString(<Linux release={null} />));
    expect(html).toContain("First release coming soon");
    expect(html).toContain("npx tauri build");
    expect(html).not.toContain("install.sh");
  });
});

describe("the theme demo", () => {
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
