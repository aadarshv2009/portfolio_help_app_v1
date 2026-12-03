"use client";

import { useState } from "react";

export default function InfoTooltip({ term }: { term: string }) {
  const [open, setOpen] = useState(false);
  const definition = term;

  return (
    <span className="relative inline-flex items-center">
      <button
        type="button"
        aria-label="What does this mean?"
        onClick={() => setOpen((o) => !o)}
        onBlur={() => setOpen(false)}
        className="ml-1.5 inline-flex h-4 w-4 items-center justify-center rounded-full text-[10px] font-semibold"
        style={{
          color: "var(--bg-surface)",
          background: "var(--text-muted)",
        }}
      >
        ?
      </button>
      {open && (
        <span
          role="tooltip"
          className="absolute left-1/2 top-6 z-20 w-56 -translate-x-1/2 rounded-lg p-3 text-xs leading-snug shadow-lg"
          style={{ background: "var(--bg-surface-raised)", color: "var(--text-primary)", border: "1px solid var(--border-hairline)" }}
        >
          {definition}
        </span>
      )}
    </span>
  );
}
