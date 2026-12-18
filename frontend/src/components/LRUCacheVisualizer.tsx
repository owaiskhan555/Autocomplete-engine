"use client";

import type { CacheNodeSnapshot } from "@/lib/types";

interface LRUCacheVisualizerProps {
  nodes: CacheNodeSnapshot[];
  capacity: number;
  activeKey: string | null;
  evictedKey: string | null;
  onResizeCapacity: (capacity: number) => void;
  onClearCache: () => void;
  onSelectPrefix: (prefix: string) => void;
  isMutating: boolean;
}

const CAP_OPTIONS = [4, 6, 8, 12];

export function LRUCacheVisualizer({
  nodes,
  capacity,
  activeKey,
  evictedKey,
  onResizeCapacity,
  onClearCache,
  onSelectPrefix,
  isMutating,
}: LRUCacheVisualizerProps) {
  const emptySlots = Math.max(0, capacity - nodes.length);

  return (
    <section className="flex flex-col rounded-2xl border border-zinc-800/90 bg-zinc-900/50 p-4 sm:p-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800/80 pb-3.5">
        <div>
          <h2 className="text-sm font-semibold text-zinc-100">
            LRU Cache Chain
          </h2>
          <p className="mt-0.5 font-mono text-[11px] text-zinc-500">
            Hash Map O(1) → Doubly Linked List (MRU Head ⇄ LRU Tail)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center rounded-lg border border-zinc-800 bg-zinc-950/90 p-0.5">
            <span className="px-2 font-mono text-[11px] text-zinc-500">Cap</span>
            {CAP_OPTIONS.map((cap) => (
              <button
                key={cap}
                type="button"
                disabled={isMutating}
                onClick={() => onResizeCapacity(cap)}
                className={`rounded-md px-2 py-0.5 font-mono text-xs transition ${
                  capacity === cap
                    ? "bg-zinc-800 font-semibold text-zinc-100"
                    : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                {cap}
              </button>
            ))}
          </div>

          <button
            type="button"
            disabled={isMutating}
            onClick={onClearCache}
            className="rounded-lg border border-zinc-800 bg-zinc-950/90 px-2.5 py-1 font-mono text-xs text-zinc-400 transition hover:border-rose-500/50 hover:text-rose-300 disabled:opacity-50"
          >
            Flush
          </button>
        </div>
      </div>

      {/* Horizontal Linked List Chain */}
      <div className="mt-4 overflow-x-auto pb-2">
        <div className="flex min-w-max items-stretch gap-2">
          {/* HEAD Sentinel */}
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-emerald-500/40 bg-emerald-950/20 px-2.5 py-3 font-mono text-[10px] text-emerald-400">
            <span className="font-bold">HEAD</span>
            <span className="mt-0.5 opacity-70">MRU</span>
          </div>

          {nodes.map((node) => {
            const isActive = activeKey === node.key;
            return (
              <div key={node.key} className="flex items-center gap-2">
                <span
                  className="font-mono text-xs text-zinc-600 select-none"
                  aria-hidden="true"
                >
                  ⇄
                </span>
                <button
                  type="button"
                  onClick={() => onSelectPrefix(node.prefix)}
                  className={`flex w-36 flex-col justify-between rounded-xl border p-3 text-left transition-all duration-200 ${
                    isActive
                      ? "border-emerald-400/80 bg-emerald-500/15 shadow-[0_0_20px_-6px_rgba(16,185,129,0.5)]"
                      : node.is_lru && nodes.length === capacity
                        ? "border-rose-500/40 bg-rose-950/15 hover:border-rose-400/70"
                        : "border-zinc-700/80 bg-zinc-950/90 hover:border-zinc-500"
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                      #{node.position}
                      {node.is_mru ? " · MRU" : node.is_lru ? " · LRU" : ""}
                    </span>
                    <span className="rounded bg-zinc-900 px-1.5 py-0.5 font-mono text-[10px] text-emerald-300 border border-zinc-800 tabular">
                      {node.hits}h
                    </span>
                  </div>

                  <div className="mt-2 truncate font-mono text-sm font-semibold text-zinc-100">
                    &quot;{node.prefix}&quot;
                  </div>

                  <div className="mt-1 flex items-center justify-between font-mono text-[10px] text-zinc-400">
                    <span>k={node.k}</span>
                    <span>{node.result_count} items</span>
                  </div>

                  <div className="mt-2 truncate border-t border-zinc-800/80 pt-1.5 text-[11px] text-zinc-500">
                    {node.top_term ?? "No matches"}
                  </div>
                </button>
              </div>
            );
          })}

          {/* Empty placeholders */}
          {Array.from({ length: emptySlots }).map((_, idx) => (
            <div key={`empty-${idx}`} className="flex items-center gap-2">
              <span className="font-mono text-xs text-zinc-800 select-none">⇄</span>
              <div className="flex w-24 flex-col items-center justify-center rounded-xl border border-dashed border-zinc-800 bg-zinc-950/40 p-3 font-mono text-[10px] text-zinc-600">
                <span>FREE</span>
                <span className="mt-0.5">slot</span>
              </div>
            </div>
          ))}

          {/* TAIL Sentinel */}
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs text-zinc-600 select-none">⇄</span>
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-rose-500/40 bg-rose-950/20 px-2.5 py-3 font-mono text-[10px] text-rose-400">
              <span className="font-bold">TAIL</span>
              <span className="mt-0.5 opacity-70">EVICT</span>
            </div>
          </div>
        </div>
      </div>

      {/* Hint footer */}
      <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-3 font-mono text-[11px] text-zinc-500">
        <span>
          {nodes.length === 0
            ? "Cache is empty. Search a few prefixes to populate DLL nodes."
            : "Click any cached block to replay its prefix and watch it jump to HEAD."}
        </span>
        {evictedKey && (
          <span className="text-rose-400">Last evicted: {evictedKey}</span>
        )}
      </div>
    </section>
  );
}
