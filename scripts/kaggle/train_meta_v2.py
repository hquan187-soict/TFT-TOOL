# %% [markdown]
# # TFT-Meta-AI-v1 (Part 3: Fine-Grained Set-Agnostic Pipeline)
# - **Checkpoint 3.1**: Crawl tối đa 10.000 trận xếp hạng có Dual-Window Rate Limiter, Retry 429, Checkpoint/Resume & lọc cứng Set/Patch mới nhất.
# - **Checkpoint 3.2**: Fine-Grained Set-Agnostic Feature Engineering (Tướng+Sao+Giá vàng, Cặp Tướng-Đồ, Phân loại Đồ, Mốc Tộc/Hệ, Lõi nâng cấp động, Dynamic Schema Inspector cho cơ chế Mùa 19) + LightGBM 2 mục tiêu (StratifiedGroupKFold theo match_id + SHAP/pred_contrib).
# - **Checkpoint 3.3**: Gom cụm đội hình bằng Đồ thị k-NN Cosine + Louvain, trích xuất khung 8–9 tướng, Carry/Tank, Top 3 BiS theo Bayesian Delta, và xếp hạng S/A/B-tier.
# - **Checkpoint 3.4**: Đẩy JSON tương thích ngược lên bảng `public.tft_meta` (`id = 1`) trên Supabase.

# %%
# ==============================================================================
# CELL 1: CẤU HÌNH HỆ THỐNG, SECRETS & NẠP METADATA `static_entities` TỪ SUPABASE
# ==============================================================================
import os
import re
import gc
import json
import time
import math
import random
import hashlib
import warnings
from collections import Counter, defaultdict, deque
from concurrent.futures import ThreadPoolExecutor
from queue import Empty, Full, Queue
from threading import Event, Lock
from urllib.parse import urlsplit
from statistics import median
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional, Set, Tuple

import joblib
import lightgbm as lgb
import networkx as nx
import numpy as np
import pandas as pd
import requests
from scipy import sparse
from sklearn.metrics import log_loss, mean_absolute_error, mean_squared_error, roc_auc_score
from sklearn.model_selection import StratifiedGroupKFold
from sklearn.neighbors import NearestNeighbors
from sklearn.preprocessing import normalize

warnings.filterwarnings("ignore")

# ── 1.1 Đọc Secrets (Hỗ trợ cả Kaggle Notebook lẫn GitHub Actions / Local) ──
def get_secret(key: str, default: str = "") -> str:
    try:
        from kaggle_secrets import UserSecretsClient  # type: ignore
        val = UserSecretsClient().get_secret(key)
        if val:
            return val.strip()
    except Exception:
        pass
    return os.environ.get(key, default).strip()

SUPABASE_URL = get_secret("SUPABASE_URL").rstrip("/")
SUPABASE_KEY = get_secret("SUPABASE_KEY") or get_secret("SUPABASE_SERVICE_ROLE_KEY")

assert SUPABASE_URL and SUPABASE_KEY, "Thiếu SUPABASE_URL hoặc SUPABASE_KEY / SUPABASE_SERVICE_ROLE_KEY!"


def build_supabase_headers(extra: Optional[Dict[str, str]] = None) -> Dict[str, str]:
    headers = {"apikey": SUPABASE_KEY}
    # Khóa JWT cũ (eyJ...) cần thêm Authorization để qua RLS; khóa mới sb_secret_... chỉ dùng apikey
    if SUPABASE_KEY.startswith("eyJ"):
        headers["Authorization"] = f"Bearer {SUPABASE_KEY}"
    if extra:
        headers.update(extra)
    return headers


def sanitize_riot_key(raw: Optional[str]) -> str:
    cleaned = (raw or "").strip().strip("\"'").strip()
    if not cleaned or "xxxx" in cleaned.lower() or len(cleaned) < 20:
        return ""
    return cleaned


def resolve_riot_api_key() -> str:
    """Ưu tiên đọc khóa Riot xoay vòng từ bảng public.admin_secrets (đồng bộ với /admin), fallback sang Secrets."""
    if os.environ.get("GITHUB_ACTIONS") == "true":
        return sanitize_riot_key(os.environ.get("RIOT_API_KEY"))
    try:
        resp = requests.get(
            f"{SUPABASE_URL}/rest/v1/admin_secrets?select=value&key=eq.riot_api_key",
            headers=build_supabase_headers({"Accept": "application/json"}),
            timeout=10,
        )
        if resp.status_code == 200:
            rows = resp.json()
            if isinstance(rows, list) and rows:
                db_key = sanitize_riot_key(rows[0].get("value"))
                if db_key:
                    print("[Auth] Đã nạp RIOT_API_KEY mới nhất từ Supabase public.admin_secrets.")
                    return db_key
    except Exception as exc:
        print(f"[Auth] Không đọc được admin_secrets ({exc}), chuyển sang biến môi trường / Kaggle Secrets.")

    env_key = sanitize_riot_key(get_secret("RIOT_API_KEY"))
    if env_key:
        print("[Auth] Dùng RIOT_API_KEY từ Kaggle Secrets / biến môi trường.")
    return env_key


# Dấu vết bản đã xuất bản: web (getPublishedAiMatchCount) dựa vào đây để biết dữ liệu live nào đang hiển thị
PUBLISHED_SUMMARY_KEYS = ("matches_processed", "published_set_id", "published_patch", "published_at")


def report_sync_status(status: str, active_set: Optional[int], patch: Optional[str], summary: Dict[str, Any]) -> None:
    """Ghi nhận trạng thái chạy lên bảng public.system_sync_status (best-effort)."""
    if not CONFIG["PUSH_TO_SUPABASE"]:
        return
    if status != "ok":
        # Lần chạy lỗi không được xóa dấu vết bản đang xuất bản, nếu không web sẽ bỏ dữ liệu live còn hợp lệ
        try:
            rows = requests.get(
                f"{SUPABASE_URL}/rest/v1/system_sync_status?job_name=eq.tft_meta_ai&select=summary",
                headers=build_supabase_headers({"Accept": "application/json"}),
                timeout=10,
            ).json()
            previous = rows[0].get("summary") if isinstance(rows, list) and rows else None
            if isinstance(previous, dict):
                summary = {**{k: previous[k] for k in PUBLISHED_SUMMARY_KEYS if k in previous}, **summary}
        except Exception:
            pass
    try:
        now_iso = datetime.now(timezone.utc).isoformat()
        payload: Dict[str, Any] = {
            "job_name": "tft_meta_ai",
            "active_set_id": f"TFT{active_set}" if active_set else None,
            "detected_patch": summary.get("published_patch", patch),
            "status": status,
            "last_run_at": now_iso,
            "summary": {**summary, "seed_rank_floor": SEED_RANK_FLOOR},
        }
        if status == "ok":
            payload["last_success_at"] = now_iso
        requests.post(
            f"{SUPABASE_URL}/rest/v1/system_sync_status",
            json=payload,
            headers=build_supabase_headers({
                "Content-Type": "application/json",
                "Prefer": "resolution=merge-duplicates",
            }),
            timeout=10,
        )
    except Exception:
        pass


RIOT_API_KEY = resolve_riot_api_key()
assert RIOT_API_KEY, (
    "Thiếu RIOT_API_KEY hợp lệ (cả trong Supabase public.admin_secrets lẫn Kaggle/GitHub Secrets)!"
)

# ── 1.2 Cấu hình trung tâm (100% Set-Agnostic) ──
SEED_RANK_LABELS = {"master": "Cao Thủ", "emerald": "Lục Bảo", "gold": "Vàng"}
SEED_RANK_FLOOR = os.environ.get("SEED_RANK_FLOOR", "master").strip().lower()
if SEED_RANK_FLOOR not in SEED_RANK_LABELS:
    raise ValueError("SEED_RANK_FLOOR must be master, emerald, or gold")

# Platform -> regional route của Match-v1 (mỗi khu vực Riot có host riêng)
REGION_ROUTES = {"vn2": "sea", "kr": "asia", "na1": "americas", "euw1": "europe"}


def parse_regions(raw: str) -> List[str]:
    regions = [r.strip().lower() for r in str(raw or "").split(",") if r.strip()]
    unknown = [r for r in regions if r not in REGION_ROUTES]
    if unknown:
        raise ValueError(f"CRAWL_REGIONS chỉ nhận {', '.join(REGION_ROUTES)} (sai: {', '.join(unknown)})")
    return list(dict.fromkeys(regions)) or ["vn2"]


def match_region(match_id: str) -> str:
    """'VN2_123' -> 'vn2'; tiền tố lạ -> '' (gọi bằng client khu vực đầu tiên)."""
    prefix = str(match_id or "").split("_", 1)[0].lower()
    return prefix if prefix in REGION_ROUTES else ""


CRAWL_REGIONS = parse_regions(os.environ.get("CRAWL_REGIONS", "vn2"))
WINDOW_DAYS = int(os.environ.get("WINDOW_DAYS", "4"))
if not 1 <= WINDOW_DAYS <= 14:
    raise ValueError("WINDOW_DAYS must be between 1 and 14")

CONFIG: Dict[str, Any] = {
    "PLATFORM_REGION": CRAWL_REGIONS[0],
    "CRAWL_REGIONS": CRAWL_REGIONS,
    "QUEUE_ID_RANKED": 1100,           # Ranked TFT tiêu chuẩn
    "MIN_GAME_LENGTH_SEC": 900,        # Loại trận lỗi/AFK sớm (< 15 phút)

    # Quy mô thu thập & ngưỡng an toàn chống ghi đè dữ liệu non/rỗng
    "TARGET_MATCHES": int(os.environ.get("TARGET_MATCHES", "2500")),
    "MIN_MATCHES_TO_TRAIN": int(os.environ.get("MIN_MATCHES_TO_TRAIN", "25")),
    "MIN_MATCHES_TO_PUBLISH": int(os.environ.get("MIN_MATCHES_TO_PUBLISH", "200")),
    "SEED_RANK_FLOOR": SEED_RANK_FLOOR,
    "MAX_SEED_PLAYERS": 1500,
    "MATCHES_PER_PLAYER": 20,
    # Cửa sổ trượt theo game_datetime: chỉ giữ & lấy trận trong N ngày gần nhất (bám meta hiện tại)
    "WINDOW_DAYS": WINDOW_DAYS,
    # Mỗi lần chạy bỏ bớt trận cũ nhất để luôn có >= 20% trận mới
    "FRESH_MATCH_RATIO": 0.2,
    "MAX_SKIPPED_IDS": 50000,
    "MIN_VALID_BOARD_UNITS": 6,        # Bàn < 6 tướng hợp lệ = bán bài / AFK -> loại

    # GitHub Actions passes the configured set and patch. Kaggle can infer either.
    "TARGET_SET_NUMBER": os.environ.get("TARGET_SET_NUMBER", "auto"),
    "TARGET_PATCH_MODE": os.environ.get("TARGET_PATCH_MODE", "latest"),

    # Thư mục làm việc & Resume từ phiên Kaggle trước (nếu attach Dataset vào /kaggle/input/...)
    "WORK_DIR": Path("/kaggle/working/tft_meta_v2") if Path("/kaggle/working").exists() else Path("./tft_meta_v2"),
    "RESUME_FROM_INPUT_DIR": None,     # Ví dụ: Path("/kaggle/input/tft-meta-checkpoint")

    # Ngưỡng Feature Engineering & Clustering (tự co giãn theo số trận)
    "MIN_FEATURE_FREQ_RATIO": 0.003,   # Giữ đặc trưng xuất hiện >= 0.3% số bàn
    "MIN_UNIT_ITEM_PAIR_COUNT": 15,    # Tối thiểu số lần xuất hiện của cặp Tướng::Đồ
    "KNN_NEIGHBORS": 25,
    "KNN_SIM_THRESHOLD": 0.52,         # Ngưỡng Cosine để không gộp nhầm biến thể Flex
    "LOUVAIN_RESOLUTION": 1.25,
    "BAYESIAN_M_COMP": 30,             # Trọng số làm mượt Bayesian cho xếp hạng đội hình
    "BAYESIAN_M_ITEM": 15,             # Trọng số làm mượt Bayesian cho Delta trang bị BiS
    "TOP_CHAMPIONS_LIMIT": 25,
    "TOP_COMPS_LIMIT": 30,
    "BAYESIAN_M_RELATION": 15,         # Làm mượt Delta quan hệ Top 3 trong entity_telemetry
    "SPICY_MIN_GAMES": 30,             # Mẫu tối thiểu để một cụm ít người chơi được gắn Spicy

    # Bảng xếp hạng ngày (S / A / Peak) — lưu vào public.meta_tier_list
    "TIER_LIST_MAX": 25,
    "TIER_S_MAX": 8,
    "TIER_PEAK_MAX": 5,
    "TIER_WATCH_MAX": 2,
    "TIER_MIN_GAMES": 30,
    "TIER_S_MAX_SCORE": 4.20,
    "TIER_A_MAX_SCORE": 4.50,
    "TIER_S_MIN_TOP4": 52.0,
    "TIER_A_MIN_TOP4": 48.0,
    "TIER_HYSTERESIS": 0.08,
    "TIER_SMOOTH_TODAY": 0.6,
    "TIER_CI_Z": 1.0,
    "PEAK_MIN_BOARDS": 12,
    "PEAK_CONFIRM_BOARDS": 25,
    "PEAK_MAX_PLAY_RATE": 1.5,
    "PEAK_MAX_BAYES": 4.30,
    "PEAK_BAYES_M": 15,
    "PEAK_EMERGING_GROWTH": 2.0,
    "TIER_HISTORY_DAYS": 30,

    # Bật True để đẩy thẳng kết quả lên Supabase bảng public.tft_meta (id = 1)
    "PUSH_TO_SUPABASE": os.environ.get("PUSH_TO_SUPABASE", "true").lower() in ("1", "true", "yes"),
    "RANDOM_SEED": 42,
}

WORK_DIR: Path = CONFIG["WORK_DIR"]
if SEED_RANK_FLOOR != "master":
    WORK_DIR /= SEED_RANK_FLOOR
WORK_DIR.mkdir(parents=True, exist_ok=True)

RAW_MATCHES_PATH = WORK_DIR / "matches_raw.jsonl"
SKIPPED_IDS_PATH = WORK_DIR / "skipped_match_ids.txt"
PARQUET_PATH = WORK_DIR / "participants_clean.parquet"
MODEL_ARTIFACT_PATH = WORK_DIR / "tft_meta_models_v2.pkl"
META_JSON_PATH = WORK_DIR / "meta_insights_v2.json"
DAILY_TIER_LIST_JSON_PATH = WORK_DIR / "daily_tier_list.json"
PLAYER_TIERS_PATH = WORK_DIR / "player_tiers.json"
CHAMPION_BUILD_JSON_PATH = WORK_DIR / "champion_build_daily.json"
STAGE_MINUTES = {}

# Nếu có gắn Dataset checkpoint từ phiên Kaggle trước, tự động copy sang WORK_DIR để resume
if CONFIG["RESUME_FROM_INPUT_DIR"]:
    src_dir = Path(CONFIG["RESUME_FROM_INPUT_DIR"])
    if SEED_RANK_FLOOR != "master":
        src_dir /= SEED_RANK_FLOOR
    for fname in ["matches_raw.jsonl", "skipped_match_ids.txt"]:
        src_file = src_dir / fname
        dst_file = WORK_DIR / fname
        if src_file.exists() and not dst_file.exists():
            dst_file.write_bytes(src_file.read_bytes())
            print(f"[Resume] Đã nạp lại {fname} từ {src_dir}")

# ── 1.3 Bộ chuẩn hóa ID (Hỗ trợ cả Legacy TFT18_* lẫn TFT Unreal DA_19_*) ──
def normalize_entity_slug(raw_id: str) -> str:
    if not raw_id:
        return ""
    s = str(raw_id).strip()
    s = re.sub(r"^(?:tft\d+_|tft_|da_\d+_|da_)", "", s, flags=re.IGNORECASE)
    s = re.sub(r"^(?:item_|trait_|augment_|set\d+_)", "", s, flags=re.IGNORECASE)
    s = re.sub(r"[^a-z0-9]", "", s.lower())
    return s

SET_SUFFIX_RE = re.compile(r"\d+(?=_|$)")

# ── 1.4 Tải metadata `static_entities` từ Supabase (Set-Agnostic) ──
class StaticEntityCatalog:
    def __init__(self, rows: List[Dict[str, Any]]):
        self.by_exact: Dict[Tuple[str, str], Dict[str, Any]] = {}
        self.by_slug: Dict[Tuple[str, str], Dict[str, Any]] = {}
        self.total_rows = len(rows)
        self.has_hero_augment_flags = False

        for r in rows:
            etype = str(r.get("entity_type") or "").lower()
            eid = str(r.get("id") or "").strip()
            if not etype or not eid:
                continue
            self.by_exact[(etype, eid.lower())] = r
            slug = normalize_entity_slug(eid)
            if slug:
                self.by_slug[(etype, slug)] = r
            name_en = str(r.get("name_en") or "").strip()
            if name_en:
                self.by_slug[(etype, normalize_entity_slug(name_en))] = r
            if etype == "augment" and isinstance(r.get("mechanics"), dict):
                mech = r["mechanics"]
                if mech.get("isHeroAugment") or mech.get("is_hero_augment"):
                    self.has_hero_augment_flags = True

    def get(self, raw_id: str, entity_type: str) -> Optional[Dict[str, Any]]:
        if not raw_id:
            return None
        etype = entity_type.lower()
        hit = self.by_exact.get((etype, raw_id.lower())) or self.by_slug.get((etype, normalize_entity_slug(raw_id)))
        if hit or etype not in ("champion", "trait"):
            return hit
        # Riot Set 19 IDs carry the set number as a suffix (DA_Vladimir19 ↔ TFT19_Vladimir)
        return self.by_slug.get((etype, normalize_entity_slug(SET_SUFFIX_RE.sub("", raw_id))))

    def add_riot_aliases(self, aliases: Dict[str, Dict[str, str]]) -> int:
        """Map Riot match IDs (Data Dragon `ddId`, e.g. DA_Nunu19) to static_entities IDs (TFT19_NunuWillump)."""
        added = 0
        for etype, mapping in aliases.items():
            for riot_id, entity_id in mapping.items():
                row = self.by_exact.get((etype, entity_id.lower()))
                key = (etype, riot_id.lower())
                if row and key not in self.by_exact:
                    self.by_exact[key] = row
                    added += 1
        return added

    def canonical_id(self, raw_id: str, entity_type: str) -> str:
        """ID chuẩn trong static_entities (web đọc lại bằng chính ID này); không khớp thì giữ ID Riot gốc."""
        meta = self.get(raw_id, entity_type)
        return str(meta["id"]) if meta and meta.get("id") else str(raw_id)

    def get_icon(self, raw_id: str, entity_type: str) -> str:
        meta = self.get(raw_id, entity_type)
        return str(meta.get("icon_url") or "") if meta else ""

    def get_trait_breakpoints(self, trait_id: str) -> List[int]:
        meta = self.get(trait_id, "trait")
        raw = (meta.get("stats") or {}).get("breakpoints") if meta and isinstance(meta.get("stats"), dict) else None
        return sorted({int(b) for b in raw if isinstance(b, (int, float)) and b > 0}) if isinstance(raw, list) else []

    def is_unlockable(self, cid: str) -> bool:
        meta = self.get(cid, "champion")
        mech = meta.get("mechanics") if meta else None
        return isinstance(mech, dict) and str(mech.get("type") or "").lower() == "unlockable"

    def get_attack_range(self, cid: str) -> float:
        meta = self.get(cid, "champion")
        rng = (meta.get("stats") or {}).get("range") if meta and isinstance(meta.get("stats"), dict) else None
        return float(rng) if isinstance(rng, (int, float)) else 0.0

    def get_champion_cost(self, cid: str, riot_rarity: int = 0) -> int:
        meta = self.get(cid, "champion")
        if meta and isinstance(meta.get("cost"), (int, float)) and meta["cost"] > 0:
            return int(meta["cost"])
        # Fallback chuẩn Riot Match-v1 rarity -> cost (hỗ trợ cả 5 vàng / 6-7 vàng)
        rarity_map = {0: 1, 1: 2, 2: 3, 3: 4, 4: 4, 5: 5, 6: 5, 7: 7, 8: 6, 9: 7}
        return rarity_map.get(int(riot_rarity), max(1, min(7, int(riot_rarity) + 1)))

    def get_champion_slots(self, cid: str) -> int:
        meta = self.get(cid, "champion")
        if meta and isinstance(meta.get("mechanics"), dict):
            slots = meta["mechanics"].get("slots") or meta["mechanics"].get("board_slots")
            if isinstance(slots, (int, float)) and slots >= 1:
                return int(slots)
        return 1

    def get_display_name(self, raw_id: str, entity_type: str, lang: str = "vi") -> str:
        meta = self.get(raw_id, entity_type)
        if meta:
            if lang == "vi" and meta.get("name"):
                return str(meta["name"])
            if meta.get("name_en"):
                return str(meta["name_en"])
            if meta.get("name"):
                return str(meta["name"])
        cleaned = re.sub(r"^(?:TFT\d+_|TFT_|DA_\d+_|DA_)", "", str(raw_id), flags=re.IGNORECASE)
        cleaned = re.sub(r"^(?:Item_|Trait_|Augment_)", "", cleaned, flags=re.IGNORECASE)
        if entity_type.lower() in ("champion", "trait"):
            cleaned = SET_SUFFIX_RE.sub("", cleaned)
        cleaned = re.sub(r"([a-z])([A-Z])", r"\1 \2", cleaned).replace("_", " ").strip()
        return cleaned or str(raw_id)

    def classify_item(self, item_id: str) -> str:
        meta = self.get(item_id, "item")
        if meta and isinstance(meta.get("mechanics"), dict):
            cat = str(meta["mechanics"].get("category") or "").lower()
            if "emblem" in cat or "spatula" in cat:
                return "emblem"
            if "artifact" in cat or "ornn" in cat:
                return "artifact"
            if "radiant" in cat:
                return "radiant"
            if "support" in cat:
                return "support"
            if "component" in cat:
                return "component"
            if "special" in cat or "mechanic" in cat:
                return "special"
            if "completed" in cat or "standard" in cat or "craftable" in cat:
                return "completed"

        low = item_id.lower()
        if "emblem" in low or "spatula" in low or "fryingpan" in low:
            return "emblem"
        if "artifact" in low or "ornn" in low:
            return "artifact"
        if "radiant" in low:
            return "radiant"
        if "support" in low:
            return "support"
        if any(k in low for k in ["bfsword", "recurvebow", "needlesslylargerod", "tearofthegoddess",
                                   "chainvest", "negatroncloak", "giantsbelt", "sparringgloves"]):
            return "component"
        if any(k in low for k in ["thiefsgloves", "tacticians", "consumable"]):
            return "special"
        return "completed"

    def get_item_stats(self, item_id: str) -> Dict[str, float]:
        meta = self.get(item_id, "item")
        if meta and isinstance(meta.get("stats"), dict):
            return {
                str(k).lower(): float(v)
                for k, v in meta["stats"].items()
                if isinstance(v, (int, float)) and not math.isnan(float(v))
            }
        return {}

    def get_augment_champion(self, aug_id: str) -> Optional[str]:
        meta = self.get(aug_id, "augment")
        if not meta:
            return None
        mech = meta.get("mechanics") if isinstance(meta.get("mechanics"), dict) else {}
        assoc = mech.get("associated_units")
        if isinstance(assoc, list):
            for cid in assoc:
                if isinstance(cid, str) and cid.strip():
                    champ = self.get(cid.strip(), "champion")
                    return str(champ["id"]) if champ and champ.get("id") else cid.strip()
        for field in (meta.get("name_en"), meta.get("name")):
            if not isinstance(field, str):
                continue
            m = re.search(r"\(([^)]+)\)", field)
            if m:
                champ = self.get(m.group(1).strip(), "champion")
                if champ and champ.get("id"):
                    return str(champ["id"])
        return None


