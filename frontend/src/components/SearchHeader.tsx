"use client";

import { useState, type FormEvent, type KeyboardEvent } from "react";
import type { SuggestionItem } from "@/lib/types";

interface SearchHeaderProps {
  query: string;
  onQueryChange: (value: string) => void;
  results: SuggestionItem[];
  cacheStatus: "IDLE" | "HIT" | "MISS";
  k: number;
  onKChange: (value: number) => void;
  compareMode: boolean;
  onCompareToggle: () => void;
  onSelectTerm: (term: string) => void;
  onInsertTerm: (term: string, frequency: number) => Promise<void>;
  isLoading: boolean;
  isMutating: boolean;
}

const DEMO_PREFIXES = ["py", "pyt", "next", "fast", "bin", "lru", "graph", "how to"];
const K_OPTIONS = [3, 5, 10];

function renderHighlighted(term: string, query: string) {
  const cleanPrefix = query.trimStart().toLowerCase();
  if (!cleanPrefix || !term.toLowerCase().startsWith(cleanPrefix)) {
    return <span>{term}</span>;
  }
  const matched = term.slice(0, cleanPrefix.length);
  const rest = term.slice(cleanPrefix.length);
  return (
    <>
      <span className="text-emerald-300 font-semibold">{matched}</span>
      <span className="text-zinc-100">{rest}</span>
    </>
  );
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
  const [activeSelection, setActiveSelection] = useState({ results, index: results.length > 0 ? 0 : -1 });
  const activeIndex =
    activeSelection.results === results
      ? activeSelection.index
      : results.length > 0
        ? 0
        : -1;
  const [showInsert, setShowInsert] = useState<boolean>(false);
  const [newTerm, setNewTerm] = useState<string>("");
  const [newFreq, setNewFreq] = useState<string>("500");

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (!results.length) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveSelection({ results, index: (activeIndex + 1) % results.length });
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveSelection({
        results,
        index: activeIndex <= 0 ? results.length - 1 : activeIndex - 1,
      });
    } else if (e.key === "Enter" && activeIndex >= 0 && results[activeIndex]) {
      e.preventDefault();
      onSelectTerm(results[activeIndex].term);
    } else if (e.key === "Escape") {
      e.preventDefault();
      onQueryChange("");
    }
  };

  const handleInsertSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const cleaned = newTerm.trim();
    if (!cleaned) return;
    const freqNum = Math.max(1, Number.parseInt(newFreq, 10) || 100);
    await onInsertTerm(cleaned, freqNum);
    setNewTerm("");
    setNewFreq("500");
    setShowInsert(false);
  };

  const maxFreq = results.reduce((max, item) => Math.max(max, item.frequency), 1);

  return (
    <section className="rounded-2xl border border-zinc-800/90 bg-zinc-900/60 p-4 shadow-2xl shadow-black/40 backdrop-blur-md sm:p-5">
      {/* Command Input Row */}
      <div className="relative">
        <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-4 text-zinc-500">
          <svg
            className="h-5 w-5"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={1.8}
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M21 21l-4.35-4.35M17 10.5a6.5 6.5 0 11-13 0 6.5 6.5 0 0113 0z"
            />
          </svg>
        </div>

        <input
          type="text"
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Type any prefix (e.g. py, next, lru, bin, how to) — fires live on every keystroke..."
          autoComplete="off"
          spellCheck={false}
          aria-label="Autocomplete search input"
          className="w-full rounded-xl border border-zinc-700/80 bg-zinc-950/90 py-3.5 pl-12 pr-28 text-base text-zinc-100 placeholder-zinc-500 outline-none transition focus:border-emerald-500/70 focus:ring-2 focus:ring-emerald-500/20 sm:text-lg"
        />

        <div className="absolute inset-y-0 right-0 flex items-center gap-2 pr-3">
          {isLoading && (
            <span
              className="h-2 w-2 animate-pulse rounded-full bg-amber-400"
              title="Querying engine..."
            />
          )}
          {query && (
            <button
              type="button"
              onClick={() => onQueryChange("")}
              className="rounded-md border border-zinc-700/80 bg-zinc-900 px-2 py-1 font-mono text-[11px] text-zinc-400 transition hover:border-zinc-500 hover:text-zinc-100"
            >
              CLR
            </button>
          )}
          <span className="hidden rounded-md border border-zinc-800 bg-zinc-900/90 px-2 py-1 font-mono text-[11px] text-zinc-500 sm:inline-block">
            ↑↓ Enter
          </span>
        </div>
      </div>

      {/* Control Bar */}
      <div className="mt-3.5 flex flex-wrap items-center justify-between gap-3">
        {/* Quick demo prefixes */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 font-mono text-[11px] uppercase tracking-wider text-zinc-500">
            Try:
          </span>
          {DEMO_PREFIXES.map((sample) => (
            <button
              key={sample}
              type="button"
              onClick={() => onQueryChange(sample)}
              className={`rounded-md border px-2 py-0.5 font-mono text-xs transition ${
                query === sample
                  ? "border-emerald-500/60 bg-emerald-500/15 text-emerald-300"
                  : "border-zinc-800 bg-zinc-950/70 text-zinc-400 hover:border-zinc-600 hover:text-zinc-200"
              }`}
            >
              {sample}
            </button>
          ))}
        </div>

        {/* Engine controls */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Top-k selector */}
          <div className="flex items-center rounded-lg border border-zinc-800 bg-zinc-950/80 p-0.5">
            <span className="px-2 font-mono text-[11px] text-zinc-500">Top</span>
            {K_OPTIONS.map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => onKChange(opt)}
                className={`rounded-md px-2.5 py-1 font-mono text-xs transition ${
                  k === opt
                    ? "bg-zinc-800 font-semibold text-zinc-100 shadow-sm"
                    : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                {opt}
              </button>
            ))}
          </div>

          {/* Compare Brute-Force Toggle */}
          <button
            type="button"
            onClick={onCompareToggle}
            className={`flex items-center gap-1.5 rounded-lg border px-3 py-1.5 font-mono text-xs transition ${
              compareMode
                ? "border-amber-500/60 bg-amber-500/15 text-amber-300"
                : "border-zinc-800 bg-zinc-950/80 text-zinc-400 hover:border-zinc-600 hover:text-zinc-200"
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                compareMode ? "bg-amber-400" : "bg-zinc-600"
              }`}
            />
            Compare O(N)
          </button>

          {/* Insert Term Drawer Button */}
          <button
            type="button"
            onClick={() => setShowInsert((prev) => !prev)}
            className={`rounded-lg border px-3 py-1.5 font-mono text-xs transition ${
              showInsert
                ? "border-sky-500/60 bg-sky-500/15 text-sky-300"
                : "border-zinc-800 bg-zinc-950/80 text-zinc-300 hover:border-zinc-600 hover:text-white"
            }`}
          >
            {showInsert ? "Close" : "+ Insert Term"}
          </button>
        </div>
      </div>

      {/* Collapsible Insert New Term Drawer */}
      {showInsert && (
        <form
          onSubmit={handleInsertSubmit}
          className="mt-3.5 flex flex-col gap-2.5 rounded-xl border border-sky-500/30 bg-sky-950/20 p-3 sm:flex-row sm:items-end"
        >
          <div className="flex-1">
            <label className="mb-1 block font-mono text-[11px] uppercase tracking-wider text-sky-300/80">
              New Query / Term
            </label>
            <input
              type="text"
              value={newTerm}
              onChange={(e) => setNewTerm(e.target.value)}
              placeholder="e.g. python radix sort engine"
              required
              className="w-full rounded-lg border border-zinc-700/80 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 placeholder-zinc-500 outline-none focus:border-sky-500"
            />
          </div>
          <div className="w-full sm:w-32">
            <label className="mb-1 block font-mono text-[11px] uppercase tracking-wider text-sky-300/80">
              Weight / Freq
            </label>
            <input
              type="number"
              min={1}
              max={1000000}
              value={newFreq}
              onChange={(e) => setNewFreq(e.target.value)}
              className="w-full rounded-lg border border-zinc-700/80 bg-zinc-950 px-3 py-2 font-mono text-sm text-zinc-100 outline-none focus:border-sky-500 tabular"
            />
          </div>
          <button
            type="submit"
            disabled={isMutating || !newTerm.trim()}
            className="rounded-lg bg-sky-500 px-4 py-2 font-mono text-xs font-semibold text-zinc-950 transition hover:bg-sky-400 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isMutating ? "Saving..." : "Add to Trie"}
          </button>
        </form>
      )}

      {/* Ranked Autocomplete Suggestions */}
      {query.trim().length > 0 && (
        <div className="mt-4 overflow-hidden rounded-xl border border-zinc-800/90 bg-zinc-950/90">
          <div className="flex items-center justify-between border-b border-zinc-800/80 px-3.5 py-2 font-mono text-[11px] text-zinc-500">
            <span>
              TOP-{k} RANKED COMPLETIONS ({results.length} returned)
            </span>
            <span
              className={
                cacheStatus === "HIT"
                  ? "text-emerald-400"
                  : cacheStatus === "MISS"
                    ? "text-amber-400"
                    : "text-zinc-500"
              }
            >
              {cacheStatus === "HIT"
                ? "Served from LRU Cache"
                : cacheStatus === "MISS"
                  ? "Computed via Trie + Min-Heap"
                  : ""}
            </span>
          </div>

          {results.length === 0 ? (
            <div className="px-4 py-6 text-center text-sm text-zinc-500">
              No completions found for{" "}
              <span className="font-mono text-zinc-300">&quot;{query}&quot;</span>. Click{" "}
              <span className="text-sky-400">+ Insert Term</span> above to add it live.
            </div>
          ) : (
            <ul className="divide-y divide-zinc-800/60">
              {results.map((item, idx) => {
                const isActive = idx === activeIndex;
                const barWidth = Math.max(8, Math.round((item.frequency / maxFreq) * 100));
                return (
                  <li
                    key={item.term}
                    onMouseEnter={() => setActiveSelection({ results, index: idx })}
                    onClick={() => onSelectTerm(item.term)}
                    className={`group relative flex cursor-pointer items-center justify-between gap-3 px-4 py-2.5 transition ${
                      isActive ? "bg-zinc-800/60" : "hover:bg-zinc-900/70"
                    }`}
                  >
                    {/* Subtle frequency bar background */}
                    <div
                      className="pointer-events-none absolute inset-y-0 left-0 bg-emerald-500/4 transition-all"
                      style={{ width: `${barWidth}%` }}
                    />

                    <div className="relative flex min-w-0 items-center gap-3">
                      <span className="w-5 shrink-0 font-mono text-xs text-zinc-500 tabular">
                        #{idx + 1}
                      </span>
                      <span className="truncate text-sm sm:text-[15px]">
                        {renderHighlighted(item.term, query)}
                      </span>
                    </div>

                    <div className="relative flex shrink-0 items-center gap-3">
                      <span className="rounded bg-zinc-900 px-2 py-0.5 font-mono text-xs text-zinc-300 border border-zinc-800 tabular">
                        {item.frequency.toLocaleString()}
                      </span>
                      <button
                        type="button"
                        disabled={isMutating}
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectTerm(item.term);
                        }}
                        className="rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 font-mono text-[11px] font-medium text-emerald-300 transition hover:border-emerald-400 hover:bg-emerald-500/20 disabled:opacity-50"
                      >
                        Boost +1
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}
