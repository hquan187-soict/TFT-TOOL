#!/usr/bin/env python3
"""
Pure-Python (zero external dependencies) PNG trait icon normalizer & pixel auditor.

Reads raw opaque #32312F RGB PNGs from `backups/traits-raw/{origins,classes,unique}/*.png`,
extracts smooth luminance-mapped alpha transparency onto pure white RGB (255, 255, 255),
tight-crops the glyph, bilinearly scales it preserving aspect ratio to TARGET_MAX_DIM = 54
(~84.4% of 64x64 frame), centers it on a 64x64 RGBA (color_type=6) canvas, and writes
normalized PNGs to `public/traits/{origins,classes,unique}/*.png`.

Usage:
  python3 scripts/normalize-trait-icons.py          # Normalize + audit
  python3 scripts/normalize-trait-icons.py --audit  # Audit only
"""

from __future__ import annotations

import argparse
import hashlib
import math
import os
import struct
import sys
import zlib
from pathlib import Path
from typing import Iterable

SUBDIRS = ("origins", "classes", "unique")
CANVAS_SIZE = 64
TARGET_MAX_DIM = 54  # 54 / 64 = 84.375% frame occupancy
BG_LUM_CUTOFF = 51.5  # #32312F luminance is ~49.07; small margin removes compression noise
FG_LUM_FULL = 248.0
BBOX_ALPHA_THRESHOLD = 8


def crc32_chunk(chunk_type: bytes, data: bytes) -> bytes:
    length = struct.pack(">I", len(data))
    crc = struct.pack(">I", zlib.crc32(chunk_type + data) & 0xFFFFFFFF)
    return length + chunk_type + data + crc


def paeth_predictor(a: int, b: int, c: int) -> int:
    p = a + b - c
    pa = abs(p - a)
    pb = abs(p - b)
    pc = abs(p - c)
    if pa <= pb and pa <= pc:
        return a
    if pb <= pc:
        return b
    return c


def decode_png(path: Path) -> tuple[int, int, int, bytes]:
    data = path.read_bytes()
    if data[:8] != b"\x89PNG\r\n\x1a\n":
        raise ValueError(f"Not a valid PNG signature: {path}")

    pos = 8
    width = height = bit_depth = color_type = 0
    idat = bytearray()

    while pos < len(data):
        length = struct.unpack(">I", data[pos : pos + 4])[0]
        ctype = data[pos + 4 : pos + 8]
        cdata = data[pos + 8 : pos + 8 + length]
        pos += 12 + length
        if ctype == b"IHDR":
            width, height, bit_depth, color_type = struct.unpack(">IIBB", cdata[:10])
            if bit_depth != 8 or color_type not in (2, 6):
                raise ValueError(
                    f"Unsupported PNG format in {path}: bit_depth={bit_depth}, color_type={color_type}"
                )
        elif ctype == b"IDAT":
            idat.extend(cdata)
        elif ctype == b"IEND":
            break

    raw = zlib.decompress(bytes(idat))
    bpp = 3 if color_type == 2 else 4
    stride = width * bpp
    expected = height * (1 + stride)
    if len(raw) != expected:
        raise ValueError(f"Unexpected decompressed size in {path}: {len(raw)} != {expected}")

    pixels = bytearray(height * stride)
    idx = 0
    for y in range(height):
        ftype = raw[idx]
        idx += 1
        row_start = y * stride
        prev_start = (y - 1) * stride
        for x in range(stride):
            val = raw[idx]
            idx += 1
            a = pixels[row_start + x - bpp] if x >= bpp else 0
            b = pixels[prev_start + x] if y > 0 else 0
            c = pixels[prev_start + x - bpp] if (y > 0 and x >= bpp) else 0
            if ftype == 0:
                out = val
            elif ftype == 1:
                out = (val + a) & 0xFF
            elif ftype == 2:
                out = (val + b) & 0xFF
            elif ftype == 3:
                out = (val + ((a + b) >> 1)) & 0xFF
            elif ftype == 4:
                out = (val + paeth_predictor(a, b, c)) & 0xFF
            else:
                raise ValueError(f"Unsupported PNG filter {ftype} in {path}")
            pixels[row_start + x] = out

    return width, height, color_type, bytes(pixels)


def encode_rgba_png(width: int, height: int, rgba: bytes) -> bytes:
    stride = width * 4
    if len(rgba) != height * stride:
        raise ValueError("RGBA buffer length mismatch")

    raw_rows = bytearray()
    for y in range(height):
        raw_rows.append(0)  # Filter type 0 (None)
        start = y * stride
        raw_rows.extend(rgba[start : start + stride])

    compressed = zlib.compress(bytes(raw_rows), level=9)
    ihdr = struct.pack(">IIBBBBB", width, height, 8, 6, 0, 0, 0)
    return (
        b"\x89PNG\r\n\x1a\n"
        + crc32_chunk(b"IHDR", ihdr)
        + crc32_chunk(b"IDAT", compressed)
        + crc32_chunk(b"IEND", b"")
    )


