from __future__ import annotations

import json
import random
from pathlib import Path

TARGET_COUNT = 10_000
OUTPUT_PATH = Path(__file__).resolve().parent / "data" / "dataset.json"

HIGH_VALUE_SEEDS: list[tuple[str, int]] = [
    ("python", 4850),
    ("python tutorial", 3920),
    ("python list comprehension", 2410),
    ("python dictionary sorting", 1980),
    ("python virtual environment", 2850),
    ("python async await", 2290),
    ("python fastapi tutorial", 2640),
    ("python decorators", 1740),
    ("python generators", 1320),
    ("python dataclass", 1490),
    ("pytorch tutorial", 2310),
    ("pytest fixtures", 1580),
    ("nextjs app router", 3120),
    ("nextjs server components", 2540),
    ("nextjs api routes", 1860),
    ("nextjs tailwind setup", 2210),
    ("nextjs image optimization", 1470),
    ("fastapi cors setup", 2790),
    ("fastapi pydantic models", 1950),
    ("fastapi lifespan events", 1210),
    ("fastapi websocket", 1630),
    ("binary search", 3650),
    ("binary search tree", 3420),
    ("binary heap", 2180),
    ("binary tree traversal", 2040),
    ("lru cache implementation", 2890),
    ("lru cache doubly linked list", 2150),
    ("trie data structure", 2940),
    ("trie autocomplete python", 2580),
    ("min heap vs max heap", 2340),
    ("hash map collision handling", 2090),
    ("linked list cycle detection", 1880),
    ("data structures and algorithms", 4210),
    ("dynamic programming patterns", 2760),
    ("dijkstra shortest path", 2490),
    ("bellman ford algorithm", 1720),
    ("graph bfs vs dfs", 2630),
    ("sliding window technique", 2110),
    ("two pointers pattern", 1930),
    ("big o notation cheat sheet", 3190),
    ("time complexity comparison", 2450),
    ("docker compose tutorial", 2980),
    ("docker build optimization", 1690),
    ("git rebase vs merge", 2820),
    ("github actions ci cd", 2270),
    ("javascript closures", 2560),
    ("javascript event loop", 2430),
    ("typescript generics", 2690),
    ("react useeffect cleanup", 2140),
    ("react custom hooks", 2380),
    ("sql indexing strategies", 2470),
    ("postgresql vs mongodb", 2310),
    ("redis caching patterns", 2520),
    ("machine learning roadmap", 3290),
    ("transformer architecture", 2780),
    ("rag pipeline tutorial", 2120),
    ("vector database comparison", 1890),
    ("subnetting cheat sheet", 2360),
    ("tcp vs udp", 3040),
    ("ipv6 addressing guide", 1640),
    ("sha256 hashing explained", 1970),
    ("jwt authentication flow", 2610),
    ("oauth2 pkce", 1530),
]

PREFIXES = [
    "how to",
    "what is",
    "learn",
    "best",
    "install",
    "fix",
    "debug",
    "optimize",
    "implement",
    "build",
    "deploy",
    "compare",
    "explain",
    "guide to",
    "examples of",
    "convert",
    "setup",
    "master",
    "understand",
    "configure",
]

TOPICS = [
    "python", "javascript", "typescript", "react", "nextjs", "fastapi", "django", "flask",
    "nodejs", "express", "java", "cpp", "rust", "golang", "sql", "postgresql", "sqlite",
    "mongodb", "redis", "supabase", "firebase", "graphql", "rest api", "websocket", "grpc",
    "docker", "kubernetes", "linux", "bash", "powershell", "git", "github", "vscode",
    "tailwind css", "html", "css grid", "flexbox", "webassembly", "vercel", "nginx",
    "trie", "hash map", "lru cache", "lfu cache", "min heap", "max heap", "binary tree",
    "binary search tree", "avl tree", "red black tree", "b tree", "segment tree",
    "fenwick tree", "skip list", "bloom filter", "linked list", "doubly linked list",
    "circular queue", "priority queue", "monotonic stack", "deque", "union find",
    "graph traversal", "bfs", "dfs", "dijkstra", "bellman ford", "floyd warshall",
    "kruskal", "prim", "topological sort", "a star search", "binary search", "quicksort",
    "mergesort", "heapsort", "radix sort", "counting sort", "dynamic programming",
    "memoization", "tabulation", "greedy algorithm", "backtracking", "recursion",
    "sliding window", "two pointers", "bit manipulation", "machine learning",
    "deep learning", "neural network", "gradient descent", "backpropagation",
    "transformer", "attention mechanism", "llm", "fine tuning", "rag", "embeddings",
    "vector database", "pytorch", "tensorflow", "scikit learn", "pandas", "numpy",
    "random forest", "xgboost", "logistic regression", "linear regression", "kmeans",
    "pca", "computer vision", "nlp", "tokenization", "overfitting", "regularization",
    "computer networking", "subnetting", "ipv4", "ipv6", "tcp", "udp", "http3", "dns",
    "tls", "ssl", "cors", "oauth2", "jwt", "sha256", "aes encryption", "rsa",
    "virtual memory", "paging", "deadlock", "multithreading", "concurrency", "async io",
    "event loop", "unit testing", "pytest", "microservices", "load balancer",
    "reverse proxy", "cdn", "database indexing", "normalization", "acid transactions",
    "cap theorem", "sharding", "replication", "big o notation", "amortized analysis",
]

