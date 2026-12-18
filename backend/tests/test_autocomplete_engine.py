import tempfile
import unittest
from pathlib import Path

from engine.autocomplete_engine import AutocompleteEngine


class AutocompleteEngineTests(unittest.TestCase):
    def setUp(self) -> None:
        self.temp_dir = tempfile.TemporaryDirectory()
        self.dataset_path = Path(self.temp_dir.name) / "dataset.json"
        self.dataset_path.write_text(
            '{"python": 100, "python tutorial": 80, "pytorch": 60}',
            encoding="utf-8",
        )
        self.engine = AutocompleteEngine(self.dataset_path, cache_capacity=8)
        self.engine.load_dataset()

    def tearDown(self) -> None:
        self.temp_dir.cleanup()

    def test_search_matches_brute_force_order(self) -> None:
        result = self.engine.search("py", k=5, compare=True)

        self.assertEqual(
            result["results"],
            result["brute_force"]["results"],
        )

    def test_search_cache_hit_and_insert_invalidation(self) -> None:
        first = self.engine.search("python", k=5)
        second = self.engine.search("python", k=5)
        inserted = self.engine.insert_term(
            "python beginner",
            frequency=500,
            persist=False,
        )
        third = self.engine.search("python", k=5)

        self.assertEqual(first["cache_status"], "MISS")
        self.assertEqual(second["cache_status"], "HIT")
        self.assertTrue(any("py" in key for key in inserted["invalidated_keys"]))
        self.assertEqual(third["cache_status"], "MISS")

    def test_benchmark_returns_all_rows(self) -> None:
        result = self.engine.run_benchmark(k=5)

        self.assertEqual(result["queries_tested"], 12)
        self.assertEqual(len(result["rows"]), 12)


if __name__ == "__main__":
    unittest.main()
