"use client";

import type { LogEntry, SearchResponse } from "@/lib/types";

interface TrieInspectorProps {
  lastSearch: SearchResponse | null;
  rootNextChars: string[];
  logs: LogEntry[];
  onAppendChar: (ch: string) => void;
}

const EVENT_COLORS: Record<string, string> = {
  HIT: "border-emerald-500/40 bg-emerald-500/15 text-emerald-300",
  MISS: "border-amber-500/40 bg-amber-500/15 text-amber-300",
  BOOST: "border-sky-500/40 bg-sky-500/15 text-sky-300",
  INSERT: "border-violet-500/40 bg-violet-500/15 text-violet-300",
  CLEAR: "border-zinc-700 bg-zinc-800 text-zinc-300",
  RESIZE: "border-zinc-700 bg-zinc-800 text-zinc-300",
  BOOT: "border-zinc-700 bg-zinc-800 text-zinc-400",
};

export function TrieInspector({
  lastSearch,
  rootNextChars,
  logs,
  onAppendChar,
}: TrieInspectorProps) {
  const path = lastSearch?.path ?? [];
  const nextChars =
    lastSearch && lastSearch.normalized_prefix
      ? lastSearch.next_chars ?? []
      : rootNextChars;

  return (
    <section className="flex flex-col rounded-2xl border border-zinc-800/90 bg-zinc-900/50 p-4 sm:p-5">
      {/* Header */}
      <div className="border-b border-zinc-800/80 pb-3.5">
        <h2 className="text-sm font-semibold text-zinc-100">
          Trie Traversal &amp; Big-O Trace
        </h2>
        <p className="mt-0.5 font-mono text-[11px] text-zinc-500">
          Prefix path O(P) · Iterative DFS · Bounded Min-Heap O(M log k)
        </p>
      </div>

      {/* Character Path Breadcrumb */}
      <div className="mt-4">
        <div className="mb-2 flex items-center justify-between font-mono text-[10px] uppercase tracking-widest text-zinc-500">
          <span>Active Prefix Walk</span>
          <span>depth: {path.length}</span>
        </div>

        <div className="flex min-h-11 flex-wrap items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-950/90 p-2.5">
          <span className="rounded-md border border-zinc-700 bg-zinc-900 px-2 py-1 font-mono text-[11px] font-semibold text-zinc-300">
            ROOT
          </span>
          {path.map((ch, idx) => (
            <div key={`${ch}-${idx}`} className="flex items-center gap-1.5">
              <span className="font-mono text-xs text-zinc-600">→</span>
              <span
                className={`rounded-md border px-2.5 py-1 font-mono text-xs font-bold ${
                  lastSearch?.cache_status === "HIT"
                    ? "border-emerald-500/50 bg-emerald-500/15 text-emerald-300"
                    : "border-amber-500/50 bg-amber-500/15 text-amber-300"
                }`}
              >
                {ch === " " ? "␣" : ch}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Next Branching Characters */}
      <div className="mt-3.5">
        <span className="mb-1.5 block font-mono text-[10px] uppercase tracking-widest text-zinc-500">
          Next Branches (click to extend)
        </span>
        <div className="flex flex-wrap gap-1.5">
          {nextChars.length === 0 ? (
            <span className="font-mono text-xs text-zinc-600">
              Leaf node / no matching child branch
            </span>
          ) : (
            nextChars.map((ch) => (
              <button
                key={ch}
                type="button"
                onClick={() => onAppendChar(ch)}
                className="rounded-md border border-zinc-800 bg-zinc-950/80 px-2.5 py-1 font-mono text-xs text-zinc-300 transition hover:border-amber-500/50 hover:bg-amber-500/10 hover:text-amber-200"
              >
                {ch === " " ? "space" : ch}
              </button>
            ))
          )}
        </div>
      </div>

      {/* Subtree Work Counters */}
      <div className="mt-4 grid grid-cols-3 gap-2">
        <div className="rounded-xl border border-zinc-800/80 bg-zinc-950/80 p-2.5">
          <div className="font-mono text-[10px] text-zinc-500">Nodes Visited</div>
          <div className="mt-1 font-mono text-base font-bold text-zinc-100 tabular">
            {lastSearch?.nodes_visited ?? 0}
          </div>
        </div>
        <div className="rounded-xl border border-zinc-800/80 bg-zinc-950/80 p-2.5">
          <div className="font-mono text-[10px] text-zinc-500">Subtree Terms</div>
          <div className="mt-1 font-mono text-base font-bold text-zinc-100 tabular">
            {lastSearch?.candidates_scanned ?? 0}
          </div>
        </div>
        <div className="rounded-xl border border-zinc-800/80 bg-zinc-950/80 p-2.5">
          <div className="font-mono text-[10px] text-zinc-500">Heap Compares</div>
          <div className="mt-1 font-mono text-base font-bold text-zinc-100 tabular">
            {lastSearch?.heap_comparisons ?? 0}
          </div>
        </div>
      </div>

      {/* Append-Only Execution Trace Log */}
      <div className="mt-4">
        <span className="mb-1.5 block font-mono text-[10px] uppercase tracking-widest text-zinc-500">
          Execution Trace Log
        </span>
        <div className="max-h-56 overflow-y-auto rounded-xl border border-zinc-800/90 bg-zinc-950/90 p-2 font-mono text-[11px]">
          {logs.length === 0 ? (
            <div className="p-2 text-zinc-600">Waiting for engine operations...</div>
          ) : (
            <ul className="space-y-1.5">
              {logs.map((entry, idx) => (
                <li
                  key={`${entry.timestamp}-${entry.event}-${idx}`}
                  className="rounded-lg border border-zinc-800/60 bg-zinc-900/40 px-2.5 py-1.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        className={`rounded border px-1.5 py-0.5 text-[10px] font-bold ${
                          EVENT_COLORS[entry.event] ?? EVENT_COLORS.BOOT
                        }`}
                      >
                        {entry.event}
                      </span>
                      <span className="text-zinc-200">
                        {entry.prefix !== "—" ? `"${entry.prefix}"` : "—"}
                      </span>
                      {entry.k > 0 && (
                        <span className="text-zinc-500">k={entry.k}</span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 text-zinc-500 tabular">
                      {entry.compute_us > 0 && (
                        <span className="text-zinc-300">
                          {entry.compute_us.toFixed(2)} µs
                        </span>
                      )}
                      <span>{entry.timestamp}</span>
                    </div>
                  </div>
                  <div className="mt-1 text-[10px] leading-relaxed text-zinc-400">
                    {entry.ops_trace}
                    {entry.evicted && (
                      <span className="ml-1.5 text-rose-400">
                        [evicted: {entry.evicted}]
                      </span>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
