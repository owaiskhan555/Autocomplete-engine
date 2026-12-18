"use client";

import type { BenchmarkResponse } from "@/lib/types";

interface BenchmarkPanelProps {
  k: number;
  data: BenchmarkResponse | null;
  isRunning: boolean;
  onRun: () => void;
}

export function BenchmarkPanel({
  k,
  data,
  isRunning,
  onRun,
}: BenchmarkPanelProps) {
  return (
    <section className="rounded-2xl border border-zinc-800/90 bg-zinc-900/50 p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800/80 pb-3.5">
        <div>
          <h2 className="text-sm font-semibold text-zinc-100">
            Head-to-Head Benchmark (Isolated)
          </h2>
          <p className="mt-0.5 font-mono text-[11px] text-zinc-500">
            Compares Warm LRU Cache O(1), Cold Trie + Min-Heap, and Brute-Force Linear Scan O(N) across 12 prefixes
          </p>
        </div>

        <button
          type="button"
          onClick={onRun}
          disabled={isRunning}
          className="rounded-lg border border-emerald-500/50 bg-emerald-500/15 px-3.5 py-1.5 font-mono text-xs font-semibold text-emerald-300 transition hover:bg-emerald-500/25 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isRunning ? "Running Benchmark..." : `Run Benchmark (Top-${k})`}
        </button>
      </div>

      {!data ? (
        <div className="py-8 text-center font-mono text-xs text-zinc-500">
          Click <span className="text-emerald-300">Run Benchmark</span> to generate live speedup numbers without disturbing your active LRU cache.
        </div>
      ) : (
        <div className="mt-4 space-y-4">
          {/* Summary cards */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-950/15 p-3.5">
              <div className="font-mono text-[10px] uppercase tracking-widest text-emerald-400/80">
                Avg Warm LRU Hit
              </div>
              <div className="mt-1 flex items-baseline justify-between font-mono tabular">
                <span className="text-2xl font-bold text-emerald-300">
                  {data.avg_lru_us.toFixed(2)} µs
                </span>
                <span className="rounded bg-emerald-500/20 px-2 py-0.5 text-xs font-semibold text-emerald-200">
                  {data.avg_lru_speedup}x faster
                </span>
              </div>
            </div>

            <div className="rounded-xl border border-amber-500/30 bg-amber-950/15 p-3.5">
              <div className="font-mono text-[10px] uppercase tracking-widest text-amber-400/80">
                Avg Cold Trie + Heap
              </div>
              <div className="mt-1 flex items-baseline justify-between font-mono tabular">
                <span className="text-2xl font-bold text-amber-300">
                  {data.avg_trie_us.toFixed(2)} µs
                </span>
                <span className="rounded bg-amber-500/20 px-2 py-0.5 text-xs font-semibold text-amber-200">
                  {data.avg_trie_speedup}x faster
                </span>
              </div>
            </div>

            <div className="rounded-xl border border-zinc-800 bg-zinc-950/80 p-3.5">
              <div className="font-mono text-[10px] uppercase tracking-widest text-zinc-500">
                Avg Brute-Force O(N)
              </div>
              <div className="mt-1 flex items-baseline justify-between font-mono tabular">
                <span className="text-2xl font-bold text-zinc-200">
                  {data.avg_brute_force_us.toFixed(2)} µs
                </span>
                <span className="text-xs text-zinc-500">
                  {data.dataset_size.toLocaleString()} scanned/req
                </span>
              </div>
            </div>
          </div>

          {/* Per-prefix table */}
          <div className="overflow-x-auto rounded-xl border border-zinc-800/80 bg-zinc-950/70">
            <table className="w-full min-w-170 border-collapse text-left font-mono text-xs tabular">
              <thead>
                <tr className="border-b border-zinc-800 text-[10px] uppercase tracking-wider text-zinc-500">
                  <th className="px-3.5 py-2.5">Prefix</th>
                  <th className="px-3 py-2.5">Matches</th>
                  <th className="px-3 py-2.5 text-emerald-400">LRU (µs)</th>
                  <th className="px-3 py-2.5 text-amber-400">Trie (µs)</th>
                  <th className="px-3 py-2.5 text-zinc-400">Brute-Force (µs)</th>
                  <th className="px-3.5 py-2.5">Relative Latency Bar</th>
                  <th className="px-3.5 py-2.5 text-right">LRU Gain</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/60">
                {data.rows.map((row) => {
                  const maxVal = Math.max(row.brute_force_us, row.trie_us, row.lru_us, 1);
                  const triePct = Math.max(3, Math.round((row.trie_us / maxVal) * 100));
                  const lruPct = Math.max(2, Math.round((row.lru_us / maxVal) * 100));

                  return (
                    <tr key={row.prefix} className="hover:bg-zinc-900/50">
                      <td className="px-3.5 py-2 font-semibold text-zinc-200">
                        &quot;{row.prefix}&quot;
                      </td>
                      <td className="px-3 py-2 text-zinc-400">{row.matches}</td>
                      <td className="px-3 py-2 text-emerald-300">
                        {row.lru_us.toFixed(2)}
                      </td>
                      <td className="px-3 py-2 text-amber-300">
                        {row.trie_us.toFixed(2)}
                      </td>
                      <td className="px-3 py-2 text-zinc-400">
                        {row.brute_force_us.toFixed(2)}
                      </td>
                      <td className="w-48 px-3.5 py-2">
                        <div className="space-y-1">
                          <div className="h-1.5 w-full overflow-hidden rounded-full bg-zinc-800">
                            <div
                              className="h-full rounded-full bg-zinc-500"
                              style={{ width: "100%" }}
                            />
                          </div>
                          <div className="h-1.5 w-full overflow-hidden rounded-full bg-zinc-900">
                            <div
                              className="h-full rounded-full bg-amber-400"
                              style={{ width: `${triePct}%` }}
                            />
                          </div>
                          <div className="h-1.5 w-full overflow-hidden rounded-full bg-zinc-900">
                            <div
                              className="h-full rounded-full bg-emerald-400"
                              style={{ width: `${lruPct}%` }}
                            />
                          </div>
                        </div>
                      </td>
                      <td className="px-3.5 py-2 text-right font-semibold text-emerald-300">
                        {row.lru_speedup}x
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}
