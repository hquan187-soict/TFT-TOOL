"""Regression tests for the Meta AI pipeline helpers (needs numpy/pandas/sklearn/networkx, not LightGBM).

Functions are loaded from train_meta_v2.py by name, like test_crawl_rollover.py, so importing the
script (which calls Riot and Supabase at module level) is never needed.
"""
import ast
import hashlib
import json
import math
import random
import re
import tempfile
import unittest
from collections import Counter, defaultdict
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional, Set, Tuple

import networkx as nx
import numpy as np
import pandas as pd
from scipy import sparse
from sklearn.neighbors import NearestNeighbors
from sklearn.preprocessing import normalize

SOURCE = Path(__file__).with_name("train_meta_v2.py")
TREE = ast.parse(SOURCE.read_text(encoding="utf-8"))


def load(names: Set[str], **extra: Any) -> Dict[str, Any]:
    scope: Dict[str, Any] = {
        "json": json, "re": re, "math": math, "hashlib": hashlib, "np": np, "pd": pd, "nx": nx,
        "sparse": sparse, "normalize": normalize, "NearestNeighbors": NearestNeighbors,
        "Counter": Counter, "defaultdict": defaultdict, "Path": Path,
        "datetime": datetime, "timedelta": timedelta, "timezone": timezone,
        "Any": Any, "Dict": Dict, "List": List, "Optional": Optional, "Set": Set, "Tuple": Tuple,
    }
    scope.update(extra)
    nodes = [
        node for node in TREE.body
        if (isinstance(node, (ast.FunctionDef, ast.ClassDef)) and node.name in names)
        or (isinstance(node, (ast.Assign, ast.AnnAssign)) and any(
            isinstance(t, ast.Name) and t.id in names
            for t in (node.targets if isinstance(node, ast.Assign) else [node.target])
        ))
    ]
    exec(compile(ast.Module(body=nodes, type_ignores=[]), str(SOURCE), "exec"), scope)
    missing = names - scope.keys()
    assert not missing, f"missing from train_meta_v2.py: {missing}"
    return scope


CATALOG_NAMES = {"normalize_entity_slug", "SET_SUFFIX_RE", "StaticEntityCatalog"}

class PatchRolloverTests(unittest.TestCase):
    def test_complete_checkpoint_and_probe(self):
        with tempfile.TemporaryDirectory() as directory:
            raw = Path(directory) / "matches.jsonl"
            skipped = raw.with_suffix(".txt")
            scope = load({"infer_patch", "match_patch", "patch_to_tuple", "extract_major_minor_patch",
                          "crawl_skip_reason", "load_existing_checkpoint"},
                         RAW_MATCHES_PATH=raw, SKIPPED_IDS_PATH=skipped,
                         CONFIG={"QUEUE_ID_RANKED": 1100, "MIN_GAME_LENGTH_SEC": 900, "WINDOW_DAYS": 3})
            def info(patch):
                return dict(tft_set_number=19, game_version=patch, game_length=1500,
                            participants=[{}] * 8, queue_id=1100, game_datetime=10000)

            with raw.open("w") as output:
                for i in range(1050):
                    row = info("19.1" if i < 900 else "19.2")
                    self.assertIsNone(scope["crawl_skip_reason"](row, 19, "19.1", 10000))
                    print(json.dumps({"metadata": {"match_id": str(i)}, "info": row}), file=output)
            ids, skipped_ids, infos = scope["load_existing_checkpoint"](19, None, 10000)
            self.assertIn("1049", ids)
            self.assertNotIn("1049", skipped_ids)
            self.assertEqual(scope["infer_patch"](infos, 19, 200), "19.1")
            self.assertEqual(scope["infer_patch"](infos + [info("19.2")] * 100, 19, 200), "19.2")
            self.assertIsNone(scope["infer_patch"](infos[-150:], 19, 200))


class RiotAliasTests(unittest.TestCase):
    def test_ddragon_aliases_resolve_renamed_riot_ids(self):
        helpers = load(CATALOG_NAMES | {"load_ddragon_aliases"})
        aliases = helpers["load_ddragon_aliases"](19, SOURCE.resolve().parents[2])
        self.assertEqual(aliases["champion"]["DA_Nunu19"], "TFT19_NunuWillump")
        rows = [
            {"id": "TFT19_NunuWillump", "entity_type": "champion", "name_en": "Nunu & Willump"},
            {"id": "TFT19_AkaliTD", "entity_type": "champion", "name_en": "Akali"},
            {"id": "TFT19_Seraphine", "entity_type": "champion", "name_en": "Seraphine"},
            {"id": "TFT19_Classical", "entity_type": "trait", "name_en": "Classical"},
            {"id": "TFT19_Vladimir", "entity_type": "champion", "name_en": "Vladimir"},
        ]
        catalog = helpers["StaticEntityCatalog"](rows)
        self.assertIsNone(catalog.get("DA_Nunu19", "champion"))
        self.assertGreaterEqual(catalog.add_riot_aliases(aliases), 4)
        for riot_id, expected in [("DA_Nunu19", "TFT19_NunuWillump"), ("DA_Akali_TrueDamage19", "TFT19_AkaliTD"),
                                  ("DA_Seraphine19_Indie", "TFT19_Seraphine"), ("DA_Vladimir19", "TFT19_Vladimir")]:
            self.assertEqual(catalog.canonical_id(riot_id, "champion"), expected)
        self.assertEqual(catalog.canonical_id("DA_Virtuosos19", "trait"), "TFT19_Classical")
        self.assertEqual(helpers["load_ddragon_aliases"](19, Path(tempfile.mkdtemp())), {})


