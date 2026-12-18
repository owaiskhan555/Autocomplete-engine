import unittest

from engine.lru_cache import LRUCache


class LRUCacheTests(unittest.TestCase):
    def test_cache_evicts_least_recently_used_entry(self) -> None:
        cache = LRUCache(capacity=3)
        cache.put("one|5", "one", 5, {"results": []})
        cache.put("two|5", "two", 5, {"results": []})
        cache.put("three|5", "three", 5, {"results": []})

        cache.get("one|5")
        cache.put("four|5", "four", 5, {"results": []})

        self.assertIsNone(cache.get("two|5"))
        self.assertIsNotNone(cache.get("one|5"))
        self.assertEqual(cache.size, 3)

    def test_delete_prefix_invalidates_all_k_variants(self) -> None:
        cache = LRUCache(capacity=8)
        cache.put("py|5", "py", 5, {"results": []})
        cache.put("py|10", "py", 10, {"results": []})

        removed = cache.delete_prefix("py")

        self.assertCountEqual(removed, ["py|5", "py|10"])
        self.assertEqual(cache.size, 0)

    def test_resize_evicts_over_capacity_entries(self) -> None:
        cache = LRUCache(capacity=8)
        for index in range(4):
            cache.put(str(index), str(index), 5, {"results": []})

        evicted = cache.set_capacity(2)

        self.assertEqual(cache.size, 2)
        self.assertEqual(len(evicted), 2)


if __name__ == "__main__":
    unittest.main()
