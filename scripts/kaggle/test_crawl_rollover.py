import ast
import json
import math
import re
import tempfile
import time
import unittest
from collections import defaultdict, deque
from threading import Event, Lock
from urllib.parse import urlsplit
from contextlib import redirect_stdout
from io import StringIO
from pathlib import Path
from datetime import datetime, timedelta, timezone
from typing import Any, Dict, List, Optional, Set, Tuple


class CrawlRolloverTests(unittest.TestCase):
    def load_crawler_functions(self, raw_matches, config=None):
        source = Path(__file__).with_name("train_meta_v2.py")
        tree = ast.parse(source.read_text(encoding="utf-8"))
        scope = {
            "json": json, "re": re, "Any": Any, "Dict": Dict, "List": List,
            "Optional": Optional, "Set": Set, "Tuple": Tuple,
            "math": math, "time": time, "CONFIG": config or {},
            "RAW_MATCHES_PATH": raw_matches,
            "SKIPPED_IDS_PATH": raw_matches.with_name("skipped_match_ids.txt"),
        }
        names = {"extract_major_minor_patch", "patch_to_tuple", "match_patch", "load_existing_checkpoint",
                 "build_ranked_match_queue", "RiotTFTClient", "DualWindowRateLimiter", "HostRateLimiter",
                 "load_player_tiers", "CrawlStopped", "release_window", "crawl_skip_reason"}
        scope.update(datetime=datetime, timezone=timezone, timedelta=timedelta, Event=Event, Lock=Lock, urlsplit=urlsplit, deque=deque, defaultdict=defaultdict)
        definitions = [node for node in tree.body if isinstance(node, (ast.FunctionDef, ast.ClassDef)) and node.name in names]
        exec(compile(ast.Module(body=definitions, type_ignores=[]), source, "exec"), scope)
        return scope

    def test_checkpoint_counts_only_selected_set_and_patch(self):
        rows = [
            ("old-set", 18, "TFT Unreal Version ?.?.?.?"),
            ("old-patch", 19, "19.2.0"),
            ("unknown", 19, ""),
            ("current", 19, "19.1.0"),
        ]
        with tempfile.TemporaryDirectory() as tmp:
            raw_matches = Path(tmp) / "matches_raw.jsonl"
            raw_matches.write_text("".join(json.dumps({
                "metadata": {"match_id": match_id},
                "info": {"tft_set_number": season, "game_version": version},
                "_tool": {"seed_tier": "MASTER"} if match_id == "current" else {},
            }) + "\n" for match_id, season, version in rows), encoding="utf-8")
            scope = self.load_crawler_functions(raw_matches)
            saved, _, _ = scope["load_existing_checkpoint"](19, "19.1")
            self.assertEqual(saved, {"current"})

    def test_masked_version_does_not_claim_a_later_patch(self):
        scope = self.load_crawler_functions(Path("unused"))
        patch = scope["match_patch"]
        info = {"tft_set_number": 19, "game_version": "TFT Unreal Version ?.?.?.?"}
        self.assertNotEqual(patch(info, 19, "19.2"), "19.2")
        self.assertNotEqual(patch(info, 19, "19.1"), "19.1")
        self.assertEqual(patch({**info, "game_version": "19.2.0"}, 19, "19.1"), "19.2")
        self.assertNotEqual(patch({**info, "tft_set_number": 18}, 19, "19.1"), "19.1")

    def test_release_windows_revalidate_masked_games_and_cached_ids(self):
        releases = [("19.2", "19.2", "2026-12-15"), ("19.2B", "19.2", "2026-12-18"),
                    ("19.2C", "19.2", "2026-12-21"), ("19.2D", "19.2", "2026-12-24"),
                    ("19.3", "19.3", "2027-01-05")]
        with tempfile.TemporaryDirectory() as tmp:
            raw = Path(tmp) / "matches_raw.jsonl"
            scope = self.load_crawler_functions(raw)
            for label, base, _ in releases:
                window = scope["release_window"](releases, label)
                scope["CONFIG"]["PATCH_WINDOW"] = window
                _, start, end = window
                masked = dict(tft_set_number=19, game_version="TFT Unreal Version ?.?.?.?", game_datetime=start * 1000)
                check = scope["match_patch"]
                self.assertEqual(check(masked, 19, label), label)
                self.assertEqual(check(dict(masked, game_version=base + ".0"), 19, label), label)
                for invalid in [dict(masked, game_datetime=start * 1000 - 1), dict(masked, game_version="19.1.0"),
                                dict(masked, game_version=""), dict(masked, tft_set_number=18)]:
                    self.assertNotEqual(check(invalid, 19, label), label)
                if math.isfinite(end):
                    self.assertNotEqual(check(dict(masked, game_datetime=end * 1000), 19, label), label)
                raw.write_text("".join(json.dumps({"metadata": {"match_id": mid},
                    "info": dict(masked, game_datetime=played)}) + chr(10)
                    for mid, played in [("new", start * 1000), ("old", (start - 86401) * 1000)]))
                self.assertEqual(scope["load_existing_checkpoint"](19, label)[0], {"new"})

    def test_ranked_entries_request_uses_tft_division_endpoint(self):
        client_class = self.load_crawler_functions(Path("unused"))["RiotTFTClient"]
        client = client_class.__new__(client_class)
        client.platform_base = "https://vn2.api.riotgames.com"
        requests = []

        def get(url, params):
            requests.append((url, params))
            return [{"puuid": "gold-player"}]

        client._get = get
        self.assertEqual(client.get_league_entries("gold", "I"), [{"puuid": "gold-player"}])
        self.assertEqual(requests, [(
            "https://vn2.api.riotgames.com/tft/league/v1/entries/GOLD/I",
            {"queue": "RANKED_TFT", "page": 1},
        )])

    def test_sampling_respects_floor_and_prioritizes_higher_tiers(self):
        class Client:
            def __init__(self):
                self.queries = []

            def get_league_entries(self, tier, division=None):
                self.queries.append((tier, division))
                if (tier, division) == ("emerald", "I"):
                    return [{"puuid": "emerald-player"}]
                if (tier, division) == ("gold", "I"):
                    return [{"puuid": "gold-player"}]
                return []

            def get_match_ids(self, puuid, count, start_time):
                return ["old", "shared", f"{puuid}-match"]

        for floor, expected in [
            ("master", []),
            ("emerald", ["shared", "emerald-player-match"]),
            ("gold", ["shared", "emerald-player-match", "gold-player-match"]),
        ]:
            with self.subTest(floor=floor):
                config = {"SEED_RANK_FLOOR": floor, "TARGET_MATCHES": 25,
                          "MAX_SEED_PLAYERS": 450, "MATCHES_PER_PLAYER": 20, "WINDOW_DAYS": 4}
                build_queue = self.load_crawler_functions(Path("unused"), config)["build_ranked_match_queue"]
                client = Client()
                with redirect_stdout(StringIO()):
                    self.assertEqual([mid for mid, _ in build_queue(client, {"old"}, set())], expected)
                self.assertEqual(client.queries[:3], [(tier, None) for tier in ("challenger", "grandmaster", "master")])
                self.assertEqual(client.queries[3:7], [("diamond", div) for div in ("I", "II", "III", "IV")])
                self.assertEqual(("gold", "I") in client.queries, floor == "gold")
                self.assertNotIn(("silver", "I"), client.queries)

    def test_host_limits_and_deadline(self):
        scope = self.load_crawler_functions(Path("unused"))
        registry = scope["HostRateLimiter"]()
        asia = registry.for_url("https://asia.api.riotgames.com/tft/match")
        vn2 = registry.for_url("https://vn2.api.riotgames.com/tft/league")
        self.assertIs(asia, registry.for_url("https://asia.api.riotgames.com/tft/another-endpoint"))
        self.assertIsNot(asia, vn2)
        asia.update({"X-App-Rate-Limit": "1:1,1000:120", "X-App-Rate-Limit-Count": "1:1,1:120"})
        self.assertEqual(asia.limits, {1: 1, 120: 98})
        with self.assertRaises(scope["CrawlStopped"]):
            asia.wait(time.monotonic() + .01, Event())
        vn2.wait(time.monotonic() + 1, Event())


if __name__ == "__main__":
    unittest.main()
