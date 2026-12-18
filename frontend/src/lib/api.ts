import type {
  BenchmarkResponse,
  CacheMutationResponse,
  InsertResponse,
  InspectResponse,
  SearchResponse,
  SelectResponse,
} from "./types";

const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/+$/, "") ||
  "http://127.0.0.1:8000";

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    cache: "no-store",
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });

  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const body = (await res.json()) as { detail?: string };
      if (body?.detail) message = body.detail;
    } catch {
      // Keep fallback message
    }
    throw new Error(message);
  }

  return (await res.json()) as T;
}

export async function inspectEngine(): Promise<InspectResponse> {
  return requestJson<InspectResponse>("/api/inspect");
}

export async function searchPrefix(
  query: string,
  k: number,
  compare: boolean,
  signal?: AbortSignal
): Promise<{ data: SearchResponse; rttMs: number }> {
  const params = new URLSearchParams({
    q: query,
    k: String(k),
    compare: String(compare),
  });

  const t0 = performance.now();
  const data = await requestJson<SearchResponse>(`/api/search?${params.toString()}`, {
    signal,
  });
  const rttMs = Math.max(0, performance.now() - t0);

  return { data, rttMs };
}

export async function selectTerm(term: string): Promise<SelectResponse> {
  return requestJson<SelectResponse>("/api/select", {
    method: "POST",
    body: JSON.stringify({ term }),
  });
}

export async function insertTerm(
  term: string,
  frequency: number
): Promise<InsertResponse> {
  return requestJson<InsertResponse>("/api/insert", {
    method: "POST",
    body: JSON.stringify({ term, frequency }),
  });
}

export async function clearCache(): Promise<CacheMutationResponse> {
  return requestJson<CacheMutationResponse>("/api/cache/clear", {
    method: "POST",
  });
}

export async function resizeCache(capacity: number): Promise<CacheMutationResponse> {
  return requestJson<CacheMutationResponse>("/api/cache/capacity", {
    method: "PATCH",
    body: JSON.stringify({ capacity }),
  });
}

export async function runBenchmark(k: number): Promise<BenchmarkResponse> {
  const params = new URLSearchParams({ k: String(k) });
  return requestJson<BenchmarkResponse>(`/api/benchmark?${params.toString()}`);
}
