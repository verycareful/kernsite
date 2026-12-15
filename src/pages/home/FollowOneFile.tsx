// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 Sricharan Suresh (github.com/verycareful)

// Two journeys of the same file, drawn in two lanes: the reader's device and
// someone else's computer. Each step sits in the lane where the file is at
// that moment. A connector joins each step to the one before it: a short
// line within a lane, or an elbow arrow from the previous card across the
// dashed line. The words are HTML, so they read the same with scripts or
// styles off; the lanes and connectors are decoration drawn in CSS.
//
// Where motion is welcome, home.css sends a dot along the connectors in a
// loop. It runs only while the section is on screen: this sets data-live on
// the paths then, and clears it when they scroll away.
import { useEffect, useRef } from "react";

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

export function FollowOneFile() {
  const paths = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = paths.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const seen = new IntersectionObserver(([entry]) =>
      el.toggleAttribute("data-live", entry?.isIntersecting ?? false)
    );
    seen.observe(el);
    return () => seen.disconnect();
  }, []);

  return (
    <section id="follow" className="home-section" aria-labelledby="follow-title">
      <h2 id="follow-title">Follow one file</h2>
      <div className="follow-paths" ref={paths}>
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
                  const stay = index > 0 && !hop ? " follow-stay" : "";
                  return (
                    <li key={step.text} className={`follow-step follow-on-${step.lane}${stay}`}>
                      {hop && (
                        <span className={`follow-hop follow-hop-${hop}`} aria-hidden="true" />
                      )}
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
