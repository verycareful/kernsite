// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 Sricharan Suresh (github.com/verycareful)
import { PERMISSION_ROWS, PERMISSIONS, ROW_LABELS, type Permissions } from "../../data/permissions";

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

// A claim about another company's app only shows once every cell has been
// checked against its source on a stated day.
export function isPublishable(sheet: Permissions): sheet is Permissions & { checkedOn: string } {
  return sheet.approved === true && sheet.checkedOn !== null && ISO_DATE.test(sheet.checkedOn);
}

export function PermissionSheet({ sheet = PERMISSIONS }: { sheet?: Permissions }) {
  if (!isPublishable(sheet)) return null;
  return (
    <figure className="permission-sheet">
      <div className="formats-scroll">
        <table className="permissions">
          <thead>
            <tr>
              <td />
              {sheet.columns.map((col) => (
                <th key={col.app} scope="col">
                  <a href={col.listing}>{col.app}</a>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {PERMISSION_ROWS.map((row) => (
              <tr key={row}>
                <th scope="row">{ROW_LABELS[row]}</th>
                {sheet.columns.map((col) => (
                  <td key={col.app}>
                    <a href={col.cells[row].source}>{col.cells[row].text}</a>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <figcaption>
        From each app's own listing or source, checked on{" "}
        <time dateTime={sheet.checkedOn}>{sheet.checkedOn}</time>.
      </figcaption>
    </figure>
  );
}
