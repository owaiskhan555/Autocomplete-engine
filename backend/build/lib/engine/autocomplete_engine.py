from __future__ import annotations

import json
import time
from datetime import datetime
from pathlib import Path
from typing import Any

from .lru_cache import LRUCache
from .trie import PrefixTrie, normalize_prefix, normalize_term


class AutocompleteEngine:
    """
    Coordinates:
      - PrefixTrie (O(P) prefix isolation + iterative DFS)
      - MinHeap (O(M log k) Top-k filtering)
      - LRUCache (Hash Map + Doubly Linked List, O(1) hit/evict)
      - Flat list baseline (O(N) brute-force linear scan for comparison)
    """

    def __init__(self, dataset_path: Path, cache_capacity: int = 8) -> None:
        self.dataset_path: Path = dataset_path
        self.trie = PrefixTrie()
        self.cache = LRUCache(capacity=cache_capacity)

        # Plain unsorted list strictly for the O(N) brute-force comparison baseline
        self.flat_terms: list[tuple[str, int]] = []
        # Index map used ONLY on writes/inserts to keep flat_terms frequencies in sync
        self._term_index: dict[str, int] = {}

        self.recent_logs: list[dict[str, Any]] = []
        self._max_logs: int = 20

    def load_dataset(self) -> int:
        """Load dataset JSON directly into RAM (Trie + brute-force flat list)."""
        with self.dataset_path.open("r", encoding="utf-8") as fp:
            raw_data: dict[str, int] = json.load(fp)

        self.trie = PrefixTrie()
        self.flat_terms = []
        self._term_index = {}
        self.cache.clear(reset_stats=True)
        self.recent_logs.clear()

        for term, freq in raw_data.items():
            clean, final_freq, is_new = self.trie.insert(term, int(freq), additive=False)
            if not clean:
                continue
            if is_new:
                self._term_index[clean] = len(self.flat_terms)
                self.flat_terms.append((clean, final_freq))
            else:
                idx = self._term_index[clean]
                self.flat_terms[idx] = (clean, final_freq)

        self._record_log(
            event="BOOT",
            prefix="—",
            k=0,
            compute_us=0.0,
            ops_trace=f"Loaded {self.trie.word_count:,} terms into {self.trie.node_count:,} Trie nodes",
        )
        return self.trie.word_count

    def _persist_dataset(self) -> None:
        """Save current in-memory frequencies back to dataset.json outside timing blocks."""
        self.dataset_path.parent.mkdir(parents=True, exist_ok=True)
        serialized = {term: freq for term, freq in self.flat_terms}
        with self.dataset_path.open("w", encoding="utf-8") as fp:
            json.dump(serialized, fp, indent=2)

    def _record_log(
        self,
        event: str,
        prefix: str,
        k: int,
        compute_us: float,
        ops_trace: str,
        evicted: str | None = None,
    ) -> None:
        self.recent_logs.insert(
            0,
            {
                "timestamp": datetime.now().strftime("%H:%M:%S.%f")[:-3],
                "event": event,
                "prefix": prefix,
                "k": k,
                "compute_us": compute_us,
                "ops_trace": ops_trace,
                "evicted": evicted,
            },
        )
        if len(self.recent_logs) > self._max_logs:
            self.recent_logs.pop()

    def _brute_force_search(self, prefix: str, k: int) -> dict[str, Any]:
        """Naive O(N) linear scan over all terms + full sort (baseline comparison)."""
        t0 = time.perf_counter_ns()
        matches: list[tuple[str, int]] = []
        for term, freq in self.flat_terms:
            if term.startswith(prefix):
                matches.append((term, freq))
        matches.sort(key=lambda item: (-item[1], item[0]))
        top = [{"term": t, "frequency": f} for t, f in matches[:k]]
        elapsed_ns = time.perf_counter_ns() - t0
        return {
            "results": top,
            "items_scanned": len(self.flat_terms),
            "matches_found": len(matches),
            "compute_time_ns": elapsed_ns,
            "compute_time_us": round(elapsed_ns / 1_000, 2),
            "compute_time_ms": round(elapsed_ns / 1_000_000, 4),
        }

    def stats(self) -> dict[str, Any]:
        return {
            "word_count": self.trie.word_count,
            "trie_nodes": self.trie.node_count,
            "cache_size": self.cache.size,
            "cache_capacity": self.cache.capacity,
            "cache_hits": self.cache.hits,
            "cache_misses": self.cache.misses,
            "cache_evictions": self.cache.evictions,
            "cache_invalidations": self.cache.invalidations,
            "hit_ratio": self.cache.hit_ratio,
        }

    def search(
        self,
        raw_prefix: str,
        k: int = 5,
        compare: bool = False,
    ) -> dict[str, Any]:
        k = max(1, min(k, 20))
        prefix = normalize_prefix(raw_prefix)

        if not prefix:
            return {
                "query": "",
                "normalized_prefix": "",
                "k": k,
                "cache_status": "IDLE",
                "results": [],
                "compute_time_ns": 0,
                "compute_time_us": 0.0,
                "compute_time_ms": 0.0,
                "path": [],
                "next_chars": sorted(self.trie.root.children.keys())[:12],
                "nodes_visited": 0,
                "candidates_scanned": 0,
                "heap_comparisons": 0,
                "evicted_key": None,
                "ops_trace": "Awaiting prefix input...",
                "brute_force": None,
                "speedup_factor": None,
                "cache_snapshot": self.cache.snapshot(),
                "stats": self.stats(),
                "recent_logs": self.recent_logs[:12],
            }

        cache_key = f"{prefix}|{k}"
        evicted_key: str | None = None

        # --- Core Data Structure Timing Window (pure RAM, no HTTP/disk I/O) ---
        t0 = time.perf_counter_ns()
        cached_payload = self.cache.get(cache_key)

        if cached_payload is not None:
            elapsed_ns = time.perf_counter_ns() - t0
            cache_status = "HIT"
            results = cached_payload["results"]
            next_chars = cached_payload["next_chars"]
            path = list(prefix)
            nodes_visited = 0
            candidates_scanned = 0
            heap_comparisons = 0
            ops_trace = "HASH_LOOKUP O(1) -> DLL_MOVE_FRONT O(1)"
        else:
            trie_res = self.trie.collect_top_k(prefix, k)
            payload = {
                "results": trie_res["results"],
                "next_chars": trie_res["next_chars"],
            }
            evicted_key = self.cache.put(cache_key, prefix, k, payload)
            elapsed_ns = time.perf_counter_ns() - t0

            cache_status = "MISS"
            results = trie_res["results"]
            next_chars = trie_res["next_chars"]
            path = trie_res["path"]
            nodes_visited = trie_res["nodes_visited"]
            candidates_scanned = trie_res["candidates_scanned"]
            heap_comparisons = trie_res["heap_comparisons"]

            if trie_res["found"]:
                ops_trace = (
                    f"HASH_MISS O(1) -> TRIE_WALK O({len(prefix)}) -> "
                    f"DFS({nodes_visited} nodes, {candidates_scanned} terms) -> "
                    f"MIN_HEAP(k={k}) -> LRU_PUT O(1)"
                )
            else:
                ops_trace = f"HASH_MISS O(1) -> TRIE_DEAD_END O({len(path)}) -> LRU_PUT O(1)"
        # ----------------------------------------------------------------------

        compute_us = round(elapsed_ns / 1_000, 2)
        compute_ms = round(elapsed_ns / 1_000_000, 4)

        self._record_log(
            event=cache_status,
            prefix=prefix,
            k=k,
            compute_us=compute_us,
            ops_trace=ops_trace,
            evicted=evicted_key,
        )

        brute_force: dict[str, Any] | None = None
        speedup_factor: float | None = None
        if compare:
            brute_force = self._brute_force_search(prefix, k)
            speedup_factor = round(brute_force["compute_time_ns"] / max(elapsed_ns, 1), 1)

        return {
            "query": raw_prefix,
            "normalized_prefix": prefix,
            "k": k,
            "cache_status": cache_status,
            "results": results,
            "compute_time_ns": elapsed_ns,
            "compute_time_us": compute_us,
            "compute_time_ms": compute_ms,
            "path": path,
            "next_chars": next_chars,
            "nodes_visited": nodes_visited,
            "candidates_scanned": candidates_scanned,
            "heap_comparisons": heap_comparisons,
            "evicted_key": evicted_key,
            "ops_trace": ops_trace,
            "brute_force": brute_force,
            "speedup_factor": speedup_factor,
            "cache_snapshot": self.cache.snapshot(),
            "stats": self.stats(),
            "recent_logs": self.recent_logs[:12],
        }

    def _invalidate_term_prefixes(self, term: str) -> list[str]:
        """Remove every cached prefix of term in O(L) time to keep rankings fresh."""
        invalidated: list[str] = []
        for idx in range(1, len(term) + 1):
            removed = self.cache.delete_prefix(term[:idx])
            if removed:
                invalidated.extend(removed)
        return invalidated

    def select_term(self, raw_term: str, persist: bool = True) -> dict[str, Any]:
        """Increment a term's frequency by +1 and invalidate affected cache prefixes."""
        clean = normalize_term(raw_term)
        if not clean:
            raise ValueError("Term cannot be empty.")

        t0 = time.perf_counter_ns()
        term, new_freq, is_new = self.trie.increment_frequency(clean, delta=1)
        if is_new:
            self._term_index[term] = len(self.flat_terms)
            self.flat_terms.append((term, new_freq))
        else:
            idx = self._term_index[term]
            self.flat_terms[idx] = (term, new_freq)
        invalidated = self._invalidate_term_prefixes(term)
        elapsed_ns = time.perf_counter_ns() - t0

        if persist:
            self._persist_dataset()

        compute_us = round(elapsed_ns / 1_000, 2)
        self._record_log(
            event="BOOST",
            prefix=term,
            k=0,
            compute_us=compute_us,
            ops_trace=(
                f"TRIE_BOOST O({len(term)}) -> freq={new_freq} -> "
                f"INVALIDATE O({len(term)}) [{len(invalidated)} slots cleared]"
            ),
        )
        return {
            "term": term,
            "new_frequency": new_freq,
            "is_new": is_new,
            "invalidated_keys": invalidated,
            "compute_time_us": compute_us,
            "cache_snapshot": self.cache.snapshot(),
            "stats": self.stats(),
            "recent_logs": self.recent_logs[:12],
        }

    def insert_term(
        self,
        raw_term: str,
        frequency: int = 1,
        persist: bool = True,
    ) -> dict[str, Any]:
        """Insert a brand-new query (or update existing) and invalidate affected prefixes."""
        clean = normalize_term(raw_term)
        if not clean:
            raise ValueError("Term cannot be empty.")

        freq = max(1, int(frequency))
        t0 = time.perf_counter_ns()
        term, final_freq, is_new = self.trie.insert(clean, frequency=freq, additive=False)
        if is_new:
            self._term_index[term] = len(self.flat_terms)
            self.flat_terms.append((term, final_freq))
        else:
            idx = self._term_index[term]
            self.flat_terms[idx] = (term, final_freq)
        invalidated = self._invalidate_term_prefixes(term)
        elapsed_ns = time.perf_counter_ns() - t0

        if persist:
            self._persist_dataset()

        compute_us = round(elapsed_ns / 1_000, 2)
        self._record_log(
            event="INSERT",
            prefix=term,
            k=0,
            compute_us=compute_us,
            ops_trace=(
                f"TRIE_INSERT O({len(term)}) -> freq={final_freq} -> "
                f"INVALIDATE O({len(term)}) [{len(invalidated)} slots cleared]"
            ),
        )
        return {
            "term": term,
            "frequency": final_freq,
            "is_new": is_new,
            "invalidated_keys": invalidated,
            "compute_time_us": compute_us,
            "cache_snapshot": self.cache.snapshot(),
            "stats": self.stats(),
            "recent_logs": self.recent_logs[:12],
        }

    def clear_cache(self) -> dict[str, Any]:
        self.cache.clear(reset_stats=True)
        self._record_log(
            event="CLEAR",
            prefix="—",
            k=0,
            compute_us=0.0,
            ops_trace="LRU_RESET -> DLL sentinels relinked, Hash Map cleared",
        )
        return {
            "cache_snapshot": self.cache.snapshot(),
            "stats": self.stats(),
            "recent_logs": self.recent_logs[:12],
        }

    def resize_cache(self, capacity: int) -> dict[str, Any]:
        evicted = self.cache.set_capacity(capacity)
        self._record_log(
            event="RESIZE",
            prefix=f"cap={self.cache.capacity}",
            k=0,
            compute_us=0.0,
            ops_trace=f"CACHE_RESIZE -> capacity={self.cache.capacity}, evicted={len(evicted)}",
        )
        return {
            "evicted_keys": evicted,
            "cache_snapshot": self.cache.snapshot(),
            "stats": self.stats(),
            "recent_logs": self.recent_logs[:12],
        }

    def inspect(self) -> dict[str, Any]:
        return {
            "cache_snapshot": self.cache.snapshot(),
            "stats": self.stats(),
            "recent_logs": self.recent_logs[:12],
            "root_next_chars": sorted(self.trie.root.children.keys())[:16],
        }

    def run_benchmark(self, k: int = 5) -> dict[str, Any]:
        """
        Isolated head-to-head benchmark across realistic prefixes.
        Does NOT mutate the dashboard's active LRU cache or stats.
        """
        k = max(1, min(k, 20))
        sample_prefixes = [
            "py",
            "pyt",
            "next",
            "fast",
            "bin",
            "lru",
            "how to",
            "data s",
            "graph",
            "mach",
            "dock",
            "sub",
        ]

        temp_cache = LRUCache(capacity=len(sample_prefixes))
        rows: list[dict[str, Any]] = []
        total_trie_ns = 0
        total_lru_ns = 0
        total_bf_ns = 0

        for prefix in sample_prefixes:
            # 1) Cold Trie + MinHeap
            t0 = time.perf_counter_ns()
            res = self.trie.collect_top_k(prefix, k)
            trie_ns = time.perf_counter_ns() - t0
            temp_cache.put(
                f"{prefix}|{k}",
                prefix,
                k,
                {
                    "results": res["results"],
                    "next_chars": res["next_chars"],
                },
            )

            # 2) Warm LRU Cache Hit
            t1 = time.perf_counter_ns()
            _ = temp_cache.get(f"{prefix}|{k}")
            lru_ns = time.perf_counter_ns() - t1

            # 3) Brute-Force O(N) scan
            bf = self._brute_force_search(prefix, k)
            bf_ns = bf["compute_time_ns"]

            total_trie_ns += trie_ns
            total_lru_ns += lru_ns
            total_bf_ns += bf_ns

            rows.append(
                {
                    "prefix": prefix,
                    "matches": res["candidates_scanned"],
                    "trie_us": round(trie_ns / 1_000, 2),
                    "lru_us": round(lru_ns / 1_000, 2),
                    "brute_force_us": round(bf_ns / 1_000, 2),
                    "trie_speedup": round(bf_ns / max(trie_ns, 1), 1),
                    "lru_speedup": round(bf_ns / max(lru_ns, 1), 1),
                }
            )

        count = len(sample_prefixes)
        return {
            "k": k,
            "dataset_size": self.trie.word_count,
            "queries_tested": count,
            "avg_trie_us": round((total_trie_ns / count) / 1_000, 2),
            "avg_lru_us": round((total_lru_ns / count) / 1_000, 2),
            "avg_brute_force_us": round((total_bf_ns / count) / 1_000, 2),
            "avg_trie_speedup": round(total_bf_ns / max(total_trie_ns, 1), 1),
            "avg_lru_speedup": round(total_bf_ns / max(total_lru_ns, 1), 1),
            "rows": rows,
        }