def load_ddragon_aliases(set_number: int, root: Optional[Path] = None) -> Dict[str, Dict[str, str]]:
    """Riot ID -> static_entities ID from src/lib/data/generated/ddragon-tft{N}.json (missing file on Kaggle -> {})."""
    if root is None:
        root = Path(__file__).resolve().parents[2] if "__file__" in globals() else Path.cwd()
    path = root / "src" / "lib" / "data" / "generated" / f"ddragon-tft{set_number}.json"
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return {}
    aliases: Dict[str, Dict[str, str]] = {}
    for section, etype in (("champions", "champion"), ("traits", "trait"), ("items", "item"), ("augments", "augment")):
        entries = data.get(section)
        if not isinstance(entries, dict):
            continue
        for entity_id, entry in entries.items():
            riot_id = entry.get("ddId") if isinstance(entry, dict) else None
            if isinstance(riot_id, str) and riot_id and riot_id != entity_id:
                aliases.setdefault(etype, {})[riot_id] = entity_id
    return aliases


def load_static_entities_from_supabase(set_number: int) -> StaticEntityCatalog:
    headers = build_supabase_headers({"Accept": "application/json"})
    set_id = f"TFT{set_number}"
    all_rows: List[Dict[str, Any]] = []
    page_size = 1000
    offset = 0

    while True:
        req_headers = {**headers, "Range": f"{offset}-{offset + page_size - 1}"}
        url = (
            f"{SUPABASE_URL}/rest/v1/static_entities"
            f"?select=id,set_id,entity_type,name,name_en,icon_url,cost,traits,stats,mechanics"
            f"&set_id=eq.{set_id}"
        )
        try:
            resp = requests.get(url, headers=req_headers, timeout=20)
            if resp.status_code not in (200, 206):
                print(f"[Supabase] Không tải được static_entities cho {set_id} (HTTP {resp.status_code}). Dùng fallback động.")
                break
            batch = resp.json()
            if not batch:
                break
            all_rows.extend(batch)
            if len(batch) < page_size:
                break
            offset += page_size
        except Exception as exc:
            print(f"[Supabase] Lỗi khi tải static_entities: {exc}. Dùng fallback động.")
            break

    print(f"[Supabase] Đã nạp {len(all_rows)} bản ghi static_entities cho {set_id}.")
    catalog = StaticEntityCatalog(all_rows)
    added = catalog.add_riot_aliases(load_ddragon_aliases(set_number))
    print(f"[Catalog] Thêm {added} alias ID Riot từ Data Dragon (vd DA_Nunu19 -> TFT19_NunuWillump).")
    return catalog

print(f"Khởi tạo xong! WORK_DIR = {WORK_DIR}")


# %%
# ==============================================================================
# CELL 2: CHECKPOINT 3.1 — RIOT API CRAWLER (RESUME-SAFE)
# ==============================================================================

RIOT_KEY_ERROR = (
    "RIOT_API_KEY không hợp lệ hoặc đã bị thu hồi. Cập nhật secret RIOT_API_KEY "
    "trong GitHub → Settings → Secrets and variables → Actions."
)


class RiotKeyExpiredError(RuntimeError):
    pass


class CrawlStopped(RuntimeError):
    pass


class DualWindowRateLimiter:
    """Conservative rolling windows shared only by clients on the same host."""
    def __init__(self, per_sec=19, per_2min=98):
        self.limits = {1: per_sec, 120: per_2min}
        self.windows = defaultdict(deque)
        self.blocked_until = 0.0
        self.lock = Lock()

    def wait(self, deadline, stop):
        while not stop.is_set():
            with self.lock:
                now = time.monotonic()
                if now >= deadline:
                    break
                delay = self.blocked_until - now
                for seconds, limit in self.limits.items():
                    window = self.windows[seconds]
                    while window and now - window[0] >= seconds + 0.05:
                        window.popleft()
                    if len(window) >= limit:
                        delay = max(delay, window[len(window) - limit] + seconds + 0.05 - now)
                if delay <= 0:
                    for seconds in self.limits:
                        self.windows[seconds].append(now)
                    return
            stop.wait(min(delay, max(0, deadline - time.monotonic())))
        raise CrawlStopped

    def update(self, headers):
        def pairs(key):
            for entry in headers.get(key, "").split(","):
                left, _, right = entry.strip().partition(":")
                if left.isdecimal() and right.isdecimal() and int(right) > 0:
                    yield int(right), int(left)
        counts = dict(pairs("X-App-Rate-Limit-Count"))
        with self.lock:
            now = time.monotonic()
            for seconds, limit in pairs("X-App-Rate-Limit"):
                if limit > 0:
                    self.limits[seconds] = min(self.limits.get(seconds, limit), limit)
                    window = self.windows[seconds]
                    # Account for requests made before the local window began.
                    if seconds in counts:
                        reported = min(counts[seconds], self.limits[seconds])
                        window.extend([now] * max(0, reported - len(window)))

    def pause(self, seconds):
        with self.lock:
            self.blocked_until = max(self.blocked_until, time.monotonic() + seconds)


class HostRateLimiter:
    def __init__(self):
        self.hosts = {}
        self.lock = Lock()

    def for_url(self, url):
        host = urlsplit(url).hostname
        with self.lock:
            if host not in self.hosts:
                self.hosts[host] = DualWindowRateLimiter()
            return self.hosts[host]


class RiotTFTClient:
    def __init__(self, api_key, platform="vn2", regional="sea", limiter=None, deadline=math.inf, stop=None):
        self.platform_base = f"https://{platform}.api.riotgames.com"
        self.regional_base = f"https://{regional}.api.riotgames.com"
        self.session = requests.Session()
        self.session.headers.update({"X-Riot-Token": api_key})
        self.limiter = limiter or HostRateLimiter()
        self.deadline = deadline
        self.stop = stop or Event()
        self.request_count = 0

    def _wait(self, seconds):
        if self.stop.wait(min(seconds, max(0, self.deadline - time.monotonic()))):
            raise CrawlStopped

    def _get(self, url: str, params: Optional[Dict[str, Any]] = None, max_retries: int = 5) -> Optional[Any]:
        limiter = self.limiter.for_url(url)
        for attempt in range(max_retries):
            limiter.wait(self.deadline, self.stop)
            remaining = self.deadline - time.monotonic()
            if remaining <= 0:
                raise CrawlStopped
            try:
                timeout = min(10, remaining / 2)
                resp = self.session.get(url, params=params, timeout=timeout)
                self.request_count += 1
            except requests.RequestException:
                self._wait(min(30, 2 ** attempt))
                continue
            limiter.update(resp.headers)
            if resp.status_code == 200:
                return resp.json()
            if resp.status_code == 429:
                try:
                    retry_after = max(0, float(resp.headers.get("Retry-After", 5))) + 0.5
                except ValueError:
                    retry_after = 5
                limit_type = resp.headers.get("X-Rate-Limit-Type", "service")
                print(f"[429 {limit_type}] {urlsplit(url).hostname}: {retry_after:.1f}s")
                if limit_type == "method":
                    self._wait(retry_after)
                else:
                    limiter.pause(retry_after)
                continue
            if resp.status_code in (401, 403):
                raise RiotKeyExpiredError(f"HTTP {resp.status_code}: {RIOT_KEY_ERROR}")
            if resp.status_code == 404:
                return None
            if resp.status_code >= 500:
                self._wait(min(30, 2 ** (attempt + 1)))
                continue
            print(f"[HTTP {resp.status_code}] {urlsplit(url).hostname}")
            return None
        return None
    def get_league_entries(self, tier: str, division: Optional[str] = None) -> List[Dict[str, Any]]:
        base = f"{self.platform_base}/tft/league/v1"
        if division is not None:
            data = self._get(f"{base}/entries/{tier.upper()}/{division}", params={"queue": "RANKED_TFT", "page": 1})
            return data if isinstance(data, list) else []
        data = self._get(f"{base}/{tier}", params={"queue": "RANKED_TFT"})
        if isinstance(data, dict) and isinstance(data.get("entries"), list):
            return data["entries"]
        return []

    def get_puuid_by_summoner_id(self, summoner_id: str) -> Optional[str]:
        url = f"{self.platform_base}/tft/summoner/v1/summoners/{summoner_id}"
        data = self._get(url)
        return data.get("puuid") if isinstance(data, dict) else None

    def get_match_ids(self, puuid: str, count: int = 20, start_time: Optional[int] = None) -> List[str]:
        url = f"{self.regional_base}/tft/match/v1/matches/by-puuid/{puuid}/ids"
        params: Dict[str, Any] = {"count": count}
        if start_time:
            params["startTime"] = start_time
        data = self._get(url, params=params)
        return data if isinstance(data, list) else []

    def get_match_detail(self, match_id: str) -> Optional[Dict[str, Any]]:
        url = f"{self.regional_base}/tft/match/v1/matches/{match_id}"
        data = self._get(url)
        return data if isinstance(data, dict) else None



def build_ranked_match_queue(
    client: RiotTFTClient, saved_ids: Set[str], skipped_ids: Set[str], target: Optional[int] = None,
    player_tiers=None,
):
    """Yield matches as soon as a player's history is available."""
    target_matches = target or CONFIG["TARGET_MATCHES"]
    floor = CONFIG["SEED_RANK_FLOOR"]
    divisions = ("I", "II", "III", "IV")
    apex = [(tier, None) for tier in ("challenger", "grandmaster", "master")]
    diamond = [("diamond", division) for division in divisions]
    now_ms = int(time.time() * 1000)
    player_tiers = player_tiers if player_tiers is not None else {}

    def fetch_ladder(tier, division):
        entries = client.get_league_entries(tier, division)
        for entry in entries:
            if entry.get("puuid"):
                player_tiers[entry["puuid"]] = (tier.upper(), now_ms)
        return entries

    ladders = {key: fetch_ladder(*key) for key in apex + diamond}
    if len(saved_ids) >= target_matches:
        return
    eligibility = list(apex)
    if floor != "master":
        eligibility += diamond
        for tier in ("emerald", "platinum", "gold"):
            eligibility.extend((tier, division) for division in divisions)
            if tier == floor:
                break

    start_time = int(time.time()) - CONFIG["WINDOW_DAYS"] * 86400
    start_time = max(start_time, CONFIG.get("PATCH_START_SEC", 0))
    needed_ids = math.ceil(target_matches * 1.45) - len(saved_ids)
    seen_players = set()
    seen_matches = saved_ids | skipped_ids
    yielded = 0
    for tier, division in eligibility:
        key = (tier, division)
        entries = ladders[key] if key in ladders else fetch_ladder(*key)
        for entry in sorted(entries, key=lambda entry: entry.get("leaguePoints", 0), reverse=True):
            puuid = entry.get("puuid")
            if not puuid and entry.get("summonerId"):
                puuid = client.get_puuid_by_summoner_id(entry["summonerId"])
            if not puuid or puuid in seen_players:
                continue
            seen_players.add(puuid)
            player_tiers[puuid] = (tier.upper(), now_ms)
            for match_id in client.get_match_ids(puuid, count=CONFIG["MATCHES_PER_PLAYER"], start_time=start_time):
                if match_id not in seen_matches:
                    seen_matches.add(match_id)
                    yielded += 1
                    yield match_id, tier.upper()
                    if yielded >= needed_ids:
                        return
            if len(seen_players) >= CONFIG["MAX_SEED_PLAYERS"]:
                return


def load_player_tiers(path, now_ms):
    try:
        raw = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return {}
    if not isinstance(raw, dict):
        return {}
    cutoff = now_ms - 14 * 86_400_000
    return {puuid: entry for puuid, entry in raw.items()
            if isinstance(entry, list) and len(entry) == 2 and isinstance(entry[1], int) and entry[1] >= cutoff}
def extract_major_minor_patch(game_version: str) -> str:
    """
    Hỗ trợ cả chuẩn cũ ('Version 16.23.621.1234' / 'Releases/16.23')
    lẫn chuẩn TFT Unreal Mùa 19 ('19.1.0').
    """
    if not game_version:
        return "unknown"
    m = re.search(r"(\d+)\.(\d+)", str(game_version))
    return f"{m.group(1)}.{m.group(2)}" if m else str(game_version).strip()


def load_release_labels(set_number: int) -> List[Tuple[str, str, str]]:
    root = Path(__file__).resolve().parents[2] if "__file__" in globals() else Path.cwd()
    path = root / "src" / "lib" / "data" / "patches" / f"tft{set_number}-releases.json"
    if not path.exists():
        return []
    releases = json.loads(path.read_text(encoding="utf-8"))["releases"]
    return sorted(
        [(row["label"], row["basePatch"], row["publishedDate"]) for row in releases],
        key=lambda row: row[2],
    )


def patch_to_tuple(patch_str: str) -> Tuple[int, int, str]:
    m = re.fullmatch(r"(\d+)\.(\d+)([B-Z]?)", str(patch_str))
    return (int(m[1]), int(m[2]), m[3]) if m else (0, 0, "")


def release_window(releases, label):
    """Riot gives publication dates, not regional rollout times. Skip the transition day."""
    for i, (release, base, date) in enumerate(releases):
        if release == label:
            start = datetime.fromisoformat(date).replace(tzinfo=timezone.utc) + timedelta(days=1)
            end = (datetime.fromisoformat(releases[i + 1][2]).replace(tzinfo=timezone.utc).timestamp()
                   if i + 1 < len(releases) else math.inf)
            return base, int(start.timestamp()), end
    raise ValueError(f"Unknown release {label}")


def match_patch(info: Dict[str, Any], target_set: int, target_patch: str) -> str:
    version = str(info.get("game_version") or "").strip()
    numeric = extract_major_minor_patch(version)
    window = CONFIG.get("PATCH_WINDOW")
    if not window:
        return numeric
    base, start, end = window
    played = int(info.get("game_datetime") or 0) / 1000
    if info.get("tft_set_number") != target_set or not start <= played < end:
        return "unknown"
    masked = re.fullmatch(r"TFT Unreal Version \?(?:\.\?)+", version, re.IGNORECASE)
    if not masked and (numeric != base or (patch_to_tuple(version)[2] and version != target_patch)):
        return "unknown"
    return target_patch


def prune_checkpoint(path: Path, now_ms: int, window_days: int, keep_max: int) -> Tuple[int, int]:
    """Xoay vòng matches_raw.jsonl: giữ trận trong `window_days` ngày (theo game_datetime), tối đa `keep_max` trận mới nhất.

    Trận không có game_datetime hợp lệ bị loại vì không xác định được có còn trong cửa sổ hay không.
    """
    if not path.exists():
        return 0, 0
    cutoff = now_ms - window_days * 86_400_000
    rows: List[Tuple[int, int, str]] = []
    total = 0
    with path.open("r", encoding="utf-8") as f:
        for order, line in enumerate(f):
            line = line.strip()
            if not line:
                continue
            total += 1
            try:
                played = int((json.loads(line).get("info") or {}).get("game_datetime") or 0)
            except (json.JSONDecodeError, TypeError, ValueError, AttributeError):
                continue
            if played >= cutoff:
                rows.append((played, order, line))
    kept = sorted(sorted(rows, reverse=True)[: max(keep_max, 0)], key=lambda r: r[1])
    tmp = path.with_suffix(".tmp")
    tmp.write_text("".join(line + "\n" for _, _, line in kept), encoding="utf-8")
    tmp.replace(path)
    return len(kept), total - len(kept)


def infer_patch(infos, target_set, minimum):
    counts = Counter(match_patch(i, target_set, f"{target_set}.1")
                     for i in infos if i.get("tft_set_number") == target_set)
    patches = sorted((p for p in counts if patch_to_tuple(p)[0] == target_set),
                     key=patch_to_tuple, reverse=True)
    selected = next((p for p in patches if counts[p] >= minimum), None)
    if selected and selected != patches[0]:
        print(f"[Patch] newest={patches[0]} (n={counts[patches[0]]}) below threshold, staying on {selected}")
    return selected


def crawl_skip_reason(info, target_set, target_patch, now_ms):
    if info.get("queue_id") != CONFIG["QUEUE_ID_RANKED"]:
        return "non_ranked"
    if info.get("tft_set_number") != target_set:
        return "wrong_set"
    patch = match_patch(info, target_set, target_patch or f"{target_set}.1")
    if patch_to_tuple(patch)[0] != target_set or (target_patch and patch_to_tuple(patch) < patch_to_tuple(target_patch)):
        return "old_patch"
    if float(info.get("game_length", 0)) < CONFIG["MIN_GAME_LENGTH_SEC"]:
        return "too_short"
    if len(info.get("participants", [])) != 8:
        return "not_8_players"
    if int(info.get("game_datetime") or 0) < now_ms - CONFIG["WINDOW_DAYS"] * 86_400_000:
        return "outside_window"
    return None


def load_existing_checkpoint(
    target_set: Optional[int] = None, target_patch: Optional[str] = None, now_ms: Optional[int] = None
) -> Tuple[Set[str], Set[str], List[Dict[str, Any]]]:
    saved_ids: Set[str] = set()
    skipped_ids: Set[str] = set()
    sample_infos: List[Dict[str, Any]] = []

    if RAW_MATCHES_PATH.exists():
        with RAW_MATCHES_PATH.open("r", encoding="utf-8") as f:
            for line in f:
                line = line.strip()
                if not line:
                    continue
                try:
                    obj = json.loads(line)
                    mid = obj.get("metadata", {}).get("match_id")
                    if mid:
                        info = obj.get("info", {})
                        if target_set is not None and info.get("tft_set_number") != target_set:
                            continue
                        if target_set is not None and target_patch is not None and match_patch(
                            info, target_set, target_patch
                        ) != target_patch:
                            continue
                        season = target_set or info.get("tft_set_number")
                        if mid in saved_ids or (now_ms is not None and crawl_skip_reason(info, season, target_patch, now_ms)):
                            continue
                        saved_ids.add(mid)
                        sample_infos.append({"tft_set_number": season, "game_version": info.get("game_version")})
                except json.JSONDecodeError:
                    continue

    if SKIPPED_IDS_PATH.exists():
        with SKIPPED_IDS_PATH.open("r", encoding="utf-8") as f:
            for line in f:
                mid = line.strip()
                if mid:
                    skipped_ids.add(mid)

    return saved_ids, skipped_ids, sample_infos


CRAWLER_KEY_EXPIRED: bool = False



def run_crawler() -> Tuple[int, str]:
    global CRAWLER_KEY_EXPIRED
    regions = CONFIG["CRAWL_REGIONS"]
    limiter = HostRateLimiter()
    stop = Event()
    time_budget = float(os.environ.get("CRAWL_TIME_BUDGET_MIN", "25"))
    if not math.isfinite(time_budget) or time_budget <= 0:
        raise ValueError("CRAWL_TIME_BUDGET_MIN must be a positive number")
    deadline = time.monotonic() + time_budget * 60
    max_matches = CONFIG["TARGET_MATCHES"]
    now_ms = int(time.time() * 1000)
    keep_max = int(max_matches * (1 - CONFIG["FRESH_MATCH_RATIO"]))
    kept, dropped = prune_checkpoint(RAW_MATCHES_PATH, now_ms, CONFIG["WINDOW_DAYS"], keep_max)
    print(f"[Checkpoint] Kept {kept} matches and pruned {dropped}.")
    if SKIPPED_IDS_PATH.exists():
        lines = SKIPPED_IDS_PATH.read_text(encoding="utf-8").splitlines()
        if len(lines) > CONFIG["MAX_SKIPPED_IDS"]:
            SKIPPED_IDS_PATH.write_text("\n".join(lines[-CONFIG["MAX_SKIPPED_IDS"]:]) + "\n", encoding="utf-8")

    active_set = int(CONFIG["TARGET_SET_NUMBER"]) if str(CONFIG["TARGET_SET_NUMBER"]).isdigit() else None
    active_patch = None if CONFIG["TARGET_PATCH_MODE"] == "latest" else str(CONFIG["TARGET_PATCH_MODE"])
    releases = load_release_labels(active_set) if active_set else []
    if releases:
        active_patch = active_patch or releases[-1][0]
        CONFIG["PATCH_WINDOW"] = release_window(releases, active_patch)
        base, start, end = CONFIG["PATCH_WINDOW"]
        CONFIG["PATCH_START_SEC"] = start
        print(f"[Patch] {active_patch} (base {base}), accepting matches from {datetime.fromtimestamp(start, timezone.utc)}")
        if not start <= now_ms / 1000 < end:
            print("[Patch] Outside the release window. Keeping the previous published sample.")
            report_sync_status("waiting_for_live_set", active_set, active_patch, {"saved_matches": 0})
            raise SystemExit(0)
    elif os.environ.get("GITHUB_ACTIONS") == "true":
        raise ValueError(f"No release calendar for set {active_set}")

    # Revalidate cached matches before counting them against the target.
    saved_ids, skipped_ids, existing_infos = load_existing_checkpoint(active_set, active_patch, now_ms)
    if active_set is None:
        active_set = max((i["tft_set_number"] for i in existing_infos), default=None)
    known_ids = saved_ids | skipped_ids
    tiers = load_player_tiers(PLAYER_TIERS_PATH, now_ms)
    results = {region: Queue(maxsize=12) for region in regions}
    tier_updates = {region: {} for region in regions}
    target = math.ceil(max_matches / len(regions))

    def worker(region):
        client = RiotTFTClient(RIOT_API_KEY, region, REGION_ROUTES[region], limiter, deadline, stop)
        try:
            regional_saved = {mid for mid in saved_ids_at_start if match_region(mid) == region}
            for mid, seed_tier in build_ranked_match_queue(client, regional_saved, known_ids_at_start,
                                                           target, tier_updates[region]):
                if stop.is_set() or time.monotonic() >= deadline:
                    break
                route = match_region(mid)
                if route and REGION_ROUTES[route] != REGION_ROUTES[region]:
                    continue
                match = client.get_match_detail(mid)
                if not match or "info" not in match:
                    continue
                match["_tool"] = {"seed_tier": seed_tier, "seed_region": region, "crawled_at": int(time.time() * 1000)}
                while not stop.is_set() and time.monotonic() < deadline:
                    try:
                        results[region].put((mid, match), timeout=0.1)
                        break
                    except Full:
                        continue
        except CrawlStopped:
            pass
        except RiotKeyExpiredError:
            stop.set()
            raise
        finally:
            client.session.close()

    saved_ids_at_start = frozenset(saved_ids)
    known_ids_at_start = frozenset(known_ids)
    probe = []
    progress = 0
    key_error = None
    skip_reasons = Counter()

    def process(mid, match, raw, skips):
        nonlocal progress
        if mid in known_ids or len(saved_ids) >= max_matches:
            return
        known_ids.add(mid)
        info = match["info"]
        reason = crawl_skip_reason(info, active_set, active_patch, now_ms)
        if reason:
            skips.write(mid + "\n")
            skip_reasons[reason] += 1
        else:
            raw.write(json.dumps(match, ensure_ascii=False) + "\n")
            saved_ids.add(mid)
            existing_infos.append({"tft_set_number": active_set, "game_version": info.get("game_version")})
        progress += 1
        if progress % 25 == 0:
            raw.flush()
            skips.flush()
            print(f"[Crawl] {len(saved_ids)}/{max_matches} matches; skipped {dict(skip_reasons)}")

    def drain_probe(raw, skips):
        nonlocal active_set
        if active_set is None:
            active_set = max((m["info"]["tft_set_number"] for _, m in probe
                              if m["info"].get("queue_id") == CONFIG["QUEUE_ID_RANKED"]
                              and m["info"].get("tft_set_number")), default=None)
        if active_set:
            for mid, match in probe:
                process(mid, match, raw, skips)
        probe.clear()

    with RAW_MATCHES_PATH.open("a", encoding="utf-8") as raw, SKIPPED_IDS_PATH.open("a", encoding="utf-8") as skips:
        with ThreadPoolExecutor(max_workers=len(regions)) as workers:
            futures = {region: workers.submit(worker, region) for region in regions}
            try:
                # Drain one result per ready region per pass. Slow regions cannot starve active ones.
                while len(saved_ids) < max_matches and time.monotonic() < deadline and not stop.is_set():
                    received = False
                    for region in regions:
                        try:
                            mid, match = results[region].get_nowait()
                        except Empty:
                            continue
                        received = True
                        if active_set is None:
                            probe.append((mid, match))
                            if len(probe) >= 20:
                                drain_probe(raw, skips)
                        else:
                            process(mid, match, raw, skips)
                    if not received:
                        if all(future.done() for future in futures.values()) and all(q.empty() for q in results.values()):
                            break
                        stop.wait(0.05)
            finally:
                stop.set()
            for future in futures.values():
                try:
                    future.result()
                except RiotKeyExpiredError as exc:
                    key_error = str(exc)
                except Exception as exc:
                    print(f"[Crawl worker] {exc}")
            # The fetch budget has expired or a worker stopped. Keep completed, queued results.
            for region in regions:
                while not results[region].empty():
                    probe.append(results[region].get_nowait())
            drain_probe(raw, skips)

    if active_set and active_patch is None:
        active_patch = infer_patch(existing_infos, active_set, CONFIG["MIN_MATCHES_TO_PUBLISH"])
    if active_set and active_patch and not releases:
        saved_ids, _, _ = load_existing_checkpoint(active_set, active_patch, now_ms)

    for updates in tier_updates.values():
        for puuid, value in updates.items():
            if value[1] >= tiers.get(puuid, ("", 0))[1]:
                tiers[puuid] = value
    tier_tmp = PLAYER_TIERS_PATH.with_suffix(".tmp")
    tier_tmp.write_text(json.dumps(tiers, separators=(",", ":")), encoding="utf-8")
    tier_tmp.replace(PLAYER_TIERS_PATH)
    if key_error:
        CRAWLER_KEY_EXPIRED = True
        print(key_error)
        report_sync_status("key_expired_403", active_set, active_patch, {"saved_matches": len(saved_ids), "error": key_error})
    minimum = max(CONFIG["MIN_MATCHES_TO_TRAIN"], CONFIG["MIN_MATCHES_TO_PUBLISH"] if CONFIG["PUSH_TO_SUPABASE"] else 0)
    if not active_set or not active_patch or len(saved_ids) < minimum:
        print(f"[Checkpoint] {len(saved_ids)} matches. Waiting for enough data to train.")
        if CRAWLER_KEY_EXPIRED:
            raise SystemExit(1)
        report_sync_status("waiting_for_live_set", active_set, active_patch, {"saved_matches": len(saved_ids)})
        raise SystemExit(0)
    return active_set, active_patch
