import unittest

from engine.trie import PrefixTrie


class PrefixTrieTests(unittest.TestCase):
    def test_normalizes_terms_and_returns_top_results_in_rank_order(self) -> None:
        trie = PrefixTrie()
        trie.insert("  Python  Tutorial ", 100)
        trie.insert("python list", 240)
        trie.insert("python dictionary", 240)

        result = trie.collect_top_k(" PY ", 2)

        self.assertTrue(result["found"])
        self.assertEqual(
            result["results"],
            [
                {"term": "python dictionary", "frequency": 240},
                {"term": "python list", "frequency": 240},
            ],
        )

    def test_missing_prefix_returns_found_false(self) -> None:
        trie = PrefixTrie()
        trie.insert("python", 10)

        result = trie.collect_top_k("javascript", 5)

        self.assertFalse(result["found"])
        self.assertEqual(result["results"], [])

    def test_frequency_updates_preserve_word_count(self) -> None:
        trie = PrefixTrie()
        _, _, is_new = trie.insert("python", 10)
        _, final_frequency, is_new_again = trie.insert("python", 25)

        self.assertTrue(is_new)
        self.assertFalse(is_new_again)
        self.assertEqual(final_frequency, 25)
        self.assertEqual(trie.word_count, 1)


if __name__ == "__main__":
    unittest.main()
