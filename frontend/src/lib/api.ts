import type {
  BenchmarkResponse,
  ClearCacheResponse,
  InspectResponse,
  InsertTermResponse,
  ResizeCacheResponse,
  SearchResponse,
  SelectTermResponse,
} from "./types";

const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://127.0.0.1:8000";

async function request<T>(
  path: string,
  init?: RequestInit
): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...init?.headers,
    },
  });

  if (!response.ok) {
    let detail = `Request failed (${response.status})`;
    try {
      const payload = (await response.json()) as { detail?: string };
      if (payload.detail) detail = payload.detail;
    } catch {
      // Keep the HTTP status message when the response has no JSON body.
    }
    throw new Error(detail);
  }

  return (await response.json()) as T;
}

export async function inspectEngine(): Promise<InspectResponse> {
  return request<InspectResponse>("/api/inspect");
}

export async function searchPrefix(
  query: string,
  k: number,
  compare: boolean,
  signal?: AbortSignal
): Promise<{ data: SearchResponse; rttMs: number }> {
  const started = performance.now();
  const params = new URLSearchParams({
    q: query,
    k: String(k),
    compare: String(compare),
  });
  const data = await request<SearchResponse>(`/api/search?${params}`, {
    signal,
  });
  return { data, rttMs: performance.now() - started };
}

export async function selectTerm(term: string): Promise<SelectTermResponse> {
  return request<SelectTermResponse>("/api/select", {
    method: "POST",
    body: JSON.stringify({ term }),
  });
}

export async function insertTerm(
  term: string,
  frequency: number
): Promise<InsertTermResponse> {
  return request<InsertTermResponse>("/api/insert", {
    method: "POST",
    body: JSON.stringify({ term, frequency }),
  });
}

export async function clearCache(): Promise<ClearCacheResponse> {
  return request<ClearCacheResponse>("/api/cache/clear", {
    method: "POST",
  });
}

export async function resizeCache(
  capacity: number
): Promise<ResizeCacheResponse> {
  return request<ResizeCacheResponse>("/api/cache/capacity", {
    method: "PATCH",
    body: JSON.stringify({ capacity }),
  });
}

export async function runBenchmark(
  k: number
): Promise<BenchmarkResponse> {
  return request<BenchmarkResponse>(
    `/api/benchmark?k=${encodeURIComponent(String(k))}`
  );
}