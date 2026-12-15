// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 Sricharan Suresh (github.com/verycareful)
import { useEffect, useRef, useState } from "react";
import { useClientLayoutEffect } from "../lib/clientLayoutEffect";
import { playIntro } from "../lib/intro";
import {
  INTRO_LOGO_PATH,
  LOGO_PATH,
  LOGO_W,
  MARK_H,
  MARK_PATH,
  RAMP_DARK,
  RAMP_LIGHT,
  SERVER_SIZE,
  STEP,
  markCount,
  rampColours,
  trailWidth,
} from "../lib/trail";
import "./MarkTrail.css";

// Drawn into a positioned parent (the hero) and pinned to its right edge, as
// tall as MarkTrail.css makes it: the hero's height on wide screens, a band
// above the text on narrow ones. The mark count comes from that drawn height
// and the parent's width, so the trail spans the width either way. Both themes' marks are drawn and MarkTrail.css shows the
// set that matches <html data-theme>, so the prerendered trail is right for
// either theme before any script runs. Colours are SVG fill attributes and
// the stagger comes from nth-child rules, so nothing needs a style attribute.
//
// Each set also carries the logo the intro (src/lib/intro.ts) starts from,
// over the last mark and hidden unless the intro is running. The first
// measure happens before the browser paints, and the intro starts only once
// the trail is drawn at its measured size.
export function MarkTrail() {
  const ref = useRef<SVGSVGElement>(null);
  const [count, setCount] = useState(() => markCount(SERVER_SIZE.width, SERVER_SIZE.height));
  const [measured, setMeasured] = useState(false);

  useClientLayoutEffect(() => {
    const svg = ref.current;
    const host = svg?.parentElement;
    if (!svg || !host) return;
    const measure = () => setCount(markCount(host.clientWidth, svg.getBoundingClientRect().height));
    measure();
    setMeasured(true);
    const sizes = new ResizeObserver(measure);
    sizes.observe(host);
    return () => sizes.disconnect();
  }, []);

  useEffect(() => {
    if (measured && ref.current) return playIntro(ref.current, STEP);
  }, [measured]);

  const width = trailWidth(count);
  const sets = [
    ["dark", rampColours(RAMP_DARK, count)],
    ["light", rampColours(RAMP_LIGHT, count)],
  ] as const;

  return (
    <svg
      ref={ref}
      className="mark-trail"
      viewBox={`0 0 ${width} ${MARK_H}`}
      preserveAspectRatio="xMaxYMid meet"
      aria-hidden="true"
      focusable="false"
      data-marks={count}
    >
      <defs>
        <path id="kern-mark" d={MARK_PATH} />
      </defs>
      {sets.map(([name, colours]) => (
        <g key={name} className={`trail-marks trail-marks-${name}`}>
          {colours.map((fill, i) => (
            <use key={i} className="trail-mark" href="#kern-mark" x={i * STEP} fill={fill} />
          ))}
          <g transform={`translate(${(count - 1) * STEP} 0)`}>
            <path className="trail-logo" d={INTRO_LOGO_PATH} fill={colours.at(-1)} />
          </g>
        </g>
      ))}
    </svg>
  );
}

// The uncut mark, for the nav. Takes the current text colour.
export function Logo({ size }: { size: number }) {
  return (
    <svg
      className="kern-logo"
      viewBox={`0 0 ${LOGO_W} ${MARK_H}`}
      width={(size * LOGO_W) / MARK_H}
      height={size}
      aria-hidden="true"
      focusable="false"
    >
      <path d={LOGO_PATH} fill="currentColor" />
    </svg>
  );
}
