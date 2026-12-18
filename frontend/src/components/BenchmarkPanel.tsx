"use client";

import type { BenchmarkResponse } from "@/lib/types";

interface BenchmarkPanelProps {
  k: number;
  data: BenchmarkResponse | null;
  isRunning: boolean;
  onRun: () => void;
}

export function BenchmarkPanel({ k, data, isRunning, onRun }: BenchmarkPanelProps) {
  return (
    <section className="rounded-xl border border-zinc-800 bg-zinc-950/80 p-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="font-semibold text-zinc-100">Head-to-Head Benchmark</h2>
          <p className="text-xs text-zinc-500">Top {k} across realistic prefixes</p>
        </div>
        <button type="button" disabled={isRunning} onClick={onRun} className="rounded-lg bg-emerald-600 px-3 py-2 text-sm text-white disabled:opacity-50">
          {isRunning ? "Running..." : "Run Benchmark"}
        </button>
      </div>
      {data && (
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="font-mono text-zinc-500">
              <tr>
                <th className="p-2">Prefix</th><th className="p-2">Trie us</th><th className="p-2">LRU us</th><th className="p-2">Brute us</th><th className="p-2">Trie speedup</th>
              </tr>
            </thead>
            <tbody>
              {data.rows.map((row) => (
                <tr key={row.prefix} className="border-t border-zinc-900 text-zinc-300">
                  <td className="p-2 font-mono">{row.prefix}</td>
                  <td className="p-2">{row.trie_us}</td>
                  <td className="p-2">{row.lru_us}</td>
                  <td className="p-2">{row.brute_force_us}</td>
                  <td className="p-2">{row.trie_speedup}x</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}