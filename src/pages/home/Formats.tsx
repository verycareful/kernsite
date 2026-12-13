// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 Sricharan Suresh (github.com/verycareful)
import { AVAILABILITY_TEXT, FORMATS } from "../../data/formats";

export function Formats() {
  return (
    <section id="formats" className="home-section" aria-labelledby="formats-title">
      <h2 id="formats-title">What Kern opens</h2>
      <div className="formats-scroll">
        <table className="formats">
          <thead>
            <tr>
              <th scope="col">Format</th>
              <th scope="col">Files</th>
              <th scope="col">Android</th>
              <th scope="col">Linux</th>
            </tr>
          </thead>
          <tbody>
            {FORMATS.map((row) => (
              <tr key={row.id}>
                <th scope="row">
                  <span
                    className={`fmt-dot${row.hue ? ` fmt-${row.hue}` : ""}`}
                    aria-hidden="true"
                  />
                  {row.label}
                  {row.note ? <span className="formats-note">{row.note}</span> : null}
                </th>
                <td className="formats-ext">{row.extensions.join(" ")}</td>
                <td className={`avail avail-${row.android}`}>{AVAILABILITY_TEXT[row.android]}</td>
                <td className={`avail avail-${row.linux}`}>{AVAILABILITY_TEXT[row.linux]}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