class ChampionBuildDailyTests(unittest.TestCase):
    def setUp(self):
        names = CATALOG_NAMES | {
            "micro_patch_label", "lobby_band", "build_champion_build_daily", "_acc_add",
            "build_row_key", "monotonic_build_rows", "build_retention_filters",
            "BUILD_TIER_VALUES", "BUILD_RANK_BANDS", "is_playable_unit",
        }
        self.helpers = load(names, median=__import__("statistics").median, NON_PLAYABLE_UNIT_MARKERS=())

    def test_labels_and_bands(self):
        label = self.helpers["micro_patch_label"]
        releases = [("19.1", "19.1", "2026-12-01"), ("19.1B", "19.1", "2026-12-02"), ("19.1C", "19.1", "2026-12-07")]
        for day, expected in [(1, "19.1"), (2, "transition"), (3, "19.1B"), (7, "transition"), (8, "19.1C")]:
            timestamp = datetime(2026, 12, day, tzinfo=timezone.utc).timestamp() * 1000
            self.assertEqual(label(timestamp, "19.1", releases), expected)
        band = self.helpers["lobby_band"]
        ranks = {"one": ("MASTER", 1), "two": ("DIAMOND", 1), "three": ("GOLD", 1)}
        match = {"info": {"participants": [{"puuid": p} for p in ranks]}, "_tool": {"seed_tier": "EMERALD"}}
        self.assertEqual(band(match, ranks), "diamond")
        self.assertEqual(band(match, {}), "emerald")
        self.assertEqual(band({"info": match["info"]}, {}), "unknown")

    def test_daily_counts_are_additive_and_preserve_item_copies(self):
        catalog = self.helpers["StaticEntityCatalog"]([
            {"id": "TFT19_Test", "entity_type": "champion"},
            {"id": "TFT_Item_ChainVest", "entity_type": "item"},
            {"id": "TFT_Item_Z", "entity_type": "item"},
            {"id": "TFT_Item_A", "entity_type": "item"},
        ])
        df = pd.DataFrame([
            dict(match_id=f"m{match}", game_datetime=1796256000000, lobby_band="diamond", placement=place)
            for match in range(3) for place in range(1, 9)
        ])
        unit = {"cid": "TFT19_Test", "tier": 3, "items": ["TFT_Item_Z", "TFT_Item_ChainVest", "TFT_Item_A"]}
        units = [[unit, {**unit, "items": ["TFT_Item_A"] * 2}] if p == 1 else [] for p in df.placement]
        rows = self.helpers["build_champion_build_daily"](df, units, catalog, "TFT19", "19.1", [])
        totals, champion = sorted(rows, key=lambda row: row["champion_id"].startswith("TFT"))
        self.assertEqual((totals["matches"], totals["instances"]), (3, 24))
        self.assertEqual((champion["matches"], champion["instances"], champion["sum_place"]), (3, 6, 6))
        self.assertEqual(champion["stars"], {"3": [6, 6, 6, 6]})
        self.assertIn([3, "TFT_Item_A|TFT_Item_Z", 3, 3, 3, 3], champion["builds"])
        self.assertIn(["TFT_Item_A", 2, 3, 3, 3, 3, 3], champion["items"])
        self.assertFalse(any("ChainVest" in line[1] for line in champion["builds"]))

    def test_monotonicity_and_retention(self):
        row = dict(stat_date="2026-12-08", patch_label="19.1C", rank_band="diamond",
                   champion_id="TFT19_Test", instances=6)
        key = self.helpers["build_row_key"](row)
        monotonic = self.helpers["monotonic_build_rows"]
        self.assertEqual(monotonic([row], {key: 7}), [])
        newcomer = {**row, "champion_id": "TFT19_New"}
        self.assertEqual(monotonic([row, newcomer], {key: 7}), [])
        self.assertEqual(monotonic([row], {key: 6}), [row])
        params = self.helpers["build_retention_filters"]("TFT19", "19.3", datetime(2026, 12, 30).date())
        self.assertEqual(params, {"set_id": "eq.TFT19", "stat_date": "lt.2026-12-09", "base_patch": "not.in.(19.3,19.2)"})

    def test_shared_tier_fixture(self):
        fixture = SOURCE.parents[1] / "fixtures" / "champion-builds" / "tier-parity.json"
        tier = load({"entity_telemetry_tier"})["entity_telemetry_tier"]
        for example in json.loads(fixture.read_text(encoding="utf-8")):
            self.assertEqual(tier(example["avg"], example["n"]), example["tier"])

    def test_raw_fixture_matches_existing_telemetry_after_copy_adjustment(self):
        fixture = SOURCE.parents[1] / "fixtures" / "champion-builds" / "matches_raw.jsonl"
        matches = [json.loads(line) for line in fixture.read_text(encoding="utf-8").splitlines()]
        self.assertEqual(len(matches), 3)
        build_boards = [
            dict(match_id=match["metadata"]["match_id"], game_datetime=match["info"]["game_datetime"],
                 lobby_band=self.helpers["lobby_band"](match, {}), placement=player["placement"],
                 units=[dict(cid=unit["character_id"], tier=unit["tier"], items=unit["itemNames"]) for unit in player["units"]])
            for match in matches for player in match["info"]["participants"]
        ]
        build_boards[0]["units"].append(build_boards[0]["units"][0])
        item_ids = {item for board in build_boards for unit in board["units"] for item in unit["items"]}
        unit_ids = {unit["cid"] for board in build_boards for unit in board["units"]}
        catalog = self.helpers["StaticEntityCatalog"]([
            {"id": id_, "entity_type": kind} for ids, kind in [(item_ids, "item"), (unit_ids, "champion")] for id_ in ids
        ])
        df = pd.DataFrame(build_boards)
        units = df.units.tolist()
        scope = load(CATALOG_NAMES | {"build_entity_telemetry", "entity_telemetry_tier", "_acc_add", "check_build_telemetry"})
        rows = self.helpers["build_champion_build_daily"](df, units, catalog, "TFT19", "19.1", [])
        telemetry = scope["build_entity_telemetry"](df, units, [[] for _ in units], [[] for _ in units],
                                                     catalog, "TFT19", "19.1", 15)
        self.assertEqual(scope["check_build_telemetry"](rows, build_boards, df, telemetry, catalog), [])


