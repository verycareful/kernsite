// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 Sricharan Suresh (github.com/verycareful)
import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";

const HOME = "/kernsite/";
const releases = JSON.parse(readFileSync(".content/releases.json", "utf8"));

const PRESET_BG: Record<string, string> = {
  "Tiling, dark": "rgb(15, 17, 21)",
  "GNOME, light": "rgb(250, 250, 251)",
  Warm: "rgb(246, 239, 228)",
  "High contrast": "rgb(0, 0, 0)",
};

test("each preset, chosen by keyboard, sets the demo window's background", async ({ page }) => {
  await page.goto(HOME);
  const win = page.locator(".theme-window");
  const labels = Object.keys(PRESET_BG);
  await page.getByRole("radio", { name: labels[0] }).focus();
  for (const [i, label] of labels.entries()) {
    if (i > 0) await page.keyboard.press("ArrowRight");
    await expect(page.getByRole("radio", { name: label })).toBeChecked();
    await expect(win).toHaveCSS("background-color", PRESET_BG[label]!);
  }
});

test("the section matches the release fixture", async ({ page }) => {
  await page.goto(HOME);
  const section = page.locator("#linux");
  if (releases.linux === null) {
    await expect(section).toContainText("First release coming soon");
    await expect(section).toContainText("npx tauri build");
    return;
  }
  await expect(section).toContainText(
    "curl -fsSL https://raw.githubusercontent.com/verycareful/kern-desktop/main/install.sh | bash"
  );
  await expect(section.locator('a[href$=".deb"]')).toHaveAttribute(
    "href",
    releases.linux.assets.deb
  );
  await expect(section.locator('a[href$=".AppImage"]')).toHaveAttribute(
    "href",
    releases.linux.assets.appimage
  );
});
