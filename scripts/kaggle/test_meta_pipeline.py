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


CATALOG_NAMES = {"normalize_entity_slug", "StaticEntityCatalog"}


class PureHelperTests(unittest.TestCase):
    def test_regions(self):
        s = load({"REGION_ROUTES", "parse_regions", "match_region"})
        self.assertEqual(s["parse_regions"]("VN2, kr,vn2"), ["vn2", "kr"])
        self.assertEqual(s["parse_regions"](""), ["vn2"])
        with self.assertRaises(ValueError):
            s["parse_regions"]("vn2,br1")
        self.assertEqual(s["match_region"]("EUW1_7001"), "euw1")
        self.assertEqual(s["match_region"]("weird"), "")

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
        current = dict(ai, comp_signature="abc123")
        stale = select([ai, edited, pinned, pbe, legacy, legacy_admin, curated, current], {("abc123", "TFT19", "19.1")})
        self.assertEqual([r["comp_signature"] for r in stale], ["old", "ahri-galio"])
        self.assertIs(stale[0], ai)


if __name__ == "__main__":
    unittest.main()
