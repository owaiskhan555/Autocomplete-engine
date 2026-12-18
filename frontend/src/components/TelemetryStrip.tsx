"use client";

import type { EngineStats, SearchResponse } from "@/lib/types";

interface TelemetryStripProps {
  lastSearch: SearchResponse | null;
  rttMs: number;
  stats: EngineStats | null;
  notice: string | null;
}

export function TelemetryStrip({
  lastSearch,
  rttMs,
  stats,
  notice,
}: TelemetryStripProps) {
  const status = lastSearch?.cache_status ?? "IDLE";
  const computeUs = lastSearch?.compute_time_us ?? 0;
  const computeMs = lastSearch?.compute_time_ms ?? 0;
  const bf = lastSearch?.brute_force ?? null;
  const speedup = lastSearch?.speedup_factor ?? null;

  const badgeStyles =
    status === "HIT"
      ? "border-emerald-500/50 bg-emerald-500/15 text-emerald-300 shadow-[0_0_24px_-6px_rgba(16,185,129,0.45)]"
      : status === "MISS"
        ? "border-amber-500/50 bg-amber-500/15 text-amber-300 shadow-[0_0_24px_-6px_rgba(245,158,11,0.35)]"
        : "border-zinc-800 bg-zinc-900/70 text-zinc-400";

  const dotStyles =
    status === "HIT"
      ? "bg-emerald-400"
      : status === "MISS"
        ? "bg-amber-400"
        : "bg-zinc-600";

  return (
    <section className="space-y-2.5">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {/* Cache Status Pill */}
        <div
          className={`flex flex-col justify-between rounded-xl border p-3.5 transition-all duration-200 ${badgeStyles}`}
        >
          <span className="font-mono text-[10px] uppercase tracking-widest opacity-80">
            Pipeline Path
          </span>
          <div className="mt-1.5 flex items-center gap-2">
            <span className={`h-2.5 w-2.5 rounded-full ${dotStyles}`} />
            <span className="font-mono text-sm font-bold tracking-tight">
              {status === "HIT"
                ? "CACHE HIT (LRU)"
                : status === "MISS"
                  ? "MISS → TRIE + HEAP"
                  : "IDLE"}
            </span>
          </div>
          <span className="mt-1 font-mono text-[11px] opacity-75">
            {status === "HIT"
              ? "O(1) Hash + DLL Move"
              : status === "MISS"
                ? "O(P) Walk + Min-Heap"
                : "Type a prefix to start"}
          </span>
        </div>

        {/* Pure DS Compute Latency */}
        <div className="flex flex-col justify-between rounded-xl border border-zinc-800 bg-zinc-900/60 p-3.5">
          <span className="font-mono text-[10px] uppercase tracking-widest text-zinc-500">
            DS Compute Time
          </span>
          <div className="mt-1.5 flex items-baseline gap-1.5 font-mono tabular">
            <span
              className={`text-2xl font-bold ${
                status === "HIT"
                  ? "text-emerald-300"
                  : status === "MISS"
                    ? "text-amber-300"
                    : "text-zinc-200"
              }`}
            >
              {status === "IDLE" ? "0.00" : computeUs.toFixed(2)}
            </span>
            <span className="text-xs text-zinc-500">µs</span>
          </div>
          <span className="mt-1 font-mono text-[11px] text-zinc-500 tabular">
            {computeMs.toFixed(4)} ms (RAM only)
          </span>
        </div>

        {/* Full HTTP Round-Trip */}
        <div className="flex flex-col justify-between rounded-xl border border-zinc-800 bg-zinc-900/60 p-3.5">
          <span className="font-mono text-[10px] uppercase tracking-widest text-zinc-500">
            API Round-Trip
          </span>
          <div className="mt-1.5 flex items-baseline gap-1.5 font-mono tabular">
            <span className="text-2xl font-bold text-zinc-100">
              {status === "IDLE" ? "0.0" : rttMs.toFixed(1)}
            </span>
            <span className="text-xs text-zinc-500">ms</span>
          </div>
          <span className="mt-1 font-mono text-[11px] text-zinc-500">
            {bf && speedup !== null
              ? `${speedup}x vs ${bf.compute_time_us.toFixed(1)} µs scan`
              : "Includes HTTP + JSON"}
          </span>
        </div>

        {/* Cache Hit Ratio */}
        <div className="flex flex-col justify-between rounded-xl border border-zinc-800 bg-zinc-900/60 p-3.5">
          <span className="font-mono text-[10px] uppercase tracking-widest text-zinc-500">
            Cache Hit Ratio
          </span>
          <div className="mt-1.5 flex items-baseline gap-1 font-mono tabular">
            <span className="text-2xl font-bold text-zinc-100">
              {(stats?.hit_ratio ?? 0).toFixed(1)}
            </span>
            <span className="text-xs text-zinc-500">%</span>
          </div>
          <span className="mt-1 font-mono text-[11px] text-zinc-500 tabular">
            {stats?.cache_hits ?? 0} hits · {stats?.cache_misses ?? 0} misses
          </span>
        </div>

        {/* Memory & Occupancy */}
        <div className="flex flex-col justify-between rounded-xl border border-zinc-800 bg-zinc-900/60 p-3.5">
          <span className="font-mono text-[10px] uppercase tracking-widest text-zinc-500">
            Memory Footprint
          </span>
          <div className="mt-1.5 flex items-baseline gap-1.5 font-mono tabular">
            <span className="text-2xl font-bold text-zinc-100">
              {stats?.cache_size ?? 0}
              <span className="text-base font-medium text-zinc-500">
                /{stats?.cache_capacity ?? 8}
              </span>
            </span>
            <span className="text-xs text-zinc-500">slots</span>
          </div>
          <span className="mt-1 font-mono text-[11px] text-zinc-500 tabular">
            {(stats?.trie_nodes ?? 0).toLocaleString()} nodes ·{" "}
            {(stats?.word_count ?? 0).toLocaleString()} terms
          </span>
        </div>
      </div>

      {/* Live Eviction / Invalidation Banner */}
      {(notice || lastSearch?.evicted_key) && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-zinc-800 bg-zinc-900/70 px-3.5 py-2 font-mono text-xs text-zinc-300">
          <span>
            {notice ? (
              <span className="text-sky-300">{notice}</span>
            ) : (
              <>
                <span className="text-rose-400">LRU EVICTION:</span> Tail node{" "}
                <span className="rounded bg-rose-500/15 px-1.5 py-0.5 text-rose-300">
                  {lastSearch?.evicted_key}
                </span>{" "}
                dropped to stay within capacity.
              </>
            )}
          </span>
          <span className="text-zinc-500 tabular">
            Total evictions: {stats?.cache_evictions ?? 0} · Invalidations:{" "}
            {stats?.cache_invalidations ?? 0}
          </span>
        </div>
      )}
    </section>
  );
}
