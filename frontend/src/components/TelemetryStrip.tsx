"use client";

import type { EngineStats, SearchResponse } from "@/lib/types";

interface TelemetryStripProps {
  lastSearch: SearchResponse | null;
  rttMs: number;
  stats: EngineStats | null;
  notice: string | null;
}

export function TelemetryStrip({ lastSearch, rttMs, stats, notice }: TelemetryStripProps) {
  const items = [
    ["HTTP RTT", `${rttMs.toFixed(2)} ms`],
    ["Compute", `${lastSearch?.compute_time_us.toFixed(2) ?? "0"} us`],
    ["Nodes", String(lastSearch?.nodes_visited ?? 0)],
    ["Candidates", String(lastSearch?.candidates_scanned ?? 0)],
    ["Heap Ops", String(lastSearch?.heap_comparisons ?? 0)],
    ["Hit Ratio", `${stats?.hit_ratio.toFixed(1) ?? "0"}%`],
  ];

  return (
    <section className="rounded-xl border border-zinc-800 bg-zinc-950/80 p-3">
      {notice && <div className="mb-3 rounded-lg border border-emerald-500/30 bg-emerald-950/30 px-3 py-2 text-sm text-emerald-200">{notice}</div>}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
        {items.map(([label, value]) => (
          <div key={label} className="rounded-lg border border-zinc-800 px-3 py-2">
            <div className="font-mono text-[10px] uppercase text-zinc-500">{label}</div>
            <div className="mt-1 font-mono text-sm text-zinc-200">{value}</div>
          </div>
        ))}
      </div>
    </section>
  );
}