"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { SearchIcon } from "./icons";

type Hit = { symbol: string; name: string; exchange: string };

export default function GlobalSearch() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Hit[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setOpen(true);
        setTimeout(() => inputRef.current?.focus(), 0);
      }
      if (e.key === "Escape") setOpen(false);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    if (query.trim().length === 0) {
      setResults([]);
      return;
    }
    setLoading(true);
    const handle = setTimeout(async () => {
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(query)}`);
        const data = await res.json();
        setResults(data.results ?? []);
        setActiveIndex(0);
      } catch {
        setResults([]);
      } finally {
        setLoading(false);
      }
    }, 200);
    return () => clearTimeout(handle);
  }, [query]);

  const select = useCallback(
    (hit: Hit) => {
      setOpen(false);
      setQuery("");
      setResults([]);
      router.push(`/research/${hit.symbol}`);
    },
    [router]
  );

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((i) => Math.min(i + 1, results.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((i) => Math.max(i - 1, 0));
    } else if (e.key === "Enter" && results[activeIndex]) {
      select(results[activeIndex]);
    }
  }

  return (
    <div className="relative w-full max-w-sm">
      <div
        className="flex items-center gap-2 rounded-md px-3 py-1.5 text-sm"
        style={{ background: "var(--bg-surface)", border: "1px solid var(--border-hairline)" }}
      >
        <SearchIcon className="h-4 w-4" style={{ color: "var(--text-muted)" } as React.CSSProperties} />
        <input
          ref={inputRef}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 150)}
          onKeyDown={onKeyDown}
          placeholder="Search symbol or company…"
          className="w-full bg-transparent outline-none"
          style={{ color: "var(--text-primary)" }}
        />
        <kbd
          className="hidden shrink-0 rounded px-1.5 py-0.5 text-[10px] sm:inline-block"
          style={{ background: "var(--bg-surface-raised)", color: "var(--text-muted)", border: "1px solid var(--border-hairline)" }}
        >
          ⌘K
        </kbd>
      </div>

      {open && query.trim().length > 0 && (
        <div
          className="absolute left-0 right-0 top-full z-30 mt-1.5 overflow-hidden rounded-md"
          style={{ background: "var(--bg-surface-raised)", border: "1px solid var(--border-hairline)" }}
        >
          {loading && <div className="px-3 py-2 text-xs" style={{ color: "var(--text-muted)" }}>Searching…</div>}
          {!loading && results.length === 0 && (
            <div className="px-3 py-2 text-xs" style={{ color: "var(--text-muted)" }}>No matches.</div>
          )}
          {results.map((hit, i) => (
            <button
              key={hit.symbol}
              onMouseDown={() => select(hit)}
              className="flex w-full items-center justify-between px-3 py-2 text-left text-sm"
              style={{ background: i === activeIndex ? "var(--bg-hover)" : "transparent" }}
            >
              <span>
                <span className="font-semibold">{hit.symbol}</span>
                <span className="ml-2 truncate" style={{ color: "var(--text-secondary)" }}>
                  {hit.name}
                </span>
              </span>
              <span className="text-[10px]" style={{ color: "var(--text-muted)" }}>
                {hit.exchange}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