def extract_alpha_grid(width: int, height: int, color_type: int, pixels: bytes) -> list[float]:
    bpp = 3 if color_type == 2 else 4
    alphas: list[float] = [0.0] * (width * height)
    for i in range(width * height):
        base = i * bpp
        r = pixels[base]
        g = pixels[base + 1]
        b = pixels[base + 2]
        a_in = pixels[base + 3] / 255.0 if bpp == 4 else 1.0
        lum = 0.299 * r + 0.587 * g + 0.114 * b
        if bpp == 4 and a_in < 0.99 and lum > 200.0:
            norm = a_in * 255.0
        else:
            norm = (lum - BG_LUM_CUTOFF) / (FG_LUM_FULL - BG_LUM_CUTOFF) * 255.0
        if norm < 0.0:
            norm = 0.0
        elif norm > 255.0:
            norm = 255.0
        alphas[i] = norm * (a_in if bpp == 4 else 1.0)
    return alphas


def find_bbox(width: int, height: int, alphas: list[float], threshold: int) -> tuple[int, int, int, int]:
    min_x, min_y = width, height
    max_x, max_y = -1, -1
    for y in range(height):
        row_off = y * width
        for x in range(width):
            if alphas[row_off + x] > threshold:
                if x < min_x:
                    min_x = x
                if x > max_x:
                    max_x = x
                if y < min_y:
                    min_y = y
                if y > max_y:
                    max_y = y
    if max_x < min_x or max_y < min_y:
        raise ValueError("No foreground pixels found above alpha threshold")
    return min_x, min_y, max_x, max_y


def normalize_image(src_path: Path, dst_path: Path) -> tuple[tuple[int, int], tuple[int, int]]:
    w, h, ct, pixels = decode_png(src_path)
    alphas = extract_alpha_grid(w, h, ct, pixels)
    min_x, min_y, max_x, max_y = find_bbox(w, h, alphas, BBOX_ALPHA_THRESHOLD)

    crop_w = max_x - min_x + 1
    crop_h = max_y - min_y + 1
    scale = TARGET_MAX_DIM / max(crop_w, crop_h)
    new_w = max(1, round(crop_w * scale))
    new_h = max(1, round(crop_h * scale))

    # Center the resampled crop on the 64x64 transparent canvas
    offset_x = (CANVAS_SIZE - new_w) / 2.0
    offset_y = (CANVAS_SIZE - new_h) / 2.0

    # Use premultiplied white (255, 255, 255, alpha) across entire canvas so browser
    # downscaling never bleeds dark RGB from transparent neighbor pixels.
    out = bytearray(CANVAS_SIZE * CANVAS_SIZE * 4)

    def sample_crop(cx: float, cy: float) -> float:
        # Map crop-local continuous coordinate [0, crop_w] x [0, crop_h] using pixel centers
        sx = cx - 0.5
        sy = cy - 0.5
        x0 = math.floor(sx)
        y0 = math.floor(sy)
        fx = sx - x0
        fy = sy - y0

        def get_src(ix: int, iy: int) -> float:
            if ix < 0 or ix >= crop_w or iy < 0 or iy >= crop_h:
                return 0.0
            gx = min_x + ix
            gy = min_y + iy
            return alphas[gy * w + gx]

        v00 = get_src(x0, y0)
        v10 = get_src(x0 + 1, y0)
        v01 = get_src(x0, y0 + 1)
        v11 = get_src(x0 + 1, y0 + 1)
        top = v00 * (1.0 - fx) + v10 * fx
        bot = v01 * (1.0 - fx) + v11 * fx
        return top * (1.0 - fy) + bot * fy

    for dy in range(CANVAS_SIZE):
        for dx in range(CANVAS_SIZE):
            # Pixel center in destination space -> crop space
            cx = ((dx + 0.5) - offset_x) / new_w * crop_w
            cy = ((dy + 0.5) - offset_y) / new_h * crop_h
            val = sample_crop(cx, cy)
            alpha_byte = max(0, min(255, round(val)))
            p = (dy * CANVAS_SIZE + dx) * 4
            out[p] = 255
            out[p + 1] = 255
            out[p + 2] = 255
            out[p + 3] = alpha_byte

    dst_path.parent.mkdir(parents=True, exist_ok=True)
    dst_path.write_bytes(encode_rgba_png(CANVAS_SIZE, CANVAS_SIZE, bytes(out)))
    return (crop_w, crop_h), (new_w, new_h)


