# %% [markdown]
# # TFT-Meta-AI-v1 (Part 3: Fine-Grained Set-Agnostic Pipeline)
# - **Checkpoint 3.1**: Crawl 2.000–5.000 trận VN2/SEA có Dual-Window Rate Limiter, Retry 429, Checkpoint/Resume & lọc cứng Set/Patch mới nhất.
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
from datetime import datetime, timezone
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


def report_sync_status(status: str, active_set: Optional[int], patch: Optional[str], summary: Dict[str, Any]) -> None:
    """Ghi nhận trạng thái chạy lên bảng public.system_sync_status (best-effort)."""
    if not CONFIG["PUSH_TO_SUPABASE"]:
        return
    try:
        now_iso = datetime.now(timezone.utc).isoformat()
        payload: Dict[str, Any] = {
            "job_name": "tft_meta_ai",
            "active_set_id": f"TFT{active_set}" if active_set else None,
            "detected_patch": patch,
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

CONFIG: Dict[str, Any] = {
    "PLATFORM_REGION": "vn2",          # vn2.api.riotgames.com
    "REGIONAL_ROUTE": "sea",           # sea.api.riotgames.com
    "QUEUE_ID_RANKED": 1100,           # Ranked TFT tiêu chuẩn
    "MIN_GAME_LENGTH_SEC": 900,        # Loại trận lỗi/AFK sớm (< 15 phút)

    # Quy mô thu thập & ngưỡng an toàn chống ghi đè dữ liệu non/rỗng
    "TARGET_MATCHES": int(os.environ.get("TARGET_MATCHES", "2500")),
    "MIN_MATCHES_TO_TRAIN": int(os.environ.get("MIN_MATCHES_TO_TRAIN", "25")),
    "MIN_MATCHES_TO_PUBLISH": int(os.environ.get("MIN_MATCHES_TO_PUBLISH", "200")),
    "SEED_RANK_FLOOR": SEED_RANK_FLOOR,
    "MAX_SEED_PLAYERS": 450,
    "MATCHES_PER_PLAYER": 20,
    "LOOKBACK_DAYS": 14,               # Chỉ lấy match ID trong 14 ngày gần nhất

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
    "TOP_COMPS_LIMIT": 20,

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

# ── 1.4 Tải metadata `static_entities` từ Supabase (Set-Agnostic) ──
class StaticEntityCatalog:
    def __init__(self, rows: List[Dict[str, Any]]):
        self.by_exact: Dict[Tuple[str, str], Dict[str, Any]] = {}
        self.by_slug: Dict[Tuple[str, str], Dict[str, Any]] = {}
        self.total_rows = len(rows)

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

    def get(self, raw_id: str, entity_type: str) -> Optional[Dict[str, Any]]:
        if not raw_id:
            return None
        etype = entity_type.lower()
        hit = self.by_exact.get((etype, raw_id.lower()))
        if hit:
            return hit
        return self.by_slug.get((etype, normalize_entity_slug(raw_id)))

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
            f"?select=id,set_id,entity_type,name,name_en,cost,traits,stats,mechanics"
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
    return StaticEntityCatalog(all_rows)

print(f"Khởi tạo xong! WORK_DIR = {WORK_DIR}")


# %%
# ==============================================================================
# CELL 2: CHECKPOINT 3.1 — RIOT API CRAWLER (2.000–5.000 TRẬN, RESUME-SAFE)
# ==============================================================================
class RiotKeyExpiredError(RuntimeError):
    pass


class DualWindowRateLimiter:
    """Quản lý chính xác giới hạn Riot Development Key: 20 req/s & 100 req/2 phút."""
    def __init__(self, per_sec: int = 19, per_2min: int = 98):
        self.per_sec = per_sec
        self.per_2min = per_2min
        self.win_sec: deque = deque()
        self.win_2min: deque = deque()

    def wait(self) -> None:
        while True:
            now = time.monotonic()
            while self.win_sec and now - self.win_sec[0] >= 1.05:
                self.win_sec.popleft()
            while self.win_2min and now - self.win_2min[0] >= 122.0:
                self.win_2min.popleft()

            sleep_sec = 0.0
            if len(self.win_sec) >= self.per_sec:
                sleep_sec = max(sleep_sec, 1.05 - (now - self.win_sec[0]))
            if len(self.win_2min) >= self.per_2min:
                sleep_sec = max(sleep_sec, 122.0 - (now - self.win_2min[0]))

            if sleep_sec > 0:
                time.sleep(sleep_sec + 0.05)
            else:
                ts = time.monotonic()
                self.win_sec.append(ts)
                self.win_2min.append(ts)
                return


class RiotTFTClient:
    def __init__(self, api_key: str, platform: str = "vn2", regional: str = "sea"):
        self.platform_base = f"https://{platform}.api.riotgames.com"
        self.regional_base = f"https://{regional}.api.riotgames.com"
        self.session = requests.Session()
        self.session.headers.update({"X-Riot-Token": api_key})
        self.limiter = DualWindowRateLimiter()
        self.request_count = 0

    def _get(self, url: str, params: Optional[Dict[str, Any]] = None, max_retries: int = 5) -> Optional[Any]:
        for attempt in range(max_retries):
            self.limiter.wait()
            try:
                resp = self.session.get(url, params=params, timeout=20)
                self.request_count += 1
            except requests.RequestException as exc:
                wait_s = min(30, 2 ** attempt)
                print(f"  [NetErr] {exc} -> thử lại sau {wait_s}s...")
                time.sleep(wait_s)
                continue

            if resp.status_code == 200:
                return resp.json()
            if resp.status_code == 429:
                retry_after = float(resp.headers.get("Retry-After", 5)) + random.uniform(0.5, 1.5)
                print(f"  [429 Rate Limit] Đợi {retry_after:.1f}s...")
                time.sleep(retry_after)
                continue
            if resp.status_code in (401, 403):
                raise RiotKeyExpiredError(
                    f"HTTP {resp.status_code}: RIOT_API_KEY hết hạn hoặc không hợp lệ. "
                    "Hãy cập nhật key mới trong Kaggle Secrets rồi chạy lại (dữ liệu đã được checkpoint)."
                )
            if resp.status_code == 404:
                return None
            if resp.status_code >= 500:
                wait_s = min(30, 2 ** (attempt + 1))
                print(f"  [HTTP {resp.status_code}] Đợi {wait_s}s...")
                time.sleep(wait_s)
                continue

            print(f"  [HTTP {resp.status_code}] Bỏ qua URL: {url}")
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


def build_ranked_match_queue(client: RiotTFTClient, saved_ids: Set[str], skipped_ids: Set[str]) -> List[str]:
    target_matches = CONFIG["TARGET_MATCHES"]
    if len(saved_ids) >= target_matches:
        return []

    floor = CONFIG["SEED_RANK_FLOOR"]
    divisions = ("I", "II", "III", "IV")
    ladders: List[Tuple[str, Optional[str]]] = [(tier, None) for tier in ("challenger", "grandmaster", "master")]
    if floor != "master":
        for tier in ("diamond", "emerald", "platinum", "gold"):
            ladders.extend((tier, division) for division in divisions)
            if tier == floor:
                break

    lookback_days = CONFIG["LOOKBACK_DAYS"] if floor == "master" else 1
    start_time = int(time.time()) - lookback_days * 86400
    needed_ids = math.ceil(target_matches * 1.45) - len(saved_ids)
    seen_players: Set[str] = set()
    seen_matches = saved_ids | skipped_ids
    match_queue: List[str] = []

    for tier, division in ladders:
        entries = client.get_league_entries(tier, division)
        label = f"{tier.upper()} {division}" if division else tier.upper()
        print(f"[Seed] Bậc {label}: lấy được {len(entries)} người chơi.")
        for entry in sorted(entries, key=lambda entry: entry.get("leaguePoints", 0), reverse=True):
            puuid = entry.get("puuid")
            if not puuid and entry.get("summonerId"):
                puuid = client.get_puuid_by_summoner_id(entry["summonerId"])
            if not puuid or puuid in seen_players:
                continue
            seen_players.add(puuid)
            for match_id in client.get_match_ids(puuid, count=CONFIG["MATCHES_PER_PLAYER"], start_time=start_time):
                if match_id not in seen_matches:
                    seen_matches.add(match_id)
                    match_queue.append(match_id)
            if len(seen_players) % 50 == 0:
                print(f"[Queue] Đã quét {len(seen_players)} người chơi, tìm được {len(match_queue)} Match IDs mới.")
            if len(match_queue) >= needed_ids or len(seen_players) >= CONFIG["MAX_SEED_PLAYERS"]:
                return match_queue

    return match_queue


def extract_major_minor_patch(game_version: str) -> str:
    """
    Hỗ trợ cả chuẩn cũ ('Version 16.23.621.1234' / 'Releases/16.23')
    lẫn chuẩn TFT Unreal Mùa 19 ('19.1.0').
    """
    if not game_version:
        return "unknown"
    m = re.search(r"(\d+)\.(\d+)", str(game_version))
    return f"{m.group(1)}.{m.group(2)}" if m else str(game_version).strip()


def patch_to_tuple(patch_str: str) -> Tuple[int, int]:
    m = re.match(r"^(\d+)\.(\d+)$", str(patch_str))
    return (int(m.group(1)), int(m.group(2))) if m else (0, 0)


def match_patch(info: Dict[str, Any], target_set: int, target_patch: str) -> str:
    version = str(info.get("game_version") or "").strip()
    # A masked version can identify a set's launch patch only after checking the set.
    if (
        info.get("tft_set_number") == target_set
        and patch_to_tuple(target_patch) == (target_set, 1)
        and re.fullmatch(r"TFT Unreal Version \?(?:\.\?)+", version, re.IGNORECASE)
    ):
        return target_patch
    return extract_major_minor_patch(version)


def load_existing_checkpoint(
    target_set: Optional[int] = None, target_patch: Optional[str] = None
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
                        saved_ids.add(mid)
                        if len(sample_infos) < 50:
                            sample_infos.append(info)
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
    client = RiotTFTClient(RIOT_API_KEY, CONFIG["PLATFORM_REGION"], CONFIG["REGIONAL_ROUTE"])

    active_set: Optional[int] = (
        int(CONFIG["TARGET_SET_NUMBER"]) if str(CONFIG["TARGET_SET_NUMBER"]).isdigit() else None
    )
    active_patch: Optional[str] = (
        None if CONFIG["TARGET_PATCH_MODE"] == "latest" else str(CONFIG["TARGET_PATCH_MODE"])
    )
    saved_ids, skipped_ids, existing_infos = load_existing_checkpoint(active_set, active_patch)
    print(f"[Checkpoint] Đã có sẵn {len(saved_ids)} trận hợp lệ và {len(skipped_ids)} trận đã bỏ qua.")

    def infer_set_patch_from_infos(infos: List[Dict[str, Any]]) -> Tuple[Optional[int], Optional[str]]:
        s_val = active_set
        p_val = active_patch
        sets_found = [int(i.get("tft_set_number", 0)) for i in infos if i.get("tft_set_number")]
        if s_val is None and sets_found:
            s_val = max(sets_found)
        if p_val is None and s_val is not None:
            patches_found = [
                extract_major_minor_patch(i.get("game_version", ""))
                for i in infos
                if int(i.get("tft_set_number", 0)) == s_val
            ]
            if patches_found:
                p_val = max(patches_found, key=patch_to_tuple)
        return s_val, p_val

    if existing_infos:
        active_set, active_patch = infer_set_patch_from_infos(existing_infos)

    try:
        print(f"[Seed] Nguồn mẫu từ {SEED_RANK_LABELS[SEED_RANK_FLOOR]} trở lên.")
        match_queue = build_ranked_match_queue(client, saved_ids, skipped_ids)
        print(f"[Queue] Hoàn tất gom {len(match_queue)} Match IDs mới.")

        # Bước 3: Nếu chưa chốt được Set & Patch, thăm dò 20 trận mới nhất
        probe_buffer: List[Dict[str, Any]] = []
        pending_ids = [mid for mid in match_queue if mid not in saved_ids and mid not in skipped_ids]

        if (active_set is None or active_patch is None) and pending_ids:
            print("[Probe] Đang thăm dò 20 trận mới nhất để khóa cứng Set & Patch...")
            probe_candidates = pending_ids[:20]
            pending_ids = pending_ids[20:]
            for mid in probe_candidates:
                mdata = client.get_match_detail(mid)
                if not mdata or "info" not in mdata:
                    continue
                info = mdata["info"]
                if info.get("queue_id") == CONFIG["QUEUE_ID_RANKED"]:
                    probe_buffer.append(mdata)

            active_set, active_patch = infer_set_patch_from_infos([m["info"] for m in probe_buffer])
    except RiotKeyExpiredError as exc:
        CRAWLER_KEY_EXPIRED = True
        print(f"\n[DỪNG AN TOÀN - KHÓA RIOT HẾT HẠN SỚM] {exc}")
        report_sync_status("key_expired_403", active_set, active_patch, {
            "saved_matches": len(saved_ids),
            "error": str(exc),
        })
        if active_set is None or active_patch is None or len(saved_ids) < CONFIG["MIN_MATCHES_TO_TRAIN"]:
            print(
                f"Chưa đủ dữ liệu checkpoint để huấn luyện an toàn (hiện có {len(saved_ids)} trận). "
                "Giữ nguyên dữ liệu cũ trên Supabase và dừng pipeline."
            )
            raise SystemExit(1)
        return active_set, active_patch

    if active_set is None or active_patch is None:
        print("[Chờ dữ liệu] Chưa có trận Ranked mẫu phù hợp để xác định mùa và patch.")
        report_sync_status("waiting_for_live_set", active_set, active_patch, {"saved_matches": 0})
        raise SystemExit(0)
    saved_ids, _, _ = load_existing_checkpoint(active_set, active_patch)
    print(f"=== KHÓA CỨNG BỘ LỌC: SET {active_set} | PATCH {active_patch} | MỤC TIÊU {CONFIG['TARGET_MATCHES']} TRẬN ===")

    # Bước 4: Kéo & ghi checkpoint liên tục
    t0 = time.monotonic()
    newly_saved = 0
    newly_skipped = 0

    def is_valid_match(mdata: Dict[str, Any]) -> Tuple[bool, str]:
        info = mdata.get("info", {})
        if info.get("queue_id") != CONFIG["QUEUE_ID_RANKED"]:
            return False, "non_ranked"
        if int(info.get("tft_set_number", -1)) != active_set:
            return False, "wrong_set"
        if match_patch(info, active_set, active_patch) != active_patch:
            return False, "old_patch"
        if float(info.get("game_length", 0)) < CONFIG["MIN_GAME_LENGTH_SEC"]:
            return False, "too_short"
        if len(info.get("participants", [])) != 8:
            return False, "not_8_players"
        return True, "ok"

    skip_reasons: Counter = Counter()

    with RAW_MATCHES_PATH.open("a", encoding="utf-8") as f_raw, SKIPPED_IDS_PATH.open("a", encoding="utf-8") as f_skip:
        # Xử lý probe_buffer trước
        for mdata in probe_buffer:
            mid = mdata.get("metadata", {}).get("match_id", "")
            ok, reason = is_valid_match(mdata)
            if ok and mid not in saved_ids:
                f_raw.write(json.dumps(mdata, ensure_ascii=False) + "\n")
                saved_ids.add(mid)
                newly_saved += 1
            elif mid:
                f_skip.write(mid + "\n")
                skipped_ids.add(mid)
                skip_reasons[reason] += 1
                newly_skipped += 1
        f_raw.flush()
        f_skip.flush()

        try:
            for mid in pending_ids:
                if len(saved_ids) >= CONFIG["TARGET_MATCHES"]:
                    break

                mdata = client.get_match_detail(mid)
                if not mdata:
                    f_skip.write(mid + "\n")
                    skipped_ids.add(mid)
                    skip_reasons["not_found"] += 1
                    newly_skipped += 1
                    continue

                ok, reason = is_valid_match(mdata)
                if ok:
                    f_raw.write(json.dumps(mdata, ensure_ascii=False) + "\n")
                    saved_ids.add(mid)
                    newly_saved += 1
                else:
                    f_skip.write(mid + "\n")
                    skipped_ids.add(mid)
                    skip_reasons[reason] += 1
                    newly_skipped += 1

                if (newly_saved + newly_skipped) % 25 == 0:
                    f_raw.flush()
                    f_skip.flush()
                    elapsed_min = max((time.monotonic() - t0) / 60.0, 1e-6)
                    rate = (newly_saved + newly_skipped) / elapsed_min
                    print(
                        f"  [Progress] Hợp lệ: {len(saved_ids)}/{CONFIG['TARGET_MATCHES']} "
                        f"| Mới thêm: +{newly_saved} | Bỏ qua: {newly_skipped} ({dict(skip_reasons)}) "
                        f"| Tốc độ: {rate:.1f} trận/phút"
                    )
        except RiotKeyExpiredError as exc:
            CRAWLER_KEY_EXPIRED = True
            f_raw.flush()
            f_skip.flush()
            print(f"\n[DỪNG AN TOÀN] {exc}")
            print(f"Đã bảo toàn {len(saved_ids)} trận trong {RAW_MATCHES_PATH}.")
            report_sync_status("key_expired_403", active_set, active_patch, {
                "saved_matches": len(saved_ids),
                "error": str(exc),
            })

    if len(saved_ids) < CONFIG["MIN_MATCHES_TO_TRAIN"]:
        print(f"[Chờ dữ liệu] Có {len(saved_ids)} trận sạch cho Mùa {active_set}, patch {active_patch}. "
              "Checkpoint được lưu để tiếp tục và bản phân tích đang xuất bản được giữ lại.")
        if CRAWLER_KEY_EXPIRED:
            raise SystemExit(1)
        report_sync_status("waiting_for_live_set", active_set, active_patch, {"saved_matches": len(saved_ids)})
        raise SystemExit(0)
    print(f"\n[Hoàn tất 3.1] Tổng cộng {len(saved_ids)} trận sạch (Set {active_set}, Patch {active_patch}).")
    return active_set, active_patch


ACTIVE_SET, ACTIVE_PATCH = run_crawler()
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


def parse_matches_and_inspect_schema() -> Tuple[pd.DataFrame, Dict[str, Any]]:
    records: List[Dict[str, Any]] = []
    extra_info_keys: Set[str] = set()
    extra_part_keys: Set[str] = set()
    extra_unit_keys: Set[str] = set()
    augments_non_empty_rows = 0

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

            # Quét động các trường mới ở cấp trận (VD: encounter / opening_encounter / game_variation)
            info_extras = {}
            for k, v in info.items():
                if k not in STANDARD_INFO_KEYS and isinstance(v, (str, int, float, bool)):
                    extra_info_keys.add(k)
                    info_extras[f"extra_info__{k}"] = v

            for p in info.get("participants", []):
                placement = int(p.get("placement", 8))
                augs = [str(a) for a in (p.get("augments") or []) if a]
                if augs:
                    augments_non_empty_rows += 1

                part_extras = {}
                for k, v in p.items():
                    if k not in STANDARD_PARTICIPANT_KEYS and isinstance(v, (str, int, float, bool)):
                        extra_part_keys.add(k)
                        part_extras[f"extra_part__{k}"] = v

                units_clean = []
                for u in p.get("units", []):
                    cid = str(u.get("character_id") or "").strip()
                    if not cid:
                        continue
                    for uk in u.keys():
                        if uk not in STANDARD_UNIT_KEYS:
                            extra_unit_keys.add(uk)
                    item_names = [str(it) for it in (u.get("itemNames") or []) if it]
                    units_clean.append({
                        "cid": cid,
                        "tier": int(u.get("tier", 1)),
                        "rarity": int(u.get("rarity", 0)),
                        "items": item_names,
                    })

                traits_clean = []
                for t in p.get("traits", []):
                    tname = str(t.get("name") or "").strip()
                    if not tname:
                        continue
                    traits_clean.append({
                        "name": tname,
                        "num_units": int(t.get("num_units", 0)),
                        "style": int(t.get("style", 0)),
                        "tier_current": int(t.get("tier_current", 0)),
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
    }
    print(f"[Parquet] Đã xây dựng bảng {len(df):,} bàn cờ từ {df['match_id'].nunique():,} trận sạch.")
    print(f"[Schema Inspector] Phát hiện tự động: {json.dumps(schema_info, ensure_ascii=False)}")
    return df, schema_info


DF_PARTICIPANTS, SCHEMA_DISCOVERY = parse_matches_and_inspect_schema()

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


MODEL_ARTIFACTS, MODEL_METRICS, MEAN_ABS_SHAP, MEAN_PRESENT_SHAP = train_lightgbm_cv(
    X_SPARSE, DF_PARTICIPANTS, FEATURE_NAMES
)


# %%
# ==============================================================================
# CELL 4: CHECKPOINT 3.3 — GOM CỤM ĐỘI HÌNH (k-NN COSINE + LOUVAIN) & GỢI Ý BiS
# ==============================================================================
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


def cluster_meta_comps(
    df: pd.DataFrame,
    parsed_units: List[List[Dict[str, Any]]],
    parsed_traits: List[List[Dict[str, Any]]],
    parsed_augs: List[List[str]],
    catalog: StaticEntityCatalog,
) -> List[Dict[str, Any]]:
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

    # 3. Trích xuất bộ khung 8–9 tướng, Carry/Tank, Top 3 BiS (Bayesian Delta) & Tộc/Hệ cốt lõi
    m_comp = CONFIG["BAYESIAN_M_COMP"]
    m_item = CONFIG["BAYESIAN_M_ITEM"]
    comps_out: List[Dict[str, Any]] = []

    for cluster_indices in valid_clusters[: CONFIG["TOP_COMPS_LIMIT"] * 2]:
        c_size = len(cluster_indices)
        c_places = placements[cluster_indices]
        avg_place = float(c_places.mean())
        top4_rate = float((c_places <= 4).mean() * 100.0)
        win_rate = float((c_places == 1).mean() * 100.0)
        play_rate = float(c_size / n_rows * 100.0)
        bayes_avg = (c_size * avg_place + m_comp * 4.5) / (c_size + m_comp)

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

        for idx in cluster_indices:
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

        if len(core_units_raw) < 5:
            continue

        # Tự động gán vai trò Carry (1-2 tướng) & Tank (1 tướng) dựa trên mật độ đồ & loại đồ
        sorted_by_items = sorted(core_units_raw, key=lambda u: (u["avg_items"], u["cost"]), reverse=True)
        carry_assigned = 0
        tank_assigned = False
        for u in sorted_by_items:
            if u["avg_items"] < 1.0:
                break
            # Nhận diện đồ thủ dựa trên tên/chỉ số nếu có
            top_item_str = " ".join(it["item_id"].lower() for it in u["bis_items"])
            is_tank_build = any(k in top_item_str for k in ["warmog", "gargoyle", "bramble", "dragonclaw", "sunfire", "redemption", "steadfast", "evenshroud", "crownguard", "protectorsvow"])
            if is_tank_build and not tank_assigned:
                u["role"] = "tank"
                tank_assigned = True
            elif carry_assigned < 2:
                u["role"] = "carry"
                carry_assigned += 1
            elif not tank_assigned:
                u["role"] = "tank"
                tank_assigned = True

        # Mốc Tộc/Hệ cốt lõi
        core_traits = []
        for tn, tcnt in t_active_cnt.most_common():
            if tcnt / c_size < 0.35:
                continue
            core_traits.append({
                "trait_id": tn,
                "name_vi": catalog.get_display_name(tn, "trait", "vi"),
                "tier_current": int(round(float(np.median(t_tiers[tn])))),
                "num_units": int(round(float(np.median(t_units_num[tn])))),
                "style": int(round(float(np.median(t_styles[tn])))),
                "active_rate": round(tcnt / c_size * 100.0, 1),
            })
        core_traits.sort(key=lambda x: (x["style"], x["num_units"], x["active_rate"]), reverse=True)

        # Lõi nâng cấp tốt nhất (nếu API có dữ liệu)
        best_augments = []
        if SCHEMA_DISCOVERY["augments_available"]:
            min_aug_n = max(5, int(c_size * 0.04))
            for aug_id, aplist in aug_places.items():
                if len(aplist) < min_aug_n:
                    continue
                a_raw = float(np.mean(aplist))
                a_bayes = (len(aplist) * a_raw + 10 * avg_place) / (len(aplist) + 10)
                best_augments.append({
                    "augment_id": aug_id,
                    "name_vi": catalog.get_display_name(aug_id, "augment", "vi"),
                    "delta": round(a_bayes - avg_place, 3),
                    "avg_placement": round(a_raw, 2),
                    "games": int(len(aplist)),
                })
            best_augments.sort(key=lambda x: x["delta"])
            best_augments = best_augments[:5]

        # Chữ ký & Tên tự động Set-Agnostic
        key_units = sorted([u["character_id"] for u in sorted_by_items[:3]])
        comp_sig = hashlib.md5("|".join(key_units).encode("utf-8")).hexdigest()[:12]
        lead_trait = core_traits[0]["name_vi"] if core_traits else "Flex"
        lead_carry = next((u["name_vi"] for u in core_units_raw if u["role"] == "carry"), core_units_raw[0]["name_vi"])
        auto_name = f"{lead_trait} {lead_carry}" if lead_trait.lower() not in lead_carry.lower() else lead_carry

        comps_out.append({
            "comp_signature": comp_sig,
            "name": auto_name,
            "tier": "B",  # Sẽ phân hạng theo phân vị ngay bên dưới
            "games_count": int(c_size),
            "play_rate": round(play_rate, 2),
            "avg_placement": round(avg_place, 2),
            "bayesian_avg_placement": round(bayes_avg, 3),
            "top4_rate": round(top4_rate, 1),
            "win_rate": round(win_rate, 1),
            "core_traits": core_traits[:6],
            "core_units": core_units_raw,
            "best_augments": best_augments,
        })

    # Sắp xếp & gán Tier S / A / B / C theo Bayesian Avg Placement
    comps_out.sort(key=lambda c: c["bayesian_avg_placement"])
    comps_out = comps_out[: CONFIG["TOP_COMPS_LIMIT"]]
    if comps_out:
        b_scores = np.array([c["bayesian_avg_placement"] for c in comps_out])
        q25, q60, q85 = np.quantile(b_scores, [0.25, 0.60, 0.85])
        for c in comps_out:
            s = c["bayesian_avg_placement"]
            if s <= q25 and c["top4_rate"] >= 52.0:
                c["tier"] = "S"
            elif s <= q60:
                c["tier"] = "A"
            elif s <= q85:
                c["tier"] = "B"
            else:
                c["tier"] = "C"

    return comps_out


TOP_CHAMPIONS = compute_top_champions_insights(
    DF_PARTICIPANTS, PARSED_UNITS, MEAN_ABS_SHAP, MEAN_PRESENT_SHAP
)
META_COMPS = cluster_meta_comps(
    DF_PARTICIPANTS, PARSED_UNITS, PARSED_TRAITS, PARSED_AUGS, CATALOG
)


# %%
# ==============================================================================
# CELL 5: CHECKPOINT 3.4 — MỞ RỘNG JSON TƯƠNG THÍCH NGƯỢC & ĐẨY LÊN SUPABASE
# ==============================================================================
META_PAYLOAD: Dict[str, Any] = {
    # Metadata chuẩn tương thích ngược với AiMetaInsightsPanel trên Vercel
    "schema_version": "2.0-set-agnostic",
    "model_name": "LightGBM v2 (Fine-Grained Set-Agnostic)",
    "set_number": ACTIVE_SET,
    "set_id": f"TFT{ACTIVE_SET}",
    "game_version": ACTIVE_PATCH,
    "patch": ACTIVE_PATCH,
    "server": f"{CONFIG['PLATFORM_REGION'].upper()} · Lấy mẫu từ {SEED_RANK_LABELS[SEED_RANK_FLOOR]} trở lên",
    "seed_rank_floor": SEED_RANK_FLOOR,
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

sample_matches_cnt = int(META_PAYLOAD["sample_matches"])

if CONFIG["PUSH_TO_SUPABASE"]:
    if sample_matches_cnt < CONFIG["MIN_MATCHES_TO_PUBLISH"]:
        print(
            f"[Bảo vệ dữ liệu] Số trận sạch ({sample_matches_cnt}) < ngưỡng xuất bản tối thiểu "
            f"MIN_MATCHES_TO_PUBLISH ({CONFIG['MIN_MATCHES_TO_PUBLISH']}). "
            "Bỏ qua ghi đè public.tft_meta để bảo toàn dữ liệu chuẩn hiện có trên web!"
        )
        if CRAWLER_KEY_EXPIRED:
            raise SystemExit(1)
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
        if not CRAWLER_KEY_EXPIRED:
            report_sync_status("ok", ACTIVE_SET, ACTIVE_PATCH, {
                "sample_matches": sample_matches_cnt,
                "sample_participants": META_PAYLOAD["sample_participants"],
                "comps": len(META_COMPS),
            })
else:
    print("[Supabase] PUSH_TO_SUPABASE=False -> chỉ lưu JSON cục bộ, chưa ghi đè Supabase.")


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

print("\n--- TOP 8 ĐỘI HÌNH META GOM CỤM (S / A / B TIER) ---")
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

if CRAWLER_KEY_EXPIRED:
    print(
        "\n[CẢNH BÁO VẬN HÀNH] RIOT_API_KEY đã hết hạn trong lúc thu thập. "
        "Checkpoint đã được lưu an toàn — hãy cập nhật khóa Riot mới trong /admin hoặc Secrets."
    )
    raise SystemExit(1)
    print(f"      Chủ lực & BiS: {carry_str}")
