from __future__ import annotations

from typing import Any

from .min_heap import MinHeap


def normalize_term(raw: str) -> str:
    return " ".join(raw.strip().lower().split())


def normalize_prefix(raw: str) -> str:
    lowered = raw.lower()
    had_trailing_space = lowered.endswith(" ") and len(lowered.strip()) > 0
    collapsed = " ".join(lowered.split())
    return f"{collapsed} " if had_trailing_space else collapsed


class TrieNode:
    """Single character node inside the Prefix Trie."""

    __slots__ = ("children", "is_end", "frequency", "term")

    def __init__(self) -> None:
        self.children: dict[str, TrieNode] = {}
        self.is_end: bool = False
        self.frequency: int = 0
        self.term: str | None = None


class PrefixTrie:
    """
    From-scratch Prefix Trie supporting:
      - O(L) insert & frequency boost
      - O(P) prefix lookup
      - O(S + M log k) subtree collection into a bounded MinHeap
    """

    def __init__(self) -> None:
        self.root = TrieNode()
        self.node_count: int = 1
        self.word_count: int = 0

    def insert(
        self,
        raw_term: str,
        frequency: int = 1,
        additive: bool = False,
    ) -> tuple[str, int, bool]:
        """Insert a term or update/increment its frequency. Returns (term, new_freq, is_new)."""
        term = normalize_term(raw_term)
        if not term:
            return "", 0, False

        curr = self.root
        for ch in term:
            child = curr.children.get(ch)
            if child is None:
                child = TrieNode()
                curr.children[ch] = child
                self.node_count += 1
            curr = child

        if curr.is_end:
            curr.frequency = (curr.frequency + frequency) if additive else frequency
            is_new = False
        else:
            curr.is_end = True
            curr.term = term
            curr.frequency = max(1, frequency)
            self.word_count += 1
            is_new = True

        return term, curr.frequency, is_new

    def increment_frequency(self, raw_term: str, delta: int = 1) -> tuple[str, int, bool]:
        """Boost a term's search frequency by delta (inserts if not yet present)."""
        return self.insert(raw_term, frequency=delta, additive=True)

    def find_prefix_node(self, prefix: str) -> tuple[TrieNode | None, list[str]]:
        """Walk character-by-character along prefix. O(P)."""
        curr = self.root
        walked: list[str] = []
        for ch in prefix:
            child = curr.children.get(ch)
            if child is None:
                return None, walked
            walked.append(ch)
            curr = child
        return curr, walked

    def collect_top_k(self, prefix: str, k: int) -> dict[str, Any]:
        """
        Walk to prefix node in O(P), traverse matching subtree with iterative DFS,
        and rank matches via a bounded MinHeap of size k.
        """
        start_node, walked_path = self.find_prefix_node(prefix)
        if start_node is None:
            return {
                "found": False,
                "results": [],
                "path": walked_path,
                "next_chars": [],
                "nodes_visited": len(walked_path),
                "candidates_scanned": 0,
                "heap_comparisons": 0,
            }

        next_chars = sorted(start_node.children.keys())[:12]
        heap = MinHeap(capacity=k)

        # Iterative DFS avoids recursion overhead and stack overflow on deep words.
        stack: list[TrieNode] = [start_node]
        subtree_nodes = 0
        candidates_scanned = 0

        while stack:
            node = stack.pop()
            subtree_nodes += 1
            if node.is_end and node.term is not None:
                candidates_scanned += 1
                heap.push_top_k(node.frequency, node.term)
            if node.children:
                stack.extend(node.children.values())

        return {
            "found": True,
            "results": heap.extract_descending(),
            "path": walked_path,
            "next_chars": next_chars,
            "nodes_visited": len(walked_path) + max(0, subtree_nodes - 1),
            "candidates_scanned": candidates_scanned,
            "heap_comparisons": heap.comparisons,
        }