class PureHelperTests(unittest.TestCase):
    def test_regions(self):
        s = load({"REGION_ROUTES", "parse_regions", "match_region"})
        self.assertEqual(s["parse_regions"]("VN2, kr,vn2"), ["vn2", "kr"])
        self.assertEqual(s["parse_regions"](""), ["vn2"])
        with self.assertRaises(ValueError):
            s["parse_regions"]("vn2,br1")
        self.assertEqual(s["match_region"]("EUW1_7001"), "euw1")
        self.assertEqual(s["match_region"]("weird"), "")

    def test_catalog_resolves_set_suffixed_riot_ids(self):
        cat = load(CATALOG_NAMES)["StaticEntityCatalog"]([
            {"id": "TFT19_Vladimir", "entity_type": "champion", "name": "Vladimir", "name_en": "Vladimir"},
            {"id": "TFT19_Jazz", "entity_type": "trait", "name": "Jazz", "name_en": "Jazz"},
        ])
        self.assertEqual(cat.canonical_id("DA_Vladimir19", "champion"), "TFT19_Vladimir")
        self.assertEqual(cat.canonical_id("DA_Jazz19", "trait"), "TFT19_Jazz")
        # Unknown IDs keep the Riot ID but display without the set number
        self.assertEqual(cat.get_display_name("DA_Virtuosos19", "trait"), "Virtuosos")
        self.assertEqual(cat.get_display_name("DA_Sona19_UniqueTrait", "trait"), "Sona Unique Trait")

    def test_prune_checkpoint_keeps_newest_matches_inside_window(self):
        prune = load({"prune_checkpoint"})["prune_checkpoint"]
        day = 86_400_000
        now = 100 * day
        rows = [("old", now - 5 * day), ("a", now - 1 * day), ("b", now - 2 * day), ("c", now - 3 * day), ("nodate", 0)]
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "matches_raw.jsonl"
            path.write_text("".join(
                json.dumps({"metadata": {"match_id": mid}, "info": {"game_datetime": t}}) + "\n" for mid, t in rows
            ) + "not json\n", encoding="utf-8")
            self.assertEqual(prune(path, now, 4, 2), (2, 4))
            kept = [json.loads(line)["metadata"]["match_id"] for line in path.read_text().splitlines()]
            self.assertEqual(kept, ["a", "b"])  # newest two, original order
            self.assertEqual(prune(Path(tmp) / "missing.jsonl", now, 4, 2), (0, 0))

    def test_playable_units(self):
        playable = load({"NON_PLAYABLE_UNIT_MARKERS", "is_playable_unit"})["is_playable_unit"]
        self.assertTrue(playable("TFT19_Ahri"))
        for cid in ("", "TFT_TrainingDummy", "TFT9_Slime_Crab", "TFT19_MalzaharMysticInstrument"):
            self.assertFalse(playable(cid), cid)

    def test_trait_count_and_stage(self):
        s = load({"display_trait_count", "round_to_stage"})
        self.assertEqual(s["display_trait_count"](7, [2, 4, 6]), 6)   # beyond max breakpoint
        self.assertEqual(s["display_trait_count"](5, [2, 4, 6]), 4)
        self.assertEqual(s["display_trait_count"](3, []), 3)          # unknown breakpoints: raw count
        self.assertEqual(s["display_trait_count"](1, [2, 4]), 1)
        self.assertEqual([s["round_to_stage"](r) for r in (0, 3, 5, 11, 12, 33)], [None, "1-3", "2-1", "2-7", "3-1", "6-1"])

    def test_difficulty_and_playstyle(self):
        s = load({"compute_difficulty", "classify_playstyle", "PLAYSTYLE_TAGS"})
        easy = s["compute_difficulty"](7.4, 30.0, 0.0, 0.0, 0.0, 1.7)
        hard = s["compute_difficulty"](9.1, 95.0, 45.0, 60.0, 10.0, 2.6)
        self.assertEqual((easy["level"], easy["score"]), ("easy", 0))
        self.assertEqual(hard["level"], "hard")
        self.assertEqual(len(hard["reasons"]), 3)
        self.assertEqual(hard["reasons"][0]["key"], "avg_level")
        self.assertEqual(s["classify_playstyle"](2, 70.0, 7.3, 0.0), "slow_roll_2g")
        self.assertEqual(s["classify_playstyle"](4, 70.0, 8.2, 0.5), "fast_8")
        self.assertEqual(s["classify_playstyle"](5, 0.0, 8.9, 1.0), "fast_9")
        self.assertEqual(s["classify_playstyle"](3, 10.0, 7.5, 0.0), "flex")
        for key in ("slow_roll_1g", "slow_roll_2g", "slow_roll_3g", "fast_8", "fast_9", "flex"):
            self.assertIn(key, s["PLAYSTYLE_TAGS"])

    def test_six_tiers_and_spicy_needs_sample(self):
        assign = load({"assign_comp_tiers"})["assign_comp_tiers"]
        comps = [
            {"bayesian_avg_placement": 3.6 + i * 0.1, "top4_rate": 60.0 - i, "play_rate": 5.0, "games_count": 200}
            for i in range(20)
        ]
        comps[5].update(play_rate=1.0, games_count=40)   # A-level, rarely played, enough games -> Spicy
        comps[6].update(play_rate=1.0, games_count=10)   # same but too few games -> stays A
        assign(comps, 30)
        tiers = [c["tier"] for c in comps]
        self.assertEqual(tiers[0], "S")
        self.assertEqual(tiers[5], "Spicy")
        self.assertEqual(tiers[6], "A")
        self.assertEqual(tiers[-1], "D")
        self.assertTrue({"S", "A", "B", "C", "D", "Spicy"} <= set(tiers))

    def test_trends(self):
        attach = load({"attach_trends"})["attach_trends"]
        comps = [{"comp_signature": "x", "avg_placement": 4.0, "play_rate": 3.0},
                 {"comp_signature": "new", "avg_placement": 4.4, "play_rate": 1.0}]
        attach(comps, [{"comp_signature": "x", "avg_placement": 4.25, "play_rate": 2.5}, "junk"])
        self.assertEqual(comps[0]["trend"], {"avg_placement_delta": -0.25, "play_rate_delta": 0.5})
        self.assertIsNone(comps[1]["trend"])

    def test_entity_tier_matches_typescript_thresholds(self):
        tier = load({"entity_telemetry_tier"})["entity_telemetry_tier"]
        self.assertEqual(tier(3.0, 500), "S")
        self.assertEqual(tier(3.0, 4), "B")      # tiny sample can never be S/A
        self.assertEqual(tier(4.5, 500), "B")
        self.assertEqual(tier(5.5, 500), "D")


def synthetic_dataset(seed: int = 7):
    """Three archetypes, 8 boards per match; archetype A places best."""
    rng = random.Random(seed)
    archetypes = {
        "A": (["TFT19_Ahri", "TFT19_Lux", "TFT19_Zed", "TFT19_Garen", "TFT19_Leona", "TFT19_Jinx", "TFT19_Vi", "TFT19_Sona"], "TFT19_Mage", (1, 4)),
        "B": (["TFT19_Darius", "TFT19_Sett", "TFT19_Yasuo", "TFT19_Yone", "TFT19_Nami", "TFT19_Ekko", "TFT19_Poppy", "TFT19_Taric"], "TFT19_Bruiser", (3, 7)),
        "C": (["TFT19_Annie", "TFT19_Teemo", "TFT19_Kayle", "TFT19_Morgana", "TFT19_Kennen", "TFT19_Rumble", "TFT19_Ziggs", "TFT19_Gnar"], "TFT19_Yordle", (4, 8)),
    }
    rows, units_all, traits_all, augs_all = [], [], [], []
    labels = ["A", "B", "C"] * 3
    for m in range(90):
        match_id = f"{'VN2' if m % 2 else 'KR'}_{m}"
        board_labels = rng.sample(labels, 8)
        placements = list(range(1, 9))
        board_labels.sort(key=lambda lab: rng.uniform(*archetypes[lab][2]))
        for placement, lab in zip(placements, board_labels):
            names, trait, _ = archetypes[lab]
            units = [{"cid": cid, "tier": 3 if (lab == "C" and i == 0) else 2, "rarity": 1 + i % 4,
                      "items": ["TFT_Item_InfinityEdge", "TFT_Item_Bloodthirster", "TFT_Item_GuinsoosRageblade"] if i == 0
                      else (["TFT_Item_WarmogsArmor"] if i == 3 else [])} for i, cid in enumerate(names)]
            units_all.append(units)
            traits_all.append([{"name": trait, "num_units": 7, "style": 3, "tier_current": 3},
                               {"name": "TFT19_Solo", "num_units": 1, "style": 3, "tier_current": 1}])
            augs_all.append([f"TFT19_Augment_{lab}", "TFT19_Augment_Common"])
            rows.append({"match_id": match_id, "placement": placement, "level": 8 if lab != "C" else 7,
                         "last_round": 30 - placement, "damage": 100 - placement * 10,
                         "region": "vn2" if m % 2 else "kr"})
    return pd.DataFrame(rows), units_all, traits_all, augs_all


