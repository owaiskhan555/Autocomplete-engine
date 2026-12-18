export interface SearchResult {
  term: string;
  frequency: number;
}

export interface BruteForceResult {
  results: SearchResult[];
  items_scanned: number;
  matches_found: number;
  compute_time_ns: number;
  compute_time_us: number;
  compute_time_ms: number;
}

export interface EngineStats {
  word_count: number;
  trie_nodes: number;
  cache_size: number;
  cache_capacity: number;
  cache_hits: number;
  cache_misses: number;
  cache_evictions: number;
  cache_invalidations: number;
  hit_ratio: number;
}

export interface CacheNodeSnapshot {
  position: number;
  key: string;
  prefix: string;
  k: number;
  hits: number;
  result_count: number;
  top_term: string | null;
  is_mru: boolean;
  is_lru: boolean;
}

export interface LogEntry {
  timestamp: string;
  event: string;
  prefix: string;
  k: number;
  compute_us: number;
  ops_trace: string;
  evicted: string | null;
}

export interface SearchResponse {
  query: string;
  normalized_prefix: string;
  k: number;
  cache_status: "HIT" | "MISS" | "IDLE";
  results: SearchResult[];
  compute_time_ns: number;
  compute_time_us: number;
  compute_time_ms: number;
  path: string[];
  next_chars: string[];
  nodes_visited: number;
  candidates_scanned: number;
  heap_comparisons: number;
  evicted_key: string | null;
  ops_trace: string;
  brute_force: BruteForceResult | null;
  speedup_factor: number | null;
  cache_snapshot: CacheNodeSnapshot[];
  stats: EngineStats;
  recent_logs: LogEntry[];
}

export interface InspectResponse {
  cache_snapshot: CacheNodeSnapshot[];
  stats: EngineStats;
  recent_logs: LogEntry[];
  root_next_chars: string[];
}

export interface SelectTermResponse {
  term: string;
  new_frequency: number;
  is_new: boolean;
  invalidated_keys: string[];
  compute_time_us: number;
  cache_snapshot: CacheNodeSnapshot[];
  stats: EngineStats;
  recent_logs: LogEntry[];
}

export interface InsertTermResponse {
  term: string;
  frequency: number;
  is_new: boolean;
  invalidated_keys: string[];
  compute_time_us: number;
  cache_snapshot: CacheNodeSnapshot[];
  stats: EngineStats;
  recent_logs: LogEntry[];
}

export interface ClearCacheResponse {
  cache_snapshot: CacheNodeSnapshot[];
  stats: EngineStats;
  recent_logs: LogEntry[];
}

export interface ResizeCacheResponse {
  evicted_keys: string[];
  cache_snapshot: CacheNodeSnapshot[];
  stats: EngineStats;
  recent_logs: LogEntry[];
}

export interface BenchmarkRow {
  prefix: string;
  matches: number;
  trie_us: number;
  lru_us: number;
  brute_force_us: number;
  trie_speedup: number;
  lru_speedup: number;
}

export interface BenchmarkResponse {
  k: number;
  dataset_size: number;
  queries_tested: number;
  avg_trie_us: number;
  avg_lru_us: number;
  avg_brute_force_us: number;
  avg_trie_speedup: number;
  avg_lru_speedup: number;
  rows: BenchmarkRow[];
}