SUFFIXES = [
    "tutorial", "for beginners", "interview questions", "examples", "best practices",
    "cheat sheet", "documentation", "roadmap", "projects", "crash course", "explained",
    "performance", "optimization", "time complexity", "space complexity", "architecture",
    "implementation", "in python", "in java", "in typescript", "in cpp", "in javascript",
    "errors", "troubleshooting", "security", "guide", "patterns", "benchmarks",
    "alternatives", "use cases", "notes", "quiz", "mcqs", "lab manual", "course",
    "setup", "windows", "linux", "comparison", "deep dive",
]

EXTRA_DOMAINS = [
    "python", "nextjs", "fastapi", "react", "typescript", "java", "cpp", "sql",
    "docker", "linux", "git", "algorithm", "graph", "heap", "trie", "cache",
    "network", "security", "database", "ml", "ai", "cloud", "api", "web",
]

EXTRA_MODIFIERS = [
    "advanced", "basic", "practical", "modern", "complete", "quick", "core",
    "simple", "production", "scalable", "fast", "clean",
]

EXTRA_ENDINGS = [
    "guide", "project", "demo", "lab", "exercise", "problem", "solution",
    "snippet", "reference", "notes", "summary", "review", "checklist", "workflow",
]


def _sample_freq(rng: random.Random, base_low: int, base_high: int) -> int:
    # Skew frequencies toward lower values with occasional high-popularity spikes
    val = rng.random() ** 2.1
    return int(base_low + val * (base_high - base_low))


def generate_dataset(target_count: int = TARGET_COUNT, seed: int = 42) -> dict[str, int]:
    rng = random.Random(seed)
    terms: dict[str, int] = {}

    for term, freq in HIGH_VALUE_SEEDS:
        terms[" ".join(term.lower().split())] = freq

    # Prefix + Topic combinations
    combos_pt = [f"{p} {t}" for p in PREFIXES for t in TOPICS]
    rng.shuffle(combos_pt)
    for phrase in combos_pt:
        if len(terms) >= target_count:
            break
        terms.setdefault(phrase, _sample_freq(rng, 40, 1200))

    # Topic + Suffix combinations
    combos_ts = [f"{t} {s}" for t in TOPICS for s in SUFFIXES]
    rng.shuffle(combos_ts)
    for phrase in combos_ts:
        if len(terms) >= target_count:
            break
        terms.setdefault(phrase, _sample_freq(rng, 25, 950))

    # Domain + Modifier + Ending combinations
    combos_ext = [
        f"{d} {m} {e}"
        for d in EXTRA_DOMAINS
        for m in EXTRA_MODIFIERS
        for e in EXTRA_ENDINGS
    ]
    rng.shuffle(combos_ext)
    for phrase in combos_ext:
        if len(terms) >= target_count:
            break
        terms.setdefault(phrase, _sample_freq(rng, 5, 420))

    # Safety fallback if deduplication ever leaves fewer than target_count
    counter = 1
    while len(terms) < target_count:
        base = TOPICS[counter % len(TOPICS)]
        terms.setdefault(f"{base} practice set {counter}", _sample_freq(rng, 5, 100))
        counter += 1

    return terms


def generate_and_save(path: Path = OUTPUT_PATH, target_count: int = TARGET_COUNT) -> int:
    dataset = generate_dataset(target_count=target_count)
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("w", encoding="utf-8") as fp:
        json.dump(dataset, fp, indent=2)
    return len(dataset)


if __name__ == "__main__":
    count = generate_and_save()
    print(f"Generated {count:,} unique weighted queries -> {OUTPUT_PATH}")