class ClusterEndToEndTests(unittest.TestCase):
    def test_cluster_and_telemetry_outputs(self):
        names = CATALOG_NAMES | {
            "display_trait_count", "round_to_stage", "compute_difficulty", "classify_playstyle",
            "TANK_ITEM_KEYWORDS", "ALL_CLUSTERS", "ALL_CLUSTER_INDICES", "summarize_board_group",
            "assign_comp_tiers", "cluster_meta_comps", "entity_telemetry_tier", "_acc_add", "build_entity_telemetry",
        }
        config = {"KNN_NEIGHBORS": 25, "KNN_SIM_THRESHOLD": 0.52, "LOUVAIN_RESOLUTION": 1.25, "RANDOM_SEED": 42,
                  "BAYESIAN_M_COMP": 30, "BAYESIAN_M_ITEM": 15, "TOP_COMPS_LIMIT": 30, "SPICY_MIN_GAMES": 30,
                  "PLATFORM_REGION": "vn2"}
        s = load(names, CONFIG=config, SCHEMA_DISCOVERY={"augments_available": True})
        catalog = s["StaticEntityCatalog"]([
            {"id": "TFT19_Mage", "entity_type": "trait", "name": "Pháp Sư", "name_en": "Mage", "stats": {"breakpoints": [2, 4, 6]}},
            {"id": "TFT19_Ahri", "entity_type": "champion", "name": "Ahri", "name_en": "Ahri", "cost": 4, "icon_url": "/a.png"},
            {"id": "TFT_Item_InfinityEdge", "entity_type": "item", "name": "Vô Cực Kiếm", "name_en": "Infinity Edge",
             "mechanics": {"category": "completed"}},
        ])
        df, units, traits, augs = synthetic_dataset()
        comps = s["cluster_meta_comps"](df, units, traits, augs, catalog)

        self.assertGreaterEqual(len(comps), 3)
        self.assertEqual(len({c["comp_signature"] for c in comps}), len(comps))
        for c in comps:
            self.assertIn(c["tier"], {"S", "A", "B", "C", "D", "Spicy"})
            self.assertAlmostEqual(sum(c["placement_dist"]), 100.0, delta=0.5)
            self.assertIn(c["difficulty"]["level"], {"easy", "medium", "hard"})
            self.assertIn(c["playstyle"], {"slow_roll_1g", "slow_roll_2g", "slow_roll_3g", "fast_8", "fast_9", "flex"})
            self.assertTrue(0 <= c["contested_rate"] <= 100)
            self.assertTrue(set(c["regions"]) <= {"vn2", "kr"})
            self.assertIsNotNone(c["avg_elimination_stage"])
            self.assertTrue(c["best_augments"])
        mage = next(c for c in comps if any(t["trait_id"] == "TFT19_Mage" for t in c["core_traits"]))
        self.assertEqual(next(t for t in mage["core_traits"] if t["trait_id"] == "TFT19_Mage")["num_units"], 6)
        self.assertLess(mage["avg_placement"], max(c["avg_placement"] for c in comps))
        # Three of every eight boards share an archetype, so most boards are contested
        self.assertGreater(mage["contested_rate"], 50.0)
        build_row = load(SYNC_NAMES)["build_meta_comp_row"]
        rows_out = [json.loads(json.dumps(build_row(c, catalog, "TFT19", "19.1", {}))) for c in comps]
        self.assertTrue(all(r["core_units"] and r["board_positioning"] for r in rows_out))

        rows = s["build_entity_telemetry"](df, units, traits, augs, catalog, "TFT19", "19.1", 15)
        by_id = {r["id"]: r for r in rows}
        self.assertEqual(len(by_id), len(rows))
        self.assertEqual({r["entity_type"] for r in rows}, {"unit", "item", "trait", "augment"})
        ahri = by_id["TFT19_Ahri"]
        self.assertEqual(ahri["games_count"], sum(any(u["cid"] == "TFT19_Ahri" for u in b) for b in units))
        self.assertTrue(0 < ahri["pick_rate"] <= 100)
        self.assertLessEqual(len(ahri["top_relations"]), 3)
        edge = next(r for r in ahri["top_relations"] if r["id"] == "TFT_Item_InfinityEdge")
        self.assertEqual((edge["name"], edge["icon_url"]), ("Vô Cực Kiếm", ""))
        self.assertIn("delta", edge)
        self.assertIn(by_id["TFT19_Augment_Common"]["tier"], {"S", "A", "B", "C", "D"})


SYNC_NAMES = CATALOG_NAMES | {
    "PLAYSTYLE_TAGS", "TRAIT_STYLE_NAMES", "AI_OWNED_COLUMNS", "AI_OWNED_NOTE_KEYS", "ADMIN_ONLY_NOTE_KEYS",
    "LEGACY_TIP_PREFIXES", "fingerprint", "owned_fingerprints", "build_board_positioning", "build_meta_comp_row",
    "merge_with_existing", "has_admin_guide_fields", "select_stale_comp_rows",
}


def sample_comp(**overrides: Any) -> Dict[str, Any]:
    units = [
        {"character_id": f"TFT19_U{i}", "name_vi": f"Tướng {i}", "name_en": f"Unit {i}", "cost": 1 + i % 5,
         "avg_star": 2.2, "role": "carry" if i == 0 else ("tank" if i == 1 else "support"),
         "bis_items": [{"item_id": "TFT_Item_InfinityEdge", "name_vi": "Vô Cực Kiếm", "category": "completed",
                        "delta": -0.31, "avg_placement": 3.9, "games": 40}] if i == 0 else []}
        for i in range(8)
    ]
    comp = {
        "comp_signature": "abc123", "name": "Pháp Sư Tướng 0", "name_en": "Mage Unit 0", "tier": "A",
        "games_count": 120, "play_rate": 4.2, "avg_placement": 4.1, "bayesian_avg_placement": 4.2,
        "top4_rate": 58.0, "win_rate": 14.0, "placement_dist": [14.0, 13, 12, 19, 12, 10, 10, 10],
        "placement_std": 2.1, "avg_level": 8.1, "avg_board_gold": 60.5, "avg_last_round": 31.0,
        "avg_elimination_stage": "5-3", "avg_damage_to_players": 80.0, "three_star_rate": 20.0,
        "emblem_rate": 10.0, "high_cost_share": 25.0, "contested_rate": 30.0, "regions": ["kr", "vn2"],
        "playstyle": "fast_8", "difficulty": {"level": "medium", "score": 52, "reasons": []}, "trend": None,
        "core_traits": [{"trait_id": "TFT19_Mage", "name_vi": "Pháp Sư", "name_en": "Mage", "num_units": 6, "style": 3}],
        "core_units": units, "best_augments": [],
    }
    comp.update(overrides)
    return comp


def roundtrip(row: Dict[str, Any]) -> Dict[str, Any]:
    """Giả lập JSONB của Postgres: thứ tự khóa đổi, giá trị giữ nguyên."""
    return json.loads(json.dumps(row, sort_keys=True))


