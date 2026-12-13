// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 Sricharan Suresh (github.com/verycareful)

// The permission sheet: Kern beside other Android office apps, one cell per
// question, each with the page it was read from. The sheet stays off the page
// until the maintainer has checked every cell against its source and set
// `approved` and `checkedOn` (see PermissionSheet).
import { blobUrl, REPOS } from "./repos";
import { RELEASES } from "./releases";

export type PermissionCell = { text: string; source: string };

export const PERMISSION_ROWS = ["account", "internet", "ads", "data", "price"] as const;
export type PermissionRow = (typeof PERMISSION_ROWS)[number];

export type AppColumn = {
  app: string;
  listing: string;
  cells: Record<PermissionRow, PermissionCell>;
};

export type Permissions = {
  checkedOn: string | null;
  approved: boolean;
  columns: AppColumn[];
};

export const ROW_LABELS: Record<PermissionRow, string> = {
  account: "Account",
  internet: "Internet",
  ads: "Ads",
  data: "Data collected or shared",
  price: "Price",
};

const PLAY = "https://play.google.com/store/apps/details?id=";

export function kernColumn(tag: string): AppColumn {
  const manifest = blobUrl(REPOS.android, tag, "AndroidManifest.xml");
  const licence = blobUrl(REPOS.android, tag, "LICENSE");
  return {
    app: "Kern",
    listing: `https://github.com/${REPOS.android}/releases/tag/${tag}`,
    cells: {
      account: { text: "None", source: manifest },
      internet: { text: "No internet permission", source: manifest },
      ads: { text: "None", source: manifest },
      data: { text: "Nothing leaves the device", source: manifest },
      price: { text: "Free, AGPL-3.0", source: licence },
    },
  };
}

function playColumn(app: string, id: string, cells: Record<PermissionRow, string>): AppColumn {
  const listing = `${PLAY}${id}`;
  const sourced = Object.fromEntries(
    PERMISSION_ROWS.map((row) => [row, { text: cells[row], source: listing }])
  ) as Record<PermissionRow, PermissionCell>;
  return { app, listing, cells: sourced };
}

export const COMPETITOR_COLUMNS: AppColumn[] = [
  playColumn("Microsoft Copilot (Microsoft 365)", "com.microsoft.office.officehubrow", {
    account: "Some features need a licence from your organization",
    internet: "Copilot AI connected to Word, Excel, Outlook and Teams",
    ads: "Contains ads",
    data: "May collect location, personal info and 7 more types; may share location, personal info and 2 more",
    price: "Free, with in-app purchases",
  }),
  playColumn("Google Sheets", "com.google.android.apps.docs.editors.sheets", {
    account: "Part of Google Workspace",
    internet: "Online collaboration; also works offline",
    ads: "None listed",
    data: "May collect location, personal info and 8 more types; none shared",
    price: "Free; more features for Workspace subscribers",
  }),
  playColumn("WPS Office", "cn.wps.moffice_eng", {
    account: "WPS Cloud offered",
    internet: "WPS Cloud, online editing and WPS AI",
    ads: "Contains ads",
    data: "Listing says none collected or shared",
    price: "Free, with in-app purchases",
  }),
  playColumn("MobiOffice (OfficeSuite)", "com.mobisystems.office", {
    account: "Links Google Drive, OneDrive, Box or Dropbox accounts",
    internet: "MobiDrive cloud, 5 GB free",
    ads: "Contains ads",
    data: "May collect personal info, financial info and 6 more types; may share financial info",
    price: "7-day trial, then monthly or annual plans",
  }),
];

export const PERMISSIONS: Permissions = {
  checkedOn: null,
  approved: false,
  columns: [kernColumn(RELEASES.android.tag), ...COMPETITOR_COLUMNS],
};
