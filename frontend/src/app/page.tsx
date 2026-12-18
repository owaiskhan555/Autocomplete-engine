"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { BenchmarkPanel } from "@/components/BenchmarkPanel";
import { LRUCacheVisualizer } from "@/components/LRUCacheVisualizer";
import { SearchHeader } from "@/components/SearchHeader";
import { TelemetryStrip } from "@/components/TelemetryStrip";
import { TrieInspector } from "@/components/TrieInspector";
import {
  clearCache,
  insertTerm,
  inspectEngine,
  resizeCache,
  runBenchmark,
  searchPrefix,
  selectTerm,
} from "@/lib/api";
import type {
  BenchmarkResponse,
  CacheNodeSnapshot,
  EngineStats,
  LogEntry,
  SearchResponse,
} from "@/lib/types";

export default function HomePage() {
  const [query, setQuery] = useState<string>("");
  const [k, setK] = useState<number>(5);
  const [compareMode, setCompareMode] = useState<boolean>(true);

  const [lastSearch, setLastSearch] = useState<SearchResponse | null>(null);
  const [rttMs, setRttMs] = useState<number>(0);

  const [cacheSnapshot, setCacheSnapshot] = useState<CacheNodeSnapshot[]>([]);
  const [stats, setStats] = useState<EngineStats | null>(null);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [rootNextChars, setRootNextChars] = useState<string[]>([]);

  const [benchmarkData, setBenchmarkData] = useState<BenchmarkResponse | null>(null);

  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isMutating, setIsMutating] = useState<boolean>(false);
  const [isBenchmarking, setIsBenchmarking] = useState<boolean>(false);

  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [connected, setConnected] = useState<boolean>(false);

  const abortRef = useRef<AbortController | null>(null);
  const reqIdRef = useRef<number>(0);
  const noticeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const flashNotice = useCallback((msg: string) => {
    setNotice(msg);
    if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
    noticeTimerRef.current = setTimeout(() => setNotice(null), 4500);
  }, []);

  // Load initial engine stats, cache snapshot & root characters
  useEffect(() => {
    let active = true;
    inspectEngine()
      .then((res) => {
        if (!active) return;
        setCacheSnapshot(res.cache_snapshot ?? []);
        setStats(res.stats ?? null);
        setLogs(res.recent_logs ?? []);
        setRootNextChars(res.root_next_chars ?? []);
        setConnected(true);
        setError(null);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setConnected(false);
        setError(
          err instanceof Error
            ? `Cannot reach FastAPI backend on 127.0.0.1:8000 (${err.message}). Confirm python -m uvicorn main:app --reload is running.`
            : "Cannot reach FastAPI backend on 127.0.0.1:8000."
        );
      });

    return () => {
      active = false;
      if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
    };
  }, []);

  const executeSearch = useCallback(
    async (rawQuery: string, limitK: number, compare: boolean) => {
      if (abortRef.current) abortRef.current.abort();

      if (!rawQuery.trim()) {
        setLastSearch(null);
        setRttMs(0);
        setIsLoading(false);
        return;
      }

      const controller = new AbortController();
      abortRef.current = controller;
      const currentReqId = ++reqIdRef.current;
      setIsLoading(true);

      try {
        const { data, rttMs: elapsed } = await searchPrefix(
          rawQuery,
          limitK,
          compare,
          controller.signal
        );

        if (currentReqId !== reqIdRef.current) return;

        setLastSearch(data);
        setRttMs(elapsed);
        setCacheSnapshot(data.cache_snapshot ?? []);
        setStats(data.stats ?? null);
        setLogs(data.recent_logs ?? []);
        setConnected(true);
        setError(null);
      } catch (err: unknown) {
        if (err instanceof DOMException && err.name === "AbortError") return;
        if (currentReqId !== reqIdRef.current) return;
        setConnected(false);
        setError(
          err instanceof Error ? err.message : "Search request failed."
        );
      } finally {
        if (currentReqId === reqIdRef.current) {
          setIsLoading(false);
        }
      }
    },
    []
  );

  const handleQueryChange = useCallback(
    (nextQuery: string) => {
      setQuery(nextQuery);
      void executeSearch(nextQuery, k, compareMode);
    },
    [executeSearch, k, compareMode]
  );

  const handleKChange = useCallback(
    (nextK: number) => {
      setK(nextK);
      if (query.trim()) {
        void executeSearch(query, nextK, compareMode);
      }
    },
    [executeSearch, query, compareMode]
  );

  const handleCompareToggle = useCallback(() => {
    setCompareMode((prev) => {
      const next = !prev;
      if (query.trim()) {
        void executeSearch(query, k, next);
      }
      return next;
    });
  }, [executeSearch, query, k]);

  const handleSelectTerm = useCallback(
    async (term: string) => {
      setIsMutating(true);
      try {
        const res = await selectTerm(term);
        setCacheSnapshot(res.cache_snapshot ?? []);
        setStats(res.stats ?? null);
        setLogs(res.recent_logs ?? []);
        flashNotice(
          `Boosted "${res.term}" → freq ${res.new_frequency.toLocaleString()} · Invalidated ${res.invalidated_keys.length} cache slot(s)`
        );
        if (query.trim()) {
          await executeSearch(query, k, compareMode);
        }
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : "Failed to boost term.");
      } finally {
        setIsMutating(false);
      }
    },
    [compareMode, executeSearch, flashNotice, k, query]
  );

  const handleInsertTerm = useCallback(
    async (term: string, frequency: number) => {
      setIsMutating(true);
      try {
        const res = await insertTerm(term, frequency);
        setCacheSnapshot(res.cache_snapshot ?? []);
        setStats(res.stats ?? null);
        setLogs(res.recent_logs ?? []);
        flashNotice(
          `${res.is_new ? "Inserted" : "Updated"} "${res.term}" (freq ${res.frequency.toLocaleString()}) · Invalidated ${res.invalidated_keys.length} cache slot(s)`
        );
        const searchSeed = res.term.slice(0, Math.min(3, res.term.length));
        setQuery(searchSeed);
        await executeSearch(searchSeed, k, compareMode);
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : "Failed to insert term.");
      } finally {
        setIsMutating(false);
      }
    },
    [compareMode, executeSearch, flashNotice, k]
  );

  const handleClearCache = useCallback(async () => {
    setIsMutating(true);
    try {
      const res = await clearCache();
      setCacheSnapshot(res.cache_snapshot ?? []);
      setStats(res.stats ?? null);
      setLogs(res.recent_logs ?? []);
      setLastSearch((prev) =>
        prev ? { ...prev, cache_status: "IDLE", evicted_key: null } : null
      );
      flashNotice("LRU Cache flushed · Doubly Linked List sentinels reset.");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to clear cache.");
    } finally {
      setIsMutating(false);
    }
  }, [flashNotice]);

  const handleResizeCapacity = useCallback(
    async (newCap: number) => {
      setIsMutating(true);
      try {
        const res = await resizeCache(newCap);
        setCacheSnapshot(res.cache_snapshot ?? []);
        setStats(res.stats ?? null);
        setLogs(res.recent_logs ?? []);
        const evictedCount = res.evicted_keys?.length ?? 0;
        flashNotice(
          `Cache capacity set to ${newCap}${
            evictedCount > 0 ? ` · Evicted ${evictedCount} tail node(s)` : ""
          }`
        );
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : "Failed to resize cache.");
      } finally {
        setIsMutating(false);
      }
    },
    [flashNotice]
  );

  const handleRunBenchmark = useCallback(async () => {
    setIsBenchmarking(true);
    try {
      const res = await runBenchmark(k);
      setBenchmarkData(res);
      setError(null);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Benchmark failed.");
    } finally {
      setIsBenchmarking(false);
    }
  }, [k]);

  const activeCacheKey =
    lastSearch && lastSearch.normalized_prefix
      ? `${lastSearch.normalized_prefix}|${lastSearch.k}`
      : null;

  return (
    <main className="dot-grid min-h-screen">
      <div className="mx-auto max-w-7xl space-y-5 px-4 py-6 sm:px-6 lg:px-8">
        {/* Top Bar */}
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-emerald-500/40 bg-emerald-500/15 font-mono text-sm font-bold text-emerald-300">
                μs
              </div>
              <h1 className="text-lg font-semibold tracking-tight text-zinc-100 sm:text-xl">
                Sub-Millisecond Autocomplete &amp; Query Cache Engine
              </h1>
            </div>
            <p className="mt-1 font-mono text-xs text-zinc-500">
              Custom Prefix Trie · Bounded Binary Min-Heap · Doubly Linked List + Hash Map LRU Cache
            </p>
          </div>

          <div
            className={`flex items-center gap-2 rounded-full border px-3 py-1 font-mono text-xs ${
              connected
                ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
                : "border-rose-500/40 bg-rose-500/10 text-rose-300"
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                connected ? "bg-emerald-400" : "bg-rose-400"
              }`}
            />
            {connected ? "FastAPI Live · :8000" : "Backend Offline"}
          </div>
        </header>

        {/* Connection / Error Alert */}
        {error && (
          <div className="rounded-xl border border-rose-500/40 bg-rose-950/30 px-4 py-3 font-mono text-xs text-rose-200">
            {error}
          </div>
        )}

        {/* Zone 1: Interactive Search Command Header */}
        <SearchHeader
          query={query}
          onQueryChange={handleQueryChange}
          results={lastSearch?.results ?? []}
          cacheStatus={lastSearch?.cache_status ?? "IDLE"}
          k={k}
          onKChange={handleKChange}
          compareMode={compareMode}
          onCompareToggle={handleCompareToggle}
          onSelectTerm={(term) => void handleSelectTerm(term)}
          onInsertTerm={handleInsertTerm}
          isLoading={isLoading}
          isMutating={isMutating}
        />

        {/* Zone 2: Sub-Millisecond Telemetry Strip */}
        <TelemetryStrip
          lastSearch={lastSearch}
          rttMs={rttMs}
          stats={stats}
          notice={notice}
        />

        {/* Zone 3: Live Data Structure Visualizer Split */}
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
          <div className="xl:col-span-7">
            <LRUCacheVisualizer
              nodes={cacheSnapshot}
              capacity={stats?.cache_capacity ?? 8}
              activeKey={activeCacheKey}
              evictedKey={lastSearch?.evicted_key ?? null}
              onResizeCapacity={(cap) => void handleResizeCapacity(cap)}
              onClearCache={() => void handleClearCache()}
              onSelectPrefix={(prefix) => handleQueryChange(prefix)}
              isMutating={isMutating}
            />
          </div>
          <div className="xl:col-span-5">
            <TrieInspector
              lastSearch={lastSearch}
              rootNextChars={rootNextChars}
              logs={logs}
              onAppendChar={(ch) => handleQueryChange(`${query}${ch}`)}
            />
          </div>
        </div>

        {/* Zone 4: Isolated Head-to-Head Benchmark */}
        <BenchmarkPanel
          k={k}
          data={benchmarkData}
          isRunning={isBenchmarking}
          onRun={() => void handleRunBenchmark()}
        />
      </div>
    </main>
  );
}
