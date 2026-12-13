// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 Sricharan Suresh (github.com/verycareful)

// Two journeys of the same file, drawn in two lanes: the reader's device and
// someone else's computer. Each step sits in the lane where the file is at
// that moment, and a step that moves the file across the dashed line carries
// an arrow. The words are HTML, so they read the same with scripts or styles
// off; the lanes and arrows are decoration, and their motion is CSS that
// stops under reduced motion.

export type Lane = "device" | "remote";

export type Step = { text: string; lane: Lane; note?: string };

type Path = { id: string; title: string; steps: Step[]; emptyRemote?: string };

export const LANES: Record<Lane, string> = {
  device: "Your device",
  remote: "Someone else's computer",
};

export const FOLLOW_PATHS: Path[] = [
  {
    id: "cloud",
    title: "With a cloud document app",
    steps: [
      { text: "You open report.docx", lane: "device" },
      { text: "It is uploaded to the app's servers", lane: "remote" },
      {
        text: "It is opened and kept on a computer you do not own",
        lane: "remote",
        note: "A copy stays here",
      },
      { text: "The result is sent back to your device", lane: "device" },
    ],
  },
  {
    id: "kern",
    title: "With Kern",
    steps: [
      { text: "You open report.docx", lane: "device" },
      { text: "Kern reads it on your device", lane: "device" },
      { text: "Your changes are saved where the file is", lane: "device" },
    ],
    emptyRemote: "Nothing is sent",
  },
];

/** The direction the file crosses the dashed line at this step, if it does. */
export function hopAt(steps: Step[], index: number): "out" | "back" | null {
  const here = steps[index];
  const before = steps[index - 1];
  if (!here || !before || here.lane === before.lane) return null;
  return here.lane === "remote" ? "out" : "back";
}

function Hop({ direction }: { direction: "out" | "back" }) {
  return (
    <svg
      className={`follow-hop follow-hop-${direction}`}
      viewBox="0 0 48 12"
      aria-hidden="true"
      focusable="false"
    >
      <line className="follow-hop-line" x1="0" y1="6" x2="42" y2="6" />
      <path className="follow-hop-head" d="M36 1 L46 6 L36 11" />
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
            <div className="follow-lanes">
              <span className="follow-lane follow-lane-device" aria-hidden="true">
                {LANES.device}
              </span>
              <span className="follow-lane follow-lane-remote" aria-hidden="true">
                {LANES.remote}
              </span>
              <ol className="follow-steps">
                {path.steps.map((step, index) => {
                  const hop = hopAt(path.steps, index);
                  return (
                    <li key={step.text} className={`follow-step follow-on-${step.lane}`}>
                      {hop && <Hop direction={hop} />}
                      <span className="follow-card">
                        <span className="follow-text">{step.text}</span>
                        {step.note && <span className="follow-note">{step.note}</span>}
                      </span>
                    </li>
                  );
                })}
              </ol>
              {path.emptyRemote && <p className="follow-empty">{path.emptyRemote}</p>}
            </div>
          </figure>
        ))}
      </div>
    </section>
  );
}