crawl_started = time.monotonic()
ACTIVE_SET, ACTIVE_PATCH = run_crawler()
BASE_PATCH = CONFIG["PATCH_WINDOW"][0] if "PATCH_WINDOW" in CONFIG else ACTIVE_PATCH
STAGE_MINUTES["crawl"] = (time.monotonic() - crawl_started) / 60
PLAYER_TIERS = load_player_tiers(PLAYER_TIERS_PATH, int(time.time() * 1000))
CATALOG = load_static_entities_from_supabase(ACTIVE_SET)


# %%
# ==============================================================================
# CELL 3: CHECKPOINT 3.2 — DYNAMIC SCHEMA INSPECTOR, FINE-GRAINED FEATURES & LIGHTGBM
# ==============================================================================
STANDARD_INFO_KEYS = {
    "endOfGameResult", "gameCreation", "gameId", "game_datetime", "game_length",
    "game_version", "mapId", "participants", "queueId", "queue_id",
    "tft_game_type", "tft_set_core_name", "tft_set_number",
}
STANDARD_PARTICIPANT_KEYS = {
    "augments", "companion", "gold_left", "last_round", "level", "missions",
    "partner_group_id", "placement", "players_eliminated", "puuid",
    "riotIdGameName", "riotIdTagline", "time_eliminated",
    "total_damage_to_players", "traits", "units", "win",
}
STANDARD_UNIT_KEYS = {
    "character_id", "itemNames", "items", "name", "rarity", "tier", "chosen",
}


NON_PLAYABLE_UNIT_MARKERS = (
    "trainingdummy", "armorykey", "mercenarychest", "slime_crab", "voidspawn", "summonmelee",
    "summonranged", "elisespider", "bluegolem", "krug", "murkwolf", "razorbeak", "riftherald",
    "elderdragon",
)


def is_playable_unit(character_id: str) -> bool:
    """Loại lính/quái/đồ vật trên bàn (đồng bộ với isNonPlayableUnit phía web)."""
    low = str(character_id or "").strip().lower()
    if not low or any(marker in low for marker in NON_PLAYABLE_UNIT_MARKERS):
        return False
    # Nhạc cụ Malzahar Mùa 19 chỉ nằm hàng chờ, không phải tướng chiến đấu
    return not re.search(r"malzahar.*(?:mystic|instrument)|(?:mystic|mystical).*instrument", low)


BUILD_TIER_VALUES = {
    tier: rank for rank, tier in enumerate(
        ("IRON", "BRONZE", "SILVER", "GOLD", "PLATINUM", "EMERALD", "DIAMOND", "MASTER", "GRANDMASTER", "CHALLENGER")
    )
}
BUILD_RANK_BANDS = ("gold", "platinum", "emerald", "diamond", "master_plus")


def lobby_band(match, tier_by_puuid):
    known = [
        BUILD_TIER_VALUES[tier_by_puuid[p["puuid"]][0]]
        for p in match["info"]["participants"]
        if p.get("puuid") in tier_by_puuid and tier_by_puuid[p["puuid"]][0] in BUILD_TIER_VALUES
    ]
    seed = match.get("_tool", {}).get("seed_tier")
    rank = int(median(known)) if len(known) >= 3 else BUILD_TIER_VALUES.get(seed)
    if rank is None:
        return "unknown"
    return BUILD_RANK_BANDS[min(len(BUILD_RANK_BANDS) - 1, max(0, rank - BUILD_TIER_VALUES["GOLD"]))]


def parse_matches_and_inspect_schema() -> Tuple[pd.DataFrame, Dict[str, Any], List[Dict[str, Any]]]:
    records: List[Dict[str, Any]] = []
    extra_info_keys: Set[str] = set()
    extra_part_keys: Set[str] = set()
    extra_unit_keys: Set[str] = set()
    augments_non_empty_rows = 0
    build_boards = []
    seen_matches = set()
    short_boards = 0
    unresolved: Dict[str, Counter] = {"champion": Counter(), "item": Counter(), "trait": Counter()}
    played_times: List[int] = []

    if not RAW_MATCHES_PATH.exists():
        print(f"[DỪNG AN TOÀN] Chưa có file {RAW_MATCHES_PATH}. Giữ nguyên dữ liệu cũ trên Supabase.")
        raise SystemExit(1)

    with RAW_MATCHES_PATH.open("r", encoding="utf-8") as f:
        for line in f:
            line = line.strip()
            if not line:
                continue
            mdata = json.loads(line)
            match_id = mdata.get("metadata", {}).get("match_id", "")
            info = mdata.get("info", {})

            # Lọc lại lần cuối để bảo đảm 100% sạch ngay cả khi resume từ file cũ
            if int(info.get("tft_set_number", -1)) != ACTIVE_SET:
                continue
            if match_patch(info, ACTIVE_SET, ACTIVE_PATCH) != ACTIVE_PATCH:
                continue

            if (not match_id or match_id in seen_matches
                    or info.get("queue_id") != CONFIG["QUEUE_ID_RANKED"]
                    or float(info.get("game_length", 0)) < CONFIG["MIN_GAME_LENGTH_SEC"]
                    or len(info.get("participants", [])) != 8):
                continue
            seen_matches.add(match_id)
            played_ms = int(info.get("game_datetime") or 0)
            band = lobby_band(mdata, PLAYER_TIERS)
            if played_ms:
                played_times.append(played_ms)

            # Quét động các trường mới ở cấp trận (VD: encounter / opening_encounter / game_variation)
            info_extras = {}
            for k, v in info.items():
                if k not in STANDARD_INFO_KEYS and isinstance(v, (str, int, float, bool)):
                    extra_info_keys.add(k)
                    info_extras[f"extra_info__{k}"] = v

            for p in info.get("participants", []):
                placement = int(p.get("placement", 8))
                augs = [str(a) for a in (p.get("augments") or []) if a]

                part_extras = {}
                for k, v in p.items():
                    if k not in STANDARD_PARTICIPANT_KEYS and isinstance(v, (str, int, float, bool)):
                        extra_part_keys.add(k)
                        part_extras[f"extra_part__{k}"] = v

                units_clean = []
                for u in p.get("units", []):
                    cid = str(u.get("character_id") or "").strip()
                    if not is_playable_unit(cid):
                        continue
                    for uk in u.keys():
                        if uk not in STANDARD_UNIT_KEYS:
                            extra_unit_keys.add(uk)
                    item_names = [str(it) for it in (u.get("itemNames") or []) if it]
                    if CATALOG.total_rows:
                        if not CATALOG.get(cid, "champion"):
                            unresolved["champion"][cid] += 1
                        for it in item_names:
                            if not CATALOG.get(it, "item"):
                                unresolved["item"][it] += 1
                    units_clean.append({
                        "cid": cid,
                        "tier": max(1, min(4, int(u.get("tier", 1)))),
                        "rarity": int(u.get("rarity", 0)),
                        "items": item_names[:3],
                    })

                if played_ms:
                    build_boards.append(dict(match_id=match_id, game_datetime=played_ms,
                                             lobby_band=band, placement=placement, units=units_clean))

                # Bàn bán bài / AFK làm nhiễu cả cụm đội hình lẫn mô hình
                if len(units_clean) < CONFIG["MIN_VALID_BOARD_UNITS"]:
                    short_boards += 1
                    continue
                if augs:
                    augments_non_empty_rows += 1

                traits_clean = []
                for t in p.get("traits", []):
                    tname = str(t.get("name") or "").strip()
                    if not tname:
                        continue
                    if CATALOG.total_rows and not CATALOG.get(tname, "trait"):
                        unresolved["trait"][tname] += 1
                    traits_clean.append({
                        "name": tname,
                        "num_units": max(0, int(t.get("num_units", 0))),
                        "style": max(0, min(4, int(t.get("style", 0)))),
                        "tier_current": max(0, int(t.get("tier_current", 0))),
                    })

                row = {
                    "match_id": match_id,
                    "puuid": p.get("puuid", ""),
                    "placement": placement,
                    "is_top4": 1 if placement <= 4 else 0,
                    "is_win": 1 if placement == 1 else 0,
                    "level": int(p.get("level", 1)),
                    "gold_left": int(p.get("gold_left", 0)),
                    "last_round": int(p.get("last_round", 0)),  # CHỈ lưu tham khảo, KHÔNG đưa vào Board Model (Anti-Leakage)
                    # Hai cột dưới chỉ dùng cho thống kê đội hình, KHÔNG phải đặc trưng (rò rỉ kết quả trận)
                    "damage": int(p.get("total_damage_to_players") or 0),
                    "region": match_region(match_id) or CONFIG["PLATFORM_REGION"],
                    "units_json": json.dumps(units_clean, ensure_ascii=False),
                    "traits_json": json.dumps(traits_clean, ensure_ascii=False),
                    "augments_json": json.dumps(augs, ensure_ascii=False),
                }
                row.update(info_extras)
                row.update(part_extras)
                records.append(row)

    if not records:
        print(
            f"[DỪNG AN TOÀN] Không có trận hợp lệ nào khớp Set {ACTIVE_SET} / Patch {ACTIVE_PATCH}. "
            "Giữ nguyên dữ liệu cũ trên Supabase."
        )
        raise SystemExit(1)

    df = pd.DataFrame(records)
    clean_match_cnt = int(df["match_id"].nunique())
    if clean_match_cnt < CONFIG["MIN_MATCHES_TO_TRAIN"]:
        print(
            f"[DỪNG AN TOÀN] Số trận sạch hiện tại ({clean_match_cnt}) < ngưỡng huấn luyện tối thiểu "
            f"({CONFIG['MIN_MATCHES_TO_TRAIN']}). Đã bảo toàn checkpoint để chạy tiếp lần sau."
        )
        raise SystemExit(1)

    df.to_parquet(PARQUET_PATH, index=False)

    schema_info = {
        "extra_info_fields": sorted(extra_info_keys),
        "extra_participant_fields": sorted(extra_part_keys),
        "extra_unit_fields": sorted(extra_unit_keys),
        "augments_available": augments_non_empty_rows > 0,
        "augments_coverage_pct": round(100.0 * augments_non_empty_rows / max(len(df), 1), 2),
        # Báo cáo kiểm tra dữ liệu: bàn bị loại & ID Riot chưa khớp static_entities (cần chạy sync-cdragon)
        "short_boards_dropped": short_boards,
        "unresolved_ids": {k: [i for i, _ in v.most_common(10)] for k, v in unresolved.items() if v},
        "window_start": datetime.fromtimestamp(min(played_times) / 1000, timezone.utc).isoformat() if played_times else None,
        "window_end": datetime.fromtimestamp(max(played_times) / 1000, timezone.utc).isoformat() if played_times else None,
    }
    print(f"[Parquet] Đã xây dựng bảng {len(df):,} bàn cờ từ {df['match_id'].nunique():,} trận sạch.")
    print(f"[Schema Inspector] Phát hiện tự động: {json.dumps(schema_info, ensure_ascii=False)}")
    return df, schema_info, build_boards


DF_PARTICIPANTS, SCHEMA_DISCOVERY, BUILD_BOARDS = parse_matches_and_inspect_schema()

# Giải mã JSON 1 lần dùng chung cho cả 3.2 và 3.3
PARSED_UNITS: List[List[Dict[str, Any]]] = [json.loads(s) for s in DF_PARTICIPANTS["units_json"]]
PARSED_TRAITS: List[List[Dict[str, Any]]] = [json.loads(s) for s in DF_PARTICIPANTS["traits_json"]]
PARSED_AUGS: List[List[str]] = [json.loads(s) for s in DF_PARTICIPANTS["augments_json"]]


def build_fine_grained_features(
    df: pd.DataFrame,
    parsed_units: List[List[Dict[str, Any]]],
    parsed_traits: List[List[Dict[str, Any]]],
    parsed_augs: List[List[str]],
    catalog: StaticEntityCatalog,
) -> Tuple[sparse.csr_matrix, List[str], List[str]]:
    n_rows = len(df)
    min_feat_count = max(10, int(n_rows * CONFIG["MIN_FEATURE_FREQ_RATIO"]))
    min_pair_count = max(CONFIG["MIN_UNIT_ITEM_PAIR_COUNT"], int(n_rows * 0.002))

    # Lượt 1: Đếm tần suất để lọc đặc trưng thưa (chống bùng nổ chiều & overfit)
    feat_freq: Counter = Counter()
    pair_freq: Counter = Counter()

    for units, traits, augs in zip(parsed_units, parsed_traits, parsed_augs):
        for u in units:
            cid = u["cid"]
            feat_freq[f"unit_tier__{cid}"] += 1
            if u["items"]:
                feat_freq[f"unit_icnt__{cid}"] += 1
            for it in u["items"]:
                pair_freq[f"ui__{cid}::{it}"] += 1
        for t in traits:
            if t["tier_current"] > 0:
                feat_freq[f"trait_tier__{t['name']}"] += 1
                feat_freq[f"trait_style__{t['name']}"] += 1
        for slot_idx, aug in enumerate(augs[:3]):
            feat_freq[f"aug__{aug}"] += 1
            feat_freq[f"aug_s{slot_idx + 1}__{aug}"] += 1

    # Chọn danh sách cột hợp lệ
    dense_cols = [
        "level", "gold_left", "board_gold_value",
        "total_units", "total_board_slots",
        "cnt_3star", "cnt_4star", "cnt_high_cost", "cnt_ultra_cost",
        "cnt_item_completed", "cnt_item_emblem", "cnt_item_artifact",
        "cnt_item_radiant", "cnt_item_support", "cnt_item_special", "cnt_item_component",
        "active_traits_cnt", "max_trait_style", "vertical_ratio",
    ]

    # Kiểm tra xem static_entities có cung cấp stats trang bị không
    sample_item_stat_keys: Set[str] = set()
    for units in parsed_units[:500]:
        for u in units:
            for it in u["items"]:
                sample_item_stat_keys.update(catalog.get_item_stats(it).keys())
    stat_keys_sorted = sorted(sample_item_stat_keys)[:12]
    for sk in stat_keys_sorted:
        dense_cols.append(f"team_item_stat__{sk}")
        dense_cols.append(f"carry_item_stat__{sk}")

    # Bổ sung tự động các trường Extra (VD: encounter Mùa 19 nếu có)
    active_extra_features: List[str] = []
    extra_cols = [c for c in df.columns if c.startswith("extra_info__") or c.startswith("extra_part__")]
    extra_cat_vocab: Dict[str, List[str]] = {}
    extra_num_cols: List[str] = []
    for ec in extra_cols:
        nunique = df[ec].nunique(dropna=True)
        if nunique < 2:
            continue
        if pd.api.types.is_numeric_dtype(df[ec]):
            extra_num_cols.append(ec)
            dense_cols.append(ec)
            active_extra_features.append(ec)
        elif nunique <= 100:
            vals = [str(v) for v in df[ec].dropna().unique().tolist()]
            extra_cat_vocab[ec] = vals
            active_extra_features.append(ec)

    sparse_vocab: List[str] = sorted([k for k, c in feat_freq.items() if c >= min_feat_count])
    pair_vocab: List[str] = sorted([k for k, c in pair_freq.items() if c >= min_pair_count])
    extra_cat_cols: List[str] = [
        f"{ec}=={val}" for ec, vals in extra_cat_vocab.items() for val in vals
    ]

    all_feature_names = dense_cols + sparse_vocab + pair_vocab + extra_cat_cols
    col_to_idx = {name: i for i, name in enumerate(all_feature_names)}

    # Lượt 2: Xây dựng ma trận thưa CSR
    rows_idx: List[int] = []
    cols_idx: List[int] = []
    vals_arr: List[float] = []

    star_mult = {1: 1, 2: 3, 3: 9, 4: 27}
    levels = df["level"].to_numpy()
    golds = df["gold_left"].to_numpy()

    def add_val(r_i: int, col_name: str, val: float) -> None:
        if val == 0.0:
            return
        c_i = col_to_idx.get(col_name)
        if c_i is not None:
            rows_idx.append(r_i)
            cols_idx.append(c_i)
            vals_arr.append(float(val))

    for r_i in range(n_rows):
        units = parsed_units[r_i]
        traits = parsed_traits[r_i]
        augs = parsed_augs[r_i]

        add_val(r_i, "level", levels[r_i])
        add_val(r_i, "gold_left", golds[r_i])

        board_gold = 0.0
        total_slots = 0
        cnt_3s = 0
        cnt_4s = 0
        cnt_hi = 0
        cnt_ultra = 0
        item_cat_cnt: Counter = Counter()
        team_stats: defaultdict = defaultdict(float)

        best_carry_score = -1.0
        carry_stats: Dict[str, float] = {}

        for u in units:
            cid = u["cid"]
            tier = u["tier"]
            cost = catalog.get_champion_cost(cid, u["rarity"])
            slots = catalog.get_champion_slots(cid)
            icnt = len(u["items"])

            board_gold += cost * star_mult.get(tier, 1)
            total_slots += slots
            if tier == 3:
                cnt_3s += 1
            elif tier >= 4:
                cnt_4s += 1
            if cost >= 4:
                cnt_hi += 1
            if cost >= 5:
                cnt_ultra += 1

            add_val(r_i, f"unit_tier__{cid}", tier)
            if icnt > 0:
                add_val(r_i, f"unit_icnt__{cid}", icnt)

            u_stat_sum: defaultdict = defaultdict(float)
            for it in u["items"]:
                item_cat_cnt[catalog.classify_item(it)] += 1
                add_val(r_i, f"ui__{cid}::{it}", 1.0)
                if stat_keys_sorted:
                    st = catalog.get_item_stats(it)
                    for sk in stat_keys_sorted:
                        if sk in st:
                            team_stats[sk] += st[sk]
                            u_stat_sum[sk] += st[sk]

            c_score = icnt * 10.0 + cost * 2.0 + tier * 1.5
            if c_score > best_carry_score:
                best_carry_score = c_score
                carry_stats = dict(u_stat_sum)

        add_val(r_i, "board_gold_value", board_gold)
        add_val(r_i, "total_units", len(units))
        add_val(r_i, "total_board_slots", total_slots)
        add_val(r_i, "cnt_3star", cnt_3s)
        add_val(r_i, "cnt_4star", cnt_4s)
        add_val(r_i, "cnt_high_cost", cnt_hi)
        add_val(r_i, "cnt_ultra_cost", cnt_ultra)

        for cat_name in ["completed", "emblem", "artifact", "radiant", "support", "special", "component"]:
            add_val(r_i, f"cnt_item_{cat_name}", item_cat_cnt[cat_name])

        for sk in stat_keys_sorted:
            add_val(r_i, f"team_item_stat__{sk}", team_stats[sk])
            add_val(r_i, f"carry_item_stat__{sk}", carry_stats.get(sk, 0.0))

        active_traits = 0
        max_style = 0
        max_trait_units = 0
        for t in traits:
            if t["tier_current"] > 0:
                active_traits += 1
                max_style = max(max_style, t["style"])
                max_trait_units = max(max_trait_units, t["num_units"])
                add_val(r_i, f"trait_tier__{t['name']}", t["tier_current"])
                add_val(r_i, f"trait_style__{t['name']}", t["style"])

        add_val(r_i, "active_traits_cnt", active_traits)
        add_val(r_i, "max_trait_style", max_style)
        add_val(r_i, "vertical_ratio", max_trait_units / max(len(units), 1))

        for slot_idx, aug in enumerate(augs[:3]):
            add_val(r_i, f"aug__{aug}", 1.0)
            add_val(r_i, f"aug_s{slot_idx + 1}__{aug}", 1.0)

        for ec in extra_num_cols:
            v = df.iloc[r_i][ec]
            if pd.notna(v):
                add_val(r_i, ec, float(v))
        for ec in extra_cat_vocab:
            v = df.iloc[r_i][ec]
            if pd.notna(v):
                add_val(r_i, f"{ec}=={str(v)}", 1.0)

    X = sparse.csr_matrix(
        (np.array(vals_arr, dtype=np.float32), (rows_idx, cols_idx)),
        shape=(n_rows, len(all_feature_names)),
        dtype=np.float32,
    )
    print(f"[Features] Ma trận X: {X.shape[0]:,} bàn × {X.shape[1]:,} đặc trưng (độ dày: {100 * X.nnz / (X.shape[0] * X.shape[1]):.2f}%).")
    return X, all_feature_names, active_extra_features


X_SPARSE, FEATURE_NAMES, ACTIVE_EXTRA_FEATURES = build_fine_grained_features(
    DF_PARTICIPANTS, PARSED_UNITS, PARSED_TRAITS, PARSED_AUGS, CATALOG
)
SCHEMA_DISCOVERY["active_extra_features"] = ACTIVE_EXTRA_FEATURES


