// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 Sricharan Suresh (github.com/verycareful)

// Two journeys of the same file, drawn as numbered steps over a track. The
// words are HTML, so they read the same with scripts or styles off; the
// track is decoration, and its motion is CSS that stops under reduced motion.

type Path = { id: string; title: string; steps: string[] };

export const FOLLOW_PATHS: Path[] = [
  {
    id: "cloud",
    title: "With a cloud document app",
    steps: [
      "You open report.docx",
      "It is uploaded to the app's servers",
      "It is opened and kept on a computer you do not own",
      "The result is sent back to your device",
    ],
  },
  {
    id: "kern",
    title: "With Kern",
    steps: [
      "You open report.docx",
      "Kern reads it on your device",
      "Your changes are saved where the file is",
    ],
  },
];

function Track({ stops }: { stops: number }) {
  const width = 100 * (stops - 1);
  return (
    <svg
      className="follow-track"
      viewBox={`-10 -10 ${width + 20} 20`}
      preserveAspectRatio="none"
      aria-hidden="true"
      focusable="false"
    >
      <line className="follow-line" x1="0" y1="0" x2={width} y2="0" />
      <line className="follow-pulse" x1="0" y1="0" x2={width} y2="0" />
    </svg>
  );
}

export function FollowOneFile() {
  return (
    <section id="follow" className="home-section" aria-labelledby="follow-title">
      <h2 id="follow-title">Follow one file</h2>
      <div className="follow-paths">
        {FOLLOW_PATHS.map((path) => (
          <figure key={path.id} className={`follow-path follow-path-${path.id}`}>
            <figcaption className="follow-title">{path.title}</figcaption>
            <div className="follow-body">
              <Track stops={path.steps.length} />
              <ol className="follow-steps">
                {path.steps.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
            </div>
          </figure>
        ))}
      </div>
    </section>
  );
}