class AdminProtectionTests(unittest.TestCase):
    def setUp(self):
        self.s = load(SYNC_NAMES)
        self.catalog = self.s["StaticEntityCatalog"]([
            {"id": "TFT19_U0", "entity_type": "champion", "name": "Tướng 0", "cost": 4, "icon_url": "/u0.png",
             "stats": {"range": 4}},
            {"id": "TFT19_U1", "entity_type": "champion", "name": "Tướng 1", "cost": 2, "stats": {"range": 1}},
        ])
        self.build = lambda comp: self.s["build_meta_comp_row"](
            comp, self.catalog, "TFT19", "19.1", {"sample_matches": 900, "window_days": 4})

    def test_row_shape(self):
        row = self.build(sample_comp(tier="Spicy"))
        self.assertEqual(len(row["core_units"]), 8)
        self.assertTrue(row["core_units"][0]["is_carry"])
        self.assertEqual(row["core_units"][0]["bis_items"], ["TFT_Item_InfinityEdge"])
        self.assertEqual(row["core_traits"][0]["style"], "gold")
        self.assertEqual(row["guide_notes"]["playstyle"], "Fast 8")
        self.assertTrue(row["guide_notes"]["is_spicy"])
        live = row["guide_notes"]["live"]
        self.assertEqual((live["source"], live["sample_matches"], live["tier"]), ("ai_live", 900, "Spicy"))
        self.assertEqual(live["unit_bis"]["TFT19_U0"][0]["delta"], -0.31)
        board = {p["champion_id"]: p for p in row["board_positioning"]}
        self.assertEqual(board["TFT19_U0"]["row"], 3)   # carry tầm 4 -> hàng sau
        self.assertEqual(board["TFT19_U1"]["row"], 0)   # tank tầm 1 -> tuyến đầu
        self.assertEqual(len({(p["row"], p["col"]) for p in row["board_positioning"]}), 8)

    def test_untouched_ai_row_is_overwritten(self):
        old = roundtrip(self.build(sample_comp()))
        new = self.build(sample_comp(name="Tên Mới", tier="S", games_count=300))
        merged, kept = self.s["merge_with_existing"](new, old)
        self.assertEqual(kept, [])
        self.assertEqual((merged["custom_name"], merged["tier_override"], merged["games_count"]), ("Tên Mới", "S", 300))

    def test_admin_edits_survive_and_stay_admin_owned(self):
        old = roundtrip(self.build(sample_comp()))
        old.update(custom_name="Tên Admin", tier_override="S", is_pinned=True,
                   board_positioning=[{"champion_id": "TFT19_U0", "row": 0, "col": 3}])
        old["guide_notes"].update(early_game="Giữ chuỗi thua", vietnamese_tips=["Mẹo của admin"])
        merged, kept = self.s["merge_with_existing"](self.build(sample_comp(name="Tên AI", tier="Spicy", games_count=300)), old)
        self.assertEqual(merged["custom_name"], "Tên Admin")
        self.assertEqual(merged["tier_override"], "S")
        self.assertFalse(merged["guide_notes"]["is_spicy"])  # Theo hạng admin chọn
        self.assertTrue(merged["is_pinned"])
        self.assertEqual(merged["board_positioning"], old["board_positioning"])
        self.assertEqual(merged["guide_notes"]["early_game"], "Giữ chuỗi thua")
        self.assertEqual(merged["guide_notes"]["vietnamese_tips"], ["Mẹo của admin"])
        self.assertEqual(merged["games_count"], 300)  # Chỉ số live vẫn cập nhật
        self.assertEqual(merged["guide_notes"]["playstyle"], "Fast 8")
        # Lần chạy sau: trường admin vẫn là của admin dù AI đổi giá trị
        again, _ = self.s["merge_with_existing"](self.build(sample_comp(name="Tên AI 2")), roundtrip(merged))
        self.assertEqual((again["custom_name"], again["guide_notes"]["vietnamese_tips"]), ("Tên Admin", ["Mẹo của admin"]))

    def test_curated_row_only_receives_live_stats(self):
        curated = {"comp_signature": "abc123", "set_id": "TFT19", "patch": "19.1", "custom_name": "Curated",
                   "tier_override": None, "is_pinned": False, "board_positioning": [{"champion_id": "X", "row": 0, "col": 0}],
                   "core_units": [{"champion_id": "X"}], "core_traits": [], "guide_notes": {"playstyle": "Fast 8", "vietnamese_tips": ["a"]}}
        merged, kept = self.s["merge_with_existing"](self.build(sample_comp(games_count=77)), curated)
        self.assertIsNone(merged["tier_override"])
        self.assertEqual((merged["custom_name"], merged["core_units"], merged["games_count"]), ("Curated", [{"champion_id": "X"}], 77))
        self.assertEqual(merged["guide_notes"]["live"]["source"], "curated_with_ai_stats")
        self.assertEqual(merged["guide_notes"]["live"]["owned"], {})

    def test_stale_rows(self):
        select = self.s["select_stale_comp_rows"]
        ai = roundtrip(self.build(sample_comp(comp_signature="old")))
        ai["comp_signature"] = "old"
        edited = roundtrip(ai)
        edited["custom_name"] = "Admin"
        pinned = dict(ai, is_pinned=True)
        pbe = dict(ai, patch="19.1 PBE")
        legacy = {"comp_signature": "ahri-galio", "set_id": "TFT19", "patch": "19.1", "is_pinned": False,
                  "guide_notes": {"vietnamese_tips": ["Khung đội hình xoay quanh chủ lực Ahri."]}}
        legacy_admin = {**legacy, "comp_signature": "x", "guide_notes": {**legacy["guide_notes"], "early_game": "a"}}
        curated = {"comp_signature": "y", "set_id": "TFT19", "patch": "19.1", "guide_notes": {"vietnamese_tips": ["Mẹo"]}}
        watched = dict(ai, comp_signature="watch_row", guide_notes={**ai["guide_notes"], "peak_watch": True})
        current = dict(ai, comp_signature="abc123")
        stale = select([ai, edited, pinned, pbe, legacy, legacy_admin, curated, watched, current], {("abc123", "TFT19", "19.1")})
        self.assertEqual([r["comp_signature"] for r in stale], ["old", "ahri-galio"])
        self.assertIs(stale[0], ai)
        self.assertIn("peak_watch", self.s["ADMIN_ONLY_NOTE_KEYS"])
        self.assertTrue(self.s["has_admin_guide_fields"]({"peak_watch": True}))


TIER_LIST_NAMES = SYNC_NAMES | {
    "TANK_ITEM_KEYWORDS", "DAMAGE_ITEM_KEYWORDS", "ALL_CLUSTERS", "ALL_CLUSTER_INDICES",
    "classify_item", "is_artifact_item", "is_hero_augment", "comps_overlap",
    "display_trait_count", "round_to_stage", "compute_difficulty", "classify_playstyle",
    "summarize_board_group", "_tier_cfg", "score_peak_candidate", "_match_prev_peak_days",
    "rank_sa_candidates", "_passes_peak_thresholds", "detect_hidden_gems",
    "detect_off_role_builds", "detect_hero_augments", "detect_artifact_spikes",
    "detect_emerging_comps", "evaluate_admin_watch", "_match_prev_entry", "_match_prev_peak_days",
    "build_daily_tier_list",
}


