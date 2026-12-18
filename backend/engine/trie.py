from __future__ import annotations

from dataclasses import dataclass, field
from typing import Any

from .min_heap import MinHeap


def normalize_term(term: str) -> str:
    """Normalize a query term to lowercase with single internal spaces."""
    return " ".join(term.lower().split())


def normalize_prefix(prefix: str) -> str:
    """Normalize a search prefix using the same rules as stored terms."""
    return normalize_term(prefix)


@dataclass(slots=True)
class TrieNode:
    children: dict[str, TrieNode] = field(default_factory=dict)
    frequency: int | None = None


class PrefixTrie:
    """Character trie supporting frequency updates and top-k prefix searches."""

    def __init__(self) -> None:
        self.root = TrieNode()
        self.node_count = 1
        self.word_count = 0

    def insert(
        self,
        term: str,
        frequency: int,
        additive: bool = False,
    ) -> tuple[str, int, bool]:
        clean = normalize_term(term)
        if not clean:
            return "", 0, False
        if frequency < 1:
            raise ValueError("Frequency must be at least 1.")

        node = self.root
        for char in clean:
            child = node.children.get(char)
            if child is None:
                child = TrieNode()
                node.children[char] = child
                self.node_count += 1
            node = child

        is_new = node.frequency is None
        if is_new:
            self.word_count += 1
            node.frequency = frequency
        elif additive:
            node.frequency += frequency
        else:
            node.frequency = frequency
        return clean, node.frequency, is_new

    def increment_frequency(self, term: str, delta: int = 1) -> tuple[str, int, bool]:
        clean = normalize_term(term)
        if not clean:
            return "", 0, False
        if delta < 1:
            raise ValueError("Frequency increment must be at least 1.")

        node = self.root
        for char in clean:
            child = node.children.get(char)
            if child is None:
                child = TrieNode()
                node.children[char] = child
                self.node_count += 1
            node = child

        is_new = node.frequency is None
        if is_new:
            self.word_count += 1
            node.frequency = delta
        else:
            node.frequency += delta
        return clean, node.frequency, is_new

    def collect_top_k(self, prefix: str, k: int) -> dict[str, Any]:
        clean_prefix = normalize_prefix(prefix)
        node = self.root
        path: list[str] = []
        for char in clean_prefix:
            child = node.children.get(char)
            if child is None:
                path.append(char)
                return {
                    "found": False,
                    "results": [],
                    "next_chars": [],
                    "path": path,
                    "nodes_visited": 0,
                    "candidates_scanned": 0,
                    "heap_comparisons": 0,
                }
            node = child
            path.append(char)

        next_chars = sorted(node.children)[:12]
        heap = MinHeap(capacity=max(1, k))
        stack: list[tuple[TrieNode, str]] = [(node, clean_prefix)]
        nodes_visited = 0
        candidates_scanned = 0

        while stack:
            current, current_term = stack.pop()
            nodes_visited += 1
            if current.frequency is not None:
                candidates_scanned += 1
                heap.offer(current_term, current.frequency)
            for char in sorted(current.children, reverse=True):
                stack.append((current.children[char], current_term + char))

        results = [
            {"term": term, "frequency": frequency}
            for term, frequency in heap.sorted_items()
        ]
        return {
            "found": True,
            "results": results,
            "next_chars": next_chars,
            "path": path,
            "nodes_visited": nodes_visited,
            "candidates_scanned": candidates_scanned,
            "heap_comparisons": heap.comparisons,
        }