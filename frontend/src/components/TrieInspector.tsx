"use client";

import type { LogEntry, SearchResponse } from "@/lib/types";

interface TrieInspectorProps {
  lastSearch: SearchResponse | null;
  rootNextChars: string[];
  logs: LogEntry[];
  onAppendChar: (character: string) => void;
}

export function TrieInspector({ lastSearch, rootNextChars, logs, onAppendChar }: TrieInspectorProps) {
  return (
    <section className="h-full rounded-xl border border-zinc-800 bg-zinc-950/80 p-4">
      <h2 className="font-semibold text-zinc-100">Trie Inspector</h2>
      <div className="mt-3 flex flex-wrap gap-2">
        {rootNextChars.map((character) => (
          <button key={character} type="button" onClick={() => onAppendChar(character)} className="h-8 min-w-8 rounded border border-zinc-700 bg-zinc-900 font-mono text-xs text-zinc-300">{character}</button>
        ))}
      </div>
      {lastSearch && (
        <div className="mt-4 rounded-lg border border-zinc-800 p-3">
          <div className="font-mono text-xs text-zinc-500">Trie path</div>
          <div className="mt-1 break-all font-mono text-sm text-emerald-300">{lastSearch.path.join(" → ") || "—"}</div>
          <div className="mt-2 text-xs text-zinc-400">{lastSearch.ops_trace}</div>
        </div>
      )}
      <div className="mt-4 max-h-64 overflow-auto">
        {logs.map((log, index) => (
          <div key={`${log.timestamp}-${index}`} className="border-t border-zinc-900 py-2 text-xs">
            <span className="font-mono text-zinc-500">{log.timestamp}</span>{" "}
            <span className="text-zinc-300">{log.event}</span>{" "}
            <span className="text-zinc-500">{log.prefix}</span>
          </div>
        ))}
      </div>
    </section>
  );
}