def train_lightgbm_cv(
    X: sparse.csr_matrix,
    df: pd.DataFrame,
    feature_names: List[str],
) -> Tuple[Dict[str, Any], Dict[str, Any], Dict[str, float], Dict[str, float]]:
    y_top4 = df["is_top4"].to_numpy()
    y_place = df["placement"].to_numpy(dtype=np.float32)
    groups = df["match_id"].to_numpy()

    n_splits = 5 if df["match_id"].nunique() >= 25 else 3
    sgkf = StratifiedGroupKFold(n_splits=n_splits)

    oof_top4_prob = np.zeros(len(df), dtype=np.float64)
    oof_place_pred = np.zeros(len(df), dtype=np.float64)
    shap_abs_sum = np.zeros(len(feature_names), dtype=np.float64)
    shap_pos_sum = np.zeros(len(feature_names), dtype=np.float64)
    shap_pos_cnt = np.zeros(len(feature_names), dtype=np.float64)

    clf_models = []
    reg_models = []

    clf_params = {
        "objective": "binary",
        "metric": "binary_logloss",
        "learning_rate": 0.03,
        "num_leaves": 31,
        "min_child_samples": max(20, min(60, len(df) // 400)),
        "subsample": 0.8,
        "subsample_freq": 1,
        "colsample_bytree": 0.7,
        "reg_alpha": 1.0,
        "reg_lambda": 5.0,
        "n_estimators": 1200,
        "random_state": CONFIG["RANDOM_SEED"],
        "n_jobs": -1,
        "verbose": -1,
    }
    reg_params = {**clf_params, "objective": "regression", "metric": "mae"}

    for fold, (tr_idx, va_idx) in enumerate(sgkf.split(X, y_top4, groups), 1):
        X_tr, X_va = X[tr_idx], X[va_idx]

        # Model A: Dự đoán xác suất Top 4
        clf = lgb.LGBMClassifier(**clf_params)
        clf.fit(
            X_tr, y_top4[tr_idx],
            eval_set=[(X_va, y_top4[va_idx])],
            callbacks=[lgb.early_stopping(50, verbose=False)],
        )
        oof_top4_prob[va_idx] = clf.predict_proba(X_va)[:, 1]
        clf_models.append(clf)

        # Tính SHAP trực tiếp bằng LightGBM pred_contrib (cột cuối là bias)
        raw_contribs = clf.predict(X_va, pred_contrib=True)
        contribs = (
            raw_contribs.toarray()[:, :-1]
            if sparse.issparse(raw_contribs)
            else np.asarray(raw_contribs)[:, :-1]
        )
        shap_abs_sum += np.abs(contribs).sum(axis=0).ravel()
        # Chỉ tính trung bình SHAP trên các bàn CÓ sự hiện diện của feature đó (> 0)
        present_mask = (X_va.toarray() > 0)
        shap_pos_sum += (contribs * present_mask).sum(axis=0).ravel()
        shap_pos_cnt += present_mask.sum(axis=0).ravel()

        # Model B: Dự đoán thứ hạng kỳ vọng (1..8)
        reg = lgb.LGBMRegressor(**reg_params)
        reg.fit(
            X_tr, y_place[tr_idx],
            eval_set=[(X_va, y_place[va_idx])],
            callbacks=[lgb.early_stopping(50, verbose=False)],
        )
        oof_place_pred[va_idx] = np.clip(reg.predict(X_va), 1.0, 8.0)
        reg_models.append(reg)

    metrics = {
        "cv_folds": n_splits,
        "top4_roc_auc": round(float(roc_auc_score(y_top4, oof_top4_prob)), 4),
        "top4_logloss": round(float(log_loss(y_top4, oof_top4_prob)), 4),
        "placement_mae": round(float(mean_absolute_error(y_place, oof_place_pred)), 4),
        "placement_rmse": round(float(math.sqrt(mean_squared_error(y_place, oof_place_pred))), 4),
        "feature_count": len(feature_names),
        "augments_available": SCHEMA_DISCOVERY["augments_available"],
    }

    mean_abs_shap = {
        fname: float(shap_abs_sum[i] / len(df))
        for i, fname in enumerate(feature_names)
    }
    mean_when_present_shap = {
        fname: float(shap_pos_sum[i] / max(shap_pos_cnt[i], 1.0))
        for i, fname in enumerate(feature_names)
    }

    print("\n=== KẾT QUẢ HUẤN LUYỆN LIGHTGBM (OUT-OF-FOLD GROUP CV) ===")
    print(json.dumps(metrics, indent=2, ensure_ascii=False))

    artifacts = {
        "clf_models": clf_models,
        "reg_models": reg_models,
        "feature_names": feature_names,
        "metrics": metrics,
        "set_number": ACTIVE_SET,
        "patch": ACTIVE_PATCH,
    }
    joblib.dump(artifacts, MODEL_ARTIFACT_PATH)
    return artifacts, metrics, mean_abs_shap, mean_when_present_shap


train_started = time.monotonic()
MODEL_ARTIFACTS, MODEL_METRICS, MEAN_ABS_SHAP, MEAN_PRESENT_SHAP = train_lightgbm_cv(
    X_SPARSE, DF_PARTICIPANTS, FEATURE_NAMES
)


# %%
# ==============================================================================
# CELL 4: CHECKPOINT 3.3 — GOM CỤM ĐỘI HÌNH (k-NN COSINE + LOUVAIN) & GỢI Ý BiS
# ==============================================================================
def display_trait_count(num_units: int, breakpoints: List[int]) -> int:
    """Mốc tộc/hệ đang kích hoạt thay vì số tướng thô (7 tướng ở tộc 2/4/6 -> 6, không vượt mốc tối đa)."""
    reached = [b for b in breakpoints if b <= num_units]
    return max(reached) if reached else num_units


def round_to_stage(last_round: float) -> Optional[str]:
    """Riot last_round đếm từ 1: Giai đoạn 1 có 4 vòng, mỗi giai đoạn sau 7 vòng (33 -> '6-1')."""
    r = int(round(last_round))
    if r <= 0:
        return None
    if r <= 4:
        return f"1-{r}"
    return f"{2 + (r - 5) // 7}-{(r - 5) % 7 + 1}"


def compute_difficulty(
    avg_level: float,
    avg_board_gold: float,
    high_cost_share: float,
    emblem_rate: float,
    three_star_rate: float,
    placement_std: float,
) -> Dict[str, Any]:
    """Độ khó 0–100 từ dữ liệu trận thật; mỗi yếu tố chuẩn hóa về 0–1 rồi nhân trọng số (tổng trọng số = 1)."""
    factors = [
        ("avg_level", avg_level, (avg_level - 7.5) / 1.5, 0.25),            # cấp 7.5 -> 9.0
        ("avg_board_gold", avg_board_gold, (avg_board_gold - 35.0) / 50.0, 0.20),
        ("high_cost_share", high_cost_share, high_cost_share / 40.0, 0.15),  # % tướng 5–7 vàng / mở khóa
        ("placement_std", placement_std, (placement_std - 1.8) / 0.7, 0.20),  # hạng càng phân tán càng khó cầm
        ("emblem_rate", emblem_rate, emblem_rate / 50.0, 0.10),
        ("three_star_rate", three_star_rate, three_star_rate / 60.0, 0.10),
    ]
    scored = [(key, value, max(0.0, min(1.0, norm)) * weight) for key, value, norm, weight in factors]
    score = int(round(100 * sum(points for _, _, points in scored)))
    level = "easy" if score < 40 else "medium" if score < 65 else "hard"
    reasons = [
        {"key": key, "value": round(float(value), 2)}
        for key, value, _ in sorted(scored, key=lambda f: f[2], reverse=True)[:3]
    ]
    return {"level": level, "score": score, "reasons": reasons}


# Lối chơi -> (nhãn guide_notes.playstyle web đang hiểu, guide_notes.category cho bộ lọc trang chủ)
PLAYSTYLE_TAGS: Dict[str, Tuple[str, Optional[str]]] = {
    "slow_roll_1g": ("Slow Roll Lvl 5", "reroll_1g"),
    "slow_roll_2g": ("Slow Roll Lvl 6", "reroll_2g"),
    "slow_roll_3g": ("Slow Roll Lvl 7", "reroll_3g"),
    "fast_8": ("Fast 8", "fast_8"),
    "fast_9": ("Fast 9", "exodia_9_10"),
    "flex": ("Flex", None),
}


def classify_playstyle(carry_cost: int, carry_three_star_rate: float, avg_level: float, avg_high_cost_units: float) -> str:
    if 1 <= carry_cost <= 3 and carry_three_star_rate >= 45.0:
        return f"slow_roll_{carry_cost}g"
    if avg_level >= 8.7 or avg_high_cost_units >= 3.0:
        return "fast_9"
    if avg_level >= 7.8:
        return "fast_8"
    return "flex"


def assign_comp_tiers(comps: List[Dict[str, Any]], spicy_min_games: int) -> None:
    """S/A/B/C/D theo phân vị Bayesian Avg; Spicy = tỷ lệ chọn <= 1/2 trung vị nhưng hiệu quả hạng A, đủ mẫu."""
    if not comps:
        return
    scores = np.array([c["bayesian_avg_placement"] for c in comps], dtype=np.float64)
    q15, q40, q65, q85 = np.quantile(scores, [0.15, 0.40, 0.65, 0.85])
    median_play = float(np.median([c["play_rate"] for c in comps]))
    for c in comps:
        s = c["bayesian_avg_placement"]
        if s <= q15 and c["top4_rate"] >= 52.0:
            c["tier"] = "S"
        elif s <= q40:
            c["tier"] = "A"
        elif s <= q65:
            c["tier"] = "B"
        elif s <= q85:
            c["tier"] = "C"
        else:
            c["tier"] = "D"
        if c["tier"] == "A" and c["play_rate"] <= 0.5 * median_play and c["games_count"] >= spicy_min_games:
            c["tier"] = "Spicy"


def attach_trends(comps: List[Dict[str, Any]], previous_comps: List[Any]) -> None:
    """Biến động so với snapshot trước (cùng chữ ký đội hình); None nếu là đội hình mới."""
    prev = {c.get("comp_signature"): c for c in previous_comps if isinstance(c, dict)}
    for c in comps:
        old = prev.get(c["comp_signature"])
        try:
            c["trend"] = None if not old else {
                "avg_placement_delta": round(c["avg_placement"] - float(old["avg_placement"]), 2),
                "play_rate_delta": round(c["play_rate"] - float(old["play_rate"]), 2),
            }
        except (KeyError, TypeError, ValueError):
            c["trend"] = None


def entity_telemetry_tier(avg_placement: float, games: int) -> str:
    """Bản Python của calculateEntityTelemetryTier (scripts/crawl-meta.ts) để web hiển thị nhất quán."""
    smoothed = (games * avg_placement + 8 * 4.5) / (games + 8) if games > 0 else 4.5
    if games >= 5 and smoothed <= 4.22:
        return "S"
    if games >= 5 and smoothed <= 4.40:
        return "A"
    if smoothed <= 4.56:
        return "B"
    if smoothed <= 4.74:
        return "C"
    return "D"


def _acc_add(store: Dict[Any, List[float]], key: Any, placement: float) -> None:
    acc = store.get(key)
    if acc is None:
        acc = store[key] = [0, 0.0, 0, 0]
    acc[0] += 1
    acc[1] += placement
    acc[2] += placement <= 4
    acc[3] += placement == 1


def build_entity_telemetry(
    df: pd.DataFrame,
    parsed_units: List[List[Dict[str, Any]]],
    parsed_traits: List[List[Dict[str, Any]]],
    parsed_augs: List[List[str]],
    catalog: StaticEntityCatalog,
    set_id: str,
    patch: str,
    m_relation: int,
) -> List[Dict[str, Any]]:
    """Chỉ số Tướng / Trang bị / Tộc-Hệ / Lõi nâng cấp cho bảng entity_telemetry, kèm Top 3 quan hệ theo Bayesian Delta."""
    placements = df["placement"].to_numpy()
    n_boards = max(len(df), 1)
    acc: Dict[Tuple[str, str], List[float]] = {}
    pairs: Dict[Tuple[str, str], Dict[str, List[float]]] = defaultdict(dict)

    for idx, (units, traits, augs) in enumerate(zip(parsed_units, parsed_traits, parsed_augs)):
        p = float(placements[idx])
        unit_ids: Set[str] = set()
        item_ids: Set[str] = set()
        unit_items: Set[Tuple[str, str]] = set()
        for u in units:
            uid = catalog.canonical_id(u["cid"], "champion")
            unit_ids.add(uid)
            for it in u["items"]:
                iid = catalog.canonical_id(it, "item")
                item_ids.add(iid)
                if catalog.classify_item(it) != "component":
                    unit_items.add((uid, iid))
        trait_ids = {catalog.canonical_id(t["name"], "trait") for t in traits if t["tier_current"] > 0 and t["style"] > 0}
        aug_ids = {catalog.canonical_id(a, "augment") for a in augs}

        for uid in unit_ids:
            _acc_add(acc, ("unit", uid), p)
        for iid in item_ids:
            _acc_add(acc, ("item", iid), p)
        for uid, iid in unit_items:
            _acc_add(pairs[("unit", uid)], iid, p)
            _acc_add(pairs[("item", iid)], uid, p)
        for kind, ids in (("trait", trait_ids), ("augment", aug_ids)):
            for eid in ids:
                _acc_add(acc, (kind, eid), p)
                for uid in unit_ids:
                    _acc_add(pairs[(kind, eid)], uid, p)

    relation_kind = {"unit": "item", "item": "champion", "trait": "champion", "augment": "champion"}
    rows: List[Dict[str, Any]] = []
    seen_ids: Set[str] = set()
    for (etype, eid), (n, total, top4, wins) in sorted(acc.items(), key=lambda kv: -kv[1][0]):
        if eid in seen_ids:  # Khóa chính (id, set_id): một ID chỉ được ghi một lần
            continue
        seen_ids.add(eid)
        avg = total / n
        candidates = []
        for rid, (rn, rtotal, rtop4, rwins) in pairs.get((etype, eid), {}).items():
            if rn < max(3, int(n * 0.03)):
                continue
            r_avg = rtotal / rn
            delta = (rn * r_avg + m_relation * avg) / (rn + m_relation) - avg
            candidates.append((delta, rid, rn, r_avg, rtop4, rwins))
        candidates.sort()
        kind = relation_kind[etype]
        rows.append({
            "id": eid,
            "set_id": set_id,
            "patch": patch,
            "entity_type": etype,
            "games_count": int(n),
            "avg_placement": round(avg, 2),
            "top4_rate": round(top4 / n * 100, 2),
            "win_rate": round(wins / n * 100, 2),
            "pick_rate": round(min(n / n_boards * 100, 100.0), 2),
            "tier": entity_telemetry_tier(avg, int(n)),
            "top_relations": [
                {
                    "id": rid,
                    "name": catalog.get_display_name(rid, kind, "vi"),
                    "name_en": catalog.get_display_name(rid, kind, "en"),
                    "icon_url": catalog.get_icon(rid, kind),
                    "games_count": int(rn),
                    "avg_placement": round(r_avg, 2),
                    "top4_rate": round(rtop4 / rn * 100, 2),
                    "win_rate": round(rwins / rn * 100, 2),
                    "delta": round(delta, 3),
                }
                for delta, rid, rn, r_avg, rtop4, rwins in candidates[:3]
            ],
        })
    return rows


def compute_top_champions_insights(
    df: pd.DataFrame,
    parsed_units: List[List[Dict[str, Any]]],
    mean_abs_shap: Dict[str, float],
    mean_present_shap: Dict[str, float],
) -> List[Dict[str, Any]]:
    unit_places: defaultdict = defaultdict(list)
    placements = df["placement"].to_numpy()
    total_boards = len(df)

    for idx, units in enumerate(parsed_units):
        seen_in_board = set()
        for u in units:
            cid = u["cid"]
            if cid not in seen_in_board:
                seen_in_board.add(cid)
                unit_places[cid].append(placements[idx])

    results = []
    min_games = max(10, int(total_boards * 0.005))
    for cid, plist in unit_places.items():
        if len(plist) < min_games:
            continue
        arr = np.array(plist, dtype=np.float32)
        shap_imp = (
            mean_abs_shap.get(f"unit_tier__{cid}", 0.0)
            + mean_abs_shap.get(f"unit_icnt__{cid}", 0.0)
        )
        shap_dir = mean_present_shap.get(f"unit_tier__{cid}", 0.0)
        results.append({
            "character_id": cid,
            "name_vi": CATALOG.get_display_name(cid, "champion", "vi"),
            "name_en": CATALOG.get_display_name(cid, "champion", "en"),
            "importance": round(shap_imp * 100.0, 3),
            "shap_impact": round(shap_dir, 4),
            "top4_rate": round(float((arr <= 4).mean() * 100.0), 1),
            "win_rate": round(float((arr == 1).mean() * 100.0), 1),
            "avg_placement": round(float(arr.mean()), 2),
            "pick_rate": round(float(len(arr) / total_boards * 100.0), 2),
            "games_count": int(len(arr)),
        })

    # Xếp hạng ưu tiên tướng có tác động dương mạnh + hạng trung bình tốt
    results.sort(key=lambda x: (x["shap_impact"] > 0, x["importance"]), reverse=True)
    return results[: CONFIG["TOP_CHAMPIONS_LIMIT"]]


TANK_ITEM_KEYWORDS: Tuple[str, ...] = (
    "warmog", "gargoyle", "bramble", "dragonclaw", "dragonsclaw",
    "sunfire", "redemption", "steadfast", "evenshroud", "crownguard", "protectorsvow",
)
DAMAGE_ITEM_KEYWORDS: Tuple[str, ...] = (
    "infinityedge", "jeweledgauntlet", "guinsoo", "rabadon", "bloodthirster",
    "giantslayer", "lastwhisper", "archangel", "shojin", "nashor", "hextechgunblade",
    "deathblade", "titansresolve", "handofjustice", "runaanshurricane", "statikk",
)
ALL_CLUSTERS: List[Dict[str, Any]] = []
ALL_CLUSTER_INDICES: Dict[str, List[int]] = {}


def classify_item(item_id: str, catalog: StaticEntityCatalog) -> str:
    """Phân loại trang bị thành 'tank' | 'damage' | 'other' dựa trên stats trong catalog rồi fallback từ khóa."""
    low = str(item_id or "").lower()
    if not low or "quicksilver" in low:
        return "other"
    cat = catalog.classify_item(item_id)
    if cat in ("component", "emblem", "support", "special"):
        return "other"

    tank_hits = 0
    dmg_hits = 0
    numeric_stats = catalog.get_item_stats(item_id)
    for k, val in numeric_stats.items():
        if val <= 0:
            continue
        if any(t in k for t in ("armor", "magicresist", "mr", "health", "hp")):
            tank_hits += 1
        elif any(d in k for d in ("attackdamage", "abilitypower", "attackspeed", "crit", "damageamp", "ad", "ap")):
            dmg_hits += 1

    meta = catalog.get(item_id, "item")
    if meta:
        bonuses: List[str] = []
        if isinstance(meta.get("stats"), dict) and isinstance(meta["stats"].get("statBonuses"), list):
            bonuses.extend(str(b) for b in meta["stats"]["statBonuses"])
        if isinstance(meta.get("mechanics"), dict) and isinstance(meta["mechanics"].get("stat_bonuses_en"), list):
            bonuses.extend(str(b) for b in meta["mechanics"]["stat_bonuses_en"])
        for b in bonuses:
            bl = b.lower()
            if any(t in bl for t in ("armor", "magic resist", "health", "giáp", "kháng phép", "máu")):
                tank_hits += 1
            if any(d in bl for d in ("attack damage", "ability power", "attack speed", "crit", "damage amp",
                                     "smck", "sức mạnh công kích", "sức mạnh phép thuật", "tốc độ đánh", "chí mạng", "khuếch đại")):
                dmg_hits += 1

    if tank_hits > 0 and dmg_hits == 0:
        return "tank"
    if dmg_hits > 0 and tank_hits == 0:
        return "damage"
    if any(k in low for k in TANK_ITEM_KEYWORDS):
        return "tank"
    if any(k in low for k in DAMAGE_ITEM_KEYWORDS):
        return "damage"
    if tank_hits > dmg_hits:
        return "tank"
    if dmg_hits > tank_hits:
        return "damage"
    return "other"


def is_artifact_item(item_id: str, catalog: StaticEntityCatalog) -> bool:
    return catalog.classify_item(item_id) == "artifact"


def is_hero_augment(aug_id: str, catalog: StaticEntityCatalog) -> bool:
    meta = catalog.get(aug_id, "augment")
    if meta:
        mech = meta.get("mechanics") if isinstance(meta.get("mechanics"), dict) else {}
        if mech.get("isHeroAugment") or mech.get("is_hero_augment"):
            return True
        if getattr(catalog, "has_hero_augment_flags", False):
            return False
    return "hero" in str(aug_id or "").lower()


def comps_overlap(
    a_units: List[Dict[str, Any]],
    b_units: List[Dict[str, Any]],
    min_shared: int = 6,
    catalog: Optional[StaticEntityCatalog] = None,
) -> bool:
    """True nếu mọi chủ lực của a đều có trong b và hai đội hình chung >= min_shared tướng."""
    def _unit_id(u: Dict[str, Any]) -> str:
        raw = str(u.get("character_id") or u.get("champion_id") or "").strip()
        if not raw:
            return ""
        if catalog is not None:
            raw = catalog.canonical_id(raw, "champion")
        return raw.lower()

    a_ids = {_unit_id(u) for u in a_units if _unit_id(u)}
    b_ids = {_unit_id(u) for u in b_units if _unit_id(u)}
    a_carries = {
        _unit_id(u) for u in a_units
        if _unit_id(u) and (u.get("role") == "carry" or u.get("is_carry"))
    }
    return a_carries.issubset(b_ids) and len(a_ids & b_ids) >= min_shared


def summarize_board_group(
    indices: List[int],
    df: pd.DataFrame,
    parsed_units: List[List[Dict[str, Any]]],
    parsed_traits: List[List[Dict[str, Any]]],
    parsed_augs: List[List[str]],
    catalog: StaticEntityCatalog,
    total_boards: int,
    *,
    precomputed: Optional[Dict[str, Any]] = None,
    min_core_units: int = 5,
) -> Optional[Dict[str, Any]]:
    """Tổng hợp một tập bàn cờ thành dict đội hình đầy đủ (dùng chung cho clustering và Peak detectors)."""
    c_size = len(indices)
    if c_size == 0 or total_boards <= 0:
        return None
    idx_arr = np.asarray(indices)
    if precomputed is not None:
        placements = precomputed["placements"]
        levels = precomputed["levels"]
        last_rounds = precomputed["last_rounds"]
        damages = precomputed["damages"]
        board_regions = precomputed["board_regions"]
        match_ids = precomputed["match_ids"]
        board_gold = precomputed["board_gold"]
        unit_counts = precomputed["unit_counts"]
        high_cost_units = precomputed["high_cost_units"]
        has_three_star = precomputed["has_three_star"]
        has_emblem = precomputed["has_emblem"]
    else:
        n_rows = len(df)
        star_mult = {1: 1, 2: 3, 3: 9, 4: 27}
        placements = df["placement"].to_numpy(dtype=np.float32)
        levels = df["level"].to_numpy(dtype=np.float64)
        last_rounds = df["last_round"].to_numpy(dtype=np.float64)
        damages = df["damage"].to_numpy(dtype=np.float64) if "damage" in df else np.zeros(n_rows)
        board_regions = df["region"].to_numpy() if "region" in df else np.full(n_rows, CONFIG.get("PLATFORM_REGION", "vn2"))
        match_ids = df["match_id"].to_numpy()
        board_gold = np.zeros(n_rows)
        unit_counts = np.zeros(n_rows)
        high_cost_units = np.zeros(n_rows)
        has_three_star = np.zeros(n_rows, dtype=bool)
        has_emblem = np.zeros(n_rows, dtype=bool)
        for r_i in indices:
            units = parsed_units[r_i]
            unit_counts[r_i] = len(units)
            for u in units:
                cost = catalog.get_champion_cost(u["cid"], u["rarity"])
                board_gold[r_i] += cost * star_mult.get(u["tier"], 1)
                has_three_star[r_i] |= u["tier"] >= 3
                has_emblem[r_i] |= any(catalog.classify_item(it) == "emblem" for it in u["items"])
                if cost >= 5 or catalog.is_unlockable(u["cid"]):
                    high_cost_units[r_i] += 1

    m_comp = CONFIG.get("BAYESIAN_M_COMP", 30)
    m_item = CONFIG.get("BAYESIAN_M_ITEM", 15)
    c_places = placements[idx_arr]
    avg_place = float(c_places.mean())
    top4_rate = float((c_places <= 4).mean() * 100.0)
    win_rate = float((c_places == 1).mean() * 100.0)
    play_rate = float(c_size / total_boards * 100.0)
    bayes_avg = (c_size * avg_place + m_comp * 4.5) / (c_size + m_comp)
    avg_level = float(levels[idx_arr].mean())
    avg_board_gold = float(board_gold[idx_arr].mean())
    high_cost_share = float((high_cost_units[idx_arr] / np.maximum(unit_counts[idx_arr], 1)).mean() * 100.0)
    emblem_rate = float(has_emblem[idx_arr].mean() * 100.0)
    board_three_star_rate = float(has_three_star[idx_arr].mean() * 100.0)
    placement_std = float(c_places.std())
    avg_last_round = float(last_rounds[idx_arr].mean())
    same_match = Counter(match_ids[i] for i in indices)
    contested_rate = float(np.mean([same_match[match_ids[i]] > 1 for i in indices]) * 100.0)

    # Thống kê từng tướng trong cụm
    u_count: Counter = Counter()
    u_stars: defaultdict = defaultdict(list)
    u_icnts: defaultdict = defaultdict(list)
    u_places: defaultdict = defaultdict(list)
    u_item_places: defaultdict = defaultdict(lambda: defaultdict(list))
    u_rarities: Dict[str, int] = {}

    t_active_cnt: Counter = Counter()
    t_tiers: defaultdict = defaultdict(list)
    t_units_num: defaultdict = defaultdict(list)
    t_styles: defaultdict = defaultdict(list)

    aug_places: defaultdict = defaultdict(list)

    for idx in indices:
        p_val = float(placements[idx])
        for u in parsed_units[idx]:
            cid = u["cid"]
            u_count[cid] += 1
            u_stars[cid].append(u["tier"])
            u_icnts[cid].append(len(u["items"]))
            u_places[cid].append(p_val)
            u_rarities[cid] = u["rarity"]
            # Đếm mỗi loại trang bị tối đa 1 lần/tướng/trận khi tính Delta để tránh lặp
            for it in set(u["items"]):
                if catalog.classify_item(it) != "component":
                    u_item_places[cid][it].append(p_val)

        for t in parsed_traits[idx]:
            if t["tier_current"] > 0:
                tn = t["name"]
                t_active_cnt[tn] += 1
                t_tiers[tn].append(t["tier_current"])
                t_units_num[tn].append(t["num_units"])
                t_styles[tn].append(t["style"])

        for aug in set(parsed_augs[idx]):
            aug_places[aug].append(p_val)

    # Chọn khung 8–9 tướng cốt lõi
    ranked_units = sorted(u_count.items(), key=lambda x: x[1], reverse=True)
    core_units_raw = []
    for cid, cnt in ranked_units:
        freq = cnt / c_size
        if len(core_units_raw) >= 9 or (len(core_units_raw) >= 8 and freq < 0.35) or freq < 0.22:
            break
        stars_arr = np.array(u_stars[cid], dtype=np.float32)
        icnts_arr = np.array(u_icnts[cid], dtype=np.float32)
        u_avg_place = float(np.mean(u_places[cid]))
        cost = catalog.get_champion_cost(cid, u_rarities.get(cid, 0))

        # Tính Top 3 BiS theo Bayesian Delta (delta càng âm càng tốt)
        min_item_samples = max(6, int(cnt * 0.05))
        bis_candidates = []
        for it_id, it_plist in u_item_places[cid].items():
            if len(it_plist) < min_item_samples:
                continue
            it_raw_avg = float(np.mean(it_plist))
            it_bayes_avg = (len(it_plist) * it_raw_avg + m_item * u_avg_place) / (len(it_plist) + m_item)
            delta = it_bayes_avg - u_avg_place
            bis_candidates.append({
                "item_id": it_id,
                "name_vi": catalog.get_display_name(it_id, "item", "vi"),
                "category": catalog.classify_item(it_id),
                "delta": round(delta, 3),
                "avg_placement": round(it_raw_avg, 2),
                "games": int(len(it_plist)),
            })
        bis_candidates.sort(key=lambda x: x["delta"])

        core_units_raw.append({
            "character_id": cid,
            "name_vi": catalog.get_display_name(cid, "champion", "vi"),
            "name_en": catalog.get_display_name(cid, "champion", "en"),
            "cost": cost,
            "play_rate_in_comp": round(freq * 100.0, 1),
            "avg_star": round(float(stars_arr.mean()), 2),
            "three_star_rate": round(float((stars_arr >= 3).mean() * 100.0), 1),
            "avg_items": round(float(icnts_arr.mean()), 2),
            "role": "support",
            "bis_items": bis_candidates[:3],
        })

    if len(core_units_raw) < min_core_units:
        return None

    # Tự động gán vai trò Carry (1-2 tướng) & Tank (1 tướng) dựa trên mật độ đồ & loại đồ
    sorted_by_items = sorted(core_units_raw, key=lambda u: (u["avg_items"], u["cost"]), reverse=True)
    carry_assigned = 0
    tank_assigned = False
    for u in sorted_by_items:
        if u["avg_items"] < 1.0:
            break
        top_item_str = " ".join(it["item_id"].lower() for it in u["bis_items"])
        is_tank_build = any(k in top_item_str for k in TANK_ITEM_KEYWORDS)
        if is_tank_build and not tank_assigned:
            u["role"] = "tank"
            tank_assigned = True
        elif carry_assigned < 2:
            u["role"] = "carry"
            carry_assigned += 1
        elif not tank_assigned:
            u["role"] = "tank"
            tank_assigned = True

    # Mốc Tộc/Hệ cốt lõi: hiển thị mốc đang kích hoạt, chặn số đơn vị vượt mốc tối đa của tộc
    core_traits = []
    for tn, tcnt in t_active_cnt.most_common():
        if tcnt / c_size < 0.35:
            continue
        raw_units = int(round(float(np.median(t_units_num[tn]))))
        core_traits.append({
            "trait_id": tn,
            "name_vi": catalog.get_display_name(tn, "trait", "vi"),
            "name_en": catalog.get_display_name(tn, "trait", "en"),
            "tier_current": int(round(float(np.median(t_tiers[tn])))),
            "num_units": display_trait_count(raw_units, catalog.get_trait_breakpoints(tn)),
            "style": int(round(float(np.median(t_styles[tn])))),
            "active_rate": round(tcnt / c_size * 100.0, 1),
        })
    core_traits.sort(key=lambda x: (x["style"], x["num_units"], x["active_rate"]), reverse=True)

    # Lõi nâng cấp tốt nhất (chỉ khi Match-v1 thật sự trả `augments`)
    best_augments = []
    if SCHEMA_DISCOVERY.get("augments_available"):
        min_aug_n = max(5, int(c_size * 0.04))
        for aug_id, aplist in aug_places.items():
            if len(aplist) < min_aug_n:
                continue
            a_raw = float(np.mean(aplist))
            a_bayes = (len(aplist) * a_raw + 10 * avg_place) / (len(aplist) + 10)
            best_augments.append({
                "augment_id": aug_id,
                "name_vi": catalog.get_display_name(aug_id, "augment", "vi"),
                "name_en": catalog.get_display_name(aug_id, "augment", "en"),
                "delta": round(a_bayes - avg_place, 3),
                "avg_placement": round(a_raw, 2),
                "games": int(len(aplist)),
            })
        best_augments.sort(key=lambda x: x["delta"])
        best_augments = best_augments[:5]

    # Chữ ký & Tên tự động Set-Agnostic
    key_units = sorted([u["character_id"] for u in sorted_by_items[:3]])
    comp_sig = hashlib.md5("|".join(key_units).encode("utf-8")).hexdigest()[:12]
    lead = next((u for u in core_units_raw if u["role"] == "carry"), core_units_raw[0])
    lead_trait_vi = core_traits[0]["name_vi"] if core_traits else "Flex"
    lead_trait_en = core_traits[0]["name_en"] if core_traits else "Flex"
    auto_name = lead["name_vi"] if lead_trait_vi.lower() in lead["name_vi"].lower() else f"{lead_trait_vi} {lead['name_vi']}"
    auto_name_en = lead["name_en"] if lead_trait_en.lower() in lead["name_en"].lower() else f"{lead_trait_en} {lead['name_en']}"

    playstyle = classify_playstyle(
        int(lead["cost"]), float(lead["three_star_rate"]), avg_level, float(high_cost_units[idx_arr].mean())
    )

    return {
        "comp_signature": comp_sig,
        "name": auto_name,
        "name_en": auto_name_en,
        "tier": "B",
        "games_count": int(c_size),
        "play_rate": round(play_rate, 2),
        "avg_placement": round(avg_place, 2),
        "bayesian_avg_placement": round(bayes_avg, 3),
        "top4_rate": round(top4_rate, 1),
        "win_rate": round(win_rate, 1),
        "placement_dist": [round(float((c_places == p).mean() * 100.0), 1) for p in range(1, 9)],
        "placement_std": round(placement_std, 3),
        "avg_level": round(avg_level, 2),
        "avg_board_gold": round(avg_board_gold, 1),
        "avg_last_round": round(avg_last_round, 1),
        "avg_elimination_stage": round_to_stage(avg_last_round),
        "avg_damage_to_players": round(float(damages[idx_arr].mean()), 1),
        "three_star_rate": round(board_three_star_rate, 1),
        "emblem_rate": round(emblem_rate, 1),
        "high_cost_share": round(high_cost_share, 1),
        "contested_rate": round(contested_rate, 1),
        "regions": sorted({str(r) for r in board_regions[idx_arr] if r}),
        "playstyle": playstyle,
        "difficulty": compute_difficulty(
            avg_level, avg_board_gold, high_cost_share, emblem_rate, board_three_star_rate, placement_std
        ),
        "core_traits": core_traits[:6],
        "core_units": core_units_raw,
        "best_augments": best_augments,
    }


def cluster_meta_comps(
    df: pd.DataFrame,
    parsed_units: List[List[Dict[str, Any]]],
    parsed_traits: List[List[Dict[str, Any]]],
    parsed_augs: List[List[str]],
    catalog: StaticEntityCatalog,
) -> List[Dict[str, Any]]:
    global ALL_CLUSTERS, ALL_CLUSTER_INDICES
    n_rows = len(df)
    placements = df["placement"].to_numpy(dtype=np.float32)

    # 1. Tạo vector đặc trưng đội hình có trọng số (Ưu tiên tướng đắt tiền, sao cao, cầm đồ + mốc tộc hệ)
    token_to_idx: Dict[str, int] = {}
    rows_i, cols_i, vals_i = [], [], []

    def get_tok(tok: str) -> int:
        if tok not in token_to_idx:
            token_to_idx[tok] = len(token_to_idx)
        return token_to_idx[tok]

    for r_i, (units, traits) in enumerate(zip(parsed_units, parsed_traits)):
        for u in units:
            cid = u["cid"]
            cost = catalog.get_champion_cost(cid, u["rarity"])
            tier = u["tier"]
            icnt = min(len(u["items"]), 3)
            weight = (cost ** 1.15) * (1.0 + 0.35 * (tier - 1)) * (1.0 + 0.45 * icnt)
            rows_i.append(r_i)
            cols_i.append(get_tok(f"U::{cid}"))
            vals_i.append(weight)
        for t in traits:
            if t["tier_current"] > 0:
                weight = 1.5 * t["tier_current"] + 1.0 * t["style"]
                rows_i.append(r_i)
                cols_i.append(get_tok(f"T::{t['name']}"))
                vals_i.append(weight)

    X_comp = sparse.csr_matrix(
        (np.array(vals_i, dtype=np.float32), (rows_i, cols_i)),
        shape=(n_rows, len(token_to_idx)),
    )
    X_norm = normalize(X_comp, norm="l2")

    # 2. Dựng đồ thị k-NN Cosine Similarity & Gom cụm bằng Louvain
    k = min(CONFIG["KNN_NEIGHBORS"], max(5, n_rows - 1))
    nn = NearestNeighbors(n_neighbors=k, metric="cosine", algorithm="brute", n_jobs=-1)
    nn.fit(X_norm)
    # Keep the pairwise distance matrix bounded even for 80,000 boards.
    from sklearn import config_context
    with config_context(working_memory=256):
        distances, indices = nn.kneighbors(X_norm)

    G = nx.Graph()
    G.add_nodes_from(range(n_rows))
    sim_thresh = CONFIG["KNN_SIM_THRESHOLD"]
    for i in range(n_rows):
        for dist, j in zip(distances[i], indices[i]):
            if i == j:
                continue
            sim = 1.0 - float(dist)
            if sim >= sim_thresh:
                G.add_edge(i, int(j), weight=sim)

    communities = nx.community.louvain_communities(
        G, weight="weight", resolution=CONFIG["LOUVAIN_RESOLUTION"], seed=CONFIG["RANDOM_SEED"]
    )
    min_cluster_size = max(15, int(n_rows * 0.004))
    valid_clusters = [sorted(list(c)) for c in communities if len(c) >= min_cluster_size]
    valid_clusters.sort(key=len, reverse=True)
    print(f"[Clustering] Tách được {len(valid_clusters)} cụm đội hình rõ ràng (ngưỡng >= {min_cluster_size} bàn/cụm).")

    # 3. Chỉ số từng bàn dùng chung cho mọi cụm (Match-v1 có thật: level, last_round, damage, units, items)
    star_mult = {1: 1, 2: 3, 3: 9, 4: 27}
    levels = df["level"].to_numpy(dtype=np.float64)
    last_rounds = df["last_round"].to_numpy(dtype=np.float64)
    damages = df["damage"].to_numpy(dtype=np.float64) if "damage" in df else np.zeros(n_rows)
    board_regions = df["region"].to_numpy() if "region" in df else np.full(n_rows, CONFIG["PLATFORM_REGION"])
    match_ids = df["match_id"].to_numpy()
    board_gold = np.zeros(n_rows)
    unit_counts = np.zeros(n_rows)
    high_cost_units = np.zeros(n_rows)
    has_three_star = np.zeros(n_rows, dtype=bool)
    has_emblem = np.zeros(n_rows, dtype=bool)
    for r_i, units in enumerate(parsed_units):
        unit_counts[r_i] = len(units)
        for u in units:
            cost = catalog.get_champion_cost(u["cid"], u["rarity"])
            board_gold[r_i] += cost * star_mult.get(u["tier"], 1)
            has_three_star[r_i] |= u["tier"] >= 3
            has_emblem[r_i] |= any(catalog.classify_item(it) == "emblem" for it in u["items"])
            if cost >= 5 or catalog.is_unlockable(u["cid"]):
                high_cost_units[r_i] += 1

    precomputed = {
        "placements": placements,
        "levels": levels,
        "last_rounds": last_rounds,
        "damages": damages,
        "board_regions": board_regions,
        "match_ids": match_ids,
        "board_gold": board_gold,
        "unit_counts": unit_counts,
        "high_cost_units": high_cost_units,
        "has_three_star": has_three_star,
        "has_emblem": has_emblem,
    }

    # 4. Tổng hợp toàn bộ cụm hợp lệ để CELL 5B không bỏ sót hidden gems dưới Top 30
    tracked_limit = CONFIG["TOP_COMPS_LIMIT"] * 2
    tracked_out: List[Dict[str, Any]] = []
    all_out: List[Dict[str, Any]] = []
    all_indices_by_sig: Dict[str, List[int]] = {}

    for ci, cluster_indices in enumerate(valid_clusters):
        comp_dict = summarize_board_group(
            cluster_indices, df, parsed_units, parsed_traits, parsed_augs, catalog, n_rows,
            precomputed=precomputed, min_core_units=5,
        )
        if comp_dict is None:
            continue
        all_out.append((comp_dict, cluster_indices))
        if ci < tracked_limit:
            tracked_out.append(comp_dict)

    all_out.sort(key=lambda pair: pair[0]["bayesian_avg_placement"])
    all_unique_sigs: Set[str] = set()
    ALL_CLUSTERS = []
    ALL_CLUSTER_INDICES = {}
    for comp_dict, cluster_indices in all_out:
        sig = comp_dict["comp_signature"]
        if sig in all_unique_sigs:
            continue
        all_unique_sigs.add(sig)
        ALL_CLUSTERS.append(comp_dict)
        ALL_CLUSTER_INDICES[sig] = cluster_indices

    # Sắp xếp theo Bayesian Avg Placement rồi phân 6 hạng S / A / B / C / D / Spicy
    comps_out = tracked_out
    comps_out.sort(key=lambda c: c["bayesian_avg_placement"])
    # Hai cụm cùng 3 tướng chủ lực sinh cùng chữ ký -> giữ cụm tốt hơn (chữ ký là khóa của meta_comps)
    unique_sigs: Set[str] = set()
    comps_out = [c for c in comps_out if not (c["comp_signature"] in unique_sigs or unique_sigs.add(c["comp_signature"]))]
    comps_out = comps_out[: CONFIG["TOP_COMPS_LIMIT"]]
    assign_comp_tiers(comps_out, CONFIG["SPICY_MIN_GAMES"])

    # Hai cụm trùng tên tự động -> thêm tướng thứ hai để phân biệt
    name_counts = Counter(c["name"] for c in comps_out)
    for c in comps_out:
        if name_counts[c["name"]] > 1:
            second = next((u for u in c["core_units"] if u["name_vi"] not in c["name"]), None)
            if second:
                c["name"] = f"{c['name']} & {second['name_vi']}"
                c["name_en"] = f"{c['name_en']} & {second['name_en']}"

    return comps_out


TOP_CHAMPIONS = compute_top_champions_insights(
    DF_PARTICIPANTS, PARSED_UNITS, MEAN_ABS_SHAP, MEAN_PRESENT_SHAP
)
STAGE_MINUTES["train"] = (time.monotonic() - train_started) / 60
cluster_started = time.monotonic()
META_COMPS = cluster_meta_comps(
    DF_PARTICIPANTS, PARSED_UNITS, PARSED_TRAITS, PARSED_AUGS, CATALOG
)


def fetch_previous_meta_payload() -> Dict[str, Any]:
    """Snapshot đang xuất bản (public.tft_meta id=1) để tính biến động; lỗi mạng -> {} (best-effort)."""
    try:
        resp = requests.get(
            f"{SUPABASE_URL}/rest/v1/tft_meta?id=eq.1&select=data",
            headers=build_supabase_headers({"Accept": "application/json"}),
            timeout=15,
        )
        rows = resp.json() if resp.status_code == 200 else []
        data = rows[0].get("data") if isinstance(rows, list) and rows else None
        return data if isinstance(data, dict) else {}
    except Exception as exc:
        print(f"[Trend] Không đọc được snapshot trước ({exc}).")
        return {}


PREVIOUS_META_PAYLOAD = fetch_previous_meta_payload()
attach_trends(
    META_COMPS,
    PREVIOUS_META_PAYLOAD.get("meta_comps") or [] if PREVIOUS_META_PAYLOAD.get("set_number") == ACTIVE_SET else [],
)
ENTITY_TELEMETRY = build_entity_telemetry(
    DF_PARTICIPANTS, PARSED_UNITS, PARSED_TRAITS, PARSED_AUGS, CATALOG,
    f"TFT{ACTIVE_SET}", ACTIVE_PATCH, CONFIG["BAYESIAN_M_RELATION"],
)
print(f"[Telemetry] {len(ENTITY_TELEMETRY)} thực thể (tướng / trang bị / tộc-hệ / lõi nâng cấp).")


STAGE_MINUTES["cluster"] = (time.monotonic() - cluster_started) / 60


# %%
# CELL 4C: Daily champion build aggregates

def micro_patch_label(game_datetime_ms, base_patch, releases):
    day = datetime.fromtimestamp(game_datetime_ms / 1000, timezone.utc).date().isoformat()
    label = base_patch
    for release, base, published in releases:
        if base != base_patch or release == base_patch:
            continue
        if day == published:
            return "transition"
        if day > published:
            label = release
    return label


def build_champion_build_daily(df, parsed_units, catalog, set_id, base_patch, releases=None, unresolved=None):
    if releases is None:
        releases = load_release_labels(int(set_id.removeprefix("TFT")))
    unresolved = unresolved if unresolved is not None else {"champion": Counter(), "item": Counter()}
    groups = {}
    labels = {}

    def group(key):
        if key not in groups:
            groups[key] = {"match_ids": set(), "counts": {}, "stars": {}, "items": {}, "builds": {}}
        return groups[key]

    for board, units in zip(df.itertuples(index=False), parsed_units):
        if not board.game_datetime:
            continue
        if board.match_id not in labels:
            day = datetime.fromtimestamp(board.game_datetime / 1000, timezone.utc).date().isoformat()
            labels[board.match_id] = (day, micro_patch_label(board.game_datetime, base_patch, releases))
        group_key = (*labels[board.match_id], board.lobby_band)
        totals = group((*group_key, "__totals__"))
        totals["match_ids"].add(board.match_id)
        _acc_add(totals["counts"], "all", board.placement)
        for unit in units:
            uid = unit["cid"]
            if not is_playable_unit(uid):
                continue
            if not catalog.get(uid, "champion"):
                unresolved["champion"][uid] += 1
                continue
            uid = catalog.canonical_id(uid, "champion")
            star = unit["tier"]
            completed = []
            for raw in unit["items"]:
                if not catalog.get(raw, "item"):
                    unresolved["item"][raw] += 1
                    continue
                if catalog.classify_item(raw) != "component":
                    completed.append(catalog.canonical_id(raw, "item"))
            row = group((*group_key, uid))
            row["match_ids"].add(board.match_id)
            _acc_add(row["counts"], "all", board.placement)
            _acc_add(row["stars"], str(star), board.placement)
            _acc_add(row["builds"], (star, "|".join(sorted(completed))), board.placement)
            for iid, copies in Counter(completed).items():
                for copy in range(1, copies + 1):
                    _acc_add(row["items"], (iid, copy, star), board.placement)

    rows = []
    updated_at = datetime.now(timezone.utc).isoformat()
    for (day, patch, band, champion), row in sorted(groups.items()):
        n, total, top4, top1 = map(int, row["counts"]["all"])
        rows.append(dict(
            set_id=set_id, stat_date=day, base_patch=base_patch, patch_label=patch,
            rank_band=band, champion_id=champion, matches=len(row["match_ids"]),
            instances=n, sum_place=total, top4=top4, top1=top1, updated_at=updated_at,
            stars={star: list(map(int, counts)) for star, counts in row["stars"].items()},
            items=[[*key, *map(int, counts)] for key, counts in sorted(row["items"].items())],
            builds=[[*key, *map(int, counts)] for key, counts in sorted(row["builds"].items())],
        ))
    return rows


def check_build_telemetry(rows, build_boards, df, telemetry, catalog):
    expected = {row["id"]: [row["games_count"], row["games_count"] * row["avg_placement"]]
                for row in telemetry if row["entity_type"] == "unit"}
    if len(expected) == 0:
        return []
    # Telemetry uses one observation per champion on each non-AFK board. Add duplicate
    # copies and short boards to compare it with the final-board instance counts.
    modeled = set(zip(df.match_id, df.placement))
    for board in build_boards:
        ids = Counter(catalog.canonical_id(unit["cid"], "champion") for unit in board["units"]
                      if catalog.get(unit["cid"], "champion"))
        for uid, count in ids.items():
            extra = count - int((board["match_id"], board["placement"]) in modeled)
            counts = expected.setdefault(uid, [0, 0])
            counts[0] += extra
            counts[1] += extra * board["placement"]
    actual = defaultdict(lambda: [0, 0])
    for row in rows:
        if row["champion_id"] != "__totals__":
            counts = actual[row["champion_id"]]
            counts[0] += row["instances"]
            counts[1] += row["sum_place"]
    return [uid for uid, (n, total) in actual.items()
            if expected[uid][0] != n or abs(expected[uid][1] / n - total / n) > 0.01]


def build_row_key(row):
    return tuple(row[k] for k in ("stat_date", "patch_label", "rank_band", "champion_id"))


def monotonic_build_rows(rows, stored):
    new_counts = {build_row_key(row): row["instances"] for row in rows}
    # Preserve the existing day as a unit if a pruned sample would strand an old
    # champion or rank bucket beside new totals for that same UTC day.
    shrinking_days = {key[0] for key, instances in stored.items() if new_counts.get(key, 0) < instances}
    return [row for row in rows if row["stat_date"] not in shrinking_days]


def build_retention_filters(set_id, base_patch, today):
    major, minor = base_patch.split(".")
    retained = [base_patch]
    if int(minor) > 1:
        retained.append(f"{major}.{int(minor) - 1}")
    return {"set_id": f"eq.{set_id}", "stat_date": f"lt.{today - timedelta(days=21)}",
            "base_patch": f"not.in.({','.join(retained)})"}


def sync_champion_build_daily(rows, set_id, base_patch, summary):
    if not rows:
        return
    dates = sorted({row["stat_date"] for row in rows})
    stored = {}
    for date in dates:
        offset = 0
        while True:
            batch = supabase_request("GET", "champion_build_daily", params={
                "set_id": f"eq.{set_id}", "stat_date": f"eq.{date}",
                "base_patch": f"eq.{base_patch}",
                "select": "stat_date,patch_label,rank_band,champion_id,instances",
                "order": "patch_label,rank_band,champion_id", "limit": 500, "offset": offset,
            }).json()
            stored.update((build_row_key(row), row["instances"]) for row in batch)
            if len(batch) < 500:
                break
            offset += len(batch)
    writable = monotonic_build_rows(rows, stored)
    for batch_start in range(0, len(writable), 200):
        batch = writable[batch_start:batch_start + 200]
        response = supabase_request(
            "POST", "champion_build_daily?on_conflict=set_id,stat_date,patch_label,rank_band,champion_id&select=champion_id",
            json=batch, headers={**UPSERT_HEADERS, "Prefer": "resolution=merge-duplicates,return=representation"},
        )
        summary["rows"] += len(response.json())
    supabase_request("DELETE", "champion_build_daily", params=build_retention_filters(
        set_id, base_patch, datetime.now(timezone.utc).date(),
    ))


# %%
# ==============================================================================
# CELL 5: CHECKPOINT 3.4 — MỞ RỘNG JSON TƯƠNG THÍCH NGƯỢC & ĐẨY LÊN SUPABASE
# ==============================================================================
TRAIT_STYLE_NAMES = {1: "bronze", 2: "silver", 3: "gold", 4: "prismatic"}
# Trường AI ghi nhưng admin sửa được trong /admin: lưu dấu vân tay để biết admin đã sửa hay chưa
AI_OWNED_COLUMNS = ("custom_name", "tier_override", "board_positioning")
AI_OWNED_NOTE_KEYS = ("playstyle", "category", "custom_name_en", "vietnamese_tips", "is_spicy")
# Trường chỉ admin viết (AI không bao giờ ghi)
ADMIN_ONLY_NOTE_KEYS = ("early_game", "roll_timing", "recommended_augments", "item_priority", "unlock_chains", "peak_watch")
# Mẫu mẹo của crawler TS cũ (scripts/crawl-meta.ts → isAutoGeneratedLegacyComp)
LEGACY_TIP_PREFIXES = ("khung đội hình xoay quanh chủ lực ", "đội hình xoay quanh chủ lực ")


def fingerprint(value: Any) -> str:
    return hashlib.md5(json.dumps(value, sort_keys=True, ensure_ascii=False).encode("utf-8")).hexdigest()[:12]


def owned_fingerprints(row: Dict[str, Any]) -> Dict[str, str]:
    notes = row.get("guide_notes") or {}
    prints = {col: fingerprint(row.get(col)) for col in AI_OWNED_COLUMNS}
    prints.update({f"guide_notes.{k}": fingerprint(notes.get(k)) for k in AI_OWNED_NOTE_KEYS})
    return prints


def build_board_positioning(units: List[Dict[str, Any]], ranges: List[float]) -> List[Dict[str, Any]]:
    """Xếp 28 ô theo tầm đánh như crawler cũ: cận chiến hàng 0 (tuyến đầu), tầm xa hàng 3."""
    front, back = [], []
    for u, rng in zip(units, ranges):
        carry = bool(u.get("is_carry"))
        rng = rng or (4 if carry and u["cost"] >= 4 else 1)
        (front if rng <= (1 if carry else 2) else back).append(u)
    board = []
    for units_in_line, cols, rows in ((front, [3, 2, 4, 1, 5, 0, 6], (0, 1)), (back, [0, 6, 1, 5, 2, 4, 3], (3, 2))):
        for idx, u in enumerate(units_in_line):
            pos = {"champion_id": u["champion_id"], "row": rows[0] if idx < 7 else rows[1], "col": cols[idx % 7], "cost": u["cost"]}
            if u["icon_url"]:
                pos["icon_url"] = u["icon_url"]
            if u["bis_items"]:
                pos["items"] = u["bis_items"]
            board.append(pos)
    return board


def build_meta_comp_row(
    comp: Dict[str, Any], catalog: StaticEntityCatalog, set_id: str, patch: str, context: Dict[str, Any]
) -> Dict[str, Any]:
    """Một đội hình AI -> một row public.meta_comps (định dạng MetaComp của web) kèm guide_notes.live."""
    units: List[Dict[str, Any]] = []
    unit_bis: Dict[str, List[Dict[str, Any]]] = {}
    for u in comp["core_units"]:
        cid = u["character_id"]
        champion_id = catalog.canonical_id(cid, "champion")
        bis = [
            {**it, "item_id": catalog.canonical_id(it["item_id"], "item"), "icon_url": catalog.get_icon(it["item_id"], "item")}
            for it in u["bis_items"]
        ]
        unit_bis[champion_id] = bis
        units.append({
            "champion_id": champion_id,
            "name": u["name_vi"],
            "cost": max(1, min(int(u["cost"] or 1), 7)),
            "icon_url": catalog.get_icon(cid, "champion"),
            "star_level": max(1, min(int(round(float(u["avg_star"]))), 3)),
            "is_carry": u["role"] == "carry",
            "is_main_tank": u["role"] == "tank",
            "bis_items": [it["item_id"] for it in bis],
        })
    traits = []
    for t in comp["core_traits"]:
        trait = {
            "trait_id": catalog.canonical_id(t["trait_id"], "trait"),
            "name": t["name_vi"],
            "count": int(t["num_units"]),
            "style": TRAIT_STYLE_NAMES.get(int(t["style"]), "bronze"),
        }
        icon = catalog.get_icon(t["trait_id"], "trait")
        if icon:
            trait["icon_url"] = icon
        traits.append(trait)

    style_label, category = PLAYSTYLE_TAGS.get(comp["playstyle"], PLAYSTYLE_TAGS["flex"])
    lead = next((u for u in units if u["is_carry"]), units[0])
    tank = next((u for u in units if u["is_main_tank"]), None)
    if comp["playstyle"].startswith("slow_roll"):
        plan = f"Slow roll giữ lợi tức để lên 3 sao {lead['name']} trước khi đẩy cấp."
    elif comp["playstyle"] in ("fast_8", "fast_9"):
        plan = f"Giữ máu đầu trận, đẩy cấp sớm (cấp trung bình {comp['avg_level']:.1f}) để hoàn thiện đội hình."
    else:
        plan = "Chơi linh hoạt theo trang bị và tướng gặp được, chốt đội hình ở giữa trận."
    tips = [f"Chủ lực {lead['name']}" + (f", đỡ đòn {tank['name']}" if tank else "") + ".", plan]

    notes: Dict[str, Any] = {
        "playstyle": style_label,
        "custom_name_en": comp["name_en"],
        "is_spicy": comp["tier"] == "Spicy",
        "vietnamese_tips": tips,
    }
    if category:
        notes["category"] = category
    row: Dict[str, Any] = {
        "comp_signature": comp["comp_signature"],
        "set_id": set_id,
        "patch": patch,
        "core_units": units,
        "core_traits": traits,
        "games_count": int(comp["games_count"]),
        "avg_placement": comp["avg_placement"],
        "top4_rate": comp["top4_rate"],
        "win_rate": comp["win_rate"],
        "regions_seen": comp["regions"],
        "custom_name": comp["name"],
        "tier_override": comp["tier"],
        "is_pinned": False,
        "board_positioning": build_board_positioning(units, [catalog.get_attack_range(u["character_id"]) for u in comp["core_units"]]),
        "guide_notes": notes,
    }
    notes["live"] = {
        "source": "ai_live",
        **{k: comp.get(k) for k in (
            "tier", "playstyle", "play_rate", "bayesian_avg_placement", "placement_dist", "placement_std",
            "avg_level", "avg_board_gold", "avg_last_round", "avg_elimination_stage", "avg_damage_to_players",
            "three_star_rate", "emblem_rate", "high_cost_share", "contested_rate", "difficulty", "trend",
        )},
        "best_augments": [
            {**a, "augment_id": catalog.canonical_id(a["augment_id"], "augment"), "icon_url": catalog.get_icon(a["augment_id"], "augment")}
            for a in comp.get("best_augments") or []
        ],
        "unit_bis": unit_bis,
        **context,
        "owned": owned_fingerprints(row),
    }
    return row


def merge_with_existing(new_row: Dict[str, Any], old_row: Optional[Dict[str, Any]]) -> Tuple[Dict[str, Any], List[str]]:
    """Gộp row AI mới với row đang có, không ghi đè thứ admin đã biên tập.

    Trường AI-owned chỉ được ghi đè khi giá trị hiện tại trùng dấu vân tay AI ghi lần trước;
    row không do AI tạo (Curated/Admin) chỉ nhận chỉ số live. Trả về (row, các trường giữ của admin).
    """
    if not old_row:
        return new_row, []
    old_notes = old_row.get("guide_notes") if isinstance(old_row.get("guide_notes"), dict) else {}
    old_live = old_notes.get("live") if isinstance(old_notes.get("live"), dict) else {}
    is_ai_row = old_live.get("source") == "ai_live"
    owned = old_live.get("owned") if is_ai_row and isinstance(old_live.get("owned"), dict) else {}

    merged = dict(new_row)
    notes = {**old_notes, **new_row["guide_notes"]}
    live = dict(new_row["guide_notes"]["live"])
    new_owned = dict(live["owned"])
    kept: List[str] = []
    for col in AI_OWNED_COLUMNS:
        if owned.get(col) != fingerprint(old_row.get(col)):
            merged[col] = old_row.get(col)
            new_owned.pop(col, None)
            kept.append(col)
    for key in AI_OWNED_NOTE_KEYS:
        if owned.get(f"guide_notes.{key}") != fingerprint(old_notes.get(key)):
            if key in old_notes:
                notes[key] = old_notes[key]
            else:
                notes.pop(key, None)
            new_owned.pop(f"guide_notes.{key}", None)
            kept.append(f"guide_notes.{key}")
    # Admin đổi hạng mà chưa đụng cờ Spicy -> cờ Spicy theo hạng của admin
    if "tier_override" in kept and "guide_notes.is_spicy" not in kept:
        notes["is_spicy"] = merged.get("tier_override") == "Spicy"
        new_owned["guide_notes.is_spicy"] = fingerprint(notes["is_spicy"])
    if not is_ai_row:
        merged["core_units"] = old_row.get("core_units") or new_row["core_units"]
        merged["core_traits"] = old_row.get("core_traits") or new_row["core_traits"]
        live["source"] = "curated_with_ai_stats"
    merged["is_pinned"] = bool(old_row.get("is_pinned"))
    live["owned"] = new_owned
    notes["live"] = live
    merged["guide_notes"] = notes
    return merged, kept


def has_admin_guide_fields(notes: Dict[str, Any]) -> bool:
    return any(notes.get(k) for k in ADMIN_ONLY_NOTE_KEYS)


def select_stale_comp_rows(existing: List[Dict[str, Any]], new_keys: Set[Tuple[str, str, str]]) -> List[Dict[str, Any]]:
    """Row cũ được phép xóa: do AI hoặc crawler TS cũ tự sinh, chưa ghim, admin chưa sửa gì, không phải PBE."""
    stale = []
    for row in existing:
        key = (row.get("comp_signature"), row.get("set_id"), row.get("patch"))
        if key in new_keys or row.get("is_pinned") or "pbe" in str(row.get("patch") or "").lower():
            continue
        notes = row.get("guide_notes") if isinstance(row.get("guide_notes"), dict) else {}
        if has_admin_guide_fields(notes):
            continue
        live = notes.get("live") if isinstance(notes.get("live"), dict) else {}
        if live.get("source") == "ai_live":
            owned = live.get("owned") if isinstance(live.get("owned"), dict) else {}
            if owned == owned_fingerprints(row):
                stale.append(row)
            continue
        tips = notes.get("vietnamese_tips") if isinstance(notes.get("vietnamese_tips"), list) else []
        first_tip = str(tips[0] if tips else "").strip().lower()
        if first_tip.startswith(LEGACY_TIP_PREFIXES):
            stale.append(row)
    return stale


def supabase_request(method: str, path: str, **kwargs: Any) -> requests.Response:
    headers = build_supabase_headers({"Content-Type": "application/json", **kwargs.pop("headers", {})})
    resp = requests.request(method, f"{SUPABASE_URL}/rest/v1/{path}", headers=headers, timeout=30, **kwargs)
    if resp.status_code >= 300:
        raise RuntimeError(f"{method} {path.split('?')[0]} -> HTTP {resp.status_code}: {resp.text[:300]}")
    return resp


UPSERT_HEADERS = {"Prefer": "resolution=merge-duplicates,return=minimal"}


def sync_meta_comps(comps: List[Dict[str, Any]], set_id: str, patch: str, context: Dict[str, Any]) -> Dict[str, int]:
    existing = supabase_request("GET", "meta_comps", params={"set_id": f"eq.{set_id}", "select": "*"}).json()
    by_key = {(r.get("comp_signature"), r.get("patch")): r for r in existing}
    by_sig: Dict[str, Dict[str, Any]] = {}
    for r in sorted(existing, key=lambda r: str(r.get("updated_at") or "")):
        by_sig[r.get("comp_signature")] = r  # Bản cập nhật gần nhất (có thể ở patch trước) mang theo chỉnh sửa admin
    rows: List[Dict[str, Any]] = []
    preserved = 0
    for comp in comps:
        new_row = build_meta_comp_row(comp, CATALOG, set_id, patch, context)
        old = by_key.get((new_row["comp_signature"], patch)) or by_sig.get(new_row["comp_signature"])
        merged, kept = merge_with_existing(new_row, old)
        preserved += bool(kept)
        rows.append(merged)
    if rows:
        supabase_request("POST", "meta_comps?on_conflict=comp_signature,set_id,patch", json=rows, headers=UPSERT_HEADERS)
    stale = select_stale_comp_rows(existing, {(r["comp_signature"], set_id, patch) for r in rows}) if rows else []
    for r in stale:
        supabase_request("DELETE", "meta_comps", params={
            "comp_signature": f"eq.{r['comp_signature']}", "set_id": f"eq.{set_id}", "patch": f"eq.{r['patch']}",
        })
    print(f"[Supabase] meta_comps: ghi {len(rows)} đội hình, giữ chỉnh sửa admin ở {preserved}, xóa {len(stale)} row tự sinh cũ.")
    return {"comps_synced": len(rows), "comps_admin_preserved": preserved, "comps_stale_removed": len(stale)}


def sync_entity_telemetry(rows: List[Dict[str, Any]], set_id: str) -> int:
    if not rows:
        return 0
    now = datetime.now(timezone.utc)
    for i in range(0, len(rows), 500):
        chunk = [{**r, "updated_at": now.isoformat()} for r in rows[i:i + 500]]
        supabase_request("POST", "entity_telemetry?on_conflict=id,set_id", json=chunk, headers=UPSERT_HEADERS)
    # Xóa thực thể không còn xuất hiện trong cửa sổ hiện tại; lùi 10 phút để lệch đồng hồ runner/DB không xóa nhầm
    cutoff = (now - timedelta(minutes=10)).isoformat()
    supabase_request("DELETE", "entity_telemetry", params={
        "set_id": f"eq.{set_id}", "updated_at": f"lt.{cutoff}", "patch": "not.ilike.*pbe*",
    })
    print(f"[Supabase] entity_telemetry: ghi {len(rows)} thực thể.")
    return len(rows)


def run_security_cleanup() -> None:
    """Dọn cache Riot / rate-limit hết hạn (RPC chỉ service_role gọi được); lỗi không làm hỏng lần chạy."""
    try:
        supabase_request("POST", "rpc/cleanup_expired_security_records", json={})
        print("[Dọn dẹp] Đã gọi cleanup_expired_security_records().")
    except Exception as exc:
        print(f"[Dọn dẹp] Bỏ qua cleanup_expired_security_records ({exc}).")


SAMPLE_REGIONS: List[str] = sorted(DF_PARTICIPANTS["region"].dropna().astype(str).unique().tolist()) or CONFIG["CRAWL_REGIONS"]

META_PAYLOAD: Dict[str, Any] = {
    # Metadata chuẩn tương thích ngược với AiMetaInsightsPanel trên Vercel
    "schema_version": "2.0-set-agnostic",
    "model_name": "LightGBM v2 (Fine-Grained Set-Agnostic)",
    "set_number": ACTIVE_SET,
    "set_id": f"TFT{ACTIVE_SET}",
    "game_version": ACTIVE_PATCH,
    "patch": ACTIVE_PATCH,
    "server": f"{' · '.join(SAMPLE_REGIONS).upper()} · Lấy mẫu từ {SEED_RANK_LABELS[SEED_RANK_FLOOR]} trở lên",
    "seed_rank_floor": SEED_RANK_FLOOR,
    # Độ tin cậy dữ liệu: khu vực thật có trong mẫu & cửa sổ trượt theo game_datetime
    "regions": SAMPLE_REGIONS,
    "window_days": CONFIG["WINDOW_DAYS"],
    "window_start": SCHEMA_DISCOVERY.get("window_start"),
    "window_end": SCHEMA_DISCOVERY.get("window_end"),
    "matches_count": int(DF_PARTICIPANTS["match_id"].nunique()),
    "sample_matches": int(DF_PARTICIPANTS["match_id"].nunique()),
    "sample_participants": int(len(DF_PARTICIPANTS)),
    "generated_at": datetime.now(timezone.utc).isoformat(),

    # Chỉ số đánh giá mô hình & báo cáo quét schema động Mùa 19
    "model_metrics": MODEL_METRICS,
    "schema_discovery": SCHEMA_DISCOVERY,

    # Giữ nguyên key `top_champions` để AiMetaInsightsPanel đọc mượt không cần sửa code web
    "top_champions": TOP_CHAMPIONS,

    # Phần mở rộng mới: Danh sách đội hình meta hoàn chỉnh (8–9 tướng + Carry/Tank + Top 3 BiS)
    "meta_comps": META_COMPS,
}

META_JSON_PATH.write_text(json.dumps(META_PAYLOAD, ensure_ascii=False, indent=2), encoding="utf-8")
json_size_kb = META_JSON_PATH.stat().st_size / 1024.0
print(f"[Export] Đã xuất {META_JSON_PATH} ({json_size_kb:.1f} KB).")
TELEMETRY_JSON_PATH = WORK_DIR / "entity_telemetry.json"
TELEMETRY_JSON_PATH.write_text(json.dumps(ENTITY_TELEMETRY, ensure_ascii=False), encoding="utf-8")

sample_matches_cnt = int(META_PAYLOAD["sample_matches"])
SET_ID = f"TFT{ACTIVE_SET}"
LIVE_CONTEXT: Dict[str, Any] = {
    "generated_at": META_PAYLOAD["generated_at"],
    "sample_matches": sample_matches_cnt,
    "window_days": CONFIG["WINDOW_DAYS"],
    "sample_regions": SAMPLE_REGIONS,
    "seed_rank_floor": SEED_RANK_FLOOR,
    "model_auc": MODEL_METRICS.get("top4_roc_auc"),
    "model_mae": MODEL_METRICS.get("placement_mae"),
}
upload_started = time.monotonic()
MAIN_PUBLISH_OK = False
PUBLISHED_SUMMARY: Dict[str, Any] = {}

if CONFIG["PUSH_TO_SUPABASE"]:
    if sample_matches_cnt < CONFIG["MIN_MATCHES_TO_PUBLISH"]:
        print(
            f"[Bảo vệ dữ liệu] Số trận sạch ({sample_matches_cnt}) < ngưỡng xuất bản tối thiểu "
            f"MIN_MATCHES_TO_PUBLISH ({CONFIG['MIN_MATCHES_TO_PUBLISH']}). "
            "Bỏ qua ghi đè public.tft_meta để bảo toàn dữ liệu chuẩn hiện có trên web!"
        )
        if CRAWLER_KEY_EXPIRED:
            raise SystemExit(1)
        report_sync_status("error", ACTIVE_SET, ACTIVE_PATCH, {
            "reason": "below_min_matches",
            "sample_matches": sample_matches_cnt,
            "min_matches_to_publish": CONFIG["MIN_MATCHES_TO_PUBLISH"],
        })
    else:
        headers = build_supabase_headers({
            "Content-Type": "application/json",
            "Prefer": "resolution=merge-duplicates",
        })
        db_row = {
            "id": 1,
            "data": META_PAYLOAD,
            "updated_at": datetime.now(timezone.utc).isoformat(),
        }
        resp = requests.post(f"{SUPABASE_URL}/rest/v1/tft_meta", json=db_row, headers=headers, timeout=30)
        print(f"[Supabase] Trạng thái đẩy lên public.tft_meta (id=1): HTTP {resp.status_code}")
        if resp.status_code not in (200, 201):
            print("[Supabase Error]:", resp.text[:500])
            report_sync_status("error", ACTIVE_SET, ACTIVE_PATCH, {
                "sample_matches": sample_matches_cnt,
                "http_status": resp.status_code,
            })
            raise SystemExit(1)

        run_summary: Dict[str, Any] = {
            "sample_matches": sample_matches_cnt,
            "sample_participants": META_PAYLOAD["sample_participants"],
            "comps": len(META_COMPS),
            "regions": SAMPLE_REGIONS,
            "window_days": CONFIG["WINDOW_DAYS"],
        }
        sync_errors: List[str] = []
        try:
            run_summary.update(sync_meta_comps(META_COMPS, SET_ID, ACTIVE_PATCH, LIVE_CONTEXT))
        except Exception as exc:
            sync_errors.append(f"meta_comps: {exc}")
        try:
            run_summary["telemetry_rows"] = sync_entity_telemetry(ENTITY_TELEMETRY, SET_ID)
        except Exception as exc:
            sync_errors.append(f"entity_telemetry: {exc}")

        if sync_errors:
            print("[Supabase Error]:", " | ".join(sync_errors))
            report_sync_status("error", ACTIVE_SET, ACTIVE_PATCH, {**run_summary, "sync_errors": sync_errors})
            raise SystemExit(1)

        MAIN_PUBLISH_OK = True
        PUBLISHED_SUMMARY = {
            **run_summary,
            "matches_processed": sample_matches_cnt,
            "published_set_id": SET_ID,
            "published_patch": ACTIVE_PATCH,
            "published_at": META_PAYLOAD["generated_at"],
        }
else:
    print("[Supabase] PUSH_TO_SUPABASE=False -> chỉ lưu JSON cục bộ, chưa ghi đè Supabase.")


# %%
# ==============================================================================
# CELL 5B: BẢNG XẾP HẠNG NGÀY (S / A / PEAK) & PHÁT HIỆN PEAK
# ==============================================================================
def _tier_cfg(config: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
    src = config if config is not None else CONFIG
    defaults = {
        "TIER_LIST_MAX": 25,
        "TIER_S_MAX": 8,
        "TIER_PEAK_MAX": 5,
        "TIER_WATCH_MAX": 2,
        "TIER_MIN_GAMES": 30,
        "TIER_S_MAX_SCORE": 4.20,
        "TIER_A_MAX_SCORE": 4.50,
        "TIER_S_MIN_TOP4": 52.0,
        "TIER_A_MIN_TOP4": 48.0,
        "TIER_HYSTERESIS": 0.08,
        "TIER_SMOOTH_TODAY": 0.6,
        "TIER_CI_Z": 1.0,
        "PEAK_MIN_BOARDS": 12,
        "PEAK_CONFIRM_BOARDS": 25,
        "PEAK_MAX_PLAY_RATE": 1.5,
        "PEAK_MAX_BAYES": 4.30,
        "PEAK_BAYES_M": 15,
        "PEAK_EMERGING_GROWTH": 2.0,
        "TIER_HISTORY_DAYS": 30,
    }
    return {**defaults, **src}


def score_peak_candidate(
    indices: List[int],
    placements: np.ndarray,
    baseline_avg: float,
    total_boards: int,
    config: Optional[Dict[str, Any]] = None,
) -> Dict[str, Any]:
    cfg = _tier_cfg(config)
    n = len(indices)
    if n == 0:
        return {
            "boards": 0,
            "avg_placement": 4.5,
            "std": 0.0,
            "bayes_avg_placement": round(baseline_avg, 3),
            "baseline_avg_placement": round(baseline_avg, 2),
            "delta": 0.0,
            "ci_upper": 9.0,
            "top4_rate": 0.0,
            "win_rate": 0.0,
            "play_rate": 0.0,
            "peak_score": 0.0,
        }
    idx_arr = np.asarray(indices, dtype=int)
    c_places = placements[idx_arr]
    avg = float(c_places.mean())
    std = float(c_places.std())
    m = float(cfg["PEAK_BAYES_M"])
    bayes = (n * avg + m * baseline_avg) / (n + m)
    delta = bayes - baseline_avg
    ci_upper = avg + float(cfg["TIER_CI_Z"]) * std / math.sqrt(n)
    top4_rate = float((c_places <= 4).mean() * 100.0)
    win_rate = float((c_places == 1).mean() * 100.0)
    play_rate = float(n / max(1, total_boards) * 100.0)
    peak_score = (baseline_avg - bayes) * min(1.0, n / 40.0)
    return {
        "boards": int(n),
        "avg_placement": round(avg, 2),
        "std": round(std, 3),
        "bayes_avg_placement": round(bayes, 3),
        "baseline_avg_placement": round(baseline_avg, 2),
        "delta": round(delta, 3),
        "ci_upper": round(ci_upper, 3),
        "top4_rate": round(top4_rate, 1),
        "win_rate": round(win_rate, 1),
        "play_rate": round(play_rate, 2),
        "peak_score": round(peak_score, 4),
    }


def _match_prev_entry(
    comp_sig: str,
    comp_units: List[Dict[str, Any]],
    prev_entries: List[Dict[str, Any]],
    catalog: Optional[StaticEntityCatalog] = None,
) -> Optional[Dict[str, Any]]:
    for e in prev_entries:
        if isinstance(e, dict) and e.get("comp_signature") == comp_sig:
            return e
    for e in prev_entries:
        if not isinstance(e, dict):
            continue
        prev_comp = e.get("comp") if isinstance(e.get("comp"), dict) else {}
        prev_units = prev_comp.get("core_units") or e.get("core_units") or []
        if prev_units and comps_overlap(comp_units, prev_units, min_shared=6, catalog=catalog):
            return e
    return None


def rank_sa_candidates(
    all_clusters: List[Dict[str, Any]],
    prev_entries: List[Dict[str, Any]],
    config: Optional[Dict[str, Any]] = None,
    catalog: Optional[StaticEntityCatalog] = None,
) -> Tuple[List[Dict[str, Any]], List[Dict[str, Any]]]:
    cfg = _tier_cfg(config)
    min_games = int(cfg["TIER_MIN_GAMES"])
    ci_z = float(cfg["TIER_CI_Z"])
    alpha = float(cfg["TIER_SMOOTH_TODAY"])
    h = float(cfg["TIER_HYSTERESIS"])
    s_max = float(cfg["TIER_S_MAX_SCORE"])
    a_max = float(cfg["TIER_A_MAX_SCORE"])
    s_top4 = float(cfg["TIER_S_MIN_TOP4"])
    a_top4 = float(cfg["TIER_A_MIN_TOP4"])
    s_cap = int(cfg["TIER_S_MAX"])

    prev_sa = [e for e in prev_entries if isinstance(e, dict) and e.get("tier") in ("S", "A")]
    scored: List[Dict[str, Any]] = []
    for c in all_clusters:
        games = int(c.get("games_count") or 0)
        if games < min_games:
            continue
        bayes = float(c.get("bayesian_avg_placement") or c.get("avg_placement") or 4.5)
        std = float(c.get("placement_std") or 0.0)
        score = bayes + ci_z * std / math.sqrt(games)
        prev = _match_prev_entry(c["comp_signature"], c.get("core_units") or [], prev_sa, catalog=catalog)
        if prev is not None and isinstance(prev.get("smoothed_score"), (int, float)):
            smoothed = alpha * score + (1.0 - alpha) * float(prev["smoothed_score"])
            prev_tier = prev.get("tier")
            days_in_list = int(prev.get("days_in_list") or 1) + 1
        else:
            smoothed = score
            prev_tier = None
            days_in_list = 1
        scored.append({
            "comp": c,
            "comp_signature": c["comp_signature"],
            "score": round(score, 4),
            "smoothed_score": round(smoothed, 4),
            "prev_tier": prev_tier,
            "days_in_list": days_in_list,
        })

    scored.sort(key=lambda x: x["smoothed_score"])
    deduped: List[Dict[str, Any]] = []
    for cand in scored:
        units = cand["comp"].get("core_units") or []
        if any(comps_overlap(units, kept["comp"].get("core_units") or [], min_shared=6, catalog=catalog) for kept in deduped):
            continue
        deduped.append(cand)

    s_list: List[Dict[str, Any]] = []
    a_list: List[Dict[str, Any]] = []
    for cand in deduped:
        prev_tier = cand["prev_tier"]
        top4 = float(cand["comp"].get("top4_rate") or 0.0)
        sm = cand["smoothed_score"]
        s_thresh = s_max + (h if prev_tier == "S" else (-h if prev_tier is not None else 0.0))
        a_thresh = a_max + (h if prev_tier in ("S", "A") else 0.0)
        if sm <= s_thresh and top4 >= s_top4:
            s_list.append({**cand, "tier": "S"})
        elif sm <= a_thresh and top4 >= a_top4:
            a_list.append({**cand, "tier": "A"})

    if len(s_list) > s_cap:
        overflow = [{**item, "tier": "A"} for item in s_list[s_cap:]]
        s_list = s_list[:s_cap]
        a_list = overflow + a_list
    return s_list, a_list


def _passes_peak_thresholds(ev: Dict[str, Any], baseline_avg: float, config: Dict[str, Any], *, ignore_play_rate: bool = False) -> bool:
    return (
        ev["boards"] >= int(config["PEAK_MIN_BOARDS"])
        and ev["ci_upper"] < baseline_avg
        and ev["bayes_avg_placement"] <= float(config["PEAK_MAX_BAYES"])
        and (ignore_play_rate or ev["play_rate"] <= float(config["PEAK_MAX_PLAY_RATE"]))
    )


def detect_hidden_gems(
    all_clusters: List[Dict[str, Any]],
    cluster_indices: Dict[str, List[int]],
    sa_sigs: Set[str],
    placements: np.ndarray,
    total_boards: int,
    config: Optional[Dict[str, Any]] = None,
) -> List[Dict[str, Any]]:
    cfg = _tier_cfg(config)
    out: List[Dict[str, Any]] = []
    for c in all_clusters:
        sig = c["comp_signature"]
        if sig in sa_sigs:
            continue
        indices = cluster_indices.get(sig) or []
        if not indices:
            continue
        ev = score_peak_candidate(indices, placements, 4.5, total_boards, cfg)
        if not _passes_peak_thresholds(ev, 4.5, cfg):
            continue
        out.append({
            "kind": "hidden_gem",
            "comp_signature": sig,
            "indices": indices,
            "cluster_comp": c,
            "evidence": {
                **{k: ev[k] for k in ("boards", "avg_placement", "bayes_avg_placement", "baseline_avg_placement", "delta", "top4_rate", "win_rate", "play_rate", "ci_upper")},
                "baseline_label_vi": "so với mức trung bình 4.5",
                "baseline_label_en": "vs 4.5 baseline",
            },
            "peak_score": ev["peak_score"],
            "headline_vi": f"{c['name']}: hạng TB {ev['avg_placement']:.2f} dù tỉ lệ chơi chỉ {ev['play_rate']:.2f}% ({ev['boards']} bàn).",
            "headline_en": f"{c['name_en']}: averaging {ev['avg_placement']:.2f} at just {ev['play_rate']:.2f}% play rate ({ev['boards']} boards).",
            "focus_champion_id": next((u["character_id"] for u in c.get("core_units") or [] if u.get("role") == "carry"), None),
        })
    return out


def detect_off_role_builds(
    parsed_units: List[List[Dict[str, Any]]],
    catalog: StaticEntityCatalog,
    placements: np.ndarray,
    total_boards: int,
    config: Optional[Dict[str, Any]] = None,
) -> List[Dict[str, Any]]:
    cfg = _tier_cfg(config)
    champ_boards: defaultdict = defaultdict(int)
    champ_total_items: defaultdict = defaultdict(int)
    champ_tank_items: defaultdict = defaultdict(int)
    champ_tank_indices: defaultdict = defaultdict(list)
    champ_dmg_pairs: defaultdict = defaultdict(list)

    for r_i, units in enumerate(parsed_units):
        for u in units:
            cid = u["cid"]
            items = u.get("items") or []
            champ_boards[cid] += 1
            tank_cnt = 0
            dmg_list: List[str] = []
            for it in items:
                role = classify_item(it, catalog)
                champ_total_items[cid] += 1
                if role == "tank":
                    champ_tank_items[cid] += 1
                    tank_cnt += 1
                elif role == "damage":
                    dmg_list.append(it)
            if tank_cnt >= 2:
                champ_tank_indices[cid].append(r_i)
            if len(dmg_list) >= 2:
                pair = tuple(sorted(dmg_list)[:2])
                champ_dmg_pairs[(cid, pair)].append(r_i)

    tank_champs: Dict[str, float] = {}
    for cid, cnt in champ_boards.items():
        tot_it = champ_total_items[cid]
        if cnt >= 50 and tot_it > 0 and (champ_tank_items[cid] / tot_it) >= 0.60 and champ_tank_indices[cid]:
            tank_champs[cid] = float(placements[np.asarray(champ_tank_indices[cid], dtype=int)].mean())

    out: List[Dict[str, Any]] = []
    for (cid, pair), indices in champ_dmg_pairs.items():
        if cid not in tank_champs:
            continue
        baseline = tank_champs[cid]
        ev = score_peak_candidate(indices, placements, baseline, total_boards, cfg)
        if not _passes_peak_thresholds(ev, baseline, cfg):
            continue
        champ_vi = catalog.get_display_name(cid, "champion", "vi")
        champ_en = catalog.get_display_name(cid, "champion", "en")
        it1_vi = catalog.get_display_name(pair[0], "item", "vi")
        it2_vi = catalog.get_display_name(pair[1], "item", "vi")
        it1_en = catalog.get_display_name(pair[0], "item", "en")
        it2_en = catalog.get_display_name(pair[1], "item", "en")
        focus_cid = catalog.canonical_id(cid, "champion")
        focus_items = [catalog.canonical_id(pair[0], "item"), catalog.canonical_id(pair[1], "item")]
        sig = "peak-off-" + hashlib.md5(f"off_role|{focus_cid}|{'|'.join(pair)}".encode("utf-8")).hexdigest()[:10]
        out.append({
            "kind": "off_role_build",
            "comp_signature": sig,
            "indices": indices,
            "evidence": {
                **{k: ev[k] for k in ("boards", "avg_placement", "bayes_avg_placement", "baseline_avg_placement", "delta", "top4_rate", "win_rate", "play_rate", "ci_upper")},
                "baseline_label_vi": f"khi {champ_vi} cầm đồ thủ",
                "baseline_label_en": f"when {champ_en} builds tank",
            },
            "peak_score": ev["peak_score"],
            "headline_vi": f"{champ_vi} cầm đồ sát thương ({it1_vi}, {it2_vi}): hạng TB {ev['avg_placement']:.2f} so với {baseline:.2f} khi cầm đồ thủ ({ev['boards']} bàn).",
            "headline_en": f"{champ_en} with damage items ({it1_en}, {it2_en}): {ev['avg_placement']:.2f} avg vs {baseline:.2f} on tank build ({ev['boards']} boards).",
            "focus_champion_id": focus_cid,
            "focus_item_ids": focus_items,
        })
    return out


def detect_hero_augments(
    parsed_units: List[List[Dict[str, Any]]],
    parsed_augs: List[List[str]],
    catalog: StaticEntityCatalog,
    placements: np.ndarray,
    total_boards: int,
    augments_available: bool,
    config: Optional[Dict[str, Any]] = None,
) -> Tuple[List[Dict[str, Any]], bool]:
    cfg = _tier_cfg(config)
    if not augments_available:
        return [], True

    hero_boards: defaultdict = defaultdict(list)
    champ_boards_all: defaultdict = defaultdict(set)
    for r_i, (units, augs) in enumerate(zip(parsed_units, parsed_augs)):
        for u in units:
            champ_boards_all[u["cid"]].add(r_i)
        for aug in set(augs):
            if is_hero_augment(aug, catalog):
                hero_boards[aug].append(r_i)

    if not hero_boards:
        return [], not getattr(catalog, "has_hero_augment_flags", False)

    out: List[Dict[str, Any]] = []
    for aug_id, indices in hero_boards.items():
        if len(indices) < int(cfg["PEAK_MIN_BOARDS"]):
            continue
        focus_cid = catalog.get_augment_champion(aug_id)
        if focus_cid is None:
            u_cnt: Counter = Counter()
            u_items: defaultdict = defaultdict(list)
            u_rarities: Dict[str, int] = {}
            for r_i in indices:
                seen_in_board: Set[str] = set()
                for u in parsed_units[r_i]:
                    cid = u["cid"]
                    if cid not in seen_in_board:
                        u_cnt[cid] += 1
                        seen_in_board.add(cid)
                    u_items[cid].append(len(u.get("items") or []))
                    u_rarities[cid] = u.get("rarity", 0)
            candidates = [
                (float(np.mean(u_items[cid])), catalog.get_champion_cost(cid, u_rarities.get(cid, 0)), cid)
                for cid, cnt in u_cnt.items()
                if cnt / len(indices) >= 0.90
            ]
            if not candidates:
                continue
            candidates.sort(reverse=True)
            focus_cid = candidates[0][2]

        # Tìm các bàn có tướng chủ lực nhưng không lấy lõi anh hùng này
        focus_slug = normalize_entity_slug(focus_cid)
        matching_champ_boards: Set[int] = set()
        for cid_key, bset in champ_boards_all.items():
            if cid_key.lower() == focus_cid.lower() or normalize_entity_slug(cid_key) == focus_slug:
                matching_champ_boards |= bset
        baseline_indices = sorted(matching_champ_boards - set(indices))
        if not baseline_indices:
            continue
        baseline = float(placements[np.asarray(baseline_indices, dtype=int)].mean())
        ev = score_peak_candidate(indices, placements, baseline, total_boards, cfg)
        if not _passes_peak_thresholds(ev, baseline, cfg):
            continue

        aug_vi = catalog.get_display_name(aug_id, "augment", "vi")
        aug_en = catalog.get_display_name(aug_id, "augment", "en")
        champ_vi = catalog.get_display_name(focus_cid, "champion", "vi")
        champ_en = catalog.get_display_name(focus_cid, "champion", "en")
        canon_cid = catalog.canonical_id(focus_cid, "champion")
        canon_aug = catalog.canonical_id(aug_id, "augment")
        sig = "peak-hero-" + hashlib.md5(f"hero|{canon_aug}".encode("utf-8")).hexdigest()[:10]
        out.append({
            "kind": "hero_augment",
            "comp_signature": sig,
            "indices": indices,
            "evidence": {
                **{k: ev[k] for k in ("boards", "avg_placement", "bayes_avg_placement", "baseline_avg_placement", "delta", "top4_rate", "win_rate", "play_rate", "ci_upper")},
                "baseline_label_vi": f"khi {champ_vi} không có lõi này",
                "baseline_label_en": f"when {champ_en} lacks this augment",
            },
            "peak_score": ev["peak_score"],
            "headline_vi": f"Lõi anh hùng {aug_vi}: {champ_vi} thành chủ lực, hạng TB {ev['avg_placement']:.2f} ({ev['boards']} bàn).",
            "headline_en": f"Hero augment {aug_en}: {champ_en} carry averages {ev['avg_placement']:.2f} ({ev['boards']} boards).",
            "focus_champion_id": canon_cid,
            "focus_augment_id": canon_aug,
        })
    return out, False


def detect_artifact_spikes(
    parsed_units: List[List[Dict[str, Any]]],
    catalog: StaticEntityCatalog,
    placements: np.ndarray,
    total_boards: int,
    config: Optional[Dict[str, Any]] = None,
) -> List[Dict[str, Any]]:
    cfg = _tier_cfg(config)
    no_art_indices: defaultdict = defaultdict(list)
    art_pair_indices: defaultdict = defaultdict(list)

    for r_i, units in enumerate(parsed_units):
        for u in units:
            cid = u["cid"]
            arts = [it for it in (u.get("items") or []) if is_artifact_item(it, catalog)]
            if not arts:
                no_art_indices[cid].append(r_i)
            else:
                for art in set(arts):
                    art_pair_indices[(cid, art)].append(r_i)

    out: List[Dict[str, Any]] = []
    for (cid, art_id), indices in art_pair_indices.items():
        base_idx = no_art_indices.get(cid)
        if not base_idx:
            continue
        baseline = float(placements[np.asarray(base_idx, dtype=int)].mean())
        ev = score_peak_candidate(indices, placements, baseline, total_boards, cfg)
        if not _passes_peak_thresholds(ev, baseline, cfg):
            continue
        champ_vi = catalog.get_display_name(cid, "champion", "vi")
        champ_en = catalog.get_display_name(cid, "champion", "en")
        art_vi = catalog.get_display_name(art_id, "item", "vi")
        art_en = catalog.get_display_name(art_id, "item", "en")
        canon_cid = catalog.canonical_id(cid, "champion")
        canon_art = catalog.canonical_id(art_id, "item")
        sig = "peak-art-" + hashlib.md5(f"art|{canon_cid}|{canon_art}".encode("utf-8")).hexdigest()[:10]
        out.append({
            "kind": "artifact_spike",
            "comp_signature": sig,
            "indices": indices,
            "evidence": {
                **{k: ev[k] for k in ("boards", "avg_placement", "bayes_avg_placement", "baseline_avg_placement", "delta", "top4_rate", "win_rate", "play_rate", "ci_upper")},
                "baseline_label_vi": f"khi {champ_vi} không có tạo tác",
                "baseline_label_en": f"when {champ_en} has no artifact",
            },
            "peak_score": ev["peak_score"],
            "headline_vi": f"{champ_vi} cầm tạo tác {art_vi}: hạng TB {ev['avg_placement']:.2f} so với {baseline:.2f} ({ev['boards']} bàn).",
            "headline_en": f"{champ_en} with artifact {art_en}: {ev['avg_placement']:.2f} avg vs {baseline:.2f} ({ev['boards']} boards).",
            "focus_champion_id": canon_cid,
            "focus_item_ids": [canon_art],
        })
    return out


def detect_emerging_comps(
    all_clusters: List[Dict[str, Any]],
    cluster_indices: Dict[str, List[int]],
    prev_cluster_stats: Optional[Dict[str, Any]],
    placements: np.ndarray,
    total_boards: int,
    config: Optional[Dict[str, Any]] = None,
) -> Tuple[List[Dict[str, Any]], bool]:
    cfg = _tier_cfg(config)
    if not prev_cluster_stats or not isinstance(prev_cluster_stats, dict):
        return [], True

    growth_min = float(cfg["PEAK_EMERGING_GROWTH"])
    out: List[Dict[str, Any]] = []
    for c in all_clusters:
        sig = c["comp_signature"]
        prev = prev_cluster_stats.get(sig)
        if not isinstance(prev, dict):
            continue
        prev_pr = float(prev.get("play_rate") or 0.0)
        cur_pr = float(c.get("play_rate") or 0.0)
        if prev_pr <= 0 or cur_pr < growth_min * prev_pr:
            continue
        indices = cluster_indices.get(sig) or []
        if not indices:
            continue
        ev = score_peak_candidate(indices, placements, 4.5, total_boards, cfg)
        if not _passes_peak_thresholds(ev, 4.5, cfg, ignore_play_rate=True):
            continue
        growth = cur_pr / prev_pr
        out.append({
            "kind": "emerging",
            "comp_signature": sig,
            "indices": indices,
            "cluster_comp": c,
            "evidence": {
                **{k: ev[k] for k in ("boards", "avg_placement", "bayes_avg_placement", "baseline_avg_placement", "delta", "top4_rate", "win_rate", "play_rate", "ci_upper")},
                "baseline_label_vi": "so với mức trung bình 4.5",
                "baseline_label_en": "vs 4.5 baseline",
            },
            "peak_score": ev["peak_score"],
            "headline_vi": f"{c['name']}: tỉ lệ chơi tăng {growth:.1f}x so với hôm qua, hạng TB {ev['avg_placement']:.2f} ({ev['boards']} bàn).",
            "headline_en": f"{c['name_en']}: play rate up {growth:.1f}x vs yesterday, averaging {ev['avg_placement']:.2f} ({ev['boards']} boards).",
            "focus_champion_id": next((u["character_id"] for u in c.get("core_units") or [] if u.get("role") == "carry"), None),
        })
    return out, False


def evaluate_admin_watch(
    watch_rows: List[Dict[str, Any]],
    parsed_units: List[List[Dict[str, Any]]],
    catalog: StaticEntityCatalog,
    placements: np.ndarray,
    total_boards: int,
    config: Optional[Dict[str, Any]] = None,
) -> Tuple[List[Dict[str, Any]], List[Dict[str, Any]]]:
    cfg = _tier_cfg(config)
    confirm_boards = int(cfg["PEAK_CONFIRM_BOARDS"])
    board_unit_keys: List[Set[str]] = []
    for units in parsed_units:
        keys: Set[str] = set()
        for u in units:
            cid = str(u.get("cid") or "").strip()
            if cid:
                keys.add(cid.lower())
                keys.add(normalize_entity_slug(cid))
        board_unit_keys.append(keys)

    candidates: List[Dict[str, Any]] = []
    watch_results: List[Dict[str, Any]] = []
    for row in watch_rows:
        sig = str(row.get("comp_signature") or "").strip()
        if not sig:
            continue
        core_units = row.get("core_units") if isinstance(row.get("core_units"), list) else []
        core_keys: List[Set[str]] = []
        carry_keys: List[Set[str]] = []
        for u in core_units:
            if not isinstance(u, dict):
                continue
            raw_cid = str(u.get("champion_id") or u.get("character_id") or "").strip()
            if not raw_cid:
                continue
            canon_cid = catalog.canonical_id(raw_cid, "champion")
            ukeys = {raw_cid.lower(), canon_cid.lower(), normalize_entity_slug(raw_cid)}
            core_keys.append(ukeys)
            if u.get("is_carry") or u.get("role") == "carry":
                carry_keys.append(ukeys)

        matched_indices: List[int] = []
        if core_keys:
            min_shared = max(4, math.ceil(0.5 * len(core_keys)))
            for r_i, bkeys in enumerate(board_unit_keys):
                if carry_keys and not all(ck & bkeys for ck in carry_keys):
                    continue
                shared = sum(1 for ck in core_keys if ck & bkeys)
                if shared >= min_shared:
                    matched_indices.append(r_i)

        n = len(matched_indices)
        if n == 0:
            ev = score_peak_candidate([], placements, 4.5, total_boards, cfg)
            status = "needs_data"
            watch_results.append({
                "comp_signature": sig,
                "status": status,
                "boards": 0,
                "avg_placement": None,
            })
        else:
            ev = score_peak_candidate(matched_indices, placements, 4.5, total_boards, cfg)
            if n < confirm_boards:
                status = "needs_data"
            elif ev["ci_upper"] < 4.5:
                status = "confirmed"
            elif ev["avg_placement"] > 4.5:
                status = "not_working"
            else:
                status = "needs_data"
            watch_results.append({
                "comp_signature": sig,
                "status": status,
                "boards": n,
                "avg_placement": ev["avg_placement"],
            })

        if status == "not_working":
            continue

        title_vi = str(row.get("custom_name") or sig)
        title_en = str((row.get("guide_notes") or {}).get("custom_name_en") or title_vi)
        if n == 0:
            hl_vi = f"Đội hình đang theo dõi {title_vi}: chưa có bàn phù hợp trong cửa sổ hiện tại."
            hl_en = f"Watched comp {title_en}: no matching boards in current window yet."
        else:
            hl_vi = f"Đội hình đang theo dõi {title_vi}: hạng TB {ev['avg_placement']:.2f} ({n} bàn)."
            hl_en = f"Watched comp {title_en}: {ev['avg_placement']:.2f} avg placement ({n} boards)."

        candidates.append({
            "kind": "admin_watch",
            "comp_signature": sig,
            "indices": matched_indices,
            "admin_row": row,
            "forced_status": status,
            "evidence": {
                "boards": ev["boards"],
                "avg_placement": ev["avg_placement"],
                "bayes_avg_placement": ev["bayes_avg_placement"],
                "baseline_avg_placement": ev["baseline_avg_placement"],
                "delta": ev["delta"],
                **({
                    "top4_rate": ev["top4_rate"],
                    "win_rate": ev["win_rate"],
                    "play_rate": ev["play_rate"],
                    "ci_upper": ev["ci_upper"],
                } if n > 0 else {}),
                "baseline_label_vi": "so với mức trung bình 4.5",
                "baseline_label_en": "vs 4.5 baseline",
            },
            "peak_score": ev["peak_score"] if n > 0 else 0.0,
            "headline_vi": hl_vi,
            "headline_en": hl_en,
            "focus_champion_id": next(
                (str(u.get("champion_id") or u.get("character_id")) for u in core_units if isinstance(u, dict) and (u.get("is_carry") or u.get("role") == "carry")),
                None,
            ),
        })
    return candidates, watch_results


def _match_prev_peak_days(cand: Dict[str, Any], prev_peak_entries: List[Dict[str, Any]]) -> int:
    sig = cand["comp_signature"]
    for pe in prev_peak_entries:
        if pe.get("comp_signature") == sig:
            peak = pe.get("peak") if isinstance(pe.get("peak"), dict) else {}
            return int(peak.get("days_seen") or 1) + 1
    c_key = (
        cand.get("kind"),
        cand.get("focus_champion_id"),
        tuple(cand.get("focus_item_ids") or []),
        cand.get("focus_augment_id"),
    )
    for pe in prev_peak_entries:
        peak = pe.get("peak") if isinstance(pe.get("peak"), dict) else {}
        p_key = (
            peak.get("kind"),
            peak.get("focus_champion_id"),
            tuple(peak.get("focus_item_ids") or []),
            peak.get("focus_augment_id"),
        )
        if p_key == c_key and c_key[1] is not None:
            return int(peak.get("days_seen") or 1) + 1
    return 1


def build_daily_tier_list(
    all_clusters: List[Dict[str, Any]],
    cluster_indices: Dict[str, List[int]],
    df: pd.DataFrame,
    parsed_units: List[List[Dict[str, Any]]],
    parsed_traits: List[List[Dict[str, Any]]],
    parsed_augs: List[List[str]],
    catalog: StaticEntityCatalog,
    set_id: str,
    patch: str,
    live_context: Dict[str, Any],
    *,
    prev_list: Optional[Dict[str, Any]] = None,
    watch_rows: Optional[List[Dict[str, Any]]] = None,
    augments_available: bool = True,
    config: Optional[Dict[str, Any]] = None,
) -> Dict[str, Any]:
    cfg = _tier_cfg(config)
    n_rows = len(df)
    placements = df["placement"].to_numpy(dtype=np.float32) if n_rows > 0 else np.array([], dtype=np.float32)

    prev_entries = (prev_list or {}).get("entries") if isinstance((prev_list or {}).get("entries"), list) else []
    prev_ctx = (prev_list or {}).get("context") if isinstance((prev_list or {}).get("context"), dict) else {}
    prev_cluster_stats = prev_ctx.get("cluster_stats") if isinstance(prev_ctx.get("cluster_stats"), dict) else None

    s_items, a_items = rank_sa_candidates(all_clusters, prev_entries, cfg, catalog=catalog)
    max_total = int(cfg["TIER_LIST_MAX"])
    peak_cap = int(cfg["TIER_PEAK_MAX"])
    watch_cap = int(cfg["TIER_WATCH_MAX"])
    confirm_boards = int(cfg["PEAK_CONFIRM_BOARDS"])

    prelim_sa = s_items + a_items[: max(0, max_total - len(s_items))]
    sa_sigs = {x["comp_signature"] for x in prelim_sa}

    detectors_skipped: List[str] = []
    watch_candidates, watch_results = evaluate_admin_watch(
        watch_rows or [], parsed_units, catalog, placements, n_rows, cfg
    )
    hidden_candidates = detect_hidden_gems(all_clusters, cluster_indices, sa_sigs, placements, n_rows, cfg)
    off_role_candidates = detect_off_role_builds(parsed_units, catalog, placements, n_rows, cfg)
    artifact_candidates = detect_artifact_spikes(parsed_units, catalog, placements, n_rows, cfg)
    hero_candidates, hero_skipped = detect_hero_augments(
        parsed_units, parsed_augs, catalog, placements, n_rows, augments_available, cfg
    )
    if hero_skipped:
        detectors_skipped.append("hero_augment")
    emerging_candidates, emerging_skipped = detect_emerging_comps(
        all_clusters, cluster_indices, prev_cluster_stats, placements, n_rows, cfg
    )
    if emerging_skipped:
        detectors_skipped.append("emerging")

    chosen_peak: List[Dict[str, Any]] = []
    chosen_sigs: Set[str] = set(sa_sigs)
    seen_focus_kind: Set[Tuple[str, Optional[str]]] = set()

    # 1. Ưu tiên tối đa TIER_WATCH_MAX đội hình admin đang theo dõi
    for wc in watch_candidates:
        if len(chosen_peak) >= min(peak_cap, watch_cap):
            break
        if wc["comp_signature"] in chosen_sigs:
            continue
        chosen_peak.append(wc)
        chosen_sigs.add(wc["comp_signature"])

    # 2. Xếp các ứng viên Peak tự động theo peak_score, loại trùng S/A và trùng (focus_champion, kind)
    auto_candidates = hidden_candidates + off_role_candidates + hero_candidates + artifact_candidates + emerging_candidates
    auto_candidates.sort(key=lambda x: x["peak_score"], reverse=True)
    sa_units_list = [x["comp"].get("core_units") or [] for x in prelim_sa]

    for cand in auto_candidates:
        if len(chosen_peak) >= peak_cap:
            break
        if cand["comp_signature"] in chosen_sigs:
            continue
        c_comp = cand.get("cluster_comp")
        if c_comp is not None:
            c_units = c_comp.get("core_units") or []
            if any(comps_overlap(c_units, sa_u, min_shared=6, catalog=catalog) for sa_u in sa_units_list):
                continue
        focus_key = (cand["kind"], cand.get("focus_champion_id"))
        if focus_key[1] is not None and focus_key in seen_focus_kind:
            continue
        chosen_peak.append(cand)
        chosen_sigs.add(cand["comp_signature"])
        if focus_key[1] is not None:
            seen_focus_kind.add(focus_key)

    prev_peak_entries = [e for e in prev_entries if isinstance(e, dict) and e.get("tier") == "Peak"]
    peak_entries: List[Dict[str, Any]] = []
    for idx, cand in enumerate(chosen_peak, 1):
        days_seen = _match_prev_peak_days(cand, prev_peak_entries)
        ev = cand["evidence"]
        if cand["kind"] == "admin_watch":
            status = cand["forced_status"]
            comp_row = dict(cand["admin_row"])
            notes = dict(comp_row.get("guide_notes") or {}) if isinstance(comp_row.get("guide_notes"), dict) else {}
            live_obj = dict(notes.get("live") or {}) if isinstance(notes.get("live"), dict) else {"source": "curated_with_ai_stats"}
            notes["live"] = live_obj
            comp_row["guide_notes"] = notes
            if ev["boards"] > 0:
                comp_row["games_count"] = ev["boards"]
                comp_row["avg_placement"] = ev["avg_placement"]
                if "top4_rate" in ev:
                    comp_row["top4_rate"] = ev["top4_rate"]
                if "win_rate" in ev:
                    comp_row["win_rate"] = ev["win_rate"]
        else:
            status = "confirmed" if ev["boards"] >= confirm_boards and days_seen >= 2 else "needs_data"
            comp_dict = cand.get("cluster_comp")
            if comp_dict is None:
                comp_dict = summarize_board_group(
                    cand["indices"], df, parsed_units, parsed_traits, parsed_augs, catalog, n_rows, min_core_units=3
                )
                if comp_dict is None:
                    comp_dict = summarize_board_group(
                        cand["indices"], df, parsed_units, parsed_traits, parsed_augs, catalog, n_rows, min_core_units=1
                    )
            if comp_dict is None:
                continue
            comp_copy = dict(comp_dict)
            comp_copy["comp_signature"] = cand["comp_signature"]
            comp_row = build_meta_comp_row(comp_copy, catalog, set_id, patch, live_context)
            comp_row["tier_override"] = None

        peak_info: Dict[str, Any] = {
            "kind": cand["kind"],
            "status": status,
            "headline_vi": cand["headline_vi"],
            "headline_en": cand["headline_en"],
            "evidence": ev,
            "days_seen": days_seen,
        }
        if cand.get("focus_champion_id"):
            peak_info["focus_champion_id"] = cand["focus_champion_id"]
        if cand.get("focus_item_ids"):
            peak_info["focus_item_ids"] = cand["focus_item_ids"]
        if cand.get("focus_augment_id"):
            peak_info["focus_augment_id"] = cand["focus_augment_id"]

        peak_entries.append({
            "rank": len(peak_entries) + 1,
            "tier": "Peak",
            "comp_signature": cand["comp_signature"],
            "score": round(float(ev["bayes_avg_placement"]), 4),
            "smoothed_score": round(float(ev["bayes_avg_placement"]), 4),
            "prev_tier": "Peak" if days_seen > 1 else None,
            "days_in_list": days_seen,
            "peak": peak_info,
            "comp": comp_row,
        })

    remaining_a = max(0, max_total - len(s_items) - len(peak_entries))
    a_items = a_items[:remaining_a]

    entries: List[Dict[str, Any]] = []
    for r_idx, item in enumerate(s_items, 1):
        comp_row = build_meta_comp_row(dict(item["comp"]), catalog, set_id, patch, live_context)
        comp_row["tier_override"] = None
        entries.append({
            "rank": r_idx,
            "tier": "S",
            "comp_signature": item["comp_signature"],
            "score": item["score"],
            "smoothed_score": item["smoothed_score"],
            "prev_tier": item["prev_tier"],
            "days_in_list": item["days_in_list"],
            "comp": comp_row,
        })
    for r_idx, item in enumerate(a_items, 1):
        comp_row = build_meta_comp_row(dict(item["comp"]), catalog, set_id, patch, live_context)
        comp_row["tier_override"] = None
        entries.append({
            "rank": r_idx,
            "tier": "A",
            "comp_signature": item["comp_signature"],
            "score": item["score"],
            "smoothed_score": item["smoothed_score"],
            "prev_tier": item["prev_tier"],
            "days_in_list": item["days_in_list"],
            "comp": comp_row,
        })
    entries.extend(peak_entries)

    generated_at = str(live_context.get("generated_at") or datetime.now(timezone.utc).isoformat())
    list_date = generated_at[:10]
    cluster_stats = {
        c["comp_signature"]: {
            "play_rate": float(c["play_rate"]),
            "bayes": float(c["bayesian_avg_placement"]),
            "games": int(c["games_count"]),
        }
        for c in all_clusters
    }
    thresholds = {
        k: float(cfg[k])
        for k in (
            "TIER_LIST_MAX", "TIER_S_MAX", "TIER_PEAK_MAX", "TIER_WATCH_MAX", "TIER_MIN_GAMES",
            "TIER_S_MAX_SCORE", "TIER_A_MAX_SCORE", "TIER_S_MIN_TOP4", "TIER_A_MIN_TOP4",
            "TIER_HYSTERESIS", "TIER_SMOOTH_TODAY", "TIER_CI_Z", "PEAK_MIN_BOARDS",
            "PEAK_CONFIRM_BOARDS", "PEAK_MAX_PLAY_RATE", "PEAK_MAX_BAYES", "PEAK_BAYES_M",
            "PEAK_EMERGING_GROWTH",
        )
    }

    return {
        "set_id": set_id,
        "list_date": list_date,
        "patch": patch,
        "generated_at": generated_at,
        "entries": entries,
        "context": {
            "generated_at": generated_at,
            "sample_matches": int(live_context.get("sample_matches") or 0),
            "window_days": int(live_context.get("window_days") or 4),
            "sample_regions": list(live_context.get("sample_regions") or []),
            "seed_rank_floor": str(live_context.get("seed_rank_floor") or "emerald"),
            "augments_available": bool(augments_available),
            "detectors_skipped": detectors_skipped,
            "cluster_stats": cluster_stats,
            "watch_results": watch_results,
            "thresholds": thresholds,
        },
    }


def is_missing_table_error(exc: Exception) -> bool:
    msg = str(exc).lower()
    return (
        "404" in msg
        or "pgrst205" in msg
        or "42p01" in msg
        or "schema cache" in msg
        or "does not exist" in msg
    )


def fetch_previous_tier_list(set_id: str, today_date: str) -> Optional[Dict[str, Any]]:
    resp = supabase_request(
        "GET",
        "meta_tier_list",
        params={"set_id": f"eq.{set_id}", "list_date": f"lt.{today_date}", "order": "list_date.desc", "limit": "1"},
    )
    rows = resp.json()
    return rows[0] if isinstance(rows, list) and rows and isinstance(rows[0], dict) else None


def fetch_peak_watch_comps(set_id: str) -> List[Dict[str, Any]]:
    resp = supabase_request(
        "GET",
        "meta_comps",
        params={"set_id": f"eq.{set_id}", "guide_notes->>peak_watch": "eq.true", "select": "*"},
    )
    rows = resp.json()
    return rows if isinstance(rows, list) else []


tier_list_summary: Dict[str, Any] = {"status": "skipped", "reason": "not_published"}
try:
    today_utc = str(LIVE_CONTEXT["generated_at"])[:10]
    prev_tier_list = None
    watch_comp_rows: List[Dict[str, Any]] = []
    if CONFIG["PUSH_TO_SUPABASE"] and MAIN_PUBLISH_OK:
        try:
            prev_tier_list = fetch_previous_tier_list(SET_ID, today_utc)
            if prev_tier_list and prev_tier_list.get("patch") != ACTIVE_PATCH:
                prev_tier_list = None
        except Exception as exc:
            if is_missing_table_error(exc):
                raise
            print(f"[TierList] Không đọc được bảng ngày hôm qua ({exc}).")
        try:
            watch_comp_rows = fetch_peak_watch_comps(SET_ID)
        except Exception as exc:
            print(f"[TierList] Không đọc được danh sách Peak watch ({exc}).")

    DAILY_TIER_LIST = build_daily_tier_list(
        ALL_CLUSTERS,
        ALL_CLUSTER_INDICES,
        DF_PARTICIPANTS,
        PARSED_UNITS,
        PARSED_TRAITS,
        PARSED_AUGS,
        CATALOG,
        SET_ID,
        ACTIVE_PATCH,
        LIVE_CONTEXT,
        prev_list=prev_tier_list,
        watch_rows=watch_comp_rows,
        augments_available=bool(SCHEMA_DISCOVERY.get("augments_available")),
        config=CONFIG,
    )
    DAILY_TIER_LIST_JSON_PATH.write_text(
        json.dumps(DAILY_TIER_LIST, ensure_ascii=False, indent=2), encoding="utf-8"
    )
    s_cnt = sum(1 for e in DAILY_TIER_LIST["entries"] if e["tier"] == "S")
    a_cnt = sum(1 for e in DAILY_TIER_LIST["entries"] if e["tier"] == "A")
    p_cnt = sum(1 for e in DAILY_TIER_LIST["entries"] if e["tier"] == "Peak")
    print(f"[TierList] Đã dựng bảng ngày {today_utc}: {len(DAILY_TIER_LIST['entries'])} đội hình (S={s_cnt}, A={a_cnt}, Peak={p_cnt}).")

    if CONFIG["PUSH_TO_SUPABASE"] and MAIN_PUBLISH_OK:
        supabase_request(
            "POST",
            "meta_tier_list?on_conflict=set_id,list_date",
            json=DAILY_TIER_LIST,
            headers=UPSERT_HEADERS,
        )
        cutoff_date = (datetime.now(timezone.utc) - timedelta(days=int(CONFIG["TIER_HISTORY_DAYS"]))).strftime("%Y-%m-%d")
        try:
            supabase_request(
                "DELETE",
                "meta_tier_list",
                params={"set_id": f"eq.{SET_ID}", "list_date": f"lt.{cutoff_date}"},
            )
        except Exception as cleanup_exc:
            print(f"[TierList] Bỏ qua dọn lịch sử cũ ({cleanup_exc}).")
        tier_list_summary = {
            "status": "ok",
            "entries": len(DAILY_TIER_LIST["entries"]),
            "s": s_cnt,
            "a": a_cnt,
            "peak": p_cnt,
        }
except Exception as exc:
    if is_missing_table_error(exc):
        tier_list_summary = {"status": "skipped", "reason": "table_missing"}
        print("[TierList] Bỏ qua ghi meta_tier_list (chưa chạy migration 008).")
    else:
        tier_list_summary = {"status": "error", "reason": str(exc)[:200]}
        print(f"[TierList Error] {exc}")

STAGE_MINUTES["upload"] = (time.monotonic() - upload_started) / 60
build_started = time.monotonic()
build_summary = dict(rows=0, days=0, bands=[], boards=0, unresolved={}, error=None)
rows = []
try:
    unresolved = {"champion": Counter(), "item": Counter()}
    rows = build_champion_build_daily(pd.DataFrame(BUILD_BOARDS), [board["units"] for board in BUILD_BOARDS],
                                      CATALOG, SET_ID, BASE_PATCH, unresolved=unresolved)
    CHAMPION_BUILD_JSON_PATH.write_text(json.dumps(rows, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    totals = [row for row in rows if row["champion_id"] == "__totals__"]
    build_summary.update(days=len({row["stat_date"] for row in totals}),
                         bands=sorted({row["rank_band"] for row in totals}),
                         boards=sum(row["instances"] for row in totals),
                         unresolved={kind: dict(counts.most_common(20)) for kind, counts in unresolved.items()})
    mismatches = check_build_telemetry(rows, BUILD_BOARDS, DF_PARTICIPANTS, ENTITY_TELEMETRY, CATALOG)
    if mismatches:
        print(f"[ChampionBuilds] Telemetry differs for {', '.join(mismatches[:20])}")
except Exception as exc:
    build_summary["error"] = str(exc)[:300]
    print(f"[ChampionBuilds] {exc}")
STAGE_MINUTES["builds"] = (time.monotonic() - build_started) / 60
if rows and not build_summary["error"] and CONFIG["PUSH_TO_SUPABASE"] and len(set(DF_PARTICIPANTS.match_id)) >= CONFIG["MIN_MATCHES_TO_PUBLISH"]:
    build_upload_started = time.monotonic()
    try:
        sync_champion_build_daily(rows, SET_ID, BASE_PATCH, build_summary)
    except Exception as exc:
        build_summary["error"] = str(exc)[:300]
        print(f"[ChampionBuilds upload] {exc}")
    finally:
        STAGE_MINUTES["upload"] += (time.monotonic() - build_upload_started) / 60
try:
    (WORK_DIR / "pipeline_run_summary.json").write_text(json.dumps({
        "published": MAIN_PUBLISH_OK,
        "minutes": STAGE_MINUTES,
        "matches_per_region": dict(Counter(match_region(mid) or CONFIG["PLATFORM_REGION"]
                                           for mid in {board["match_id"] for board in BUILD_BOARDS})),
        "champion_builds": build_summary,
    }), encoding="utf-8")
except OSError as exc:
    print(f"[Run summary] {exc}")


if CONFIG["PUSH_TO_SUPABASE"] and MAIN_PUBLISH_OK:
    report_sync_status("key_expired_403" if CRAWLER_KEY_EXPIRED else "ok", ACTIVE_SET, ACTIVE_PATCH, {
        **PUBLISHED_SUMMARY,
        "tier_list": tier_list_summary,
        "champion_builds": build_summary,
    })
    run_security_cleanup()


# %%
# ==============================================================================
# CELL 6: BÁO CÁO KIỂM CHỨNG NHANH (SANITY CHECK)
# ==============================================================================
print(f"\n================ TÓM TẮT META AI (SET {ACTIVE_SET} | PATCH {ACTIVE_PATCH}) ================")
print(f"Số trận sạch: {META_PAYLOAD['sample_matches']:,} | Số bàn cờ: {META_PAYLOAD['sample_participants']:,}")
print(f"Model CV ({MODEL_METRICS['cv_folds']}-Fold Group): AUC={MODEL_METRICS['top4_roc_auc']} | LogLoss={MODEL_METRICS['top4_logloss']} | MAE={MODEL_METRICS['placement_mae']}")

print("\n--- TOP 10 TƯỚNG ẢNH HƯỞNG MẠNH NHẤT (SHAP) ---")
for i, u in enumerate(TOP_CHAMPIONS[:10], 1):
    print(
        f"{i:2d}. {u['name_vi']:<18} ({u['character_id']:<16}) | "
        f"SHAP={u['importance']:5.2f} ({u['shap_impact']:+.3f}) | "
        f"T4={u['top4_rate']:4.1f}% | W={u['win_rate']:4.1f}% | Avg={u['avg_placement']:.2f} (n={u['games_count']})"
    )

print("\n--- TOP 8 ĐỘI HÌNH META GOM CỤM (S / A / B / C / D / SPICY) ---")
for idx, comp in enumerate(META_COMPS[:8], 1):
    traits_str = ", ".join(f"{t['num_units']} {t['name_vi']}" for t in comp["core_traits"][:3])
    carries = [u for u in comp["core_units"] if u["role"] in ("carry", "tank")][:2]
    carry_str = " | ".join(
        f"{c['name_vi']} ({c['role']}): " + ", ".join(f"{it['name_vi']}({it['delta']:+.2f})" for it in c["bis_items"])
        for c in carries
    )
    print(
        f"{idx:2d}. [{comp['tier']}] {comp['name']:<26} | "
        f"Avg={comp['avg_placement']:.2f} (Bayes={comp['bayesian_avg_placement']:.2f}) | "
        f"T4={comp['top4_rate']:4.1f}% | W={comp['win_rate']:4.1f}% | n={comp['games_count']}"
    )
    print(f"      Tộc/Hệ: {traits_str}")
    print(f"      Chủ lực & BiS: {carry_str}")
    print(
        f"      {comp['playstyle']} | Độ khó {comp['difficulty']['level']} ({comp['difficulty']['score']}) | "
        f"Cấp TB {comp['avg_level']} | Vàng bàn {comp['avg_board_gold']} | Tranh bài {comp['contested_rate']}%"
    )

if CRAWLER_KEY_EXPIRED:
    print(
        "\n[CẢNH BÁO VẬN HÀNH] RIOT_API_KEY đã hết hạn trong lúc thu thập. "
        "Checkpoint đã được lưu an toàn — hãy cập nhật khóa Riot mới trong /admin hoặc Secrets."
    )
    raise SystemExit(1)
