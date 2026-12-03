"use client";

import { useEffect, useState } from "react";
import { marketStatus } from "@/lib/format";

const LABEL: Record<ReturnType<typeof marketStatus>, string> = {
  open: "Market open",
  pre: "Pre-market",
  post: "After hours",
  closed: "Market closed",
};

const DOT_COLOR: Record<ReturnType<typeof marketStatus>, string> = {
  open: "var(--gain)",
  pre: "var(--warning)",
  post: "var(--warning)",
  closed: "var(--text-muted)",
};

export default function MarketStatusPill() {
  const [status, setStatus] = useState<ReturnType<typeof marketStatus>>("closed");

  useEffect(() => {
    setStatus(marketStatus());
    const id = setInterval(() => setStatus(marketStatus()), 60_000);
    return () => clearInterval(id);
  }, []);

  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium"
      style={{ background: "var(--bg-surface-raised)", border: "1px solid var(--border-hairline)", color: "var(--text-secondary)" }}
    >
      <span className="inline-block h-1.5 w-1.5 rounded-full" style={{ background: DOT_COLOR[status] }} />
      {LABEL[status]}
    </span>
  );
}