def iter_pngs(root: Path) -> Iterable[tuple[str, Path]]:
    for sub in SUBDIRS:
        sub_dir = root / sub
        if not sub_dir.is_dir():
            continue
        for fn in sorted(os.listdir(sub_dir)):
            if fn.endswith(".png"):
                yield f"{sub}/{fn}", sub_dir / fn


def audit_all(public_root: Path, backup_root: Path) -> int:
    public_files = list(iter_pngs(public_root))
    backup_files = list(iter_pngs(backup_root))

    print(f"Audit: public/traits count = {len(public_files)}, backups/traits-raw count = {len(backup_files)}")
    if len(public_files) != 49:
        print(f"FAIL: Expected 49 files in {public_root}, found {len(public_files)}", file=sys.stderr)
        return 1
    if len(backup_files) != 49:
        print(f"FAIL: Expected 49 backups in {backup_root}, found {len(backup_files)}", file=sys.stderr)
        return 1

    backup_rels = {rel for rel, _ in backup_files}
    failures: list[str] = []
    min_fill = 1.0

    for rel, path in public_files:
        if rel not in backup_rels:
            failures.append(f"{rel}: missing backup")
            continue
        # Verify backup is raw RGB (color_type=2)
        bw, bh, bct, _ = decode_png(backup_root / rel)
        if (bw, bh, bct) != (64, 64, 2):
            failures.append(f"{rel}: backup is {bw}x{bh} ct={bct}, expected 64x64 ct=2")

        w, h, ct, px = decode_png(path)
        if w != 64 or h != 64 or ct != 6:
            failures.append(f"{rel}: expected 64x64 ct=6, got {w}x{h} ct={ct}")
            continue

        alphas = [px[i * 4 + 3] for i in range(w * h)]
        min_a = min(alphas)
        max_a = max(alphas)
        corners = [
            alphas[0],
            alphas[w - 1],
            alphas[(h - 1) * w],
            alphas[h * w - 1],
        ]
        if min_a != 0 or max_a != 255 or any(c != 0 for c in corners):
            failures.append(
                f"{rel}: alpha check failed min={min_a} max={max_a} corners={corners}"
            )
            continue

        # Check all pixels are pure white RGB (255,255,255)
        non_white = sum(
            1
            for i in range(w * h)
            if px[i * 4] != 255 or px[i * 4 + 1] != 255 or px[i * 4 + 2] != 255
        )
        if non_white > 0:
            failures.append(f"{rel}: {non_white} non-white RGB pixels")

        # Bounding box of visible glyph
        min_x, min_y, max_x, max_y = find_bbox(w, h, [float(a) for a in alphas], BBOX_ALPHA_THRESHOLD)
        bw_px = max_x - min_x + 1
        bh_px = max_y - min_y + 1
        fill = max(bw_px, bh_px) / 64.0
        min_fill = min(min_fill, fill)
        if fill < 0.80:
            failures.append(f"{rel}: fill {fill:.3f} ({bw_px}x{bh_px}) < 0.80")

    if failures:
        for f in failures:
            print(f"FAIL: {f}", file=sys.stderr)
        return 1

    print(f"PASS: 49/49 RGBA 64x64 (color_type=6), corner alpha=0, min_alpha=0, max_alpha=255, min_fill={min_fill:.3f}")
    return 0


def main() -> int:
    parser = argparse.ArgumentParser(description="Normalize trait PNG icons to 64x64 RGBA silhouettes.")
    parser.add_argument("--audit", action="store_true", help="Run pixel audit only without writing files")
    parser.add_argument("--src", default="backups/traits-raw", help="Raw backup source directory")
    parser.add_argument("--dst", default="public/traits", help="Output public/traits directory")
    args = parser.parse_args()

    repo_root = Path(__file__).resolve().parent.parent
    src_root = repo_root / args.src
    dst_root = repo_root / args.dst

    if not args.audit:
        src_files = list(iter_pngs(src_root))
        if len(src_files) != 49:
            print(f"ERROR: Expected 49 raw files in {src_root}, found {len(src_files)}", file=sys.stderr)
            return 1

        processed = 0
        for rel, src_path in src_files:
            dst_path = dst_root / rel
            old_dim, new_dim = normalize_image(src_path, dst_path)
            processed += 1
            if rel in (
                "origins/gu-feng.png",
                "origins/r&b.png",
                "classes/collab.png",
                "origins/k-da.png",
                "unique/indie.png",
                "classes/trickshot.png",
            ):
                print(f"  {rel}: raw_bbox={old_dim[0]}x{old_dim[1]} -> normalized={new_dim[0]}x{new_dim[1]}")
        print(f"Normalized {processed}/49 trait icons from {args.src} -> {args.dst}")

    return audit_all(dst_root, src_root)


if __name__ == "__main__":
    raise SystemExit(main())
