from __future__ import annotations


class MinHeap:
    """
    From-scratch binary Min-Heap bounded to size k.
    Root (index 0) always holds the weakest item inside the current Top-k set:
      - lower frequency is worse
      - on equal frequency, lexicographically greater term is worse
    """

    def __init__(self, capacity: int) -> None:
        self.capacity: int = max(0, capacity)
        self._heap: list[tuple[int, str]] = []
        self.comparisons: int = 0

    @staticmethod
    def _is_worse(a: tuple[int, str], b: tuple[int, str]) -> bool:
        if a[0] != b[0]:
            return a[0] < b[0]
        return a[1] > b[1]

    def _sift_up(self, index: int) -> None:
        while index > 0:
            parent = (index - 1) // 2
            self.comparisons += 1
            if self._is_worse(self._heap[index], self._heap[parent]):
                self._heap[index], self._heap[parent] = (
                    self._heap[parent],
                    self._heap[index],
                )
                index = parent
            else:
                break

    def _sift_down(self, index: int) -> None:
        size = len(self._heap)
        while True:
            worst = index
            left = 2 * index + 1
            right = 2 * index + 2

            if left < size:
                self.comparisons += 1
                if self._is_worse(self._heap[left], self._heap[worst]):
                    worst = left
            if right < size:
                self.comparisons += 1
                if self._is_worse(self._heap[right], self._heap[worst]):
                    worst = right

            if worst != index:
                self._heap[index], self._heap[worst] = (
                    self._heap[worst],
                    self._heap[index],
                )
                index = worst
            else:
                break

    def push_top_k(self, frequency: int, term: str) -> None:
        """Offer a candidate (frequency, term) in O(log k) worst-case time."""
        if self.capacity == 0:
            return
        candidate = (frequency, term)
        if len(self._heap) < self.capacity:
            self._heap.append(candidate)
            self._sift_up(len(self._heap) - 1)
            return

        self.comparisons += 1
        if self._is_worse(self._heap[0], candidate):
            self._heap[0] = candidate
            self._sift_down(0)

    def _pop(self) -> tuple[int, str]:
        root = self._heap[0]
        last = self._heap.pop()
        if self._heap:
            self._heap[0] = last
            self._sift_down(0)
        return root

    def extract_descending(self) -> list[dict[str, str | int]]:
        """
        Return Top-k results ordered best-first (highest frequency, alphabetical ties)
        without calling Python's .sort(). O(k log k).
        """
        ordered: list[dict[str, str | int]] = []
        while self._heap:
            freq, term = self._pop()
            ordered.append({"term": term, "frequency": freq})
        ordered.reverse()
        return ordered
