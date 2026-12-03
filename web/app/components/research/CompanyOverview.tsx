import type { Fundamentals } from "@/lib/fundamentals";

export default function CompanyOverview({ fundamentals }: { fundamentals: Fundamentals | null }) {
  if (!fundamentals || (!fundamentals.description && !fundamentals.sector)) {
    return (
      <p className="text-sm" style={{ color: "var(--text-muted)" }}>
        Company overview not available for this symbol.
      </p>
    );
  }
  return (
    <div>
      {fundamentals.sector && (
        <div className="mb-3 flex gap-2 text-xs">
          <span
            className="rounded px-2 py-1"
            style={{ background: "var(--bg-surface-raised)", color: "var(--text-secondary)" }}
          >
            {fundamentals.sector}
          </span>
          {fundamentals.industry && (
            <span
              className="rounded px-2 py-1"
              style={{ background: "var(--bg-surface-raised)", color: "var(--text-secondary)" }}
            >
              {fundamentals.industry}
            </span>
          )}
        </div>
      )}
      {fundamentals.description && (
        <p className="text-sm leading-relaxed" style={{ color: "var(--text-secondary)" }}>
          {fundamentals.description}
        </p>
      )}
      {fundamentals.website && (
        <a
          href={fundamentals.website}
          target="_blank"
          rel="noreferrer"
          className="mt-2 inline-block text-xs"
          style={{ color: "var(--accent)" }}
        >
          {fundamentals.website.replace(/^https?:\/\//, "")}
        </a>
      )}
    </div>
  );
}