class DailyTierListTests(unittest.TestCase):
    def setUp(self):
        cfg = {
            "BAYESIAN_M_COMP": 30, "BAYESIAN_M_ITEM": 15, "PLATFORM_REGION": "vn2",
            "TIER_LIST_MAX": 25, "TIER_S_MAX": 8, "TIER_PEAK_MAX": 5, "TIER_WATCH_MAX": 2,
            "TIER_MIN_GAMES": 30, "TIER_S_MAX_SCORE": 4.20, "TIER_A_MAX_SCORE": 4.50,
            "TIER_S_MIN_TOP4": 52.0, "TIER_A_MIN_TOP4": 48.0, "TIER_HYSTERESIS": 0.08,
            "TIER_SMOOTH_TODAY": 0.6, "TIER_CI_Z": 1.0, "PEAK_MIN_BOARDS": 12,
            "PEAK_CONFIRM_BOARDS": 25, "PEAK_MAX_PLAY_RATE": 1.5, "PEAK_MAX_BAYES": 4.30,
            "PEAK_BAYES_M": 15, "PEAK_EMERGING_GROWTH": 2.0,
        }
        self.s = load(TIER_LIST_NAMES, CONFIG=cfg, SCHEMA_DISCOVERY={"augments_available": True})
        self.cfg = cfg
        self.catalog = self.s["StaticEntityCatalog"]([
            {"id": "TFT19_Garen", "entity_type": "champion", "name": "Garen", "name_en": "Garen", "cost": 3, "stats": {"range": 1}},
            {"id": "TFT19_Ahri", "entity_type": "champion", "name": "Ahri", "name_en": "Ahri", "cost": 4, "stats": {"range": 4}},
            {"id": "TFT19_Sett", "entity_type": "champion", "name": "Sett", "name_en": "Sett", "cost": 2, "stats": {"range": 1}},
            {"id": "TFT_Item_WarmogsArmor", "entity_type": "item", "name": "Giáp Máu Warmog", "name_en": "Warmog's Armor",
             "stats": {"statBonuses": ["+600 Máu"]}, "mechanics": {"category": "completed", "stat_bonuses_en": ["+600 Health"]}},
            {"id": "TFT_Item_InfinityEdge", "entity_type": "item", "name": "Vô Cực Kiếm", "name_en": "Infinity Edge",
             "stats": {"statBonuses": ["+35% SMCK"]}, "mechanics": {"category": "completed", "stat_bonuses_en": ["+35% Attack Damage"]}},
            {"id": "TFT_Item_JeweledGauntlet", "entity_type": "item", "name": "Găng Bảo Thạch", "name_en": "Jeweled Gauntlet",
             "mechanics": {"category": "completed"}},
            {"id": "TFT_Item_Artifact_BlightingJewel", "entity_type": "item", "name": "Ngọc Héo Úa", "name_en": "Blighting Jewel",
             "mechanics": {"category": "artifact"}},
            {"id": "TFT19_Augment_SettHero", "entity_type": "augment", "name": "Cú Đấm Siêu Hạng (Sett)", "name_en": "Showstopper (Sett)",
             "mechanics": {"isHeroAugment": True, "is_hero_augment": True}},
            {"id": "TFT10_Augment_HeroicGrabBag", "entity_type": "augment", "name": "Túi Đồ Siêu Hùng", "name_en": "Heroic Grab Bag",
             "mechanics": {"category": "gold"}},
        ])

    def test_caps_unique_signatures_and_rank_restart(self):
        # 40 eligible comps + 6 hidden gems (with small boards so hidden_gem detects them)
        clusters = []
        cluster_idx = {}
        rows, units_all, traits_all, augs_all = [], [], [], []
        idx = 0
        for ci in range(40):
            sig = f"sig_{ci}"
            core = [{"character_id": f"TFT19_C{ci}_{u}", "name_vi": f"C{ci}_{u}", "name_en": f"C{ci}_{u}",
                     "cost": 4 if u == 0 else 2, "avg_star": 2.0, "role": "carry" if u == 0 else "support", "bis_items": []}
                    for u in range(8)]
            clusters.append(sample_comp(
                comp_signature=sig,
                games_count=100,
                play_rate=2.0,
                bayesian_avg_placement=3.40 + ci * 0.03,
                placement_std=1.5,
                top4_rate=65.0 - ci * 0.2,
                core_units=core,
            ))
            cluster_idx[sig] = []
        # Build 2000 synthetic boards for total_boards context + 6 small hidden-gem clusters (15 boards each = 0.75% play rate)
        for gi in range(6):
            sig = f"gem_{gi}"
            gem_units = [{"character_id": f"TFT19_Gem{gi}_{u}", "name_vi": f"Gem{gi}_{u}", "name_en": f"Gem{gi}_{u}",
                          "cost": 3, "avg_star": 2.0, "role": "carry" if u == 0 else "support", "bis_items": []}
                         for u in range(7)]
            b_indices = []
            for b in range(15):
                b_indices.append(idx)
                rows.append({"match_id": f"VN2_{idx // 8}", "placement": 2 if b % 2 == 0 else 3, "level": 8, "last_round": 32, "damage": 80, "region": "vn2"})
                units_all.append([{"cid": u["character_id"], "tier": 2, "rarity": 2, "items": []} for u in gem_units])
                traits_all.append([{"name": "TFT19_Mage", "num_units": 4, "style": 2, "tier_current": 2}])
                augs_all.append([])
                idx += 1
            clusters.append(sample_comp(
                comp_signature=sig, games_count=15, play_rate=0.75, avg_placement=2.47,
                bayesian_avg_placement=3.8, placement_std=0.5, top4_rate=90.0, core_units=gem_units,
            ))
            cluster_idx[sig] = b_indices
        while idx < 2000:
            rows.append({"match_id": f"VN2_{idx // 8}", "placement": 5, "level": 8, "last_round": 28, "damage": 50, "region": "vn2"})
            units_all.append([{"cid": f"TFT19_Filler{k}", "tier": 2, "rarity": 1, "items": []} for k in range(7)])
            traits_all.append([])
            augs_all.append([])
            idx += 1

        df = pd.DataFrame(rows)
        out = self.s["build_daily_tier_list"](
            clusters, cluster_idx, df, units_all, traits_all, augs_all, self.catalog,
            "TFT19", "19.1", {"generated_at": "2026-12-04T03:00:00Z", "sample_matches": 250, "window_days": 4},
            augments_available=False, config=self.cfg,
        )
        entries = out["entries"]
        self.assertLessEqual(len(entries), 25)
        s_entries = [e for e in entries if e["tier"] == "S"]
        a_entries = [e for e in entries if e["tier"] == "A"]
        p_entries = [e for e in entries if e["tier"] == "Peak"]
        self.assertLessEqual(len(s_entries), 8)
        self.assertLessEqual(len(p_entries), 5)
        self.assertEqual(len({e["comp_signature"] for e in entries}), len(entries))
        self.assertEqual([e["rank"] for e in s_entries], list(range(1, len(s_entries) + 1)))
        self.assertEqual([e["rank"] for e in a_entries], list(range(1, len(a_entries) + 1)))
        self.assertEqual([e["rank"] for e in p_entries], list(range(1, len(p_entries) + 1)))
        for e in p_entries:
            self.assertIn("peak", e)
            self.assertIn("comp", e)
            self.assertIsNone(e["comp"]["tier_override"])

    def test_smoothing_hysteresis_and_first_day(self):
        # 1) First day: no history -> prev_tier is None, emerging skipped
        c_keep_s = sample_comp(comp_signature="keep_s", games_count=100, bayesian_avg_placement=4.10, placement_std=1.5, top4_rate=55.0)
        c_keep_s["core_units"] = [{"character_id": f"TFT19_S{i}", "name_vi": f"S{i}", "name_en": f"S{i}", "cost": 3, "avg_star": 2.0, "role": "carry" if i == 0 else "support", "bis_items": []} for i in range(8)]
        c_new = sample_comp(comp_signature="brand_new", games_count=100, bayesian_avg_placement=4.10, placement_std=1.5, top4_rate=55.0)
        c_new["core_units"] = [{"character_id": f"TFT19_N{i}", "name_vi": f"N{i}", "name_en": f"N{i}", "cost": 3, "avg_star": 2.0, "role": "carry" if i == 0 else "support", "bis_items": []} for i in range(8)]
        c_prev_a = sample_comp(comp_signature="prev_a", games_count=100, bayesian_avg_placement=4.01, placement_std=1.5, top4_rate=55.0)
        c_prev_a["core_units"] = [{"character_id": f"TFT19_A{i}", "name_vi": f"A{i}", "name_en": f"A{i}", "cost": 3, "avg_star": 2.0, "role": "carry" if i == 0 else "support", "bis_items": []} for i in range(8)]

        df = pd.DataFrame([{"match_id": "VN2_1", "placement": 4, "level": 8, "last_round": 30, "damage": 60, "region": "vn2"}])
        first_day = self.s["build_daily_tier_list"](
            [c_keep_s], {"keep_s": [0]}, df, [[]], [[]], [[]], self.catalog,
            "TFT19", "19.1", {"generated_at": "2026-12-04T03:00:00Z"},
            prev_list=None, augments_available=False, config=self.cfg,
        )
        self.assertIn("emerging", first_day["context"]["detectors_skipped"])
        self.assertIn("hero_augment", first_day["context"]["detectors_skipped"])
        self.assertIsNone(first_day["entries"][0]["prev_tier"])

        # score = 4.10 + 1.5/10 = 4.25 -> brand_new at 4.25 is A (> 4.20),
        # keep_s with prev S at 4.25 (smoothed = 0.6*4.25 + 0.4*4.25 = 4.25 <= 4.20 + 0.08) stays S,
        # prev_a with score = 4.01 + 0.15 = 4.16 (smoothed = 0.6*4.16 + 0.4*4.16 = 4.16 > 4.20 - 0.08 = 4.12) stays A!
        prev_entries = [
            {"tier": "S", "comp_signature": "keep_s", "smoothed_score": 4.25, "days_in_list": 2},
            {"tier": "A", "comp_signature": "prev_a", "smoothed_score": 4.16, "days_in_list": 1},
        ]
        s_items, a_items = self.s["rank_sa_candidates"]([c_keep_s, c_new, c_prev_a], prev_entries, self.cfg)
        self.assertEqual([x["comp_signature"] for x in s_items], ["keep_s"])
        self.assertEqual({x["comp_signature"] for x in a_items}, {"brand_new", "prev_a"})

    def test_off_role_build_detector(self):
        # 2000 boards total; Garen has 100 tank boards (avg ~5.0) + 16 damage boards (avg ~2.2 -> < 0.8% play rate)
        rows, units_all, traits_all, augs_all = [], [], [], []
        for i in range(100):
            rows.append({"match_id": f"VN2_{i // 8}", "placement": 5, "level": 8, "last_round": 28, "damage": 50, "region": "vn2"})
            units_all.append([
                {"cid": "TFT19_Garen", "tier": 2, "rarity": 2, "items": ["TFT_Item_WarmogsArmor", "TFT_Item_WarmogsArmor"]},
                {"cid": "TFT19_Ahri", "tier": 2, "rarity": 3, "items": []},
            ])
            traits_all.append([])
            augs_all.append([])
        for i in range(16):
            rows.append({"match_id": f"VN2_{(100 + i) // 8}", "placement": 2, "level": 8, "last_round": 32, "damage": 85, "region": "vn2"})
            units_all.append([
                {"cid": "TFT19_Garen", "tier": 3, "rarity": 2, "items": ["TFT_Item_InfinityEdge", "TFT_Item_JeweledGauntlet"]},
                {"cid": "TFT19_Ahri", "tier": 2, "rarity": 3, "items": []},
            ])
            traits_all.append([])
            augs_all.append([])
        # Sett has 100 tank boards (avg ~3.0) + 16 damage boards (avg ~6.0 -> worse, should NOT trigger)
        for i in range(100):
            rows.append({"match_id": f"VN2_{(200 + i) // 8}", "placement": 3, "level": 8, "last_round": 30, "damage": 70, "region": "vn2"})
            units_all.append([{"cid": "TFT19_Sett", "tier": 2, "rarity": 1, "items": ["TFT_Item_WarmogsArmor", "TFT_Item_WarmogsArmor"]}])
            traits_all.append([])
            augs_all.append([])
        for i in range(16):
            rows.append({"match_id": f"VN2_{(300 + i) // 8}", "placement": 6, "level": 7, "last_round": 25, "damage": 40, "region": "vn2"})
            units_all.append([{"cid": "TFT19_Sett", "tier": 2, "rarity": 1, "items": ["TFT_Item_InfinityEdge", "TFT_Item_JeweledGauntlet"]}])
            traits_all.append([])
            augs_all.append([])
        while len(rows) < 2000:
            rows.append({"match_id": f"VN2_{len(rows) // 8}", "placement": 5, "level": 8, "last_round": 28, "damage": 50, "region": "vn2"})
            units_all.append([{"cid": "TFT19_Ahri", "tier": 2, "rarity": 3, "items": []}])
            traits_all.append([])
            augs_all.append([])
        df = pd.DataFrame(rows)
        cands = self.s["detect_off_role_builds"](units_all, self.catalog, df["placement"].to_numpy(dtype=np.float32), len(df), self.cfg)
        focus_champs = [c["focus_champion_id"] for c in cands]
        self.assertEqual(focus_champs, ["TFT19_Garen"])

    def test_hero_augment_and_artifact_detectors(self):
        rows, units_all, augs_all = [], [], []
        for i in range(15):
            rows.append({"placement": 2})
            units_all.append([{"cid": "TFT19_Sett", "tier": 3, "rarity": 1, "items": ["TFT_Item_Artifact_BlightingJewel"]}])
            augs_all.append(["TFT19_Augment_SettHero"])
        for i in range(60):
            rows.append({"placement": 6})
            units_all.append([{"cid": "TFT19_Sett", "tier": 2, "rarity": 1, "items": []}])
            # Non-hero augment with "Hero" in ID must NOT trigger hero_augment when catalog has hero flags
            augs_all.append(["TFT10_Augment_HeroicGrabBag"])
        while len(rows) < 1500:
            rows.append({"placement": 5})
            units_all.append([{"cid": "TFT19_Ahri", "tier": 2, "rarity": 3, "items": []}])
            augs_all.append([])
        placements = np.array([r["placement"] for r in rows], dtype=np.float32)

        skipped_cands, was_skipped = self.s["detect_hero_augments"](units_all, augs_all, self.catalog, placements, len(rows), False, self.cfg)
        self.assertEqual(skipped_cands, [])
        self.assertTrue(was_skipped)

        hero_cands, was_skipped = self.s["detect_hero_augments"](units_all, augs_all, self.catalog, placements, len(rows), True, self.cfg)
        self.assertFalse(was_skipped)
        self.assertEqual([c["focus_augment_id"] for c in hero_cands], ["TFT19_Augment_SettHero"])

        art_cands = self.s["detect_artifact_spikes"](units_all, self.catalog, placements, len(rows), self.cfg)
        self.assertEqual([c["focus_item_ids"] for c in art_cands], [["TFT_Item_Artifact_BlightingJewel"]])

    def test_admin_watch_boundaries(self):
        make_row = lambda sig: {
            "comp_signature": sig, "custom_name": sig,
            "core_units": [{"champion_id": f"TFT19_W{i}", "is_carry": i == 0} for i in range(6)],
            "guide_notes": {"peak_watch": True},
        }
        # small_watch: 10 boards (< 25) -> needs_data
        # good_watch: 30 boards avg 2.0 (ci_upper < 4.5) -> confirmed
        # bad_watch: 30 boards avg 6.0 (avg > 4.5) -> not_working (excluded from candidates)
        units_all, placements = [], []
        for sig_idx, (count, place) in enumerate([(10, 2.0), (30, 2.0), (30, 6.0)]):
            for _ in range(count):
                units_all.append([{"cid": f"TFT19_W{i}", "tier": 2, "rarity": 2, "items": []} for i in range(6)])
                placements.append(place)
        # Disambiguate each watch row by distinct carry ID
        watch_rows = []
        units_all, placements = [], []
        for label, count, place in [("small", 10, 2.0), ("good", 30, 2.0), ("bad", 30, 6.0)]:
            row = {
                "comp_signature": f"watch_{label}", "custom_name": label,
                "core_units": [{"champion_id": f"TFT19_{label}_0", "is_carry": True}] + [{"champion_id": f"TFT19_Shared_{i}"} for i in range(1, 6)],
                "guide_notes": {"peak_watch": True},
            }
            watch_rows.append(row)
            for _ in range(count):
                units_all.append([{"cid": f"TFT19_{label}_0", "tier": 2, "rarity": 2, "items": []}] + [{"cid": f"TFT19_Shared_{i}", "tier": 2, "rarity": 1, "items": []} for i in range(1, 6)])
                placements.append(place)
        cands, results = self.s["evaluate_admin_watch"](watch_rows, units_all, self.catalog, np.array(placements, dtype=np.float32), len(units_all), self.cfg)
        by_sig = {r["comp_signature"]: r["status"] for r in results}
        self.assertEqual(by_sig, {"watch_small": "needs_data", "watch_good": "confirmed", "watch_bad": "not_working"})
        self.assertEqual([c["comp_signature"] for c in cands], ["watch_small", "watch_good"])

    def test_peak_overlapping_s_is_dropped(self):
        s_units = [{"character_id": f"TFT19_O{i}", "name_vi": f"O{i}", "name_en": f"O{i}", "cost": 3, "avg_star": 2.0,
                    "role": "carry" if i == 0 else "support", "bis_items": []} for i in range(8)]
        s_comp = sample_comp(comp_signature="s_main", games_count=100, bayesian_avg_placement=3.6, placement_std=1.0, top4_rate=65.0, core_units=s_units)
        # Gem shares carry + 6 units with S -> must be dropped from Peak
        gem_overlap = sample_comp(comp_signature="gem_overlap", games_count=15, play_rate=0.75, bayesian_avg_placement=3.7, placement_std=0.5, top4_rate=80.0, core_units=s_units[:7])
        rows = [{"match_id": f"VN2_{i // 8}", "placement": 2, "level": 8, "last_round": 32, "damage": 80, "region": "vn2"} for i in range(15)]
        units_all = [[{"cid": u["character_id"], "tier": 2, "rarity": 2, "items": []} for u in s_units[:7]] for _ in range(15)]
        while len(rows) < 2000:
            rows.append({"match_id": f"VN2_{len(rows) // 8}", "placement": 5, "level": 8, "last_round": 28, "damage": 50, "region": "vn2"})
            units_all.append([])
        df = pd.DataFrame(rows)
        out = self.s["build_daily_tier_list"](
            [s_comp, gem_overlap], {"s_main": [], "gem_overlap": list(range(15))},
            df, units_all, [[] for _ in rows], [[] for _ in rows], self.catalog,
            "TFT19", "19.1", {"generated_at": "2026-12-04T03:00:00Z"},
            augments_available=False, config=self.cfg,
        )
        peak_sigs = [e["comp_signature"] for e in out["entries"] if e["tier"] == "Peak"]
        self.assertNotIn("gem_overlap", peak_sigs)

    def test_classify_item_and_summarize_board_group(self):
        empty_cat = self.s["StaticEntityCatalog"]([])
        self.assertEqual(self.s["classify_item"]("TFT_Item_WarmogsArmor", empty_cat), "tank")
        self.assertEqual(self.s["classify_item"]("TFT_Item_InfinityEdge", empty_cat), "damage")
        self.assertEqual(self.s["classify_item"]("TFT_Item_Quicksilver", empty_cat), "other")
        self.assertEqual(self.s["classify_item"]("TFT_Item_WarmogsArmor", self.catalog), "tank")
        self.assertEqual(self.s["classify_item"]("TFT_Item_InfinityEdge", self.catalog), "damage")

        df, units, traits, augs = synthetic_dataset()
        group = self.s["summarize_board_group"](list(range(20)), df, units, traits, augs, self.catalog, len(df))
        self.assertIsNotNone(group)
        self.assertEqual(group["games_count"], 20)
        self.assertTrue(len(group["core_units"]) >= 5)

    def test_sa_outside_top30_keeps_comp_snapshot(self):
        # 35 clusters: first 32 have borderline A scores, cluster #34 (index 34, outside top-30) has S-tier score
        clusters = []
        cluster_idx = {}
        for ci in range(35):
            sig = f"c35_{ci}"
            core = [{"character_id": f"TFT19_T{ci}_{u}", "name_vi": f"T{ci}_{u}", "name_en": f"T{ci}_{u}",
                     "cost": 4 if u == 0 else 2, "avg_star": 2.0, "role": "carry" if u == 0 else "support", "bis_items": []}
                    for u in range(8)]
            is_outside_top30_star = (ci == 34)
            clusters.append(sample_comp(
                comp_signature=sig,
                games_count=120,
                play_rate=3.0,
                bayesian_avg_placement=3.45 if is_outside_top30_star else 4.25 + ci * 0.005,
                placement_std=1.2,
                top4_rate=66.0 if is_outside_top30_star else 50.0,
                core_units=core,
            ))
            cluster_idx[sig] = []

        df = pd.DataFrame([{"match_id": "VN2_0", "placement": 4, "level": 8, "last_round": 30, "damage": 60, "region": "vn2"}])
        out = self.s["build_daily_tier_list"](
            clusters, cluster_idx, df, [[]], [[]], [[]], self.catalog,
            "TFT19", "19.1", {"generated_at": "2026-12-04T03:00:00Z", "sample_matches": 300, "window_days": 4},
            augments_available=False, config=self.cfg,
        )
        entries = out["entries"]
        by_sig = {e["comp_signature"]: e for e in entries}
        self.assertIn("c35_34", by_sig)
        self.assertEqual(by_sig["c35_34"]["tier"], "S")
        self.assertIsInstance(by_sig["c35_34"].get("comp"), dict)
        self.assertTrue(len(by_sig["c35_34"]["comp"]["core_units"]) == 8)
        for e in entries:
            self.assertIn("comp", e)
            self.assertIsInstance(e["comp"], dict)
            self.assertIsNone(e["comp"]["tier_override"])

    def test_yesterday_unit_overlap_matches_across_signature_drift(self):
        # Catalog maps raw/alias champion ID ("DA_19_Sett") -> canonical ("TFT19_Sett")
        cat = self.s["StaticEntityCatalog"]([
            {"id": "TFT19_Sett", "entity_type": "champion", "name": "Sett", "name_en": "Sett", "cost": 4},
        ])
        today_units = [
            {"character_id": "TFT19_Sett", "name_vi": "Sett", "name_en": "Sett", "cost": 4, "avg_star": 2.0, "role": "carry", "bis_items": []},
            *[{"character_id": f"TFT19_Mate_{i}", "name_vi": f"M{i}", "name_en": f"M{i}", "cost": 2, "avg_star": 2.0, "role": "support", "bis_items": []}
              for i in range(1, 8)],
        ]
        today_comp = sample_comp(
            comp_signature="today_sig_new",
            games_count=100,
            bayesian_avg_placement=3.90,
            placement_std=1.5,
            top4_rate=60.0,
            core_units=today_units,
        )
        # Yesterday's entry uses DB snapshot format (champion_id / is_carry), different signature, and raw alias DA_19_Sett
        prev_snapshot_units = [
            {"champion_id": "DA_19_Sett", "name": "Sett", "cost": 4, "is_carry": True},
            *[{"champion_id": f"TFT19_Mate_{i}", "name": f"M{i}", "cost": 2, "is_carry": False} for i in range(1, 6)],
            {"champion_id": "TFT19_OldFlex_6", "name": "Old6", "cost": 3, "is_carry": False},
            {"champion_id": "TFT19_OldFlex_7", "name": "Old7", "cost": 3, "is_carry": False},
        ]
        prev_entries = [{
            "tier": "S",
            "comp_signature": "yesterday_sig_old",
            "smoothed_score": 4.10,
            "days_in_list": 1,
            "comp": {"comp_signature": "yesterday_sig_old", "core_units": prev_snapshot_units},
        }]

        s_items, a_items = self.s["rank_sa_candidates"]([today_comp], prev_entries, self.cfg, catalog=cat)
        self.assertEqual(len(s_items), 1)
        self.assertEqual(a_items, [])
        entry = s_items[0]
        today_score = 3.90 + 1.0 * 1.5 / math.sqrt(100)  # 4.05
        expected_smoothed = round(0.6 * today_score + 0.4 * 4.10, 4)
        self.assertEqual(entry["prev_tier"], "S")
        self.assertEqual(entry["smoothed_score"], expected_smoothed)
        self.assertEqual(entry["days_in_list"], 2)


if __name__ == "__main__":
    unittest.main()
