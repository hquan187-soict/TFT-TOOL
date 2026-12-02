import ast
import json
import re
import tempfile
import unittest
from pathlib import Path
from typing import Any, Dict, List, Optional, Set, Tuple


class CrawlRolloverTests(unittest.TestCase):
    def load_crawler_functions(self, raw_matches):
        source = Path(__file__).with_name("train_meta_v2.py")
        tree = ast.parse(source.read_text(encoding="utf-8"))
        scope = {
            "json": json, "re": re, "Any": Any, "Dict": Dict, "List": List,
            "Optional": Optional, "Set": Set, "Tuple": Tuple,
            "RAW_MATCHES_PATH": raw_matches,
            "SKIPPED_IDS_PATH": raw_matches.with_name("skipped_match_ids.txt"),
        }
        names = {"extract_major_minor_patch", "patch_to_tuple", "match_patch", "load_existing_checkpoint"}
        definitions = [node for node in tree.body if isinstance(node, ast.FunctionDef) and node.name in names]
        exec(compile(ast.Module(body=definitions, type_ignores=[]), source, "exec"), scope)
        return scope

    def test_checkpoint_counts_only_selected_set_and_patch(self):
        rows = [
            ("old-set", 18, "TFT Unreal Version ?.?.?.?"),
            ("old-patch", 19, "19.2.0"),
            ("unknown", 19, ""),
            ("current", 19, "TFT Unreal Version ?.?.?.?"),
        ]
        with tempfile.TemporaryDirectory() as tmp:
            raw_matches = Path(tmp) / "matches_raw.jsonl"
            raw_matches.write_text("".join(json.dumps({
                "metadata": {"match_id": match_id},
                "info": {"tft_set_number": season, "game_version": version},
            }) + "\n" for match_id, season, version in rows), encoding="utf-8")
            scope = self.load_crawler_functions(raw_matches)
            saved, _, _ = scope["load_existing_checkpoint"](19, "19.1")
            self.assertEqual(saved, {"current"})

    def test_masked_version_does_not_claim_a_later_patch(self):
        scope = self.load_crawler_functions(Path("unused"))
        patch = scope["match_patch"]
        info = {"tft_set_number": 19, "game_version": "TFT Unreal Version ?.?.?.?"}
        self.assertNotEqual(patch(info, 19, "19.2"), "19.2")
        self.assertEqual(patch(info, 19, "19.1"), "19.1")
        self.assertEqual(patch({**info, "game_version": "19.2.0"}, 19, "19.1"), "19.2")
        self.assertNotEqual(patch({**info, "tft_set_number": 18}, 19, "19.1"), "19.1")


if __name__ == "__main__":
    unittest.main()
