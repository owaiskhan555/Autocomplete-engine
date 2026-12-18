from __future__ import annotations


class MinHeap:
    """Keep the best ``capacity`` (term, frequency) pairs using a worst-first heap."""

    def __init__(self, capacity: int) -> None:
        if capacity < 1:
            raise ValueError("Heap capacity must be at least 1.")
        self.capacity = capacity
        self._items: list[tuple[str, int]] = []
        self.comparisons = 0

    @staticmethod
    def _worse(left: tuple[str, int], right: tuple[str, int]) -> bool:
        """Return whether left ranks below right (lower frequency, then reverse alpha)."""
        return left[1] < right[1] or (
            left[1] == right[1] and left[0] > right[0]
        )

    def _sift_up(self, index: int) -> None:
        while index > 0:
            parent = (index - 1) // 2
            self.comparisons += 1
            if not self._worse(self._items[index], self._items[parent]):
                break
            self._items[index], self._items[parent] = self._items[parent], self._items[index]
            index = parent

    def _sift_down(self, index: int) -> None:
        size = len(self._items)
        while True:
            worst = index
            left = 2 * index + 1
            right = left + 1
            if left < size:
                self.comparisons += 1
                if self._worse(self._items[left], self._items[worst]):
                    worst = left
            if right < size:
                self.comparisons += 1
                if self._worse(self._items[right], self._items[worst]):
                    worst = right
            if worst == index:
                return
            self._items[index], self._items[worst] = self._items[worst], self._items[index]
            index = worst

    def offer(self, term: str, frequency: int) -> None:
        """Add a candidate, retaining only the highest-ranked entries."""
        candidate = (term, frequency)
        if len(self._items) < self.capacity:
            self._items.append(candidate)
            self._sift_up(len(self._items) - 1)
            return

        self.comparisons += 1
        if self._worse(self._items[0], candidate):
            self._items[0] = candidate
            self._sift_down(0)

    def sorted_items(self) -> list[tuple[str, int]]:
        """Return retained candidates by descending frequency, then ascending term."""
        return sorted(self._items, key=lambda item: (-item[1], item[0]))