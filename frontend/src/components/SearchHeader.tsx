"use client";

import { useState } from "react";
import type { SearchResult } from "@/lib/types";

interface SearchHeaderProps {
  query: string;
  onQueryChange: (query: string) => void;
  results: SearchResult[];
  cacheStatus: "HIT" | "MISS" | "IDLE";
  k: number;
  onKChange: (k: number) => void;
  compareMode: boolean;
  onCompareToggle: () => void;
  onSelectTerm: (term: string) => void;
  onInsertTerm: (term: string, frequency: number) => void | Promise<void>;
  isLoading: boolean;
  isMutating: boolean;
}

export function SearchHeader({
  query,
  onQueryChange,
  results,
  cacheStatus,
  k,
  onKChange,
  compareMode,
  onCompareToggle,
  onSelectTerm,
  onInsertTerm,
  isLoading,
  isMutating,
}: SearchHeaderProps) {
  const [term, setTerm] = useState("");
  const [frequency, setFrequency] = useState(50);

  return (
    <section className="rounded-xl border border-zinc-800 bg-zinc-950/80 p-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end">
        <label className="flex-1 font-mono text-xs text-zinc-400">
          Prefix query
          <input
            value={query}
            onChange={(event) => onQueryChange(event.target.value)}
            className="mt-1 w-full rounded-lg border border-zinc-700 bg-black px-3 py-2 text-sm text-zinc-100 outline-none focus:border-emerald-500"
            placeholder="Type a prefix..."
          />
        </label>
        <label className="font-mono text-xs text-zinc-400">
          Top K
          <select
            value={k}
            onChange={(event) => onKChange(Number(event.target.value))}
            className="ml-2 rounded-lg border border-zinc-700 bg-black px-2 py-2 text-zinc-100"
          >
            {[1, 3, 5, 10, 20].map((value) => (
              <option key={value} value={value}>{value}</option>
            ))}
          </select>
        </label>
        <button type="button" onClick={onCompareToggle} className="rounded-lg border border-zinc-700 px-3 py-2 font-mono text-xs text-zinc-300">
          Compare: {compareMode ? "ON" : "OFF"}
        </button>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <span className="font-mono text-xs text-zinc-500">
          Cache {cacheStatus} {isLoading ? "· searching" : ""}
        </span>
        {results.map((result) => (
          <button
            key={result.term}
            type="button"
            disabled={isMutating}
            onClick={() => onSelectTerm(result.term)}
            className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-sm text-emerald-200"
          >
            {result.term} <span className="text-zinc-500">{result.frequency}</span>
          </button>
        ))}
      </div>

      <form
        className="mt-4 flex flex-wrap gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          if (term.trim()) void onInsertTerm(term.trim(), frequency);
        }}
      >
        <input value={term} onChange={(event) => setTerm(event.target.value)} className="rounded-lg border border-zinc-700 bg-black px-3 py-2 text-sm text-zinc-100" placeholder="Insert term" />
        <input type="number" min={1} max={1000000} value={frequency} onChange={(event) => setFrequency(Number(event.target.value))} className="w-28 rounded-lg border border-zinc-700 bg-black px-3 py-2 text-sm text-zinc-100" />
        <button type="submit" disabled={isMutating} className="rounded-lg bg-emerald-600 px-3 py-2 text-sm font-medium text-white disabled:opacity-50">
          Insert / Update
        </button>
      </form>
    </section>
  );
}