// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 Sricharan Suresh (github.com/verycareful)
import { useEffect, useRef, useState } from "react";

export const COPY_LABEL = "Copy";
export const COPIED_LABEL = "Copied";
const COPIED_MESSAGE = "Copied to the clipboard";
const FAILED_MESSAGE = "Could not copy; select the text instead";
const RESET_MS = 2000;

// Copies text to the clipboard. It stays hidden in the prerendered page and
// in browsers with no clipboard, where pressing it could do nothing; the text
// beside it can still be selected by hand.
export function CopyButton({ text, label }: { text: string; label: string }) {
  const [ready, setReady] = useState(false);
  const [copied, setCopied] = useState(false);
  const [status, setStatus] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    setReady(typeof navigator !== "undefined" && navigator.clipboard !== undefined);
    return () => clearTimeout(timer.current);
  }, []);

  async function copy() {
    clearTimeout(timer.current);
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setStatus(COPIED_MESSAGE);
    } catch {
      setCopied(false);
      setStatus(FAILED_MESSAGE);
    }
    timer.current = setTimeout(() => {
      setCopied(false);
      setStatus("");
    }, RESET_MS);
  }

  return (
    <>
      <button
        type="button"
        className="button copy-button"
        aria-label={label}
        hidden={!ready}
        onClick={copy}
      >
        {copied ? (
          <>
            <svg className="copy-tick" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
              <path d="M3 8.5 6.5 12 13 4.5" />
            </svg>
            {COPIED_LABEL}
          </>
        ) : (
          COPY_LABEL
        )}
      </button>
      {/* A success shows on the button itself; a failure needs words on screen. */}
      <span className={status === FAILED_MESSAGE ? "copy-status" : "visually-hidden"} role="status">
        {status}
      </span>
    </>
  );
}
