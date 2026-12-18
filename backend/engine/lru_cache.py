from __future__ import annotations

from typing import Any


class DLLNode:
    """Node in the Doubly Linked List ordered from MRU (head) to LRU (tail)."""

    __slots__ = ("key", "prefix", "k", "value", "hits", "prev", "next")

    def __init__(
        self,
        key: str = "",
        prefix: str = "",
        k: int = 0,
        value: Any = None,
    ) -> None:
        self.key: str = key
        self.prefix: str = prefix
        self.k: int = k
        self.value: Any = value
        self.hits: int = 0
        self.prev: DLLNode | None = None
        self.next: DLLNode | None = None


class LRUCache:
    """
    From-scratch LRU Cache combining:
      - Hash Map (dict): O(1) lookup from cache_key -> DLLNode
      - Doubly Linked List: O(1) promote to MRU head and O(1) evict from LRU tail
    """

    def __init__(self, capacity: int = 8) -> None:
        self.capacity: int = max(2, capacity)
        self._map: dict[str, DLLNode] = {}
        self._prefix_index: dict[str, set[str]] = {}

        # Sentinel nodes simplify insertions and removals to pure pointer swaps.
        self._head = DLLNode()
        self._tail = DLLNode()
        self._head.next = self._tail
        self._tail.prev = self._head

        # Telemetry counters
        self.hits: int = 0
        self.misses: int = 0
        self.evictions: int = 0
        self.invalidations: int = 0

    def _add_to_front(self, node: DLLNode) -> None:
        """Insert node immediately after head sentinel (MRU position). O(1)."""
        first = self._head.next
        node.prev = self._head
        node.next = first
        if first is not None:
            first.prev = node
        self._head.next = node

    def _remove_node(self, node: DLLNode) -> None:
        """Unlink node from its current neighbors. O(1)."""
        prev_node = node.prev
        next_node = node.next
        if prev_node is not None:
            prev_node.next = next_node
        if next_node is not None:
            next_node.prev = prev_node
        node.prev = None
        node.next = None

    def _move_to_front(self, node: DLLNode) -> None:
        """Promote an existing node to the MRU position. O(1)."""
        self._remove_node(node)
        self._add_to_front(node)

    def _evict_tail(self) -> DLLNode | None:
        """Remove and return the least-recently-used node. O(1)."""
        lru_node = self._tail.prev
        if lru_node is None or lru_node is self._head:
            return None
        self._remove_node(lru_node)
        return lru_node

    def _untrack_prefix(self, prefix: str, key: str) -> None:
        keys = self._prefix_index.get(prefix)
        if keys is None:
            return
        keys.discard(key)
        if not keys:
            del self._prefix_index[prefix]

    def get(self, key: str) -> Any | None:
        """Retrieve cached payload and promote node to MRU. O(1)."""
        node = self._map.get(key)
        if node is None:
            self.misses += 1
            return None
        self.hits += 1
        node.hits += 1
        self._move_to_front(node)
        return node.value

    def put(self, key: str, prefix: str, k: int, value: Any) -> str | None:
        """
        Insert or update a cached entry at the MRU position.
        Returns the evicted cache key if capacity overflowed, else None. O(1).
        """
        existing = self._map.get(key)
        if existing is not None:
            existing.value = value
            self._move_to_front(existing)
            return None

        node = DLLNode(key=key, prefix=prefix, k=k, value=value)
        self._add_to_front(node)
        self._map[key] = node
        self._prefix_index.setdefault(prefix, set()).add(key)

        evicted_key: str | None = None
        if len(self._map) > self.capacity:
            evicted = self._evict_tail()
            if evicted is not None:
                self._map.pop(evicted.key, None)
                self._untrack_prefix(evicted.prefix, evicted.key)
                self.evictions += 1
                evicted_key = evicted.key
        return evicted_key

    def delete_prefix(self, prefix: str) -> list[str]:
        """Invalidate all cached k-variants for a specific prefix. O(variants)."""
        keys = self._prefix_index.pop(prefix, None)
        if not keys:
            return []

        removed: list[str] = []
        for key in keys:
            node = self._map.pop(key, None)
            if node is not None:
                self._remove_node(node)
                self.invalidations += 1
                removed.append(key)
        return removed

    def set_capacity(self, new_capacity: int) -> list[str]:
        """Resize capacity live and evict excess LRU tail nodes."""
        self.capacity = max(2, min(new_capacity, 32))
        evicted_keys: list[str] = []
        while len(self._map) > self.capacity:
            evicted = self._evict_tail()
            if evicted is None:
                break
            self._map.pop(evicted.key, None)
            self._untrack_prefix(evicted.prefix, evicted.key)
            self.evictions += 1
            evicted_keys.append(evicted.key)
        return evicted_keys

    def clear(self, reset_stats: bool = True) -> None:
        self._head.next = self._tail
        self._tail.prev = self._head
        self._map.clear()
        self._prefix_index.clear()
        if reset_stats:
            self.hits = 0
            self.misses = 0
            self.evictions = 0
            self.invalidations = 0

    @property
    def size(self) -> int:
        return len(self._map)

    @property
    def hit_ratio(self) -> float:
        total = self.hits + self.misses
        if total == 0:
            return 0.0
        return round((self.hits / total) * 100, 1)

    def snapshot(self) -> list[dict[str, Any]]:
        """Serialize DLL chain from MRU (index 0) to LRU for UI visualization."""
        items: list[dict[str, Any]] = []
        curr = self._head.next
        pos = 0
        while curr is not None and curr is not self._tail:
            results = curr.value.get("results", []) if isinstance(curr.value, dict) else []
            items.append(
                {
                    "position": pos,
                    "key": curr.key,
                    "prefix": curr.prefix,
                    "k": curr.k,
                    "hits": curr.hits,
                    "result_count": len(results),
                    "top_term": results[0]["term"] if results else None,
                    "is_mru": pos == 0,
                    "is_lru": curr.next is self._tail,
                }
            )
            curr = curr.next
            pos += 1
        return items
