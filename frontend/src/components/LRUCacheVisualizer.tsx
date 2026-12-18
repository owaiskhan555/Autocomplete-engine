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

export function LRUCacheVisualizer({ nodes, capacity, activeKey, evictedKey, onResizeCapacity, onClearCache, onSelectPrefix, isMutating }: LRUCacheVisualizerProps) {
  return (
    <section className="h-full rounded-xl border border-zinc-800 bg-zinc-950/80 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-semibold text-zinc-100">LRU Cache Visualizer</h2>
        <div className="flex gap-2">
          <select value={capacity} disabled={isMutating} onChange={(event) => onResizeCapacity(Number(event.target.value))} className="rounded-lg border border-zinc-700 bg-black px-2 py-1 text-xs text-zinc-300">
            {Array.from({ length: 31 }, (_, index) => index + 2).map((value) => (
              <option key={value} value={value}>{value}</option>
            ))}
          </select>
          <button type="button" disabled={isMutating} onClick={onClearCache} className="rounded-lg border border-rose-500/40 px-3 py-1 text-xs text-rose-300">Clear</button>
        </div>
      </div>
      {evictedKey && <div className="mt-3 text-xs text-amber-300">Evicted: {evictedKey}</div>}
      <div className="mt-4 flex flex-wrap gap-2">
        {nodes.map((node) => (
          <button
            key={node.key}
            type="button"
            onClick={() => onSelectPrefix(node.prefix)}
            className={`min-w-28 rounded-lg border px-3 py-2 text-left ${activeKey === node.key ? "border-emerald-400 bg-emerald-500/15" : "border-zinc-700 bg-zinc-900"}`}
          >
            <div className="font-mono text-xs text-zinc-200">{node.prefix}|{node.k}</div>
            <div className="mt-1 text-[10px] text-zinc-500">{node.result_count} results · {node.hits} hits</div>
          </button>
        ))}
        {nodes.length === 0 && <div className="text-sm text-zinc-500">Cache is empty.</div>}
      </div>
    </section>
  );
}